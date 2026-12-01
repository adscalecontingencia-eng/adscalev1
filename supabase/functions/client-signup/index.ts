import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

const normalizePhone = (raw: string) => {
  const digits = (raw || "").replace(/\D+/g, "");
  if (digits.length < 10 || digits.length > 15) return null;
  return digits;
};

const SAFE_TERMS_VERSION_RE = /^[a-zA-Z0-9._-]{1,64}$/;
// Public callers must not learn whether an e-mail already belongs to a client:
// an already-registered e-mail gets exactly the same answer as a new signup.
const SIGNUP_ACCEPTED = { success: true, pending_approval: true, referred_by: null };
const SIGNUP_UNAVAILABLE_MSG =
  "Não foi possível concluir o cadastro com os dados informados. Caso já tenha conta, faça login ou recupere sua senha.";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    const {
      email, password, accept_terms, terms_version, phone, name, referral_code, action,
      company_name, cnpj, niche, monthly_investment, how_found_us,
      agency_client_id,
    } = body;


    const SUPABASE_URL_EARLY = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE_EARLY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // Consulta pública leve: valida um código de indicação e devolve só o nome do indicador
    if (action === "check_referral") {
      const code = String(referral_code || "").trim().toUpperCase().slice(0, 32);
      if (!code) return json({ valid: false });
      const lookup = createClient(SUPABASE_URL_EARLY, SERVICE_ROLE_EARLY, { auth: { persistSession: false } });
      const { data: ref } = await lookup
        .from("clients")
        .select("name")
        .eq("referral_code", code)
        .maybeSingle();
      return json({ valid: !!ref, referrer_name: ref?.name ?? null });
    }

    if (!email || !password) return json({ error: "E-mail e senha obrigatórios" }, 400);
    if (typeof email !== "string" || email.length > 255) return json({ error: "E-mail inválido" }, 400);
    if (typeof password !== "string" || password.length < 8 || password.length > 200)
      return json({ error: "A senha precisa de pelo menos 8 caracteres" }, 400);
    if (!accept_terms) return json({ error: "É necessário aceitar o termo de uso" }, 400);
    if (!terms_version || typeof terms_version !== "string" || !SAFE_TERMS_VERSION_RE.test(terms_version.trim())) {
      return json({ error: "Versão do termo inválida" }, 400);
    }
    const cleanTermsVersion = terms_version.trim();

    const normalizedPhone = normalizePhone(phone || "");
    if (!normalizedPhone) return json({ error: "Telefone inválido (somente números, DDD + número)" }, 400);

    const str = (v: unknown, max: number) => {
      const s = typeof v === "string" ? v.trim() : "";
      return s ? s.slice(0, max) : null;
    };
    const companyName = str(company_name, 160);
    const cnpjDigits = String(cnpj || "").replace(/\D+/g, "");
    const nicheValue = ["infoproduto", "produto_fisico", "outro"].includes(String(niche || ""))
      ? String(niche)
      : null;
    const monthlyInvestment = str(monthly_investment, 60);
    const howFoundUs = str(how_found_us, 160);

    if (!companyName) return json({ error: "Informe o nome da empresa" }, 400);
    // BR: CNPJ (14 dígitos) · US/Internacional: EIN (9 dígitos)
    if (cnpjDigits.length !== 14 && cnpjDigits.length !== 9)
      return json({ error: "Invalid company tax ID (CNPJ 14 digits or EIN 9 digits)" }, 400);
    if (!nicheValue) return json({ error: "Selecione o nicho" }, 400);
    if (!monthlyInvestment) return json({ error: "Informe o investimento mensal" }, 400);
    if (!howFoundUs) return json({ error: "Informe onde conheceu a agência" }, 400);

    const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
    const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE, { auth: { persistSession: false } });

    const normEmail = email.trim().toLowerCase();

    const { data: existing, error: cliErr } = await admin
      .from("clients")
      .select("id, email, auth_user_id, name, approval_status, how_found_us")
      .ilike("email", normEmail)
      .maybeSingle();

    if (cliErr) return json({ error: "Erro ao consultar cadastro" }, 500);
    if (existing?.auth_user_id) return json(SIGNUP_ACCEPTED);
    // Pre-registered client (created by staff) without login: never let an unverified
    // public signup bind itself to it — staff must create the access from the admin panel.
    // A row left behind by an earlier failed self-signup (pending, filled by this form) may be reused.
    const isSignupLeftover = !!existing && !existing.auth_user_id
      && existing.approval_status === "pending" && !!existing.how_found_us;
    if (existing && !isSignupLeftover) return json(SIGNUP_ACCEPTED);

    // Validate agency signup target up front and never allow unverified public signup
    // to claim a pre-existing agency_sub_clients record by email.
    let validAgencyId: string | null = null;
    if (agency_client_id && typeof agency_client_id === "string" && /^[0-9a-f-]{36}$/i.test(agency_client_id)) {
      const { data: ag } = await admin
        .from("agency_settings")
        .select("agency_client_id")
        .eq("agency_client_id", agency_client_id)
        .maybeSingle();
      if (ag) {
        const { data: existingSub } = await admin
          .from("agency_sub_clients")
          .select("id")
          .eq("agency_client_id", agency_client_id)
          .ilike("email", normEmail)
          .maybeSingle();
        if (existingSub) return json(SIGNUP_ACCEPTED);
        validAgencyId = agency_client_id;
      }
    }

    const profileFields = {
      company_name: companyName,
      cnpj: cnpjDigits,
      niche: nicheValue,
      monthly_investment: monthlyInvestment,
      how_found_us: howFoundUs,
      approval_status: "pending",
      approved_at: null,
      approved_by: null,
      rejection_reason: null,
    };

    let client: { id: string; email: string; auth_user_id: string | null; name: string } | null = existing;
    let createdNow = false;
    if (!client) {
      const defaultName = (name && String(name).trim()) || normEmail.split("@")[0];
      const { data: created, error: insErr } = await admin
        .from("clients")
        .insert({
          name: defaultName,
          email: normEmail,
          payment_type: "fixed",
          fixed_value: 0,
          percentage_value: 0,
          ad_accounts: 0,
          used_accounts: 0,
          blocked_accounts: 0,
          phone: normalizedPhone,
          whatsapp_phone: normalizedPhone,
          ...profileFields,
        })
        .select("id, email, auth_user_id, name")
        .single();
      if (insErr || !created) return json({ error: "Erro ao registrar cliente" }, 500);
      client = created;
      createdNow = true;
    } else {
      await admin
        .from("clients")
        .update({ phone: normalizedPhone, whatsapp_phone: normalizedPhone, ...profileFields })
        .eq("id", client.id);
    }


    const { data: created, error: authErr } = await admin.auth.admin.createUser({
      email: normEmail,
      password,
      email_confirm: true,
      user_metadata: { name: client.name, role: "client", phone: normalizedPhone },
    });
    if (authErr || !created.user) {
      const raw = (authErr?.message || "").toLowerCase();
      let msg = "Erro ao criar usuário. Tente novamente.";
      let code = "auth_error";
      if (raw.includes("weak") || raw.includes("pwned") || raw.includes("easy to guess")) {
        msg = "Essa senha é muito comum e já apareceu em vazamentos na internet. Escolha uma senha mais forte, misturando letras maiúsculas, minúsculas, números e símbolos (ex.: Agencia#2026Pedro). / This password is too common. Please choose a stronger one.";
      } else if (raw.includes("already") || raw.includes("registered") || raw.includes("exists")) {
        msg = SIGNUP_UNAVAILABLE_MSG;
        code = "signup_unavailable";
      } else if (raw.includes("password")) {
        msg = "Senha inválida. Use pelo menos 8 caracteres com letras, números e símbolos.";
      }
      console.error("createUser failed", authErr?.message);
      // Undo the row created by this attempt so the person can retry with another password.
      if (createdNow) await admin.from("clients").delete().eq("id", client.id).is("auth_user_id", null);
      if (code === "signup_unavailable") return json(SIGNUP_ACCEPTED);
      return json({ error: msg, code }, 400);
    }

    const uid = created.user.id;

    // Vincula ao parceiro que indicou (programa de afiliados)
    let referrerId: string | null = null;
    const normalizedRefCode = String(referral_code || "").trim().toUpperCase().slice(0, 32);
    if (normalizedRefCode) {
      const { data: referrer } = await admin
        .from("clients")
        .select("id")
        .eq("referral_code", normalizedRefCode)
        .maybeSingle();
      if (referrer?.id && referrer.id !== client.id) {
        referrerId = referrer.id;
        // Só vincula se ainda não houver indicador registrado (primeiro clique vence)
        const { data: current } = await admin
          .from("clients")
          .select("referred_by_client_id")
          .eq("id", client.id)
          .maybeSingle();
        if (!current?.referred_by_client_id) {
          await admin
            .from("clients")
            .update({ referred_by_client_id: referrerId, referred_at: new Date().toISOString() })
            .eq("id", client.id);
        }
      }
    }


    // Cadastro vindo do link/domínio de uma agência parceira: cria novo sub-cliente
    // (nunca sobrescreve um sub-cliente pré-existente sem prova de posse do e-mail).
    if (validAgencyId) {
      await admin.from("agency_sub_clients").insert({
        agency_client_id: validAgencyId,
        name: client.name,
        email: normEmail,
        phone: normalizedPhone,
        client_id: client.id,
        status: "active",
        notes: companyName,
      });
    }

    await admin.from("clients").update({ auth_user_id: uid }).eq("id", client.id);
    await admin.from("user_roles").insert({ user_id: uid, role: "client" });

    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      req.headers.get("x-real-ip") ||
      "";
    const ua = req.headers.get("user-agent") || "";
    const country = req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country") || "";
    const city = req.headers.get("cf-ipcity") || req.headers.get("x-vercel-ip-city") || "";

    await admin.from("client_terms_acceptances").insert({
      client_id: client.id,
      auth_user_id: uid,
      email: normEmail,
      terms_version: cleanTermsVersion,
      ip_address: ip,
      user_agent: ua,
    });

    await admin.from("access_logs").insert({
      auth_user_id: uid,
      email: normEmail,
      role: "client",
      action: "signup",
      ip_address: ip,
      user_agent: ua,
      country,
      city,
      metadata: { terms_version: cleanTermsVersion, phone: normalizedPhone, referral_code: normalizedRefCode || null, referrer_id: referrerId },
    });

    return json(SIGNUP_ACCEPTED);
  } catch (e) {
    console.error("unhandled error", e);
    return json({ error: "Erro interno. Tente novamente." }, 500);
  }
});
