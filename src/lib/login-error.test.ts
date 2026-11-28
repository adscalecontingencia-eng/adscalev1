import { describe, expect, it } from 'vitest';
import { loginFailure } from './login-error';

describe('login failures', () => {
  it('only identifies rejected credentials as a password failure', () => {
    expect(loginFailure({ code: 'invalid_credentials', status: 400 })).toBe('invalidCredentials');
  });
  it('never labels a server failure as an incorrect password', () => {
    expect(loginFailure({ code: 'unexpected_failure', status: 503 })).toBe('unavailable');
  });
  it('distinguishes rate limits from rejected credentials', () => {
    expect(loginFailure({ status: 429 })).toBe('rateLimited');
  });
  it('distinguishes unconfirmed email from rejected credentials', () => {
    expect(loginFailure({ code: 'email_not_confirmed', status: 400 })).toBe('emailUnconfirmed');
  });
  it('treats network errors as service failures', () => {
    expect(loginFailure({})).toBe('unavailable');
  });
});