import { describe, it, expect } from 'vitest';
import { functionErrorText } from './function-error';

const tr = (k: string) => `T:${k}`;
const httpError = (body: unknown) => ({
  data: null,
  error: { message: 'Edge Function returned a non-2xx status code', context: new Response(JSON.stringify(body), { status: 400 }) },
});

describe('functionErrorText', () => {
  it('shows the weak-password message instead of the generic non-2xx text', async () => {
    expect(await functionErrorText(httpError({ error: 'x', code: 'weak_password' }), tr, 'fallback')).toBe('T:admin.authErrors.weak_password');
  });
  it('shows the e-mail-already-registered message', async () => {
    expect(await functionErrorText(httpError({ error: 'x', code: 'email_exists' }), tr, 'fallback')).toBe('T:admin.authErrors.email_exists');
  });
  it('uses the server text when there is no known code', async () => {
    expect(await functionErrorText(httpError({ error: 'Cliente não encontrado' }), tr, 'fallback')).toBe('Cliente não encontrado');
  });
  it('falls back when the body is not readable', async () => {
    expect(await functionErrorText({ data: null, error: { message: 'boom' } }, tr, 'fallback')).toBe('fallback');
  });
});
