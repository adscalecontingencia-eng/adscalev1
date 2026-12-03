import { describe, expect, it, vi } from "vitest";
import { createUserPendingEmailConfirmation } from "../../supabase/functions/_shared/signup-email";

function authMock(options: { createError?: string; resendError?: string } = {}) {
  const createUser = vi.fn().mockResolvedValue({
    data: { user: options.createError ? null : { id: "new-user-id" } },
    error: options.createError ? { message: options.createError } : null,
  });
  const deleteUser = vi.fn().mockResolvedValue({});
  const resend = vi.fn().mockResolvedValue({
    error: options.resendError ? { message: options.resendError } : null,
  });
  return {
    client: { auth: { admin: { createUser, deleteUser }, resend } },
    createUser,
    deleteUser,
    resend,
  };
}

const input = {
  email: "person@example.com",
  password: "a-unique-password",
  name: "Person",
  role: "partner" as const,
};

describe("signup email confirmation", () => {
  it("creates the user unconfirmed and sends a signup confirmation", async () => {
    const mock = authMock();
    const result = await createUserPendingEmailConfirmation(mock.client, input);

    expect(mock.createUser).toHaveBeenCalledWith(expect.objectContaining({
      email: input.email,
      email_confirm: false,
    }));
    expect(mock.resend).toHaveBeenCalledWith({ type: "signup", email: input.email });
    expect(mock.deleteUser).not.toHaveBeenCalled();
    expect(result.error).toBeNull();
    expect(result.data.user?.id).toBe("new-user-id");
  });

  it("removes the unconfirmed user when the confirmation email cannot be sent", async () => {
    const mock = authMock({ resendError: "mail provider unavailable" });
    const result = await createUserPendingEmailConfirmation(mock.client, input);

    expect(mock.deleteUser).toHaveBeenCalledWith("new-user-id");
    expect(result.data.user).toBeNull();
    expect(result.error?.code).toBe("confirmation_email_failed");
  });

  it("does not send email or delete another user when creation fails", async () => {
    const mock = authMock({ createError: "weak password" });
    const result = await createUserPendingEmailConfirmation(mock.client, input);

    expect(mock.resend).not.toHaveBeenCalled();
    expect(mock.deleteUser).not.toHaveBeenCalled();
    expect(result.data.user).toBeNull();
    expect(result.error?.message).toBe("weak password");
  });
});
