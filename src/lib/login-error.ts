export type LoginFailure = 'unavailable' | 'rateLimited' | 'emailUnconfirmed' | 'profileMissing';

export class LoginError extends Error {
  constructor(public readonly reason: LoginFailure) {
    super(reason);
    this.name = 'LoginError';
  }
}

export function loginFailure(error: { code?: string; status?: number }): LoginFailure | 'invalidCredentials' {
  if (error.status === 429 || error.code === 'over_request_rate_limit') return 'rateLimited';
  if (error.status && error.status >= 500) return 'unavailable';
  if (error.code === 'invalid_credentials') return 'invalidCredentials';
  if (error.code === 'email_not_confirmed') return 'emailUnconfirmed';
  return 'unavailable';
}