import postgres from 'postgres';
import { afterAll, describe, expect, it } from 'vitest';

const db = process.env.PGHOST ? postgres({ max: 1, connect_timeout: 10 }) : null;
afterAll(async () => { await db?.end(); });

async function asUser(userId: string, check: (sql: postgres.TransactionSql) => Promise<void>) {
  if (!db) throw new Error('Database connection required');
  await db.begin(async sql => {
    await sql`SELECT set_config('request.jwt.claims', ${JSON.stringify({ sub: userId, role: 'authenticated' })}, true)`;
    await sql`SELECT set_config('request.jwt.claim.sub', ${userId}, true)`;
    await sql.unsafe('SET LOCAL ROLE authenticated');
    await check(sql);
  });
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
      const [count] = await sql`SELECT count(*)::integer AS total FROM public.clients`;
      expect(count?.total).toBe(0);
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
      const rows = await sql`SELECT * FROM public.get_staff_client_directory() LIMIT 1`;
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
      const [count] = await sql`SELECT count(*)::integer AS total FROM public.clients`;
      expect(count?.total).toBe(all?.total);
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
      expect(await sql`SELECT * FROM public.get_staff_dashboard_clients()`).toHaveLength(0);
    });
  });
});