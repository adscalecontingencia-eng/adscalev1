import { describe, it, expect } from 'vitest';
import { startOfWeek, addDays, format } from 'date-fns';
import { buildShowcaseClientData, isShowcaseClient } from './showcase-client';

const EMAIL = 'rafael.monteiro@nordvikcommerce.com';
const now = new Date(2026, 10, 23, 16, 30); // segunda-feira
const data = buildShowcaseClientData(EMAIL, 'client-1', now);

const weekSpend = (start: Date) => {
  const from = format(start, 'yyyy-MM-dd');
  const to = format(addDays(start, 6), 'yyyy-MM-dd');
  return data.insights.filter(i => i.date >= from && i.date <= to).reduce((s, i) => s + i.spend, 0);
};

describe('conta de apresentação Nordvik', () => {
  it('é reconhecida pelo e-mail de login', () => {
    expect(isShowcaseClient(EMAIL.toUpperCase())).toBe(true);
    expect(isShowcaseClient('outro@cliente.com')).toBe(false);
  });

  it('a última semana fechada (sexta a quinta) tem gasto acima de US$ 30 mil', () => {
    const current = startOfWeek(now, { weekStartsOn: 5 });
    expect(weekSpend(addDays(current, -7))).toBeGreaterThan(30000);
  });

  it('a semana atual até segunda à tarde já passa de US$ 30 mil', () => {
    expect(weekSpend(startOfWeek(now, { weekStartsOn: 5 }))).toBeGreaterThan(30000);
  });

  it('mostra contas ativas e contas economizadas (banidas)', () => {
    const active = data.assignments.filter(a => a.ad_account.status === 'active').length;
    const banned = data.assignments.filter(a => a.ad_account.status === 'blocked').length;
    expect(active).toBe(10);
    expect(banned).toBe(3);
    expect(data.savedLog.length).toBe(7);
  });

  it('tem cliques, vendas e ROAS positivo na semana', () => {
    const rows = data.insights.filter(i => i.date >= format(addDays(startOfWeek(now, { weekStartsOn: 5 }), -7), 'yyyy-MM-dd'));
    const t = rows.reduce((s, i) => ({ spend: s.spend + i.spend, clicks: s.clicks + i.clicks, purchases: s.purchases + i.purchases, revenue: s.revenue + i.revenue }), { spend: 0, clicks: 0, purchases: 0, revenue: 0 });
    expect(t.clicks).toBeGreaterThan(0);
    expect(t.purchases).toBeGreaterThan(0);
    expect(t.revenue / t.spend).toBeGreaterThan(2);
  });
});
