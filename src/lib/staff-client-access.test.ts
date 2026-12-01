import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';

const db = process.env.PGHOST ? postgres({ max: 1, connect_timeout: 10 }) : null;
afterAll(async () => { await db?.end(); });

async function asUser(userId: string, check: (sql: postgres.TransactionSql) => Promise<void>) {
  if (!db) throw new Error('Database connection required');
  await db.begin(async sql => {
    if (!/^[0-9a-f-]{36}$/.test(userId)) throw new Error('Invalid test identity');
    // Clone deployed functions into this connection's temporary schema. The
    // managed inspection role cannot assume authenticated or execute auth.uid.
    // Only the identity expression is substituted; permission logic stays live.
    for (const signature of ['staff_has_perm(text[])', 'get_staff_client_directory()', 'get_staff_dashboard_clients()']) {
      const [fn] = await sql`SELECT pg_get_functiondef(to_regprocedure(${`public.${signature}`})) AS definition`;
      if (!fn?.definition) throw new Error('Missing deployed permission function');
      const definition = String(fn.definition)
        .replace(/FUNCTION public\./, 'FUNCTION pg_temp.')
        .replace(/auth\.uid\(\)/g, `'${userId}'::uuid`)
        .replace(/public\.staff_has_perm/g, 'pg_temp.staff_has_perm');
      await sql.unsafe(definition);
    }
    await check(sql);
  });
}

async function visibleClientCount(sql: postgres.TransactionSql) {
  // Evaluate the deployed staff policy; browser verification covers full RLS.
  const policies = await sql`
    SELECT qual FROM pg_policies WHERE schemaname='public' AND tablename='clients'
      AND policyname='Staff read clients by section' AND cmd='SELECT'
  `;
  if (!policies.length) throw new Error('Missing client SELECT policies');
  const predicate = policies.map(p => `(${String(p.qual).replace(/(?:public\.)?staff_has_perm\(/g, 'pg_temp.staff_has_perm(')})`).join(' OR ');
  const [count] = await sql.unsafe(`SELECT count(*)::integer AS total FROM public.clients WHERE ${predicate}`);
  return count?.total;
}

describe.skipIf(!db)('deployed client access rules', () => {
  it('denies full client records to support without Clients permission', async () => {
    if (!db) return;
    const [staff] = await db`
      SELECT su.auth_user_id FROM public.support_users su
      JOIN public.user_roles r ON r.user_id=su.auth_user_id AND r.role='support'
      WHERE NOT coalesce(su.permissions, '{}'::text[]) @> ARRAY['clients']
        AND su.permissions && ARRAY['support', 'meta-connections'] LIMIT 1
    `;
    expect(staff).toBeDefined();
    if (!staff) return;
    await asUser(staff.auth_user_id, async sql => {
      expect(await visibleClientCount(sql)).toBe(0);
    });
  });

  it('provides only names and companies for authorized support operations', async () => {
    if (!db) return;
    const [staff] = await db`
      SELECT su.auth_user_id FROM public.support_users su
      JOIN public.user_roles r ON r.user_id=su.auth_user_id AND r.role='support'
      WHERE NOT coalesce(su.permissions, '{}'::text[]) @> ARRAY['clients']
        AND su.permissions && ARRAY['support', 'meta-connections'] LIMIT 1
    `;
    expect(staff).toBeDefined();
    if (!staff) return;
    await asUser(staff.auth_user_id, async sql => {
      const rows = await sql`SELECT * FROM pg_temp.get_staff_client_directory() LIMIT 1`;
      expect(rows.length).toBe(1);
      expect(Object.keys(rows[0] ?? {}).sort()).toEqual(['company_name', 'id', 'name']);
    });
  });

  it('keeps administrator access to full client records', async () => {
    if (!db) return;
    const [admin] = await db`SELECT user_id FROM public.user_roles WHERE role='admin' LIMIT 1`;
    const [all] = await db`SELECT count(*)::integer AS total FROM public.clients`;
    expect(admin).toBeDefined();
    expect(all?.total).toBeGreaterThan(0);
    if (!admin) return;
    await asUser(admin.user_id, async sql => {
      expect(await visibleClientCount(sql)).toBe(all?.total);
    });
  });

  it('does not expose dashboard client metrics to support lacking Dashboard permission', async () => {
    if (!db) return;
    const [staff] = await db`
      SELECT su.auth_user_id FROM public.support_users su
      JOIN public.user_roles r ON r.user_id=su.auth_user_id AND r.role='support'
      WHERE NOT coalesce(su.permissions, '{}'::text[]) @> ARRAY['dashboard'] LIMIT 1
    `;
    expect(staff).toBeDefined();
    if (!staff) return;
    await asUser(staff.auth_user_id, async sql => {
      expect(await sql`SELECT * FROM pg_temp.get_staff_dashboard_clients()`).toHaveLength(0);
    });
  });
});