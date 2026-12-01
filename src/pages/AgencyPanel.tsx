import { formatSumByCurrency } from '@/lib/account-money';
import { tr, trHtml } from '@/i18n';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { startOfWeek, addDays, format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { ArrowLeft, Download, Plus, Trash2, LogOut, Eye, LayoutDashboard, Users, Megaphone, Layers, Wallet, Palette, Scale, Menu, ChevronRight, Search, LifeBuoy, UserCog } from 'lucide-react';
import ThemeToggle from '@/components/ThemeToggle';
import LanguageSwitcher from '@/components/LanguageSwitcher';

import { brandVars as brandVarsRaw, applyHeadBranding, FAVICON_HINT } from '@/hooks/useAgencyBranding';
const brandVars = (hex?: string | null) => brandVarsRaw(hex) as React.CSSProperties | undefined;
import { AGENCY_TERMS_VERSION, getAgencyTerms, hashTerms, downloadAgencyTerms } from '@/lib/agency-terms';
import { isBelowFloor } from '@/lib/agency-tiers';
import { ACCOUNT_FIELDS, currentAccountStatus, DEMO_ACCOUNTS, DEMO_AGENCY_EMAIL, DEMO_LINKS } from '@/components/agency/agency-accounts';
import { AgencyAccountsTable } from '@/components/agency/AgencyAccountsTable';
import { SubClientView } from '@/components/agency/SubClientView';
import { AgencyClientsSection } from '@/components/agency/AgencyClientsSection';
import { AgencySupport } from '@/components/agency/AgencySupport';
import { AgencyPeriodOverview } from '@/components/agency/AgencyPeriodOverview';
import { AgencyUsers } from '@/components/agency/AgencyUsers';
import { BrandImageField } from '@/components/agency/BrandImageField';
import { AgencySignupTermsEditor } from '@/components/agency/AgencySignupTermsEditor';
import { AgencyDomainSetup } from '@/components/agency/AgencyDomainSetup';
import { visibleSections, normalizeWhatsapp } from '@/lib/agency-permissions';
import { getNumberLocale } from '@/i18n/format';
import { getLanguage } from '@/i18n';

const usd = (n: number) => `US$ ${Number(n || 0).toLocaleString(getNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Simulated week for the demo account (presentation only). AD SCALE share 2.5% (Tier 2).
// Spend per sub-client is the sum of its demo accounts' weekly spend.
function buildDemoSummary(subs: any[]) {
  const pcts = [4.5, 5];
  const tierNames = ['VIP', tr('agency.panel.default')];
  const adPct = 2.5;
  const rows = subs.map((s, i) => {
    const spend = DEMO_ACCOUNTS.filter(a => DEMO_LINKS[a.id] === i).reduce((t, a) => t + (a.week_spend || 0), 0);
    const pct = pcts[i % 2];
    const client_fee = (spend * pct) / 100;
    const adscale_fee = (spend * adPct) / 100;
    return { sub_client_id: s.id, name: s.name, spend, tier_name: tierNames[i % 2], client_pct: pct, client_fee, adscale_fee, agency_margin: client_fee - adscale_fee };
  });
  const total = DEMO_ACCOUNTS.reduce((t, a) => t + (a.week_spend || 0), 0);
  return {
    total_spend: total,
    adscale_due: (total * adPct) / 100,
    platform_tier: { name: 'Tier 2 · Escala', adscale_pct: adPct, min: 25000 },
    next_tier: { name: 'Tier 3 · Elite', adscale_pct: 2, min: 75000, remaining: Math.max(0, 75000 - total) },
    sub_clients: rows,
  };
}
const weekStartOf = (d: Date) => format(startOfWeek(d, { weekStartsOn: 5 }), 'yyyy-MM-dd');

const BYOD_SQL = `-- Execute no SQL editor do seu próprio projeto
create table if not exists public.sub_clients (
  id uuid primary key default gen_random_uuid(),
  name text not null, email text, phone text, notes text,
  created_at timestamptz default now()
);
create table if not exists public.sub_client_tickets (
  id uuid primary key default gen_random_uuid(),
  sub_client_id uuid references public.sub_clients(id) on delete cascade,
  message text not null, created_at timestamptz default now()
);
alter table public.sub_clients enable row level security;
alter table public.sub_client_tickets enable row level security;`;

const AgencyPanel: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [agency, setAgency] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [accepted, setAccepted] = useState<boolean | null>(null);
  const [lang, setLang] = useState<'pt' | 'en'>(() => (getLanguage() === 'pt' ? 'pt' : 'en'));
  const [agree, setAgree] = useState(false);
  const [week, setWeek] = useState(weekStartOf(new Date()));
  const [summary, setSummary] = useState<any>(null);
  const [subs, setSubs] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [links, setLinks] = useState<any[]>([]);
  const [tiers, setTiers] = useState<any[]>([]);
  const [platform, setPlatform] = useState<any[]>([]);
  const [credits, setCredits] = useState<any[]>([]);
  const [settings, setSettings] = useState<any>({});
  const [newSub, setNewSub] = useState({ name: '', email: '', phone: '' });
  const [tierScope, setTierScope] = useState<string>('default');
  const [newTier, setNewTier] = useState({ name: '', min: '0', pct: '5', subsidy: false });
  const [newCredit, setNewCredit] = useState({ sub: '', amount: '', note: '' });
  const [section, setSection] = useState('resumo');
  const [navOpen, setNavOpen] = useState(false);
  const [viewSub, setViewSub] = useState<string | null>(null);
  const [accQ, setAccQ] = useState('');
  const [accOwner, setAccOwner] = useState('all');
  const [bulkSel, setBulkSel] = useState<string[]>([]);
  const [bulkSub, setBulkSub] = useState('');
  const [isOwner, setIsOwner] = useState(true);
  const [memberPerms, setMemberPerms] = useState<string[]>([]);

  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      const { data: { user: authUser } } = await supabase.auth.getUser();
      let { data } = await supabase.from('clients').select('id, name, is_agency').eq('auth_user_id', authUser?.id ?? '').maybeSingle();
      if (!data) {
        // Colaborador da agência: entra no painel da agência com acesso só às áreas liberadas.
        const { data: m } = await (supabase.rpc as any)('get_my_agency_membership');
        const row = Array.isArray(m) ? m[0] : m;
        if (row) {
          data = { id: row.agency_client_id, name: row.agency_name, is_agency: row.is_agency } as any;
          setIsOwner(false); setMemberPerms(row.permissions || []);
          const first = visibleSections(false, row.permissions)[0];
          if (first) setSection(first);
        }
      }
      setAgency(data);
      if (data?.is_agency) {
        const { data: acc } = await supabase.from('agency_terms_acceptances').select('id').eq('agency_client_id', data.id).eq('version', AGENCY_TERMS_VERSION).maybeSingle();
        setAccepted(!!acc);
      }
      setLoading(false);
    })();
  }, [user?.id]);

  const isDemo = user?.email?.toLowerCase() === DEMO_AGENCY_EMAIL;
  const load = useCallback(async () => {
    if (!agency?.id) return;
    const id = agency.id;
    const [s, sc, as, l, t, p, c, st] = await Promise.all([
      supabase.rpc('get_agency_week_summary', { _agency: id, _week_start: week }),
      supabase.from('agency_sub_clients').select('*').eq('agency_client_id', id).order('name'),
      supabase.from('meta_ad_account_assignments').select(`ad_account_id, ad_account:meta_ad_accounts(${ACCOUNT_FIELDS})`).eq('client_id', id).eq('active', true),
      supabase.from('agency_sub_client_accounts').select('*').eq('agency_client_id', id),
      supabase.from('agency_tiers').select('*').eq('agency_client_id', id).order('min_weekly_spend'),
      supabase.from('agency_platform_tiers').select('*').order('min_weekly_spend'),
      supabase.from('agency_sub_client_credits').select('*').eq('agency_client_id', id).order('date', { ascending: false }),
      supabase.from('agency_settings').select('*').eq('agency_client_id', id).maybeSingle(),
    ]);
    const subList = sc.data || [];
    setSubs(subList);
    if (isDemo) {
      setSummary(buildDemoSummary(subList));
      setAccounts(DEMO_ACCOUNTS);
      setLinks(DEMO_ACCOUNTS.map(a => ({ ad_account_id: a.id, sub_client_id: DEMO_LINKS[a.id] == null ? null : subList[DEMO_LINKS[a.id]!]?.id })).filter(x => x.sub_client_id));
      setCredits(subList.flatMap((s: any, i: number) => [
        { id: `dc-${i}-1`, sub_client_id: s.id, amount: i === 0 ? 500 : 1500, status: 'confirmado', date: format(addDays(new Date(), -6), 'yyyy-MM-dd'), note: tr('agency.panel.demoDepositNote') },
      ]));
    } else {
      setSummary(s.data);
      setAccounts(currentAccountStatus((as.data || []).map((x: any) => x.ad_account).filter(Boolean)));
      setLinks(l.data || []); setCredits(c.data || []);
    }
    setTiers(t.data || []); setPlatform(p.data || []);
    setSettings(st.data || { agency_client_id: id, data_mode: 'adscale', primary_color: '#22c55e' });
  }, [agency?.id, week, isDemo]);

  useEffect(() => { if (accepted) load(); }, [accepted, load]);

  // Cor da agência também nas janelas que abrem por cima (renderizadas fora do painel).
  useEffect(() => {
    const vars = brandVarsRaw(settings.primary_color) || {};
    const root = document.documentElement;
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
    return () => { Object.keys(vars).forEach(k => root.style.removeProperty(k)); };
  }, [settings.primary_color]);

  // Ícone e título da aba do navegador da agência (atualiza enquanto edita).
  useEffect(() => {
    const brandName = settings.brand_name || agency?.name;
    return applyHeadBranding({ title: settings.site_title || (brandName ? tr('agency.panel.tabTitle', { brand: brandName }) : null), favicon: settings.favicon_url });
  }, [settings.site_title, settings.favicon_url, settings.brand_name, agency?.name]);

  const terms = useMemo(() => getAgencyTerms(lang), [lang]);

  const acceptTerms = async () => {
    const content_hash = await hashTerms(terms);
    const { error } = await supabase.from('agency_terms_acceptances').insert({
      agency_client_id: agency.id, version: AGENCY_TERMS_VERSION, language: lang, content_hash, user_agent: navigator.userAgent, accepted_by: (await supabase.auth.getUser()).data.user?.id,
    });
    if (error) return toast.error(tr('agency.panel.acceptError'));
    toast.success(tr('agency.panel.accepted')); setAccepted(true);
  };

  const addSub = async () => {
    if (!newSub.name.trim()) return;
    const { error } = await supabase.from('agency_sub_clients').insert({ agency_client_id: agency.id, ...newSub });
    if (error) return toast.error(error.message);
    setNewSub({ name: '', email: '', phone: '' }); load();
  };
  const delSub = async (id: string) => { if (!confirm(tr('agency.panel.confirmDelete'))) return; await supabase.from('agency_sub_clients').delete().eq('id', id); load(); };

  const assignOne = async (accountId: string, subId: string) => {
    if (isDemo) {
      setLinks(p => [...p.filter(l => l.ad_account_id !== accountId), ...(subId !== 'none' ? [{ ad_account_id: accountId, sub_client_id: subId }] : [])]);
      return true;
    }
    await supabase.from('agency_sub_client_accounts').delete().eq('ad_account_id', accountId).eq('agency_client_id', agency.id);
    if (subId !== 'none') {
      const { error } = await supabase.from('agency_sub_client_accounts').insert({ agency_client_id: agency.id, sub_client_id: subId, ad_account_id: accountId });
      if (error) { toast.error(tr('agency.panel.assignError')); return false; }
    }
    return true;
  };
  const assign = async (accountId: string, subId: string) => {
    if (await assignOne(accountId, subId)) { toast.success(tr('agency.panel.assignSaved')); if (!isDemo) load(); }
  };
  const bulkAssign = async () => {
    for (const id of bulkSel) await assignOne(id, bulkSub);
    toast.success(tr('agency.panel.bulkUpdated', { count: bulkSel.length })); setBulkSel([]); if (!isDemo) load();
  };
  const addCreditFor = async (subId: string, amount: number, note: string) => {
    if (isDemo) {
      setCredits(p => [{ id: `dc-${Date.now()}`, sub_client_id: subId, amount, status: 'confirmado', date: format(new Date(), 'yyyy-MM-dd'), note }, ...p]);
      toast.success(tr('agency.panel.creditAddedDemo')); return;
    }
    const { error } = await supabase.from('agency_sub_client_credits').insert({ agency_client_id: agency.id, sub_client_id: subId, amount, note: note || null });
    if (error) return void toast.error(tr('agency.panel.creditError'));
    toast.success(tr('agency.panel.creditAdded')); load();
  };
  const createSub = async (v: { name: string; email: string; phone: string; credit: number }) => {
    const { data, error } = await supabase.from('agency_sub_clients').insert({ agency_client_id: agency.id, name: v.name, email: v.email || null, phone: v.phone || null }).select('id').single();
    if (error) return void toast.error(tr('agency.panel.createError'));
    if (v.credit > 0 && !isDemo) await supabase.from('agency_sub_client_credits').insert({ agency_client_id: agency.id, sub_client_id: data.id, amount: v.credit, note: 'Crédito inicial' });
    toast.success(tr('agency.panel.created')); await load();
    if (v.credit > 0 && isDemo) addCreditFor(data.id, v.credit, tr('agency.panel.initialCredit'));
  };

  const platformPcts = platform.map(p => Number(p.adscale_pct));
  const tierPct = Number(newTier.pct.replace(',', '.'));
  const belowFloor = isBelowFloor(tierPct, platformPcts, newTier.subsidy);

  const addTier = async () => {
    if (!newTier.name.trim() || isNaN(tierPct)) return;
    if (belowFloor) return toast.error(tr('agency.panel.belowFloor'));
    const { error } = await supabase.from('agency_tiers').insert({
      agency_client_id: agency.id, sub_client_id: tierScope === 'default' ? null : tierScope,
      name: newTier.name, min_weekly_spend: Number(newTier.min) || 0, total_pct: tierPct, allow_subsidy: newTier.subsidy,
    });
    if (error) return toast.error(error.message);
    setNewTier({ name: '', min: '0', pct: '5', subsidy: false }); load();
  };
  const delTier = async (id: string) => { await supabase.from('agency_tiers').delete().eq('id', id); load(); };

  const addCredit = async () => {
    const amount = Number(newCredit.amount.replace(',', '.'));
    if (!newCredit.sub || !amount) return;
    const { error } = await supabase.from('agency_sub_client_credits').insert({ agency_client_id: agency.id, sub_client_id: newCredit.sub, amount, note: newCredit.note || null });
    if (error) return toast.error(error.message);
    setNewCredit({ sub: '', amount: '', note: '' }); load();
  };

  const saveSettings = async () => {
    settings.support_whatsapp = settings.support_whatsapp ? normalizeWhatsapp(settings.support_whatsapp) ?? settings.support_whatsapp : null;
    if (settings.support_whatsapp && !normalizeWhatsapp(settings.support_whatsapp)) return toast.error(tr('agency.panel.waInvalid'));
    const { error } = await supabase.from('agency_settings').upsert({ ...settings, agency_client_id: agency.id, updated_at: new Date().toISOString() });
    if (error) return toast.error(error.message);
    toast.success(tr('agency.panel.saved'));
  };

  const testByod = async () => {
    if (!settings.byod_url || !settings.byod_anon_key) return toast.error(tr('agency.panel.byodFill'));
    try {
      const r = await fetch(`${settings.byod_url.replace(/\/$/, '')}/rest/v1/sub_clients?select=id&limit=1`, { headers: { apikey: settings.byod_anon_key, Authorization: `Bearer ${settings.byod_anon_key}` } });
      if (r.ok || r.status === 401 || r.status === 403) { toast.success(tr('agency.panel.byodOk')); setSettings({ ...settings, byod_initialized_at: new Date().toISOString() }); }
      else if (r.status === 404) toast.error(tr('agency.panel.byodNoTables'));
      else toast.error(tr('agency.panel.byodFail', { status: r.status }));
    } catch { toast.error(tr('agency.panel.byodUnreachable')); }
  };

  if (loading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">{tr('agency.panel.loading')}</div>;
  if (!agency?.is_agency) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-muted-foreground">{tr('agency.panel.notAgency')}</p>
      <Button variant="outline" onClick={() => navigate('/client-dashboard')}>{tr('agency.panel.backToPanel')}</Button>
    </div>
  );

  if (!accepted && !isOwner) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-6 text-center">
      <p className="text-muted-foreground">{tr('agency.panel.ownerMustAccept')}</p>
      <Button variant="outline" onClick={async () => { await logout(); navigate('/login'); }}>{tr('agency.panel.logout')}</Button>
    </div>
  );

  if (!accepted) return (
    <div className="min-h-screen bg-background p-4 lg:p-8">
      <Card className="max-w-3xl mx-auto">
        <CardHeader><CardTitle>{tr('agency.panel.termsTitle')}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button size="sm" variant={lang === 'pt' ? 'default' : 'outline'} onClick={() => setLang('pt')}>Português</Button>
            <Button size="sm" variant={lang === 'en' ? 'default' : 'outline'} onClick={() => setLang('en')}>English</Button>
            <Button size="sm" variant="ghost" className="ml-auto gap-2" onClick={() => downloadAgencyTerms(lang)}><Download size={14} />{tr('agency.panel.download')}</Button>
          </div>
          <pre className="whitespace-pre-wrap text-xs leading-relaxed max-h-[55vh] overflow-y-auto rounded-md border border-border bg-secondary/40 p-4 font-sans">{terms}</pre>
          <label className="flex items-start gap-2 text-sm">
            <Checkbox checked={agree} onCheckedChange={v => setAgree(!!v)} />
            <span>{tr('agency.panel.agreeTerms', { version: AGENCY_TERMS_VERSION })}</span>
          </label>
          <Button disabled={!agree} onClick={acceptTerms} className="w-full">{tr('agency.panel.acceptContinue')}</Button>
        </CardContent>
      </Card>
    </div>
  );

  const pt = summary?.platform_tier; const nt = summary?.next_tier;
  const progress = nt ? Math.min(100, ((summary.total_spend - (pt?.min || 0)) / (nt.min - (pt?.min || 0))) * 100) : 100;
  const linkOf = (accId: string) => links.find(l => l.ad_account_id === accId)?.sub_client_id ?? 'none';
  const accountsOf = (subId: string) => accounts.filter(a => linkOf(a.id) === subId);
  const creditBalance = (subId: string) => {
    const paid = credits.filter(c => c.sub_client_id === subId && c.status === 'confirmado').reduce((a, c) => a + Number(c.amount), 0);
    const row = summary?.sub_clients?.find((r: any) => r.sub_client_id === subId);
    return { paid, weekUse: row ? Number(row.client_fee) : 0 }; // caução é abatida só da comissão
  };
  const brand = settings.brand_name || agency.name;
  const filteredAccounts = accounts.filter(a => {
    const q = accQ.trim().toLowerCase();
    if (q && !`${a.name || ''} ${a.account_id || ''} ${a.id}`.toLowerCase().includes(q)) return false;
    return accOwner === 'all' || linkOf(a.id) === accOwner;
  });

  const brandStyle = brandVars(settings.primary_color);
  const Logo = () => settings.logo_url
    ? <img src={settings.logo_url} alt={brand} className="h-8 max-w-[180px] object-contain" onError={e => ((e.currentTarget.style.display = 'none'))} />
    : <span translate="no" className="notranslate font-display text-lg font-bold text-primary truncate">{brand}</span>;

  if (viewSub) {
    const sub = subs.find(s => s.id === viewSub);
    if (sub) return <div style={brandStyle}><SubClientView brand={brand} logoUrl={settings.logo_url} sub={sub}
      row={summary?.sub_clients?.find((r: any) => r.sub_client_id === sub.id)}
      accounts={accountsOf(sub.id)} credits={credits.filter(c => c.sub_client_id === sub.id)}
      onBack={() => setViewSub(null)} /></div>;
  }

  const GROUPS = [
    { id: 'geral', label: null, items: [{ v: 'resumo', label: 'Dashboard', icon: LayoutDashboard }] },
    { id: 'aluguel', label: tr('agency.panel.nav.rental'), items: [
      { v: 'clientes', label: tr('agency.panel.nav.clients'), icon: Users },
      { v: 'contas', label: tr('agency.panel.nav.accounts'), icon: Megaphone },
      { v: 'tiers', label: tr('agency.panel.nav.tiers'), icon: Layers },
      { v: 'creditos', label: tr('agency.panel.nav.credits'), icon: Wallet },
      { v: 'suporte', label: tr('agency.panel.nav.support'), icon: LifeBuoy },
    ] },
    { id: 'sistema', label: tr('agency.panel.nav.system'), items: [
      { v: 'marca', label: tr('agency.panel.nav.brand'), icon: Palette },
      { v: 'usuarios', label: tr('agency.panel.nav.users'), icon: UserCog },
      { v: 'juridico', label: tr('agency.panel.nav.legal'), icon: Scale },
    ] },
  ];
  const allowed = new Set(visibleSections(isOwner, memberPerms));
  GROUPS.forEach(g => { g.items = g.items.filter(i => allowed.has(i.v)); });
  const NAV = GROUPS.flatMap(g => g.items);

  return (
    <div className="flex min-h-screen bg-background" style={brandStyle}>
      {navOpen && <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-40 lg:hidden" onClick={() => setNavOpen(false)} />}
      <aside className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-card/60 backdrop-blur-xl border-r border-border/60 flex flex-col transition-transform duration-300 ${navOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="px-5 py-5 border-b border-border/60">
          <Logo />
          <p className="text-[9px] uppercase tracking-[0.42em] text-muted-foreground/70 mt-2 ml-0.5">Agency · Panel</p>
        </div>
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {!NAV.length && <p className="px-3 py-4 text-xs text-muted-foreground">{tr('agency.panel.noAreas')}</p>}
          {GROUPS.filter(g => g.items.length).map(g => (
            <div key={g.id} className="space-y-0.5">
              {g.label && <div className="w-full flex items-center gap-2 px-3 py-1.5 mt-2 mb-0.5 text-[10px] uppercase tracking-[0.18em] font-semibold text-muted-foreground/70">{g.label}</div>}
              {g.items.map(n => {
                const active = section === n.v;
                return (
                  <button key={n.v} onClick={() => { setSection(n.v); if (window.innerWidth < 1024) setNavOpen(false); }}
                    className={`group relative w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all ${active ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'}`}>
                    {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 bg-primary rounded-full shadow-[0_0_8px_hsl(var(--primary))]" />}
                    <n.icon size={16} className={active ? '' : 'opacity-70 group-hover:opacity-100'} />
                    <span className="font-medium">{n.label}</span>
                    {active && <ChevronRight size={13} className="ml-auto" />}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="p-3 border-t border-border/60">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-secondary/40 mb-2">
            <div className="w-7 h-7 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center text-primary text-xs font-bold">{user?.email?.[0]?.toUpperCase() || '·'}</div>
            <div className="text-[11px] text-muted-foreground truncate flex-1">{user?.email}</div>
          </div>
          {isOwner && <button onClick={() => navigate('/client-dashboard')} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-secondary/60 transition-all"><ArrowLeft size={16} /><span translate="no" className="notranslate">{tr('agency.panel.myAdscale')}</span></button>}
          <button onClick={async () => { await logout(); navigate('/login'); }} className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"><LogOut size={16} /><span>{tr('agency.panel.logout')}</span></button>
        </div>
      </aside>
      <main className="flex-1 min-w-0 min-h-screen">
      <header className="sticky top-0 z-30 h-14 border-b border-border/60 bg-background/70 backdrop-blur-xl flex items-center px-4 lg:px-6 gap-4">
        <button className="lg:hidden text-muted-foreground hover:text-foreground" onClick={() => setNavOpen(true)} aria-label={tr('agency.panel.openMenu')}><Menu size={22} /></button>
        <h1 className="font-display text-sm font-semibold text-foreground tracking-wide">{NAV.find(n => n.v === section)?.label}</h1>
        <div className="ml-auto flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-[10px] uppercase tracking-[0.25em] text-muted-foreground/60">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shadow-[0_0_8px_hsl(var(--primary))]" />Live
          </div>
          <LanguageSwitcher />
          <ThemeToggle />
        </div>
      </header>
      <div className="p-4 lg:p-6">
        <Tabs value={allowed.has(section) ? section : "__none"} onValueChange={setSection} className="space-y-5">

          <TabsContent value="resumo" className="space-y-4">
            <AgencyPeriodOverview accounts={accounts} subs={subs} linkOf={linkOf} summary={summary} isDemo={isDemo} />
            <h3 className="text-lg font-semibold pt-4 border-t border-border/60">{tr('agency.panel.weeklyClosing')}</h3>
            <div className="flex items-center gap-2 text-sm">
              <Button size="sm" variant="outline" onClick={() => setWeek(format(addDays(new Date(week + 'T12:00:00'), -7), 'yyyy-MM-dd'))}>‹</Button>
              <span>{tr('agency.panel.weekRange', { from: format(new Date(week + 'T12:00:00'), 'dd/MM'), to: format(addDays(new Date(week + 'T12:00:00'), 6), 'dd/MM') })}</span>
              <Button size="sm" variant="outline" onClick={() => setWeek(format(addDays(new Date(week + 'T12:00:00'), 7), 'yyyy-MM-dd'))}>›</Button>
            </div>
            {isDemo && <div className="rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-xs text-primary">{tr('agency.panel.demoSummary')}</div>}
            <div className="grid sm:grid-cols-3 gap-4">
              <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">{tr('agency.panel.totalSpend')}</p><p className="text-2xl font-bold">{usd(summary?.total_spend)}</p></CardContent></Card>
              <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">{tr('agency.panel.yourLevel')}</p><p className="text-2xl font-bold">{pt?.name ?? '—'}</p><p className="text-xs text-primary">{tr('agency.panel.adscaleRate', { pct: pt?.adscale_pct ?? 0 })}</p></CardContent></Card>
              <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">{tr('agency.panel.dueToAdscale')}</p><p className="text-2xl font-bold text-primary">{usd(summary?.adscale_due)}</p><p className="text-xs text-muted-foreground">{tr('agency.panel.paidNextFriday')}</p></CardContent></Card>
            </div>
            {nt && <Card><CardContent className="pt-6 space-y-2"><p className="text-sm" dangerouslySetInnerHTML={{ __html: trHtml('agency.panel.remainingTier', { amount: usd(nt.remaining), pct: nt.adscale_pct, name: nt.name }) }} /><Progress value={progress} /></CardContent></Card>}
            <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.byClient')}</CardTitle></CardHeader><CardContent className="overflow-x-auto">
              <table className="w-full text-sm"><thead className="text-xs text-muted-foreground text-left"><tr><th className="py-2">{tr('agency.panel.th.client')}</th><th>{tr('agency.panel.th.spend')}</th><th>Tier</th><th>{tr('agency.panel.th.rate')}</th><th>{tr('agency.panel.th.charged')}</th><th>AD SCALE</th><th>{tr('agency.panel.th.margin')}</th></tr></thead>
                <tbody>{(summary?.sub_clients || []).map((r: any) => (
                  <tr key={r.sub_client_id} className="border-t border-border/50"><td className="py-2">{r.name}</td><td>{usd(r.spend)}</td><td>{r.tier_name ?? tr('agency.panel.default')}</td><td>{r.client_pct}%</td><td>{usd(r.client_fee)}</td><td>{usd(r.adscale_fee)}</td><td className={r.agency_margin < 0 ? 'text-destructive' : 'text-primary'}>{usd(r.agency_margin)}</td></tr>
                ))}{!summary?.sub_clients?.length && <tr><td colSpan={7} className="py-4 text-muted-foreground">{tr('agency.panel.emptySummary')}</td></tr>}</tbody></table>
              <p className="text-xs text-muted-foreground mt-3">{tr('agency.panel.dueNote')}</p>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="clientes">
            <AgencyClientsSection subs={subs} summary={summary} credits={credits} accountsOf={accountsOf} creditBalance={creditBalance}
              onView={id => { const cid = subs.find(s => s.id === id)?.client_id; if (cid) navigate(`/agencia/cliente/${cid}`); else setViewSub(id); }} onDelete={delSub} onCreate={createSub} onAddCredit={addCreditFor}
              agencyId={agency.id} tiers={tiers} platformPcts={platformPcts} onTiersChanged={load} />
          </TabsContent>

          <TabsContent value="suporte">
            <AgencySupport agencyId={agency.id} subs={subs} isDemo={isDemo} />
          </TabsContent>

          <TabsContent value="contas" className="space-y-4">
            {isDemo && <div className="rounded-md border border-primary/40 bg-primary/10 px-4 py-2 text-xs text-primary">{tr('agency.panel.demoAccounts')}</div>}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">{tr('agency.panel.kAccounts')}</p><p className="text-2xl font-bold">{accounts.length}</p></CardContent></Card>
              <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">{tr('agency.panel.kActive')}</p><p className="text-2xl font-bold text-primary">{accounts.filter(a => a.account_status === 1).length}</p></CardContent></Card>
              <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">{tr('agency.panel.kBanned')}</p><p className="text-2xl font-bold text-destructive">{accounts.filter(a => a.account_status !== 1).length}</p></CardContent></Card>
              <Card><CardContent className="pt-5"><p className="text-xs text-muted-foreground">{tr('agency.panel.kBalance')}</p><p className="text-2xl font-bold">{formatSumByCurrency(accounts.map(a => ({ value: a.balance, currency: a.currency })))}</p></CardContent></Card>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[240px]">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9 h-11" placeholder={tr('agency.panel.searchAccounts')} value={accQ} onChange={e => setAccQ(e.target.value)} />
              </div>
              <Select value={accOwner} onValueChange={setAccOwner}>
                <SelectTrigger className="w-56 h-11"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="all">{tr('agency.panel.allClients')}</SelectItem><SelectItem value="none">{tr('agency.panel.noClientAssigned')}</SelectItem>{subs.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
              </Select>
              <span className="text-xs text-muted-foreground">{tr('agency.panel.ofTotal', { n: filteredAccounts.length, total: accounts.length })}</span>
            </div>
            <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.assignments')}</CardTitle></CardHeader><CardContent className="space-y-3">
              <p className="text-xs text-muted-foreground">{tr('agency.panel.assignHint')}</p>
              <div className="flex flex-wrap gap-2">
                <Select value={bulkSub} onValueChange={setBulkSub}>
                  <SelectTrigger className="w-56"><SelectValue placeholder={tr('agency.panel.th.client')} /></SelectTrigger>
                  <SelectContent><SelectItem value="none">{tr('agency.panel.removeAssignment')}</SelectItem>{subs.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                </Select>
                <Button disabled={!bulkSub || !bulkSel.length} onClick={bulkAssign}>{tr('agency.panel.assignN', { n: bulkSel.length || '' })}</Button>
                {!!bulkSel.length && <Button variant="ghost" onClick={() => setBulkSel([])}>{tr('agency.panel.clearSelection')}</Button>}
              </div>
            </CardContent></Card>
            <AgencyAccountsTable accounts={filteredAccounts}
              ownerOf={id => subs.find(s => s.id === linkOf(id))?.name ?? null}
              renderAction={a => (
                <div className="flex items-center gap-2">
                  <Checkbox checked={bulkSel.includes(a.id)} onCheckedChange={v => setBulkSel(p => v ? [...p, a.id] : p.filter(x => x !== a.id))} aria-label={tr('agency.panel.selectAccount')} />
                  <Select value={linkOf(a.id)} onValueChange={v => assign(a.id, v)}>
                    <SelectTrigger className="w-48 h-8"><SelectValue /></SelectTrigger>
                    <SelectContent><SelectItem value="none">{tr('agency.panel.noClient')}</SelectItem>{subs.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>)} />
          </TabsContent>

          <TabsContent value="tiers" className="space-y-4">
            <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.platformCost')}</CardTitle></CardHeader><CardContent className="grid sm:grid-cols-4 gap-2 text-sm">
              {platform.map(p => <div key={p.id} className="rounded-md border border-border p-3"><p className="font-medium">{p.name}</p><p className="text-xs text-muted-foreground">{tr('agency.panel.fromAmount', { amount: usd(p.min_weekly_spend) })}</p><p className="text-primary">{p.adscale_pct}%</p></div>)}
            </CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.createTier')}</CardTitle></CardHeader><CardContent className="space-y-3">
              <div className="grid sm:grid-cols-5 gap-2">
                <Select value={tierScope} onValueChange={setTierScope}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="default">{tr('agency.panel.defaultAll')}</SelectItem>{subs.map(s => <SelectItem key={s.id} value={s.id}>{tr('agency.panel.onlyClient', { name: s.name })}</SelectItem>)}</SelectContent></Select>
                <Input placeholder={tr('agency.panel.tierName')} value={newTier.name} onChange={e => setNewTier({ ...newTier, name: e.target.value })} />
                <Input placeholder={tr('agency.panel.weeklyGoal')} type="number" value={newTier.min} onChange={e => setNewTier({ ...newTier, min: e.target.value })} />
                <Input placeholder={tr('agency.panel.ratePct')} value={newTier.pct} onChange={e => setNewTier({ ...newTier, pct: e.target.value })} />
                <Button onClick={addTier} className="gap-2"><Plus size={14} />{tr('agency.panel.create')}</Button>
              </div>
              {isBelowFloor(tierPct, platformPcts, false) && <label className="flex items-center gap-2 text-xs text-destructive"><Checkbox checked={newTier.subsidy} onCheckedChange={v => setNewTier({ ...newTier, subsidy: !!v })} />{tr('agency.panel.subsidyConfirm')}</label>}
              <p className="text-xs text-muted-foreground">{tr('agency.panel.tierHint')}</p>
            </CardContent></Card>
            <Card><CardContent className="pt-6 space-y-2 text-sm">
              {tiers.map(t => <div key={t.id} className="flex items-center gap-3 border-b border-border/40 pb-2">
                <span className="w-40 text-xs text-muted-foreground">{t.sub_client_id ? subs.find(s => s.id === t.sub_client_id)?.name : tr('agency.panel.default')}</span>
                <span className="flex-1">{t.name}</span><span>≥ {usd(t.min_weekly_spend)}</span><span className="w-16 text-primary">{t.total_pct}%</span>
                <Button size="icon" variant="ghost" onClick={() => delTier(t.id)}><Trash2 size={14} /></Button></div>)}
              {!tiers.length && <p className="text-muted-foreground">{tr('agency.panel.noTiers')}</p>}
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="creditos" className="space-y-4">
            <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.registerCredit')}</CardTitle></CardHeader><CardContent className="grid sm:grid-cols-4 gap-2">
              <Select value={newCredit.sub} onValueChange={v => setNewCredit({ ...newCredit, sub: v })}><SelectTrigger><SelectValue placeholder={tr('agency.panel.th.client')} /></SelectTrigger><SelectContent>{subs.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent></Select>
              <Input placeholder={tr('agency.panel.amountUsd')} value={newCredit.amount} onChange={e => setNewCredit({ ...newCredit, amount: e.target.value })} />
              <Input placeholder={tr('agency.panel.note')} value={newCredit.note} onChange={e => setNewCredit({ ...newCredit, note: e.target.value })} />
              <Button onClick={addCredit}>{tr('agency.panel.register')}</Button>
            </CardContent></Card>
            {(() => {
              const rows = subs.map(s => {
                const r = summary?.sub_clients?.find((x: any) => x.sub_client_id === s.id);
                const fee = Number(r?.client_fee || 0), ad = Number(r?.adscale_fee || 0);
                const caucao = creditBalance(s.id).paid;
                const fromCaucao = Math.min(caucao, fee);
                return { s, fee, ad, caucao, fromCaucao, toCharge: fee - fromCaucao, margin: fee - ad };
              });
              const sumAd = rows.reduce((t, r) => t + r.ad, 0);
              const due = Number(summary?.adscale_due || 0);
              const unassigned = Math.max(0, due - sumAd);
              const coveredByCaucao = rows.reduce((t, r) => t + Math.min(r.fromCaucao, r.ad), 0);
              return <>
                <div className="grid sm:grid-cols-3 gap-4">
                  <Card className="border-primary/40"><CardContent className="pt-6"><p className="text-xs text-muted-foreground">{tr('agency.panel.totalDue')}</p><p className="text-2xl font-bold text-primary">{usd(due)}</p><p className="text-xs text-muted-foreground">{tr('agency.panel.paidNextFriday')}</p></CardContent></Card>
                  <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">{tr('agency.panel.coveredByDeposit')}</p><p className="text-2xl font-bold text-warning">{usd(coveredByCaucao)}</p><p className="text-xs text-muted-foreground">{tr('agency.panel.coveredHint')}</p></CardContent></Card>
                  <Card><CardContent className="pt-6"><p className="text-xs text-muted-foreground">{tr('agency.panel.unassignedAccounts')}</p><p className="text-2xl font-bold">{usd(unassigned)}</p><p className="text-xs text-muted-foreground">{tr('agency.panel.unassignedHint')}</p></CardContent></Card>
                </div>
                <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.shareByClient')}</CardTitle></CardHeader><CardContent className="overflow-x-auto">
                  <table className="w-full text-sm"><thead className="text-xs text-muted-foreground text-left"><tr><th className="py-2">{tr('agency.panel.th.client')}</th><th>{tr('agency.panel.th.deposit')}</th><th>{tr('agency.panel.th.commission')}</th><th>{tr('agency.panel.th.fromDeposit')}</th><th>{tr('agency.panel.th.toCharge')}</th><th>{tr('agency.panel.th.adscaleShare')}</th><th>{tr('agency.panel.th.margin')}</th></tr></thead>
                    <tbody>{rows.map(r => <tr key={r.s.id} className="border-t border-border/50">
                      <td className="py-2">{r.s.name}</td><td>{usd(r.caucao)}</td><td>{usd(r.fee)}</td><td className="text-warning">{usd(r.fromCaucao)}</td><td>{usd(r.toCharge)}</td><td className="text-primary font-semibold">{usd(r.ad)}</td><td>{usd(r.margin)}</td>
                    </tr>)}{!rows.length && <tr><td colSpan={7} className="py-4 text-muted-foreground">{tr('agency.panel.noClients')}</td></tr>}</tbody></table>
                  <p className="text-xs text-muted-foreground mt-3">{tr('agency.panel.depositNote')}</p>
                </CardContent></Card>
              </>;
            })()}
          </TabsContent>

          <TabsContent value="marca" className="space-y-4">
            <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.visualIdentity')}</CardTitle></CardHeader><CardContent className="grid sm:grid-cols-2 gap-3">
              <div><Label>{tr('agency.panel.brandName')}</Label><Input value={settings.brand_name || ''} onChange={e => setSettings({ ...settings, brand_name: e.target.value })} /></div>
              <BrandImageField label="Logo" mode="fit" size={480} value={settings.logo_url} onChange={v => setSettings({ ...settings, logo_url: v })}
                placeholder={tr('agency.panel.logoPh')} hint={tr('agency.panel.logoHint')} />
              <BrandImageField label={tr('agency.panel.faviconLabel')} mode="square" size={128} value={settings.favicon_url} onChange={v => setSettings({ ...settings, favicon_url: v })}
                placeholder={tr('agency.panel.faviconPh')} hint={<>{tr('agency.panel.faviconHint')} {tr('agency.panel.faviconExtra')}</>} />

              <div><Label>{tr('agency.panel.tabTitleLabel')}</Label><Input maxLength={60} placeholder={tr('agency.panel.tabTitle', { brand })} value={settings.site_title || ''} onChange={e => setSettings({ ...settings, site_title: e.target.value.slice(0, 60) || null })} /><p className="text-[11px] text-muted-foreground mt-1">{tr('agency.panel.tabTitleHint')}</p></div>
              <div className="sm:col-span-2">
                <Label className="block">{tr('agency.panel.tabPreview')}</Label>
                <div className="mt-1 inline-flex items-center gap-2 rounded-t-lg border border-b-0 border-border bg-secondary/60 px-3 py-2 min-w-[240px] max-w-[320px]">
                  {settings.favicon_url ? <img src={settings.favicon_url} alt="" className="w-4 h-4 object-contain" onError={e => ((e.currentTarget.style.visibility = 'hidden'))} /> : <span className="w-4 h-4 rounded-sm bg-primary/40" />}
                  <span className="text-xs text-foreground truncate">{settings.site_title || tr('agency.panel.tabTitle', { brand })}</span>
                  <span className="ml-auto text-muted-foreground text-xs">✕</span>
                </div>
              </div>
              <div><Label>{tr('agency.panel.mainColor')}</Label><Input type="color" value={settings.primary_color || '#22c55e'} onChange={e => setSettings({ ...settings, primary_color: e.target.value })} /></div>
              <div><Label>{tr('agency.panel.waLabel')}</Label><Input placeholder="55 11 91234-5678" value={settings.support_whatsapp || ''} onChange={e => setSettings({ ...settings, support_whatsapp: e.target.value })} /><p className="text-[11px] text-muted-foreground mt-1">{tr('agency.panel.waHint')}</p></div>
              <div><Label>{tr('agency.panel.slugLabel')}</Label><Input placeholder={tr('agency.panel.slugPh')} value={settings.slug || ''} onChange={e => setSettings({ ...settings, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40) || null })} /></div>
              <div className="sm:col-span-2 rounded-lg border border-border/60 bg-secondary/30 p-3 text-xs space-y-1">
                <p className="font-medium">{tr('agency.panel.accessLinks')}</p>
                {settings.custom_domain && settings.domain_status === 'ativo' && <p>{tr('agency.panel.loginLabel')} <span className="font-mono text-primary">https://{settings.custom_domain}/login</span> · {tr('agency.panel.signupLabel')} <span className="font-mono text-primary">https://{settings.custom_domain}/cadastro</span></p>}
                {settings.slug && <><p>{tr('agency.panel.loginNoDomain')} <span className="font-mono text-primary">{window.location.origin}/login?agencia={settings.slug}</span></p><p>{tr('agency.panel.signupNoDomain')} <span className="font-mono text-primary">{window.location.origin}/cadastro?agencia={settings.slug}</span></p></>}
                {!settings.slug && <p className="text-muted-foreground">{tr('agency.panel.defineSlug')}</p>}
              </div>
            </CardContent></Card>
            <AgencyDomainSetup settings={settings} setSettings={setSettings} agencyId={agency.id} onSaved={load} />
            <Card><CardHeader><CardTitle className="text-base">{tr('agency.panel.dbPrivacy')}</CardTitle></CardHeader><CardContent className="space-y-3">
              <Select value={settings.data_mode || 'adscale'} onValueChange={v => setSettings({ ...settings, data_mode: v })}>
                <SelectTrigger className="w-72"><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="adscale">{tr('agency.panel.dbDefault')}</SelectItem><SelectItem value="byod">{tr('agency.panel.dbOwn')}</SelectItem></SelectContent>
              </Select>
              {settings.data_mode === 'byod' && <>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div><Label>{tr('agency.panel.projectUrl')}</Label><Input placeholder="https://xxxx.supabase.co" value={settings.byod_url || ''} onChange={e => setSettings({ ...settings, byod_url: e.target.value })} /></div>
                  <div><Label>{tr('agency.panel.anonKey')}</Label><Input value={settings.byod_anon_key || ''} onChange={e => setSettings({ ...settings, byod_anon_key: e.target.value })} /></div>
                </div>
                <p className="text-xs text-muted-foreground">{tr('agency.panel.byodSteps')}</p>
                <pre className="text-[11px] bg-secondary/40 border border-border rounded-md p-3 overflow-x-auto">{BYOD_SQL}</pre>
                <div className="flex gap-2"><Button variant="outline" onClick={() => { navigator.clipboard.writeText(BYOD_SQL); toast.success(tr('agency.panel.scriptCopied')); }}>{tr('agency.panel.copyScript')}</Button><Button variant="outline" onClick={testByod}>{tr('agency.panel.testConnection')}</Button></div>
              </>}
            </CardContent></Card>
            <p className="text-xs text-muted-foreground">{tr('agency.panel.livePreview')}</p>
            <Button onClick={saveSettings}>{tr('agency.panel.save')}</Button>
          </TabsContent>

          {isOwner && <TabsContent value="usuarios">
            <AgencyUsers agencyId={agency.id} isDemo={isDemo} />
          </TabsContent>}

          <TabsContent value="juridico" className="space-y-4">
            <AgencySignupTermsEditor agencyId={agency.id} settings={settings} setSettings={setSettings} brandName={settings.brand_name || agency?.name || ''} />
            <Card><CardContent className="pt-6 space-y-3 text-sm">
              <p>{tr('agency.panel.termsAccepted', { version: AGENCY_TERMS_VERSION })}</p>
              <div className="flex gap-2"><Button variant="outline" className="gap-2" onClick={() => downloadAgencyTerms('pt')}><Download size={14} />Português</Button><Button variant="outline" className="gap-2" onClick={() => downloadAgencyTerms('en')}><Download size={14} />English</Button></div>
            </CardContent></Card>
          </TabsContent>
        </Tabs>
        </div>
      </main>
    </div>
  );
};

export default AgencyPanel;
