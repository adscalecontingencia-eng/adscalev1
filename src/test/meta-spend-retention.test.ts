import postgres from "postgres";
import { expect, it } from "vitest";

// Exercise the deployed cleanup in isolated temporary tables, never real data.
it.skipIf(!process.env.PGHOST)("preserves every spend row when a missing account is archived or cleaned up", async () => {
  const db = postgres({ max: 1, connect_timeout: 10 });
  try {
    await db.begin(async (sql) => {
      await sql.unsafe(`
        CREATE TEMP TABLE meta_ad_accounts (
          id uuid, meta_account_id text, archived_at timestamptz,
          archived_reason text, last_synced_at timestamptz, created_at timestamptz
        ) ON COMMIT DROP;
        CREATE TEMP TABLE meta_ad_insights (ad_account_id uuid, spend numeric) ON COMMIT DROP;
        CREATE TEMP TABLE manual_adjustments (ad_account_ids text[]) ON COMMIT DROP;
      `);
      for (const table of ["meta_ad_account_assignments", "meta_ads", "meta_blocked_accounts_log", "agency_sub_client_accounts", "meta_critical_events"]) {
        await sql.unsafe(`CREATE TEMP TABLE ${table} (ad_account_id uuid) ON COMMIT DROP`);
      }
      const [row] = await sql<{ definition: string }[]>`
        SELECT pg_get_functiondef('public.meta_cleanup_missing_accounts(integer,integer)'::regprocedure) AS definition
      `;
      if (!row) throw new Error("Missing deployed cleanup function");
      await sql.unsafe(row.definition.replace(/\bpublic\b/g, "pg_temp"));
      await sql.unsafe(`
        INSERT INTO pg_temp.meta_ad_accounts VALUES
          ('00000000-0000-0000-0000-000000000001', 'history', now() - interval '60 days', 'auto_missing', now() - interval '90 days', now() - interval '100 days'),
          ('00000000-0000-0000-0000-000000000002', 'missing', NULL, NULL, now() - interval '10 days', now() - interval '100 days'),
          ('00000000-0000-0000-0000-000000000003', 'empty', now() - interval '60 days', 'auto_missing', now() - interval '90 days', now() - interval '100 days');
        INSERT INTO pg_temp.meta_ad_insights VALUES
          ('00000000-0000-0000-0000-000000000001', 123.45),
          ('00000000-0000-0000-0000-000000000001', 67.89),
          ('00000000-0000-0000-0000-000000000002', 50.00);
      `);
      const before = await sql`SELECT * FROM pg_temp.meta_ad_insights ORDER BY ad_account_id, spend`;
      const [result] = await sql`SELECT pg_temp.meta_cleanup_missing_accounts(3, 30) AS counts`;
      expect(result?.counts).toEqual({ arquivadas: 1, apagadas: 1 });
      expect(await sql`SELECT * FROM pg_temp.meta_ad_insights ORDER BY ad_account_id, spend`).toEqual(before);
      const accounts = await sql`SELECT meta_account_id, archived_at IS NOT NULL AS archived FROM pg_temp.meta_ad_accounts ORDER BY meta_account_id`;
      expect(accounts.map((account) => ({ ...account }))).toEqual([
        { meta_account_id: "history", archived: true },
        { meta_account_id: "missing", archived: true },
      ]);
    });
  } finally {
    await db.end();
  }
}, 30_000);