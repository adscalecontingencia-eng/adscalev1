export type BanReportAccount = {
  id: string;
  meta_account_id: string;
  name: string;
  bm_id: string | null;
  account_status: number | null;
  status: string | null;
  disable_reason_label: string | null;
  last_synced_at?: string | null;
};

export type BanReportBm = {
  id: string;
  meta_bm_id: string;
  name: string;
  is_disabled?: boolean | null;
  verification_status?: string | null;
  last_synced_at?: string | null;
};

export type BmBanReportRow = {
  bm: BanReportBm;
  bmBanned: boolean;
  accounts: BanReportAccount[];
  bannedAccounts: BanReportAccount[];
  activeAccounts: BanReportAccount[];
  otherAccounts: BanReportAccount[];
  accountScope: "none" | "partial" | "all";
};

// Meta: 1 = ativa; 2 = desativada; 101 = encerrada; 3 = pendência de pagamento.
// Pendência de pagamento não é classificada como banimento neste relatório.
export function isBannedAdAccount(account: Pick<BanReportAccount, "account_status">) {
  return account.account_status === 2 || account.account_status === 101;
}

export function buildBmBanReport(
  bms: BanReportBm[],
  accounts: BanReportAccount[],
): BmBanReportRow[] {
  return bms
    .map((bm) => {
      const bmAccounts = accounts
        .filter((account) => account.bm_id === bm.id)
        .sort((a, b) => {
          const banOrder = Number(isBannedAdAccount(b)) - Number(isBannedAdAccount(a));
          return banOrder || a.name.localeCompare(b.name);
        });
      const bannedAccounts = bmAccounts.filter(isBannedAdAccount);
      const activeAccounts = bmAccounts.filter((account) => account.account_status === 1);
      const otherAccounts = bmAccounts.filter(
        (account) => account.account_status !== 1 && !isBannedAdAccount(account),
      );
      const bmBanned = bm.is_disabled === true;
      const accountScope: BmBanReportRow["accountScope"] = bannedAccounts.length === 0
        ? "none"
        : bannedAccounts.length === bmAccounts.length
          ? "all"
          : "partial";

      return {
        bm,
        bmBanned,
        accounts: bmAccounts,
        bannedAccounts,
        activeAccounts,
        otherAccounts,
        accountScope,
      };
    })
    .filter((row) => row.bmBanned || row.bannedAccounts.length > 0)
    .sort((a, b) => {
      const bmOrder = Number(b.bmBanned) - Number(a.bmBanned);
      return bmOrder || b.bannedAccounts.length - a.bannedAccounts.length || a.bm.name.localeCompare(b.bm.name);
    });
}

export function banReportCsvRows(rows: BmBanReportRow[]) {
  const output: (string | number | null)[][] = [[
    "Tipo de registro",
    "Nome da BM",
    "ID da BM",
    "BM banida",
    "Abrangência das contas",
    "Total de contas",
    "Contas banidas/encerradas",
    "Contas ativas",
    "Outros status",
    "Nome da conta",
    "ID da conta",
    "Código da conta",
    "Situação da conta",
    "Motivo do banimento",
    "Última sincronização",
  ]];

  const scopeLabel = (row: BmBanReportRow) => {
    if (row.accountScope === "all") return "Todas as contas banidas/encerradas";
    if (row.accountScope === "partial") return "Banimento parcial";
    return "Sem contas banidas identificadas";
  };
  const accountLabel = (account: BanReportAccount) => {
    if (account.account_status === 1) return "Ativa";
    if (account.account_status === 2) return "Banida/desativada";
    if (account.account_status === 101) return "Encerrada";
    return `Outro status (${account.account_status ?? "não informado"})`;
  };

  for (const row of rows) {
    const base = [
      row.bm.name,
      row.bm.meta_bm_id,
      row.bmBanned ? "Sim" : "Não",
      scopeLabel(row),
      row.accounts.length,
      row.bannedAccounts.length,
      row.activeAccounts.length,
      row.otherAccounts.length,
    ] as (string | number | null)[];

    if (row.bmBanned) {
      output.push([
        "BM",
        ...base,
        "",
        "",
        "",
        "",
        "",
        row.bm.last_synced_at || "",
      ]);
    }

    for (const account of row.accounts) {
      output.push([
        "Conta de anúncio",
        ...base,
        account.name,
        account.meta_account_id,
        account.account_status,
        accountLabel(account),
        isBannedAdAccount(account) ? account.disable_reason_label || "Não informado" : "",
        account.last_synced_at || row.bm.last_synced_at || "",
      ]);
    }
  }

  return output;
}
