import { describe, it, expect } from 'vitest';
import { classifyTokenError, tokenProblemsByApp, describeTokenFailure } from '../../supabase/functions/meta-sync/token-error';

const invalidated = 'Meta API error: {"message":"Error validating access token: The session has been invalidated because the user changed their password or Facebook has changed the session for security reasons.","type":"OAuthException","code":190,"error_subcode":460,"fbtrace_id":"x"}';
const checkpoint = 'Meta API error: {"message":"You cannot access the app till you log in to www.facebook.com and follow the instructions given.","type":"OAuthException","code":190,"error_subcode":459}';
const expired = 'Meta API error: {"message":"The token has expired on Sunday, 30-Aug-26 14:38:44 PDT.","type":"OAuthException","code":190,"fbtrace_id":"y"}';
const apiBlocked = 'Meta API error: {"message":"API access blocked.","type":"OAuthException","code":200,"error_subcode":5258005,"fbtrace_id":"z"}';
const rateLimit = 'Meta API error: {"message":"Application request limit reached","type":"OAuthException","code":4}';

describe('classifyTokenError', () => {
  it('tells a revoked session apart from an expired token', () => {
    expect(classifyTokenError(invalidated)).toBe('session_invalidated');
    expect(classifyTokenError(checkpoint)).toBe('checkpoint');
    expect(classifyTokenError(expired)).toBe('expired');
  });
  it('ignores errors that are not about the token', () => {
    expect(classifyTokenError(rateLimit)).toBeNull();
    expect(classifyTokenError('timeout Meta API')).toBeNull();
  });
});

describe('describeTokenFailure', () => {
  const entries = [
    { app: 'PERFIL - BKP 02', token: 'Usuário', detail: invalidated },
    { app: 'PERFIL - BKP 02', token: 'System User', erro: expired },
  ];
  it('reports the profile token problem, not the last (fallback) error', () => {
    expect(tokenProblemsByApp(entries)).toEqual([
      { app: 'PERFIL - BKP 02', user: 'session_invalidated', system: 'expired' },
    ]);
    const msg = describeTokenFailure(entries)!;
    expect(msg).toContain('o token do perfil foi invalidado pelo Facebook antes da data de vencimento');
    expect(msg).toContain('System User Token reserva também não funciona (está vencido)');
  });
  it('returns nothing when no token error happened', () => {
    expect(describeTokenFailure([{ app: 'A', token: 'Usuário', erro: rateLimit }])).toBeNull();
  });
});

describe('API access blocked by Meta', () => {
  it('is reported as an app block, not as a bad token', () => {
    expect(classifyTokenError(apiBlocked)).toBe('api_blocked');
    const msg = describeTokenFailure([{ app: 'PERFIL - BKP 04', token: 'Usuário', detail: apiBlocked }])!;
    expect(msg).toContain('A Meta bloqueou o acesso à API de anúncios do aplicativo PERFIL - BKP 04');
    expect(msg).toContain('gerar outro token não resolve');
    expect(msg).not.toContain('gere um token novo');
  });
});
