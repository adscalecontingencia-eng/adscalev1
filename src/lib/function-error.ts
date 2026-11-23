// Reads the real error returned by an edge function. When a function answers with a
// non-2xx status, supabase-js only exposes "Edge Function returned a non-2xx status code";
// the JSON body ({ error, code }) lives in error.context.
export type FunctionErrorInfo = { message: string | null; code: string | null };

export async function readFunctionError(res: { data?: unknown; error?: unknown }): Promise<FunctionErrorInfo> {
  const data = res.data as { error?: string; code?: string } | null | undefined;
  if (data?.error) return { message: data.error, code: data.code ?? null };
  const err = res.error as { message?: string; context?: { json?: () => Promise<unknown>; clone?: () => Response } } | null | undefined;
  if (!err) return { message: null, code: null };
  const ctx = err.context;
  if (ctx && typeof ctx.json === 'function') {
    try {
      const source = typeof ctx.clone === 'function' ? ctx.clone() : ctx;
      const body = (await (source as { json: () => Promise<unknown> }).json()) as { error?: string; message?: string; code?: string } | null;
      if (body && (body.error || body.message || body.code)) {
        return { message: body.error || body.message || null, code: body.code ?? null };
      }
    } catch { /* body is not JSON */ }
  }
  return { message: null, code: null };
}

const KNOWN_CODES = ['weak_password', 'email_exists', 'invalid_email', 'password_short'] as const;

/** Message to show the admin: translated text for known auth codes, otherwise the server text or the fallback. */
export async function functionErrorText(
  res: { data?: unknown; error?: unknown },
  tr: (key: string) => string,
  fallback: string,
): Promise<string> {
  const { message, code } = await readFunctionError(res);
  if (code && (KNOWN_CODES as readonly string[]).includes(code)) return tr(`admin.authErrors.${code}`);
  return message || fallback;
}

/** True when the auth server rejected a password for being weak or found in leaks. */
export function isWeakPasswordError(message: string | null | undefined): boolean {
  return /weak|pwned|leak|easy to guess|known to be/i.test(message || '');
}
