import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Maps auth errors to a clear message + stable code so the admin panel can explain what went wrong.
function authErrorResponse(err: any, fallback: string) {
  const raw = `${err?.code ?? ""} ${err?.message ?? ""}`.toLowerCase();
  let code = "auth_error";
  let message = fallback;
  if (raw.includes("weak") || raw.includes("pwned") || raw.includes("easy to guess")) {
    code = "weak_password";
    message = "Senha fraca ou já vazada na internet. Use uma senha mais forte e incomum.";
  } else if (raw.includes("already") || raw.includes("email_exists") || raw.includes("registered")) {
    code = "email_exists";
    message = "Este e-mail já está cadastrado.";
  } else if (raw.includes("email_address_invalid") || raw.includes("invalid email") || raw.includes("validate email")) {
    code = "invalid_email";
    message = "E-mail inválido.";
  } else if (raw.includes("at least") || raw.includes("too short")) {
    code = "password_short";
    message = "A senha é curta demais.";
  }
  return new Response(JSON.stringify({ error: message, code }), {
    status: 400,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey);

    // Verify the caller is authenticated and is an admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user: caller }, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !caller) {
      return new Response(JSON.stringify({ error: "Invalid token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check if caller is admin
    const { data: roleData } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", caller.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(JSON.stringify({ error: "Forbidden: admin only" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const { action } = body;

    if (action === "create_user") {
      const { email, password, name, role, permissions, client_data } = body;

      if (!email || !password || !name || !role) {
        return new Response(JSON.stringify({ error: "Missing fields" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Create auth user (auto-confirmed)
      const { data: newUser, error: createError } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name, role },
      });

      if (createError) {
        console.error("create_user failed", createError);
        return authErrorResponse(createError, "Falha ao criar usuário");
      }

      const userId = newUser.user.id;

      // Assign role
      await supabaseAdmin.from("user_roles").insert({ user_id: userId, role });

      // Create profile in the right table
      let profileErr: unknown = null;
      if (role === "support") {
        const { error: pErr } = await supabaseAdmin.from("support_users").insert({
          auth_user_id: userId,
          name,
          email,
          permissions: permissions || ["support"],
        });
        profileErr = pErr;
      } else if (role === "client") {
        const cd = client_data || {};
        const clientType = cd.clientType === "venda" ? "venda" : "aluguel";
        const paymentType = clientType === "venda" ? "fixed" : "percentage";
        const { error: pErr } = await supabaseAdmin.from("clients").insert({
          auth_user_id: userId,
          name,
          email,
          number: cd.number || "",
          company_name: cd.companyName || "",
          observations: cd.observations || "",
          client_type: clientType,
          payment_type: paymentType,
          fixed_value: clientType === "venda" ? (cd.fixedValue || 0) : 0,
          percentage_value: clientType === "aluguel" ? (cd.percentageValue || 0) : 0,
          plan_credit: clientType === "aluguel" ? (cd.planCredit || 0) : 0,
          ad_accounts: cd.adAccounts || 0,
          used_accounts: cd.usedAccounts || 0,
          blocked_accounts: cd.blockedAccounts || 0,
          whatsapp_phone: cd.whatsappPhone || null,
          whatsapp_group_link: cd.whatsappGroupLink || null,
        });
        profileErr = pErr;
      }
      if (profileErr) {
        // Don't leave a login without its profile: it would block retrying with the same e-mail.
        console.error("create_user profile insert failed", profileErr);
        await supabaseAdmin.from("user_roles").delete().eq("user_id", userId);
        await supabaseAdmin.auth.admin.deleteUser(userId);
        return new Response(JSON.stringify({ error: "Falha ao salvar o cadastro" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true, user_id: userId }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "create_client_login") {
      // Creates a login for an existing client row that has no auth user yet.
      const { client_id, password } = body;
      if (!client_id || !password || typeof password !== "string" || password.length < 6) {
        return new Response(JSON.stringify({ error: "Informe o cliente e uma senha de ao menos 6 caracteres" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: cli } = await supabaseAdmin
        .from("clients")
        .select("id, name, email, auth_user_id")
        .eq("id", client_id)
        .maybeSingle();
      if (!cli) {
        return new Response(JSON.stringify({ error: "Cliente não encontrado" }), {
          status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (cli.auth_user_id) {
        return new Response(JSON.stringify({ error: "Cliente já possui login" }), {
          status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const email = String(cli.email || "").trim().toLowerCase();
      if (!email.includes("@")) {
        return new Response(JSON.stringify({ error: "Cliente sem e-mail válido" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { data: created, error: cErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { name: cli.name, role: "client" },
      });
      if (cErr || !created?.user) {
        console.error("create_client_login failed", cErr);
        return authErrorResponse(cErr, "Falha ao criar login");
      }
      const newId = created.user.id;
      await supabaseAdmin.from("user_roles").insert({ user_id: newId, role: "client" });
      await supabaseAdmin.from("clients").update({ auth_user_id: newId, email }).eq("id", client_id);
      return new Response(JSON.stringify({ success: true, user_id: newId }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "reset_password") {
      const { client_id, user_id, new_password } = body;
      if (!new_password || typeof new_password !== "string" || new_password.length < 6) {
        return new Response(JSON.stringify({ error: "Senha deve ter ao menos 6 caracteres" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let targetUserId: string | null = user_id || null;
      if (!targetUserId && client_id) {
        const { data: cli } = await supabaseAdmin
          .from("clients")
          .select("auth_user_id")
          .eq("id", client_id)
          .maybeSingle();
        targetUserId = cli?.auth_user_id || null;
      }

      if (!targetUserId) {
        return new Response(JSON.stringify({ error: "Usuário de autenticação não encontrado para este cliente" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(targetUserId, {
        password: new_password,
      });
      if (updErr) {
        console.error("update auth user failed", updErr);
        return authErrorResponse(updErr, "Falha ao atualizar usuário");
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "reset_login") {
      const { client_id, support_user_id, user_id, new_email, new_password } = body;

      if (!new_email && !new_password) {
        return new Response(JSON.stringify({ error: "Informe novo e-mail e/ou nova senha" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (new_password && (typeof new_password !== "string" || new_password.length < 6)) {
        return new Response(JSON.stringify({ error: "Senha deve ter ao menos 6 caracteres" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (new_email && (typeof new_email !== "string" || !new_email.includes("@"))) {
        return new Response(JSON.stringify({ error: "E-mail inválido" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      let targetUserId: string | null = user_id || null;
      if (!targetUserId && client_id) {
        const { data: cli } = await supabaseAdmin
          .from("clients")
          .select("auth_user_id")
          .eq("id", client_id)
          .maybeSingle();
        targetUserId = cli?.auth_user_id || null;
      }
      if (!targetUserId && support_user_id) {
        const { data: su } = await supabaseAdmin
          .from("support_users")
          .select("auth_user_id")
          .eq("id", support_user_id)
          .maybeSingle();
        targetUserId = su?.auth_user_id || null;
      }
      if (!targetUserId) {
        return new Response(JSON.stringify({ error: "Usuário de autenticação não encontrado" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const updates: Record<string, unknown> = {};
      if (new_password) updates.password = new_password;
      if (new_email) {
        updates.email = new_email;
        updates.email_confirm = true;
      }

      const { error: updErr } = await supabaseAdmin.auth.admin.updateUserById(targetUserId, updates as any);
      if (updErr) {
        console.error("update auth user failed", updErr);
        return authErrorResponse(updErr, "Falha ao atualizar usuário");
      }

      // Sync table emails
      if (new_email && client_id) {
        await supabaseAdmin.from("clients").update({ email: new_email }).eq("id", client_id);
      } else if (new_email && support_user_id) {
        await supabaseAdmin.from("support_users").update({ email: new_email }).eq("id", support_user_id);
      } else if (new_email) {
        await supabaseAdmin.from("clients").update({ email: new_email }).eq("auth_user_id", targetUserId);
        await supabaseAdmin.from("support_users").update({ email: new_email }).eq("auth_user_id", targetUserId);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "update_support_permissions") {
      const { support_user_id, name, permissions } = body;
      if (!support_user_id) {
        return new Response(JSON.stringify({ error: "Missing support_user_id" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const upd: Record<string, unknown> = {};
      if (name) upd.name = name;
      if (Array.isArray(permissions)) upd.permissions = permissions;
      if (Object.keys(upd).length === 0) {
        return new Response(JSON.stringify({ error: "Nada para atualizar" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const { error } = await supabaseAdmin.from("support_users").update(upd).eq("id", support_user_id);
      if (error) {
        return new Response(JSON.stringify({ error: "Falha na operação" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete_user") {
      const { user_id } = body;
      if (!user_id) {
        return new Response(JSON.stringify({ error: "Missing user_id" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Delete from auth (cascades to user_roles)
      const { error: delError } = await supabaseAdmin.auth.admin.deleteUser(user_id);
      if (delError) {
        return new Response(JSON.stringify({ error: "Falha ao remover usuário" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "delete_client") {
      const { client_id } = body;
      if (!client_id) {
        return new Response(JSON.stringify({ error: "Missing client_id" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Fetch client to get auth_user_id
      const { data: clientRow, error: fetchErr } = await supabaseAdmin
        .from("clients")
        .select("id, auth_user_id")
        .eq("id", client_id)
        .maybeSingle();

      if (fetchErr || !clientRow) {
        return new Response(JSON.stringify({ error: "Cliente não encontrado" }), {
          status: 404,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Remove related records (no FK cascades in DB)
      await supabaseAdmin.from("commissions").delete().eq("client_id", client_id);
      await supabaseAdmin.from("transactions").delete().eq("client_id", client_id);
      await supabaseAdmin.from("meta_ad_account_assignments").delete().eq("client_id", client_id);
      await supabaseAdmin.from("meta_page_assignments").delete().eq("client_id", client_id);
      await supabaseAdmin.from("support_requests").delete().eq("client_id", client_id);
      await supabaseAdmin.from("meta_blocked_accounts_log").delete().eq("client_id", client_id);
      await supabaseAdmin.from("meta_critical_events").delete().eq("client_id", client_id);
      await supabaseAdmin.from("whatsapp_dispatch_log").delete().eq("client_id", client_id);
      await supabaseAdmin.from("client_terms_acceptances").delete().eq("client_id", client_id);

      // Delete client row
      const { error: clientDelErr } = await supabaseAdmin.from("clients").delete().eq("id", client_id);
      if (clientDelErr) {
        return new Response(JSON.stringify({ error: "Falha ao remover cliente" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Delete auth user (cascades user_roles)
      if (clientRow.auth_user_id) {
        await supabaseAdmin.auth.admin.deleteUser(clientRow.auth_user_id);
      }

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: "Erro interno. Tente novamente." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
