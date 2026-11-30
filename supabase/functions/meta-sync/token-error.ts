// Classifica erros de autenticação da Meta (code 190) para que a sincronização
// diga POR QUE o token parou — um token pode ser invalidado pelo Facebook muito
// antes da data de vencimento (troca de senha, checkpoint de segurança).

export type TokenProblem = "session_invalidated" | "checkpoint" | "expired" | "invalid";

export type TokenErrorEntry = {
  app?: string | null;
  token?: string | null;
  erro?: string | null;
  detail?: string | null;
};

export type AppTokenProblem = {
  app: string;
  /** Problema do token principal (Usuário); null quando ele não falhou. */
  user: TokenProblem | null;
  /** Problema do token reserva (System User); null quando ele não falhou. */
  system: TokenProblem | null;
};

const USER_LABEL = "Usuário";

export function classifyTokenError(message: string | null | undefined): TokenProblem | null {
  const text = String(message || "");
  if (!text) return null;
  const isAuth = /"code"\s*:\s*190\b/.test(text) || /OAuthException/.test(text)
    || /Error validating access token/i.test(text);
  if (!isAuth) return null;
  const sub = Number(text.match(/"error_subcode"\s*:\s*(\d+)/)?.[1]);
  if (sub === 460 || /session has been invalidated/i.test(text)) return "session_invalidated";
  if (sub === 459 || sub === 490 || /checkpoint|log in to www\.facebook\.com/i.test(text)) return "checkpoint";
  if (sub === 463 || /has expired/i.test(text)) return "expired";
  if (!/"code"\s*:\s*190\b/.test(text) && !/access token/i.test(text)) return null;
  return "invalid";
}

/** Último problema de token visto por app, separado por token (Usuário / System User). */
export function tokenProblemsByApp(entries: TokenErrorEntry[]): AppTokenProblem[] {
  const map = new Map<string, AppTokenProblem>();
  for (const e of entries || []) {
    if (!e?.app) continue;
    const problem = classifyTokenError(e.erro || e.detail);
    if (!problem) continue;
    const row = map.get(e.app) || { app: e.app, user: null, system: null };
    if (e.token === USER_LABEL) row.user = problem;
    else row.system = problem;
    map.set(e.app, row);
  }
  return [...map.values()];
}

const REASON: Record<TokenProblem, string> = {
  session_invalidated:
    "foi invalidado pelo Facebook antes da data de vencimento (a senha do perfil foi alterada ou o Facebook encerrou a sessão por segurança)",
  checkpoint:
    "está bloqueado porque o perfil caiu em verificação de segurança do Facebook (checkpoint)",
  expired: "está vencido",
  invalid: "foi recusado pelo Facebook como inválido",
};

/** Mensagem clara para o job quando a sincronização falha por causa de token. */
export function describeTokenFailure(entries: TokenErrorEntry[]): string | null {
  const problems = tokenProblemsByApp(entries);
  if (problems.length === 0) return null;
  const parts = problems.map((p) => {
    const main = p.user ?? p.system!;
    const which = p.user ? "o token do perfil" : "o System User Token";
    const backup = p.user && p.system ? " O System User Token reserva também não funciona (" + REASON[p.system].replace(/ \(.*$/, "") + ")." : "";
    return `${p.app}: ${which} ${REASON[main]}.${backup}`;
  });
  return `Falhou: nenhuma conta sincronizada. ${parts.join(" ")} Entre no Facebook com o perfil, conclua a verificação se for pedida e gere um token novo em Apps Meta.`.slice(0, 700);
}
