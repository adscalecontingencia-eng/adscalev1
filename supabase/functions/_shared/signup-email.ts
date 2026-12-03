export interface SignupAuthError {
  message?: string;
  code?: string;
}

export interface SignupUser {
  id: string;
}

export interface SignupAuthClient {
  auth: {
    admin: {
      createUser(options: {
        email: string;
        password: string;
        email_confirm: boolean;
        user_metadata: Record<string, string>;
      }): Promise<{ data: { user: SignupUser | null }; error: SignupAuthError | null }>;
      deleteUser(userId: string): Promise<unknown>;
    };
    resend(options: { type: "signup"; email: string }): Promise<{ error: SignupAuthError | null }>;
  };
}

export interface PendingSignupInput {
  email: string;
  password: string;
  name: string;
  role: "partner" | "marketplace_client";
  phone?: string;
}

/**
 * Creates an unconfirmed auth user and sends the signup confirmation email.
 * If delivery cannot be started, the unconfirmed user is removed so the same
 * email cannot be claimed without receiving the confirmation message.
 */
export async function createUserPendingEmailConfirmation(
  client: SignupAuthClient,
  input: PendingSignupInput,
): Promise<{ data: { user: SignupUser | null }; error: SignupAuthError | null }> {
  const { data, error } = await client.auth.admin.createUser({
    email: input.email,
    password: input.password,
    email_confirm: false,
    user_metadata: {
      name: input.name,
      role: input.role,
      ...(input.phone ? { phone: input.phone } : {}),
    },
  });

  if (error || !data.user) {
    return { data: { user: null }, error: error || { message: "Erro ao criar usuário" } };
  }

  const { error: emailError } = await client.auth.resend({
    type: "signup",
    email: input.email,
  });

  if (emailError) {
    await client.auth.admin.deleteUser(data.user.id);
    return {
      data: { user: null },
      error: {
        message: "Não foi possível enviar o e-mail de confirmação. Tente novamente.",
        code: "confirmation_email_failed",
      },
    };
  }

  return { data: { user: data.user }, error: null };
}
