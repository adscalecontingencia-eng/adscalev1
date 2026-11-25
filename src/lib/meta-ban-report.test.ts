import { describe, expect, it } from "vitest";
import { banReportCsvRows, buildBmBanReport, isBannedAdAccount } from "./meta-ban-report";

const account = (id: string, bmId: string, status: number) => ({
  id,
  meta_account_id: `act_${id}`,
  name: `Conta ${id}`,
  bm_id: bmId,
  account_status: status,
  status: status === 1 ? "active" : "blocked",
  disable_reason_label: status === 1 ? null : "ADS_INTEGRITY_POLICY",
});

const bm = (id: string, disabled = false) => ({
  id,
  meta_bm_id: `bm_${id}`,
  name: `BM ${id}`,
  is_disabled: disabled,
});

describe("relatório de banimentos Meta", () => {
  it("classifica somente status 2 e 101 como banida ou encerrada", () => {
    expect(isBannedAdAccount(account("1", "a", 1))).toBe(false);
    expect(isBannedAdAccount(account("2", "a", 2))).toBe(true);
    expect(isBannedAdAccount(account("3", "a", 101))).toBe(true);
    expect(isBannedAdAccount(account("4", "a", 3))).toBe(false);
  });

  it("separa BM banida, todas as contas banidas e banimento parcial", () => {
    const rows = buildBmBanReport(
      [bm("bm-banida", true), bm("total"), bm("parcial"), bm("saudavel")],
      [
        account("1", "total", 2),
        account("2", "total", 101),
        account("3", "parcial", 1),
        account("4", "parcial", 2),
        account("5", "saudavel", 1),
      ],
    );

    expect(rows).toHaveLength(3);
    expect(rows.find((row) => row.bm.id === "bm-banida")?.bmBanned).toBe(true);
    expect(rows.find((row) => row.bm.id === "total")?.accountScope).toBe("all");
    expect(rows.find((row) => row.bm.id === "parcial")?.accountScope).toBe("partial");
    expect(rows.some((row) => row.bm.id === "saudavel")).toBe(false);
  });

  it("identifica banimento total também quando a BM tem apenas uma conta", () => {
    const [row] = buildBmBanReport([bm("unica")], [account("1", "unica", 2)]);
    expect(row.accountScope).toBe("all");
    expect(row.bannedAccounts).toHaveLength(1);
  });

  it("exporta as contas ativas junto com as banidas para apoiar a limpeza", () => {
    const rows = buildBmBanReport(
      [bm("parcial")],
      [account("1", "parcial", 1), account("2", "parcial", 2), account("3", "parcial", 3)],
    );
    const csv = banReportCsvRows(rows);
    expect(csv).toHaveLength(4); // cabeçalho + três contas
    expect(csv[1][9]).toBe("Conta 2");
    expect(csv[2][12]).toBe("Ativa");
    expect(csv[3][12]).toBe("Outro status (3)");
  });
});
