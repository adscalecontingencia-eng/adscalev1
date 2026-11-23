// Simulated operation for presentation client logins (rental dashboard).
// Data is generated client-side and deterministic per day — nothing is written
// to meta_ad_accounts / meta_ad_insights / commissions, keeping admin data clean.
import { format, subDays } from 'date-fns';

type AccProfile = {
  id: string; meta: string;
  weight: number;            // share of the daily budget while live
  cpm: number; ctr: number; cvr: number; aov: number;
  startDaysAgo: number;      // first day with spend
  blockedDaysAgo?: number;   // last day with spend (account banned afterwards)
  current?: boolean;         // still listed on the dashboard (active or banned now)
};

type ShowcaseProfile = {
  prefix: string;
  historyDays: number;
  dailyRecent: number;       // daily spend of the last weeks (USD)
  dailyOldest: number;       // daily spend at the start of the history
  accounts: AccProfile[];
  pages: { id: string; name: string; category: string; followers_count: number }[];
};

const NORDVIK: ShowcaseProfile = {
  prefix: 'NORDVIK',
  historyDays: 112,
  dailyRecent: 9800,
  dailyOldest: 4300,
  accounts: [
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c01', meta: 'act_1184730295816402', weight: 1.35, cpm: 17.4, ctr: 0.0192, cvr: 0.034, aov: 128, startDaysAgo: 112, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c03', meta: 'act_1184730295816977', weight: 1.1, cpm: 19.8, ctr: 0.0171, cvr: 0.031, aov: 134, startDaysAgo: 105, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c04', meta: 'act_2079415538260714', weight: 1.0, cpm: 15.9, ctr: 0.0214, cvr: 0.029, aov: 112, startDaysAgo: 98, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c06', meta: 'act_2079415538261389', weight: 0.95, cpm: 21.3, ctr: 0.0158, cvr: 0.036, aov: 141, startDaysAgo: 84, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c07', meta: 'act_1530982274409156', weight: 0.9, cpm: 18.6, ctr: 0.0183, cvr: 0.027, aov: 119, startDaysAgo: 70, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c08', meta: 'act_1530982274410023', weight: 0.85, cpm: 16.7, ctr: 0.0201, cvr: 0.025, aov: 104, startDaysAgo: 63, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c09', meta: 'act_877264019935518', weight: 0.8, cpm: 22.1, ctr: 0.0149, cvr: 0.033, aov: 152, startDaysAgo: 49, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c11', meta: 'act_877264019936204', weight: 0.75, cpm: 17.9, ctr: 0.0176, cvr: 0.03, aov: 121, startDaysAgo: 35, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c12', meta: 'act_3318406627715092', weight: 0.7, cpm: 20.4, ctr: 0.0163, cvr: 0.028, aov: 126, startDaysAgo: 21, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c13', meta: 'act_3318406627716541', weight: 0.55, cpm: 18.2, ctr: 0.0188, cvr: 0.024, aov: 109, startDaysAgo: 12, current: true },
    // banned recently — still listed, counted as saved accounts
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c10', meta: 'act_1647093358820417', weight: 0.9, cpm: 23.5, ctr: 0.0152, cvr: 0.026, aov: 118, startDaysAgo: 56, blockedDaysAgo: 3, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c14', meta: 'act_1647093358821866', weight: 0.6, cpm: 24.8, ctr: 0.0141, cvr: 0.022, aov: 115, startDaysAgo: 9, blockedDaysAgo: 5, current: true },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c05', meta: 'act_2079415538261102', weight: 0.85, cpm: 22.9, ctr: 0.0155, cvr: 0.027, aov: 124, startDaysAgo: 91, blockedDaysAgo: 16, current: true },
    // banned earlier and replaced — only in the saved-accounts history
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c02', meta: 'act_1184730295816655', weight: 1.0, cpm: 21.7, ctr: 0.016, cvr: 0.028, aov: 122, startDaysAgo: 110, blockedDaysAgo: 74 },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c15', meta: 'act_990183722640318', weight: 0.8, cpm: 24.2, ctr: 0.0147, cvr: 0.025, aov: 117, startDaysAgo: 73, blockedDaysAgo: 41 },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c16', meta: 'act_990183722641977', weight: 0.7, cpm: 25.1, ctr: 0.0139, cvr: 0.024, aov: 113, startDaysAgo: 60, blockedDaysAgo: 28 },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0c17', meta: 'act_1412870093357264', weight: 0.65, cpm: 23.8, ctr: 0.0151, cvr: 0.026, aov: 120, startDaysAgo: 45, blockedDaysAgo: 19 },
  ],
  pages: [
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0f01', name: 'Nordvik Store', category: 'Loja de roupas', followers_count: 48217 },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0f02', name: 'Nordvik Oficial', category: 'Varejo', followers_count: 12873 },
    { id: 'b7c1e2a4-3f51-4d0e-9a1c-2f6e8d1a0f03', name: 'Nordvik Outlet', category: 'Site de compras e varejo', followers_count: 6402 },
  ],
};

export const SHOWCASE_CLIENTS: Record<string, ShowcaseProfile> = {
  'rafael.monteiro@nordvikcommerce.com': NORDVIK,
};

export const isShowcaseClient = (email?: string | null) => !!email && !!SHOWCASE_CLIENTS[email.trim().toLowerCase()];

/** Deterministic 0..1 noise from a string seed (stable across reloads). */
function noise(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  h += 0x6d2b79f5; let t = h;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export function buildShowcaseClientData(email: string, clientId: string, now: Date = new Date()) {
  const p = SHOWCASE_CLIENTS[email.trim().toLowerCase()];
  const nowIso = now.toISOString();
  const isLive = (a: AccProfile, d: number) => d <= a.startDaysAgo && (a.blockedDaysAgo === undefined || d >= a.blockedDaysAgo);
  // Accounts are numbered in the order they were delivered (oldest = 01).
  const numbering = new Map([...p.accounts].sort((a, b) => b.startDaysAgo - a.startDaysAgo).map((a, i) => [a.id, String(i + 1).padStart(2, '0')]));
  const accountName = (a: AccProfile) => `${p.prefix} ${numbering.get(a.id)}`;

  const insights: any[] = [];
  const spentByAccount: Record<string, number> = {};
  const dayFraction = Math.max(0.08, (now.getHours() * 60 + now.getMinutes()) / 1440);
  for (let d = 0; d <= p.historyDays; d++) {
    const date = format(subDays(now, d), 'yyyy-MM-dd');
    const ramp = d <= 18 ? 1 : Math.max(0, 1 - (d - 18) / (p.historyDays - 18));
    const level = p.dailyOldest + (p.dailyRecent - p.dailyOldest) * ramp;
    const dow = subDays(now, d).getDay();
    const dayTotal = level * (dow === 0 ? 0.93 : dow === 6 ? 0.97 : 1) * (0.92 + noise(`day|${date}`) * 0.16) * (d === 0 ? dayFraction : 1);
    const live = p.accounts.filter(a => isLive(a, d));
    const weights = live.map(a => a.weight * (0.85 + noise(`${a.id}|${date}|w`) * 0.3));
    const wSum = weights.reduce((s, w) => s + w, 0) || 1;
    live.forEach((a, i) => {
      const spend = r2(dayTotal * (weights[i] / wSum));
      if (spend <= 0) return;
      const n = (k: string) => 0.88 + noise(`${a.id}|${date}|${k}`) * 0.24;
      const cpm = a.cpm * n('cpm');
      const impressions = Math.round((spend / cpm) * 1000);
      const clicks = Math.round(impressions * a.ctr * n('ctr'));
      const purchases = Math.round(clicks * a.cvr * n('cvr'));
      const revenue = r2(purchases * a.aov * n('aov'));
      spentByAccount[a.id] = (spentByAccount[a.id] || 0) + spend;
      insights.push({
        ad_account_id: a.id, date, spend, impressions, clicks,
        cpm: impressions ? (spend / impressions) * 1000 : 0,
        cpc: clicks ? spend / clicks : 0,
        ctr: impressions ? (clicks / impressions) * 100 : 0,
        reach: Math.round(impressions * (0.55 + noise(`${a.id}|${date}|r`) * 0.1)),
        purchases, revenue,
      });
    });
  }

  const assignments = p.accounts.filter(a => a.current).map(a => {
    const banned = a.blockedDaysAgo !== undefined;
    const spent = r2(spentByAccount[a.id] || 0);
    return {
      id: `asg-${a.id}`, ad_account_id: a.id, client_id: clientId, active: true,
      effective_from: format(subDays(now, a.startDaysAgo), 'yyyy-MM-dd'), effective_to: null,
      assigned_at: subDays(now, a.startDaysAgo).toISOString(),
      ad_account: {
        id: a.id, name: accountName(a), meta_account_id: a.meta,
        account_status: banned ? 2 : 1, status: banned ? 'blocked' : 'active',
        disable_reason: banned ? 1 : 0, disable_reason_label: banned ? 'ADS_INTEGRITY_POLICY' : null,
        amount_spent: spent, balance: banned ? 0 : r2(180 + noise(`${a.id}|bal`) * 1400),
        spend_cap: 0, currency: 'USD', timezone_name: 'America/Sao_Paulo',
        score: banned ? 0 : Math.round(72 + noise(`${a.id}|score`) * 25), score_label: banned ? 'Crítico' : 'Saudável',
        archived_at: null, last_synced_at: nowIso,
      },
    };
  });

  const savedLog = p.accounts.filter(a => a.blockedDaysAgo !== undefined).map(a => ({
    id: `blk-${a.id}`, client_id: clientId, ad_account_id: a.id, event_type: 'blocked',
    detected_at: subDays(now, Math.max(0, a.blockedDaysAgo! - 1)).toISOString(),
    ad_account: { name: accountName(a), meta_account_id: a.meta },
  })).sort((x, y) => y.detected_at.localeCompare(x.detected_at));

  const pages = p.pages.map(pg => ({ ...pg, is_restricted: false, is_published: true, picture_url: null }));

  return { assignments, insights, savedLog, pages };
}
