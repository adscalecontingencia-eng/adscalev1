import React, { useState, useEffect, useMemo, useRef } from 'react';
import { tr } from '@/i18n';
import { motion, AnimatePresence } from 'framer-motion';
import { PageHero } from '@/components/ui-kit';
import { Plus, Search, Edit2, Trash2, X, DollarSign, CheckCircle, ChevronDown, ChevronUp, CalendarIcon, Receipt, Pencil, CalendarClock, Eye, UserPlus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { format, startOfWeek, endOfWeek, isWithinInterval, startOfMonth, endOfMonth, startOfDay, endOfDay, subDays, addDays, nextFriday, isFriday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { parseDateLocal, formatDateBR } from '@/lib/date-utils';
import { supabase } from '@/integrations/supabase/client';
import { functionErrorText } from '@/lib/function-error';
import { toast } from 'sonner';
import { useCommissionTiers, getTierPctFromTiers, tiersForClient, CommissionTier, tierOrderProblem } from '@/lib/commission-tiers';
import { displayStatuses } from '@/lib/meta-account-stats';
import { fetchAllRows } from '@/lib/fetch-all';
import { useAuth } from '@/contexts/AuthContext';
import { logAudit } from '@/lib/audit';
import ClientKPIBar from '@/components/clients/ClientKPIBar';
import PendingApprovalsPanel from '@/components/clients/PendingApprovalsPanel';
import ClientFiltersBar, { TypeFilter, StatusFilter, SortKey } from '@/components/clients/ClientFiltersBar';
import TiersDialog from '@/components/clients/TiersDialog';
import ClientCard, { ClientStatus } from '@/components/clients/ClientCard';
import ClientHistoryDrawer from '@/components/clients/ClientHistoryDrawer';
import { splitOverdueVsCurrent, computeBillingAudit, WeeklyRow, BillingAudit, getLastClosedBillingWeekRange } from '@/lib/billing-status';
import WeekComparisonCard from '@/components/clients/WeekComparisonCard';
import { computeAggregateWeekCompare } from '@/lib/week-compare';

interface Client {
  id: string;
  number: string;
  name: string;
  companyName: string;
  email: string;
  password: string;
  observations: string;
  clientType: 'aluguel' | 'venda';
  paymentType: 'fixed' | 'percentage' | 'both';
  fixedValue?: number;
  percentageValue?: number;
  planCredit?: number;
  planCreditStartDate?: string | null;
  adAccounts: number;
  usedAccounts: number;
  blockedAccounts: number;
  whatsappPhone?: string;
  whatsappGroupLink?: string;
  partnerId?: string | null;
  customTiers?: CommissionTier[] | null;
}

// Metas semanais de desconto agora vêm da tabela `commission_tiers` (admin-editável).

interface Commission {
  id: string;
  clientId: string;
  date: string;
  amount: number;
  adSpend: number;
  type: 'daily' | 'paid' | 'weekly_billing';
  note?: string;
  billingWeekStart?: string;
  billingWeekEnd?: string;
  isWeeklyBilling?: boolean;
  percentualAplicado?: number;
  valorPago?: number;
  valorPendente?: number;
  status?: string;
}

const Clients: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const [clients, setClients] = useState<Client[]>([]);
  const [partners, setPartners] = useState<{ id: string; name: string; email: string }[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [showCommissionForm, setShowCommissionForm] = useState<string | null>(null);
  const [showPaidForm, setShowPaidForm] = useState<string | null>(null);
  const paymentValidationInFlight = useRef(false);
  const [validatingPaymentClientId, setValidatingPaymentClientId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [editing, setEditing] = useState<Client | null>(null);
  const [expandedClient, setExpandedClient] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Client>>({ clientType: 'aluguel', paymentType: 'percentage', adAccounts: 0, usedAccounts: 0, blockedAccounts: 0 });
  const [adSpendAmount, setAdSpendAmount] = useState('');
  const [commissionNote, setCommissionNote] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [commissionDate, setCommissionDate] = useState<Date>(new Date());
  const [paidDate, setPaidDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [periodFilter, setPeriodFilter] = useState<'today' | 'yesterday' | 'week' | 'month' | 'custom'>('week');
  const [customStart, setCustomStart] = useState<Date | undefined>(undefined);
  const [customEnd, setCustomEnd] = useState<Date | undefined>(undefined);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<SortKey>('saldo_desc');
  const [tiersOpen, setTiersOpen] = useState(false);
  const [historyClientId, setHistoryClientId] = useState<string | null>(null);
  const [syncingAds, setSyncingAds] = useState(false);
  const [lastAdsSyncAt, setLastAdsSyncAt] = useState<Date | null>(null);


  // Tiers admin-editable
  const { tiers: commissionTiers, reload: reloadTiers } = useCommissionTiers();
  const [tierDraft, setTierDraft] = useState<CommissionTier[] | null>(null);
  const [savingTiers, setSavingTiers] = useState(false);
  const getClientTierPercentage = (client: Client, weekSpend: number) =>
    getTierPctFromTiers(weekSpend, client.percentageValue || 0, tiersForClient(client.customTiers, commissionTiers, client.percentageValue || 0));

  const tiersToShow = tierDraft ?? commissionTiers;

  const updateTierDraft = (idx: number, field: 'min_spend' | 'pct', value: number) => {
    const base = tierDraft ?? commissionTiers.map(t => ({ ...t }));
    const next = base.map((t, i) => i === idx ? { ...t, [field]: value } : t);
    setTierDraft(next);
  };
  const addTier = () => {
    const base = tierDraft ?? commissionTiers.map(t => ({ ...t }));
    setTierDraft([...base, { min_spend: 0, pct: 0 }]);
  };
  const removeTier = (idx: number) => {
    const base = tierDraft ?? commissionTiers.map(t => ({ ...t }));
    setTierDraft(base.filter((_, i) => i !== idx));
  };
  const saveTiers = async () => {
    if (!tierDraft) return;
    const tierProblem = tierOrderProblem(tierDraft);
    if (tierProblem) { toast.error(tierProblem); return; }
    setSavingTiers(true);
    try {
      // Replace all: delete then insert
      const { error: delErr } = await supabase.from('commission_tiers').delete().not('id', 'is', null);
      if (delErr) throw delErr;
      const clean = tierDraft
        .filter(t => Number.isFinite(t.min_spend) && Number.isFinite(t.pct))
        .map(t => ({ min_spend: Number(t.min_spend), pct: Number(t.pct) }));
      if (clean.length > 0) {
        const { error: insErr } = await supabase.from('commission_tiers').insert(clean);
        if (insErr) throw insErr;
      }
      toast.success(tr('admin.clients.goalsUpdated'));
      setTierDraft(null);
      await reloadTiers();
    } catch (e: any) {
      toast.error(tr('admin.clients.goalsSaveFail') + ' ' + (e?.message || ''));
    } finally {
      setSavingTiers(false);
    }
  };

  // Edit commission state
  const [editingCommission, setEditingCommission] = useState<Commission | null>(null);
  const [editCommAmount, setEditCommAmount] = useState('');
  const [editCommAdSpend, setEditCommAdSpend] = useState('');
  const [editCommNote, setEditCommNote] = useState('');
  const [editCommDate, setEditCommDate] = useState<Date>(new Date());

  const fetchClients = async () => {
    const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
    if (error) { toast.error(tr('admin.clients.loadError')); return; }
    setClients((data || []).map(c => ({
      id: c.id, number: c.number || '', name: c.name, companyName: c.company_name || '',
      email: c.email, password: '', observations: c.observations || '',
      clientType: ((c as any).client_type as 'aluguel' | 'venda') || 'aluguel',
      paymentType: (c.payment_type as 'fixed' | 'percentage' | 'both') || 'fixed',
      fixedValue: Number(c.fixed_value) || 0, percentageValue: Number(c.percentage_value) || 0,
      planCredit: Number((c as any).plan_credit) || 0,
      planCreditStartDate: (c as any).plan_credit_start_date || null,
      adAccounts: c.ad_accounts || 0, usedAccounts: c.used_accounts || 0, blockedAccounts: c.blocked_accounts || 0,
      whatsappPhone: (c as any).whatsapp_phone || '', whatsappGroupLink: (c as any).whatsapp_group_link || '',
      partnerId: (c as any).partner_id || null,
      customTiers: Array.isArray((c as any).custom_tiers) ? (c as any).custom_tiers as CommissionTier[] : null,
    })));
    setLoading(false);
  };

  const fetchCommissions = async () => {
    const { data, error } = await fetchAllRows<any>((from, to) =>
      supabase.from('commissions').select('*').order('date', { ascending: false }).order('id').range(from, to));
    if (error) return;
    setCommissions((data || []).map(c => ({
      id: c.id, clientId: c.client_id, date: c.date, amount: Number(c.amount),
      adSpend: Number(c.ad_spend) || 0,
      type: c.type as 'daily' | 'paid' | 'weekly_billing', note: c.note || undefined,
      billingWeekStart: c.billing_week_start || undefined,
      billingWeekEnd: c.billing_week_end || undefined,
      isWeeklyBilling: c.is_weekly_billing || false,
      percentualAplicado: Number((c as any).percentual_aplicado) || 0,
      valorPago: Number((c as any).valor_pago) || 0,
      valorPendente: Number((c as any).valor_pendente) || 0,
      status: (c as any).status || 'pendente',
    })));
  };

  // Insights + assignments (para calcular Saldo Acumulado igual ao dashboard do cliente)
  const [insightsByClient, setInsightsByClient] = useState<Record<string, { date: string; spend: number }[]>>({});
  const [accountsByClient, setAccountsByClient] = useState<Record<string, {
    id: string;
    meta_account_id: string;
    name: string;
    status: string;
    account_status: number | null;
    spendByDay: { date: string; spend: number }[];
  }[]>>({});
  const fmtISO = (d: Date) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const fetchInsightsByClient = async () => {
    // A API limita cada resposta em 1000 linhas. Contas Meta já passam disso, e
    // sem paginar as contas do fim da lista sumiam do gasto semanal (e do saldo).
    // Ordem estável (id) evita linhas puladas/repetidas entre páginas.
    const [assignRes, accRes, insRes] = await Promise.all([
      fetchAllRows<any>((from, to) => supabase
        .from('meta_ad_account_assignments')
        .select('ad_account_id, client_id, active, effective_from, effective_to, assigned_at')
        .order('id').range(from, to)),
      fetchAllRows<any>((from, to) => supabase
        .from('meta_ad_accounts')
        .select('id, meta_account_id, name, status, account_status, last_synced_at, last_sync_error_code, archived_at')
        .order('id').range(from, to)),
      fetchAllRows<any>((from, to) => supabase
        .from('meta_ad_insights')
        .select('ad_account_id, date, spend')
        .order('date', { ascending: true }).order('id')
        .range(from, to), 1000, 200),
    ]);
    if (assignRes.error || accRes.error || insRes.error) return;
    const allInsights: any[] = insRes.data;
    type AssignmentWindow = { client_id: string; active: boolean; from: string | null; to: string | null; assigned_at: string | null };
    const assignmentsByAccount = new Map<string, AssignmentWindow[]>();
    (assignRes.data || []).forEach((a: any) => {
      const list = assignmentsByAccount.get(a.ad_account_id) || [];
      list.push({
        client_id: a.client_id,
        active: !!a.active,
        from: a.effective_from || null,
        to: a.effective_to || null,
        assigned_at: a.assigned_at || null,
      });
      assignmentsByAccount.set(a.ad_account_id, list);
    });
    const pickAssignmentForDate = (adAccountId: string, dateISO: string) => {
      const candidates = (assignmentsByAccount.get(adAccountId) || [])
        .filter(a => (!a.from || dateISO >= a.from) && (!a.to || dateISO <= a.to))
        .sort((a, b) => {
          if (a.active !== b.active) return a.active ? -1 : 1;
          const fromCmp = String(b.from || '').localeCompare(String(a.from || ''));
          if (fromCmp !== 0) return fromCmp;
          return String(b.assigned_at || '').localeCompare(String(a.assigned_at || ''));
        });
      return candidates[0] || null;
    };
    const accMeta = new Map<string, any>();
    (accRes.data || []).forEach((a: any) => accMeta.set(a.id, a));
    // Status gravado só vale enquanto a Meta ainda devolve a conta; "active" antigo
    // de conta arquivada/sem acesso não pode aparecer como ativa na estrutura.
    const shownStatus = displayStatuses(accRes.data || []);

    const byClient: Record<string, { date: string; spend: number }[]> = {};
    const perAccByClient: Record<string, Record<string, { date: string; spend: number }[]>> = {};
    allInsights.forEach((i: any) => {
      const d: string = typeof i.date === 'string' ? i.date.slice(0, 10) : '';
      const win = pickAssignmentForDate(i.ad_account_id, d);
      if (!win) return;
      const cid = win.client_id;
      if (!byClient[cid]) byClient[cid] = [];
      byClient[cid].push({ date: i.date, spend: Number(i.spend || 0) });
      if (!perAccByClient[cid]) perAccByClient[cid] = {};
      if (!perAccByClient[cid][i.ad_account_id]) perAccByClient[cid][i.ad_account_id] = [];
      perAccByClient[cid][i.ad_account_id].push({ date: i.date, spend: Number(i.spend || 0) });
    });

    // Listar contas ativas e contas históricas com gasto; o valor vem direto
    // dos insights Meta dentro da vigência escolhida para cada dia.
    const accsByClient: Record<string, any[]> = {};
    const listed = new Set<string>();
    (assignRes.data || []).forEach((a: any) => {
      if (!a.active && !perAccByClient[a.client_id]?.[a.ad_account_id]?.length) return;
      const meta = accMeta.get(a.ad_account_id);
      if (!meta) return;
      const key = `${a.client_id}|${a.ad_account_id}`;
      if (listed.has(key)) return;
      listed.add(key);
      if (!accsByClient[a.client_id]) accsByClient[a.client_id] = [];
      accsByClient[a.client_id].push({
        id: meta.id,
        meta_account_id: meta.meta_account_id,
        name: meta.name || meta.meta_account_id,
        status: shownStatus.get(meta.id) || 'unknown',
        account_status: meta.account_status ?? null,
        spendByDay: (perAccByClient[a.client_id]?.[a.ad_account_id] || []),
      });
    });

    setInsightsByClient(byClient);
    setAccountsByClient(accsByClient);
    return allInsights;
  };

  // Garante que a última semana fechada + a semana corrente estejam sincronizadas
  // antes de calcular cards/estrutura. Sem isso, a visão "7 dias corridos" do
  // Dashboard Clientes fica zerada até alguém apertar sync manualmente.
  const didInsightsAutoSync = useRef(false);
  const ensureRecentInsights = async () => {
    if (didInsightsAutoSync.current) return;
    didInsightsAutoSync.current = true;
    const closedWeek = getLastClosedBillingWeekRange(new Date());
    const since = fmtISO(closedWeek.start);
    const until = fmtISO(new Date());
    try {
      await supabase.functions.invoke('meta-sync', {
        body: { action: 'sync_insights', since, until },
      });
      await fetchInsightsByClient();
    } catch (e) {
      console.warn('[Clients] auto-sync de insights falhou:', e);
    }
  };

  // Sincronização manual disparada pelo admin no header do Dashboard de Clientes.
  // Cobre a última semana fechada + a semana corrente para garantir que gastos
  // recém-detectados apareçam nos cards antes de fechar a cobrança de sexta.
  const handleManualAdsSync = async () => {
    if (syncingAds) return;
    setSyncingAds(true);
    const toastId = toast.loading(tr('admin.clients.syncing'));
    try {
      const today = new Date();
      const closed = getLastClosedBillingWeekRange(today);
      const since = fmtISO(closed.start);
      const until = fmtISO(endOfDay(today));
      const { data, error } = await supabase.functions.invoke('meta-sync', {
        body: { action: 'sync_insights', since, until },
      });
      if (error) throw error;
      if ((data as any)?.erro) throw new Error((data as any).erro);
      const rows = (data as any)?.linhas_upsertadas ?? 0;
      const errs = (data as any)?.erros || [];
      await fetchInsightsByClient();
      await fetchCommissions();
      setLastAdsSyncAt(new Date());
      if (errs.length > 0) {
        toast.warning(tr('admin.clients.syncWarn', { rows, errs: errs.length }), { id: toastId });
      } else {
        toast.success(tr('admin.clients.syncOk', { rows }), { id: toastId });
      }
    } catch (e: any) {
      toast.error(tr('admin.clients.syncFail', { msg: e?.message || e }), { id: toastId });
    } finally {
      setSyncingAds(false);
    }
  };


  const fetchPartners = async () => {
    const { data } = await supabase.from('partners').select('id, name, email').order('name');
    setPartners((data as any) || []);
  };

  useEffect(() => {
    fetchClients();
    fetchCommissions();
    fetchPartners();
    (async () => {
      await fetchInsightsByClient();
      await ensureRecentInsights();
    })();
  }, []);


  const calculateCommission = (client: Client, adSpend: number, weeklyAccumSpend?: number): number => {
    // Venda → valor fixo
    if (client.clientType === 'venda') {
      return client.fixedValue || 0;
    }
    // Aluguel → percentual com tier de desconto baseado no gasto semanal acumulado
    const totalWeek = (weeklyAccumSpend ?? 0) + adSpend;
    const rate = getClientTierPercentage(client, totalWeek);
    return adSpend * (rate / 100);
  };

  // Soma de Ad Spend já lançado na semana corrente p/ um cliente (exclui weekly_billing)
  // CRÍTICO: usa weekStartsOn=5 (sexta) — convenção do projeto. Mudar isso quebra
  // o alinhamento com o Dashboard do Cliente e gera inconsistência de valores.
  const getWeeklyAccumSpend = (clientId: string, refDate: Date): number => {
    const ws = startOfWeek(refDate, { weekStartsOn: 5 });
    const we = endOfWeek(refDate, { weekStartsOn: 5 });
    return commissions
      .filter(c => c.clientId === clientId && c.type === 'daily' &&
        isWithinInterval(parseDateLocal(c.date), { start: ws, end: we }))
      .reduce((s, c) => s + (c.adSpend || 0), 0);
  };

  const handleSave = async () => {
    const clientType: 'aluguel' | 'venda' = form.clientType === 'venda' ? 'venda' : 'aluguel';

    if (clientType === 'venda') {
      if (!form.name || !form.number) {
        toast.error(tr('admin.clients.reqSale'));
        return;
      }
    } else {
      if (!form.name || !form.email || !form.number) {
        toast.error(tr('admin.clients.reqRental'));
        return;
      }
    }
    setSaving(true);

    // Para clientes de venda geramos um e-mail sintético (não usado para login)
    const sanitizedNumber = (form.number || '').replace(/\D/g, '') || Date.now().toString();
    const effectiveEmail = clientType === 'venda'
      ? (form.email || `venda-${sanitizedNumber}-${Date.now()}@adscale.local`)
      : form.email!;

    const paymentType: 'fixed' | 'percentage' = clientType === 'venda' ? 'fixed' : 'percentage';
    const fixedValue = clientType === 'venda' ? (form.fixedValue || 0) : 0;
    const percentageValue = clientType === 'aluguel' ? (form.percentageValue || 0) : 0;
    const planCredit = clientType === 'aluguel' ? (form.planCredit || 0) : 0;

    // Delta de crédito p/ lançar como receita (faturamento)
    if (clientType === 'aluguel' && Array.isArray(form.customTiers) && form.customTiers.length > 0) {
      const tierProblem = tierOrderProblem(form.customTiers, percentageValue);
      if (tierProblem) { toast.error(tr('admin.clients.customGoals', { problem: tierProblem })); setSaving(false); return; }
    }

    const previousCredit = editing ? (editing.planCredit || 0) : 0;
    const creditDelta = clientType === 'aluguel' ? Math.max(0, planCredit - previousCredit) : 0;

    let savedClientId: string | null = editing ? editing.id : null;

    if (editing) {
      const payload: any = {
        number: form.number || '', name: form.name || '', company_name: form.companyName || '',
        email: effectiveEmail, observations: form.observations || '',
        client_type: clientType,
        payment_type: paymentType, fixed_value: fixedValue, percentage_value: percentageValue,
        ad_accounts: form.adAccounts || 0, used_accounts: form.usedAccounts || 0, blocked_accounts: form.blockedAccounts || 0,
        plan_credit: planCredit,
        whatsapp_phone: form.whatsappPhone || null, whatsapp_group_link: form.whatsappGroupLink || null,
        partner_id: form.partnerId || null,
        custom_tiers: clientType === 'aluguel' && Array.isArray(form.customTiers) && form.customTiers.length > 0
          ? form.customTiers
              .filter(t => Number.isFinite(Number(t?.min_spend)) && Number.isFinite(Number(t?.pct)))
              .map(t => ({ min_spend: Number(t.min_spend), pct: Number(t.pct) }))
          : null,
      };
      // Atualiza login (senha / e-mail) no Auth quando alterados
      const newPwd = (form.password || '').trim();
      const emailChanged = clientType === 'aluguel' && (effectiveEmail || '').toLowerCase() !== (editing.email || '').toLowerCase();
      if (newPwd || emailChanged) {
        if (newPwd && newPwd.length < 6) { toast.error(tr('admin.clients.pw6')); setSaving(false); return; }
        const res = await supabase.functions.invoke('manage-users', {
          body: {
            action: 'reset_login', client_id: editing.id,
            ...(emailChanged ? { new_email: effectiveEmail } : {}),
            ...(newPwd ? { new_password: newPwd } : {}),
          },
        });
        if (res.error || (res.data as any)?.error) {
          toast.error(await functionErrorText(res, tr, tr('admin.clients.loginUpdateError')));
          setSaving(false); return;
        }
        logAudit({ action: 'client_login_reset', entity: 'client', entity_id: editing.id, after: { email_changed: emailChanged, password_changed: !!newPwd } as any });
      }
      const { error } = await supabase.from('clients').update(payload).eq('id', editing.id);
      if (error) { toast.error(tr('admin.clients.updateError')); setSaving(false); return; }
      toast.success(newPwd ? tr('admin.clients.updatedPw') : tr('admin.clients.updated'));
    } else if (clientType === 'venda') {
      // Cliente de venda: cadastro simples, sem usuário de auth/login
      const { error } = await supabase.from('clients').insert({
        number: form.number || '', name: form.name || '',
        company_name: form.companyName || '',
        email: effectiveEmail,
        observations: form.observations || '',
        client_type: 'venda',
        payment_type: 'fixed', fixed_value: fixedValue, percentage_value: 0,
        ad_accounts: 0, used_accounts: 0, blocked_accounts: 0,
        whatsapp_phone: form.whatsappPhone || null,
        whatsapp_group_link: form.whatsappGroupLink || null,
        partner_id: form.partnerId || null,
      } as any);
      if (error) { toast.error(tr('admin.clients.createErrorMsg') + ' ' + error.message); setSaving(false); return; }
      toast.success(tr('admin.clients.saleCreated'));
    } else {
      const password = (form.password || '').trim();
      if (password.length < 8) {
        toast.error(tr('admin.clients.pw8'));
        setSaving(false);
        return;
      }
      const res = await supabase.functions.invoke('manage-users', {
        body: {
          action: 'create_user', email: form.email, password, name: form.name, role: 'client',
          client_data: {
            number: form.number, companyName: form.companyName, observations: form.observations,
            clientType, paymentType, fixedValue, percentageValue, planCredit,
            adAccounts: form.adAccounts || 0,
            usedAccounts: form.usedAccounts || 0, blockedAccounts: form.blockedAccounts || 0,
            whatsappPhone: form.whatsappPhone || null, whatsappGroupLink: form.whatsappGroupLink || null,
          },
        },
      });
      if (res.error || res.data?.error) {
        toast.error(await functionErrorText(res, tr, tr('admin.clients.createError')));
        setSaving(false); return;
      }
      toast.success(tr('admin.clients.created'));
      savedClientId = (res.data as any)?.client_id || null;
      // fallback: busca pelo email criado
      if (!savedClientId) {
        const { data: cs } = await supabase.from('clients').select('id').eq('email', effectiveEmail).limit(1);
        savedClientId = cs?.[0]?.id || null;
      }
    }

    // Vincular ao parceiro indicado (separado para garantir que funciona via edge function de criação)
    if (savedClientId && form.partnerId !== undefined) {
      await supabase.from('clients').update({ partner_id: form.partnerId || null } as any).eq('id', savedClientId);
    }


    // Crédito adicionado: primeiro liquida comissões pendentes (FIFO),
    // o restante vira saldo de crédito disponível e é lançado como receita.
    if (creditDelta > 0 && savedClientId) {
      let remaining = creditDelta;
      let liquidated = 0;

      const { data: pendingComms } = await supabase
        .from('commissions')
        .select('*')
        .eq('client_id', savedClientId)
        .in('status', ['pendente', 'parcial'])
        .order('date', { ascending: true });

      for (const comm of (pendingComms || [])) {
        if (remaining <= 0) break;
        const pendente = Number(comm.valor_pendente ?? (Number(comm.amount) - Number(comm.valor_pago || 0)));
        if (pendente <= 0) continue;
        const pay = Math.min(remaining, pendente);
        const newPago = Number(comm.valor_pago || 0) + pay;
        const newPend = Math.max(0, Number(comm.amount) - newPago);
        const newStatus = newPend <= 0 ? 'pago' : 'parcial';
        await supabase.from('commissions').update({
          valor_pago: newPago,
          valor_pendente: newPend,
          status: newStatus,
        } as any).eq('id', comm.id);
        remaining -= pay;
        liquidated += pay;
      }

      // Ajusta plan_credit: subtrai a parte que foi usada para liquidar comissões.
      // Define plan_credit_start_date = HOJE (1ª vez) para que o crédito só seja
      // aplicado a partir desta data — nunca retroativo a semanas já cobradas.
      const today = format(new Date(), 'yyyy-MM-dd');
      const finalCredit = Math.max(0, planCredit - liquidated);
      const update: any = { plan_credit: finalCredit };
      if (previousCredit <= 0) update.plan_credit_start_date = today;
      await supabase.from('clients').update(update).eq('id', savedClientId);

      // Lança como receita apenas a parte que sobrou como crédito real disponível.
      const receitaCredito = creditDelta - liquidated;
      if (receitaCredito > 0) {
        await supabase.from('transactions').insert({
          date: format(new Date(), 'yyyy-MM-dd'),
          type: 'receita',
          category: 'Crédito do Plano',
          client_id: savedClientId,
          amount: receitaCredito,
          description: `Crédito do plano ${editing ? 'adicionado' : 'inicial'} - ${form.name}`,
        } as any);
      }

      if (liquidated > 0) {
        toast.success(`${tr('admin.clients.creditToast', { credit: fmt(creditDelta), liq: fmt(liquidated) })}${receitaCredito > 0 ? ` ${tr('admin.clients.creditBalance', { amount: fmt(receitaCredito) })}` : ''}`);
      }
    }

    setSaving(false);
    resetForm();
    fetchClients();
  };

  const resetForm = () => {
    setForm({ clientType: 'aluguel', paymentType: 'percentage', adAccounts: 0, usedAccounts: 0, blockedAccounts: 0 });
    setEditing(null);
    setShowForm(false);
  };

  const handleEdit = (c: Client) => { setForm(c); setEditing(c); setShowForm(true); };

  const handleDelete = async (id: string) => {
    const c = clients.find(x => x.id === id);
    if (!confirm(tr('admin.clients.confirmDelete', { name: c?.name }))) return;
    const res = await supabase.functions.invoke('manage-users', { body: { action: 'delete_client', client_id: id } });
    if (res.error || (res.data as any)?.error) {
      toast.error(await functionErrorText(res, tr, tr('admin.clients.removeError')));
      return;
    }
    toast.success(tr('admin.clients.removed'));
    setClients(prev => prev.filter(c => c.id !== id));
    fetchCommissions();
    logAudit({ action: 'client_deleted', entity: 'client', entity_id: id, before: c as any });
  };

  const handleResetPassword = async (id: string) => {
    const c = clients.find(x => x.id === id);
    if (!c) return;
    const choice = window.confirm(
      tr('admin.clients.resetLoginConfirm', { name: c.name })
    );

    if (!choice) {
      const newPwd = window.prompt(tr('admin.clients.newPwPrompt', { name: c.name, email: c.email }));
      if (!newPwd) return;
      if (newPwd.length < 6) { toast.error(tr('admin.clients.pw6')); return; }
      const res = await supabase.functions.invoke('manage-users', {
        body: { action: 'reset_password', client_id: id, new_password: newPwd },
      });
      if (res.error || (res.data as any)?.error) {
        toast.error(await functionErrorText(res, tr, tr('admin.clients.resetPwError')));
        return;
      }
      toast.success(tr('admin.clients.pwReset', { name: c.name }));
      logAudit({ action: 'client_password_reset', entity: 'client', entity_id: id });
      return;
    }

    const newEmail = window.prompt(
      tr('admin.clients.newEmailPrompt', { name: c.name }),
      c.email || ''
    );
    if (newEmail === null) return;
    const emailTrim = newEmail.trim();
    if (!emailTrim || !emailTrim.includes('@')) { toast.error(tr('admin.clients.invalidEmail')); return; }

    const newPwd = window.prompt(tr('admin.clients.newPwOptPrompt', { name: c.name }));
    if (newPwd === null) return;
    const pwd = newPwd.trim();
    if (pwd && pwd.length < 6) { toast.error(tr('admin.clients.pw6')); return; }

    const emailChanged = emailTrim.toLowerCase() !== (c.email || '').toLowerCase();
    if (!emailChanged && !pwd) { toast.info?.(tr('admin.clients.nothing')); return; }

    const res = await supabase.functions.invoke('manage-users', {
      body: {
        action: 'reset_login',
        client_id: id,
        ...(emailChanged ? { new_email: emailTrim } : {}),
        ...(pwd ? { new_password: pwd } : {}),
      },
    });
    if (res.error || (res.data as any)?.error) {
      toast.error(await functionErrorText(res, tr, tr('admin.clients.resetLoginError')));
      return;
    }
    toast.success(tr('admin.clients.loginReset', { name: c.name }));
    if (emailChanged) {
      setClients(prev => prev.map(x => x.id === id ? { ...x, email: emailTrim } : x));
    }
    logAudit({ action: 'client_login_reset', entity: 'client', entity_id: id, after: { email_changed: emailChanged, password_changed: !!pwd } as any });
  };



  // "Lançar Gastos em Ads" — inserts ad spend, auto-calculates commission as PENDING
  const handleAddAdSpend = async (clientId: string) => {
    const adSpend = parseFloat(adSpendAmount);
    if (isNaN(adSpend) || adSpend <= 0) { toast.error(tr('admin.clients.invalidSpend')); return; }
    
    const client = clients.find(c => c.id === clientId);
    if (!client) return;
    
    const accumWeek = getWeeklyAccumSpend(clientId, commissionDate);
    const commission = calculateCommission(client, adSpend, accumWeek);
    const percentApplied = client.clientType === 'aluguel'
      ? getClientTierPercentage(client, accumWeek + adSpend)
      : 0;
    // weekStartsOn=5 (sexta) — usa a data lançada para não atribuir gasto
    // manual à semana errada quando o lançamento é retroativo.
    const weekStart = startOfWeek(commissionDate, { weekStartsOn: 5 });
    const weekEnd = endOfWeek(commissionDate, { weekStartsOn: 5 });

    const { error: commError } = await supabase.from('commissions').insert({
      client_id: clientId, 
      date: commissionDate.toISOString(), 
      amount: commission,
      ad_spend: adSpend, 
      type: 'daily', 
      note: commissionNote || null,
      billing_week_start: format(weekStart, 'yyyy-MM-dd'),
      billing_week_end: format(weekEnd, 'yyyy-MM-dd'),
      percentual_aplicado: percentApplied,
      valor_pago: 0,
      valor_pendente: commission,
      status: 'pendente',
    } as any);
    if (commError) { toast.error(tr('admin.clients.spendError')); return; }

    // Abate o crédito do plano (se aluguel) — a parte abatida NÃO gera receita,
    // pois o crédito já foi lançado como faturamento no cadastro do cliente.
    const availableCredit = client.clientType === 'aluguel' ? Math.max(0, client.planCredit || 0) : 0;
    const creditApplied = Math.min(availableCredit, commission);
    const billableAmount = commission - creditApplied;

    if (creditApplied > 0) {
      const newCredit = Math.max(0, availableCredit - creditApplied);
      await supabase.from('clients').update({ plan_credit: newCredit } as any).eq('id', clientId);
      await fetchClients();
    }

    if (billableAmount > 0) {
      const categoryType = client.clientType === 'venda' ? 'Comissão Fixa' : 'Comissão Semanal';
      const periodoStr = `${format(weekStart, 'dd/MM')} a ${format(weekEnd, 'dd/MM')}`;
      await supabase.from('transactions').insert({
        date: format(commissionDate, 'yyyy-MM-dd'),
        type: 'receita',
        category: categoryType,
        client_id: clientId,
        amount: billableAmount,
        description: `Comissão do cliente ${client.name} - período ${periodoStr}${creditApplied > 0 ? ` (crédito abatido: ${fmt(creditApplied)})` : ''}`,
      });
    }

    const msg = creditApplied > 0
      ? `Comissão ${fmt(commission)} • crédito abatido ${fmt(creditApplied)}${billableAmount > 0 ? ` • faturado ${fmt(billableAmount)}` : ' (100% pelo crédito)'}`
      : `Gasto em Ads: ${fmt(adSpend)} → Comissão pendente: ${fmt(commission)}`;
    toast.success(msg);
    setAdSpendAmount(''); setCommissionNote(''); setCommissionDate(new Date()); setShowCommissionForm(null);
    fetchCommissions();
  };

  // "Comissão Paga" — subtracts from pending commissions AND books revenue in Faturamento
  const handleAddPaid = async (clientId: string) => {
    if (!isAdmin) { toast.error(tr('admin.clients.onlyAdmins')); return; }
    if (paymentValidationInFlight.current) return;
    const amount = parseFloat(paidAmount);
    if (isNaN(amount) || amount <= 0) return;
    paymentValidationInFlight.current = true;
    setValidatingPaymentClientId(clientId);

    try {
      const client = clients.find(c => c.id === clientId);
      const dateISO = paidDate.toISOString();
      const dateOnly = format(paidDate, 'yyyy-MM-dd');

      const { error } = await supabase.from('commissions').insert({
        client_id: clientId, date: dateISO, amount, type: 'paid',
        valor_pago: amount, valor_pendente: 0, status: 'pago',
      } as any);
      if (error) { toast.error(tr('admin.clients.payError')); return; }

      // Lança também em transactions p/ aparecer no Faturamento
      const { error: txError } = await supabase.from('transactions').insert({
        date: dateOnly,
        type: 'receita',
        category: 'Comissão Semanal',
        client_id: clientId,
        amount,
        description: `Pagamento de comissão — ${client?.name || 'cliente'}`,
      } as any);
      if (txError) {
        toast.error(tr('admin.clients.paySavedTxFail') + ' ' + txError.message);
      }

      logAudit({ action: 'commission_payment_validated', entity: 'client', entity_id: clientId, after: { amount, date: dateISO } });

      const clientDailyComms = commissions
        .filter(c => c.clientId === clientId && (c.type === 'daily' || c.type === 'weekly_billing') && (c.status === 'pendente' || c.status === 'parcial'))
        .sort((a, b) => parseDateLocal(a.date).getTime() - parseDateLocal(b.date).getTime());

      let remaining = amount;
      for (const comm of clientDailyComms) {
        if (remaining <= 0) break;
        const pendente = comm.valorPendente || (comm.amount - (comm.valorPago || 0));
        const payThis = Math.min(remaining, pendente);
        const newPago = (comm.valorPago || 0) + payThis;
        const newPendente = comm.amount - newPago;
        const newStatus = newPendente <= 0 ? 'pago' : newPago > 0 ? 'parcial' : 'pendente';

        await supabase.from('commissions').update({
          valor_pago: newPago,
          valor_pendente: Math.max(0, newPendente),
          status: newStatus,
        } as any).eq('id', comm.id);

        remaining -= payThis;
      }

      toast.success(tr('admin.clients.paid'));
      setPaidAmount(''); setPaidDate(new Date()); setShowPaidForm(null);
      fetchCommissions();
    } finally {
      paymentValidationInFlight.current = false;
      setValidatingPaymentClientId(null);
    }
  };

  const handleGenerateWeeklyBilling = async (clientId: string) => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    // Fechamento semanal sempre olha a última semana fechada sexta→quinta.
    const { start: weekStart, end: weekEnd } = getLastClosedBillingWeekRange(new Date());

    const existing = commissions.find(c =>
      c.clientId === clientId && c.type === 'weekly_billing' &&
      c.billingWeekStart === format(weekStart, 'yyyy-MM-dd') 
    );
    if (existing) {
      toast.error(tr('admin.clients.billingExists'));
      return;
    }

    const weeklyCommissions = commissions.filter(c =>
      c.clientId === clientId && c.type === 'daily' &&
      isWithinInterval(parseDateLocal(c.date), { start: weekStart, end: weekEnd })
    );
    const totalAdSpend = weeklyCommissions.reduce((s, c) => s + c.adSpend, 0);
    const totalCommission = weeklyCommissions.reduce((s, c) => s + c.amount, 0);

    if (totalCommission <= 0) {
      toast.error(tr('admin.clients.noSpendWeek'));
      return;
    }

    const { error } = await supabase.from('commissions').insert({
      client_id: clientId, date: new Date().toISOString(), amount: totalCommission,
      ad_spend: totalAdSpend, type: 'weekly_billing',
      billing_week_start: format(weekStart, 'yyyy-MM-dd'),
      billing_week_end: format(weekEnd, 'yyyy-MM-dd'),
      is_weekly_billing: true,
      note: `Cobrança semanal ${format(weekStart, 'dd/MM')} - ${format(weekEnd, 'dd/MM')}`,
      valor_pago: 0,
      valor_pendente: totalCommission,
      status: 'pendente',
    } as any);
    if (error) { toast.error(tr('admin.clients.billingError')); return; }
    toast.success(tr('admin.clients.billingCreated', { amount: fmt(totalCommission) }));
    fetchCommissions();
  };

  // Edit commission
  const startEditCommission = (comm: Commission) => {
    setEditingCommission(comm);
    setEditCommAmount(comm.amount.toString());
    setEditCommAdSpend(comm.adSpend.toString());
    setEditCommNote(comm.note || '');
    setEditCommDate(parseDateLocal(comm.date));
  };

  const handleSaveEditCommission = async () => {
    if (!editingCommission) return;
    const newAmount = parseFloat(editCommAmount);
    const newAdSpend = parseFloat(editCommAdSpend) || 0;
    if (isNaN(newAmount) || newAmount < 0) { toast.error(tr('admin.clients.invalidValue')); return; }

    // If it's a daily/weekly type and we're editing ad_spend, recalculate commission
    let finalAmount = newAmount;
    if ((editingCommission.type === 'daily' || editingCommission.type === 'weekly_billing') && newAdSpend > 0) {
      const client = clients.find(c => c.id === editingCommission.clientId);
      if (client) {
        finalAmount = calculateCommission(client, newAdSpend);
      }
    }

    const updatePayload: any = {
      amount: finalAmount,
      ad_spend: newAdSpend,
      note: editCommNote || null,
      date: editCommDate.toISOString(),
    };

    if (editingCommission.type === 'daily' || editingCommission.type === 'weekly_billing') {
      const pago = editingCommission.valorPago || 0;
      updatePayload.valor_pendente = Math.max(0, finalAmount - pago);
      updatePayload.status = finalAmount - pago <= 0 ? 'pago' : pago > 0 ? 'parcial' : 'pendente';
    }

    const { error } = await supabase.from('commissions').update(updatePayload).eq('id', editingCommission.id);
    if (error) { toast.error(tr('admin.clients.editEntryError')); return; }
    toast.success(tr('admin.clients.entryUpdated'));
    setEditingCommission(null);
    fetchCommissions();
  };

  const handleDeleteCommission = async (commId: string) => {
    const { error } = await supabase.from('commissions').delete().eq('id', commId);
    if (error) { toast.error(tr('admin.clients.removeEntryError')); return; }
    toast.success(tr('admin.clients.entryRemoved'));
    fetchCommissions();
  };

  // Mark a weekly billing as paid (creates a 'paid' record and liquidates pending)
  const handleMarkBillingPaid = async (billing: Commission) => {
    const pendente = billing.valorPendente ?? billing.amount;
    if (pendente <= 0) { toast.info(tr('admin.clients.alreadyPaid')); return; }
    const client = clients.find(c => c.id === billing.clientId);
    const now = new Date();
    const { error } = await supabase.from('commissions').insert({
      client_id: billing.clientId,
      date: now.toISOString(),
      amount: pendente,
      type: 'paid',
      note: `Pagamento da cobrança ${billing.note || `${billing.billingWeekStart}-${billing.billingWeekEnd}`}`,
      valor_pago: pendente,
      valor_pendente: 0,
      status: 'pago',
    } as any);
    if (error) { toast.error(tr('admin.clients.markPaidError')); return; }

    // Lança também em transactions p/ aparecer no Faturamento
    const { error: txError } = await supabase.from('transactions').insert({
      date: format(now, 'yyyy-MM-dd'),
      type: 'receita',
      category: 'Comissão Semanal',
      client_id: billing.clientId,
      amount: pendente,
      description: `Pagamento de cobrança semanal — ${client?.name || 'cliente'}`,
    } as any);
    if (txError) toast.error(tr('admin.clients.paySavedTxFail') + ' ' + txError.message);

    // Liquidate pending commissions FIFO (mirrors handleAddPaid)
    const clientDailyComms = commissions
      .filter(c => c.clientId === billing.clientId && (c.type === 'daily' || c.type === 'weekly_billing') && (c.status === 'pendente' || c.status === 'parcial'))
      .sort((a, b) => parseDateLocal(a.date).getTime() - parseDateLocal(b.date).getTime());
    let remaining = pendente;
    for (const comm of clientDailyComms) {
      if (remaining <= 0) break;
      const p = comm.valorPendente || (comm.amount - (comm.valorPago || 0));
      const payThis = Math.min(remaining, p);
      const newPago = (comm.valorPago || 0) + payThis;
      const newPendente = comm.amount - newPago;
      const newStatus = newPendente <= 0 ? 'pago' : 'parcial';
      await supabase.from('commissions').update({ valor_pago: newPago, valor_pendente: Math.max(0, newPendente), status: newStatus } as any).eq('id', comm.id);
      remaining -= payThis;
    }
    toast.success(tr('admin.clients.billingPaid'));
    fetchCommissions();
  };

  const getFilterRange = (): { start: Date; end: Date } | null => {
    const now = new Date();
    switch (periodFilter) {
      case 'today': return { start: startOfDay(now), end: endOfDay(now) };
      case 'yesterday': { const y = subDays(now, 1); return { start: startOfDay(y), end: endOfDay(y) }; }
      case 'week': return getLastClosedBillingWeekRange(now);
      case 'month': return { start: startOfMonth(now), end: endOfMonth(now) };
      case 'custom': return customStart && customEnd ? { start: startOfDay(customStart), end: endOfDay(customEnd) } : null;
    }
  };

  const getClientCommissions = (clientId: string) => commissions.filter(c => c.clientId === clientId);
  
  // All-time commission from REAL insights (matches ClientDashboard logic)
  const computeCommissionFromInsights = (clientId: string, rows: { date: string; spend: number }[] = insightsByClient[clientId] || []): number => {
    const client = clients.find(c => c.id === clientId);
    if (!client || client.clientType === 'venda') return 0;
    if (rows.length === 0) return 0;
    const byWeek: Record<string, number> = {};
    rows.forEach(r => {
      const d = parseDateLocal(r.date);
      const ws = startOfWeek(d, { weekStartsOn: 5 });
      const key = format(ws, 'yyyy-MM-dd');
      byWeek[key] = (byWeek[key] || 0) + r.spend;
    });
    let total = 0;
    Object.values(byWeek).forEach(weekTotal => {
      const rate = getClientTierPercentage(client, weekTotal);
      total += weekTotal * (rate / 100);
    });
    return total;
  };

  const getLedgerByWeek = (clientId: string) => {
    const byWeek = new Map<string, { amount: number; pending: number; spend: number }>();
    getClientCommissions(clientId)
      .filter(c => c.type === 'daily' || c.type === 'weekly_billing')
      .forEach(c => {
        const dateSource = c.billingWeekStart || c.date;
        const weekStart = startOfWeek(parseDateLocal(dateSource), { weekStartsOn: 5 });
        const key = format(weekStart, 'yyyy-MM-dd');
        const pending = Math.max(0, c.valorPendente ?? (c.amount - (c.valorPago || 0)));
        const current = byWeek.get(key) || { amount: 0, pending: 0, spend: 0 };
        byWeek.set(key, {
          amount: current.amount + Math.max(0, c.amount || 0),
          pending: current.pending + pending,
          spend: current.spend + (c.adSpend || 0),
        });
      });
    return byWeek;
  };

  // Weekly breakdown per client (sexta→quinta). Fonte primária: gasto direto
  // das contas Meta atribuídas ao cliente, agregado por semana e por conta.
  const computeWeeklyForClient = (clientId: string): WeeklyRow[] => {
    const client = clients.find(c => c.id === clientId);
    if (!client || client.clientType === 'venda') return [];
    const byWeek = new Map<string, { spend: number; accounts: Map<string, { id: string; metaAccountId: string; name: string; spend: number }> }>();
    (accountsByClient[clientId] || []).forEach(acc => {
      (acc.spendByDay || []).forEach(r => {
        const d = parseDateLocal(r.date);
        const ws = startOfWeek(d, { weekStartsOn: 5 });
        const key = format(ws, 'yyyy-MM-dd');
        const week = byWeek.get(key) || { spend: 0, accounts: new Map() };
        const spend = Number(r.spend || 0);
        week.spend += spend;
        const current = week.accounts.get(acc.id) || {
          id: acc.id,
          metaAccountId: acc.meta_account_id,
          name: acc.name || acc.meta_account_id,
          spend: 0,
        };
        current.spend += spend;
        week.accounts.set(acc.id, current);
        byWeek.set(key, week);
      });
    });
    const weeklyRows: WeeklyRow[] = Array.from(byWeek.entries()).map(([k, week]) => {
      const spend = week.spend;
      const rate = getClientTierPercentage(client, spend);
      return {
        weekStart: parseDateLocal(k),
        spend,
        rate,
        commission: spend * (rate / 100),
        accounts: Array.from(week.accounts.values()).filter(a => a.spend > 0).sort((a, b) => b.spend - a.spend),
      };
    });
    return weeklyRows.sort((a, b) => a.weekStart.getTime() - b.weekStart.getTime());
  };

  const getAccumulated = (clientId: string) => {
    const cc = getClientCommissions(clientId);
    const range = getFilterRange();

    const filtered = range
      ? cc.filter(c => isWithinInterval(parseDateLocal(c.date), { start: range.start, end: range.end }))
      : cc;

    // Ad Spend real vem dos insights da Meta (mesma fonte do dashboard do cliente),
    // não das comissões manuais. Filtra pelo período selecionado.
    const insightRows = insightsByClient[clientId] || [];
    const insightsInRange = insightRows.filter(r => !range || isWithinInterval(parseDateLocal(r.date), { start: range.start, end: range.end }));
    const totalAdSpend = insightsInRange.reduce((s, r) => s + (r.spend || 0), 0);

    // Comissão Paga (no período): apenas pagamentos do tipo 'paid' (mesma fonte do ClientDashboard).
    const comissaoPaga = filtered.filter(c => c.type === 'paid').reduce((s, c) => s + c.amount, 0);

    // Comissão Pendente: calculada a partir do gasto REAL dos insights no período × tier %,
    // descontando o que já foi pago no período. Isso mantém consistência com o dashboard
    // do cliente e evita divergência quando as linhas `commissions` do banco estão defasadas
    // em relação ao gasto sincronizado da Meta.
    const client = clients.find(c => c.id === clientId);
    let expectedCommissionInRange = computeCommissionFromInsights(clientId, insightsInRange);
    if (client?.clientType === 'venda') {
      expectedCommissionInRange = (client.fixedValue || 0);
    }
    const comissaoPendente = Math.max(0, expectedCommissionInRange - comissaoPaga);


    // Saldo Pendente vs Saldo Atrasado: usa a comissão bruta recalculada pela
    // Meta atualizada e só então aplica crédito/pagamentos FIFO. Isso evita que
    // comissões antigas salvas com valor menor zere o acumulado atual do cliente.
    const weeks = computeWeeklyForClient(clientId);
    const paidRows = cc.filter(c => c.type === 'paid').map(c => ({ date: c.date, amount: c.amount }));
    const totalPaidAllTime = paidRows.reduce((s, c) => s + c.amount, 0);
    const split = splitOverdueVsCurrent(weeks, Number(client?.planCredit || 0), totalPaidAllTime, new Date(), null, paidRows);
    // "Saldo Acumulado" mostra somente a semana corrente (ainda não vencida).
    // O que já venceu vai integralmente para "Saldo Atrasado" e não deve ser
    // somado novamente no acumulado, senão o card exibe o mesmo valor nas
    // duas colunas quando toda a dívida está atrasada.
    const saldoPendente = split.currentPending;
    const saldoAtrasado = split.overdue;

    // Crédito restante: planCredit menos a comissão total já gerada ao longo
    // de toda a história (FIFO, mesma lógica do dashboard do cliente).
    const allTimeCommission = computeCommissionFromInsights(clientId);
    const creditRemaining = Math.max(0, Number(client?.planCredit || 0) - allTimeCommission);

    return { comissaoPendente, comissaoPaga, saldoPendente, saldoAtrasado, totalAdSpend, creditRemaining };
  };

  // Auditoria de cálculo: expõe o passo-a-passo semanal (crédito + pagamentos FIFO)
  // usado para chegar em Saldo Acumulado / Pendente / Atrasado.
  const getBillingAudit = (clientId: string): BillingAudit | null => {
    const client = clients.find(c => c.id === clientId);
    if (!client || client.clientType !== 'aluguel') return null;
    const weeks = computeWeeklyForClient(clientId);
    if (weeks.length === 0) return null;
    const cc = getClientCommissions(clientId);
    const paidRows = cc.filter(c => c.type === 'paid').map(c => ({ date: c.date, amount: c.amount }));
    return computeBillingAudit(weeks, Number(client.planCredit || 0), paidRows, new Date());
  };

  const fmt = (v: number) => v.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
  const inputClass = "w-full bg-secondary border border-border rounded-lg px-4 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary transition-colors";

  // Status agregado (em_dia / pendente / atrasado / sem_gasto)
  const getClientStatus = (clientId: string): ClientStatus => {
    const acc = getAccumulated(clientId);
    if (acc.saldoAtrasado > 0) return 'atrasado';
    if (acc.saldoPendente > 0) return 'pendente';
    if (acc.totalAdSpend <= 0) return 'sem_gasto';
    return 'em_dia';
  };

  // Lista filtrada + ordenada
  const filteredClients = useMemo(() => {
    const term = search.toLowerCase();
    let arr = clients.filter(c =>
      c.name.toLowerCase().includes(term) ||
      c.companyName.toLowerCase().includes(term) ||
      c.number.includes(search)
    );
    if (typeFilter !== 'all') arr = arr.filter(c => c.clientType === typeFilter);
    if (statusFilter !== 'all') arr = arr.filter(c => getClientStatus(c.id) === statusFilter);

    const withAcc = arr.map(c => ({ c, acc: getAccumulated(c.id) }));
    if (sort === 'saldo_desc') withAcc.sort((a, b) => {
      const sa = a.acc.saldoAtrasado + a.acc.saldoPendente;
      const sb = b.acc.saldoAtrasado + b.acc.saldoPendente;
      if (sb !== sa) return sb - sa;
      // Desempate: quem gastou mais no período aparece primeiro,
      // evitando que clientes zerados (crédito absorvido) escondam quem tem movimento.
      return b.acc.totalAdSpend - a.acc.totalAdSpend;
    });
    else if (sort === 'az') withAcc.sort((a, b) => a.c.name.localeCompare(b.c.name));
    // 'recent' mantém ordem do fetch (created_at desc) que é a ordem em `clients`
    return withAcc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clients, commissions, insightsByClient, accountsByClient, search, typeFilter, statusFilter, sort, periodFilter, customStart, customEnd, commissionTiers]);

  // KPIs globais (somam todos os clientes do período/filtros aplicados)
  const kpi = useMemo(() => {
    const aluguelCount = clients.filter(c => c.clientType === 'aluguel').length;
    const vendaCount = clients.filter(c => c.clientType === 'venda').length;
    let totalAdSpend = 0, totalPendente = 0, totalAtrasado = 0, totalPaga = 0, inadimplentes = 0;
    clients.forEach(c => {
      const acc = getAccumulated(c.id);
      totalAdSpend += acc.totalAdSpend;
      totalPendente += acc.saldoPendente;
      totalAtrasado += acc.saldoAtrasado;
      totalPaga += acc.comissaoPaga;
      if (acc.saldoAtrasado > 0) inadimplentes++;
    });
    return { totalClients: clients.length, aluguelCount, vendaCount, totalAdSpend, totalPendente, totalAtrasado, totalPaga, inadimplentes };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clients, commissions, insightsByClient, accountsByClient, periodFilter, customStart, customEnd, commissionTiers]);

  // Mapa de gasto diário por cliente (usado na sparkline do card)
  const spendByClient = insightsByClient;

  // Comparativo agregado semana atual (parcial) vs mesmo intervalo da semana anterior
  const weekCompareAgg = useMemo(
    () =>
      computeAggregateWeekCompare(
        clients.map(c => ({
          spendByDay: spendByClient[c.id] || [],
          accounts: accountsByClient[c.id] || [],
          percentage: c.clientType === 'aluguel' ? (c.percentageValue || 0) : 0,
          rateForWeekSpend: (weekSpend: number) => getClientTierPercentage(c, weekSpend),
        })),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [clients, spendByClient, accountsByClient, commissionTiers],
  );

  const historyClient = historyClientId ? clients.find(c => c.id === historyClientId) : null;

  return (
    <div className="space-y-6">
      <PageHero
        eyebrow={tr('admin.clients.eyebrow')}
        title={<span dangerouslySetInnerHTML={{ __html: tr('admin.clients.title').replace('<span>', '<span class="text-primary glow-text">') }} />}
        description={tr('admin.clients.subtitle')}
        actions={
          <div className="flex flex-col items-end gap-1">
            <button
              onClick={handleManualAdsSync}
              disabled={syncingAds}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary/10 border border-primary/40 text-primary text-sm font-medium hover:bg-primary/20 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title={tr('admin.clients.syncTitle')}
            >
              <RefreshCw size={14} className={syncingAds ? 'animate-spin' : ''} />
              {syncingAds ? tr('admin.clients.syncingShort') : tr('admin.clients.syncBtn')}
            </button>
            {lastAdsSyncAt && (
              <span className="text-[10px] text-muted-foreground">
                {tr('admin.clients.lastSync')} {format(lastAdsSyncAt, "HH:mm:ss")}
              </span>
            )}
          </div>
        }
      />


      <ClientKPIBar kpi={kpi} />

      <PendingApprovalsPanel onChanged={fetchClients} />

      <WeekComparisonCard
        data={weekCompareAgg}
        title={tr('admin.clients.weekCompare')}
        subtitle={tr('admin.clients.weekCompareSub')}
      />

      <ClientFiltersBar
        search={search}
        setSearch={setSearch}
        periodFilter={periodFilter}
        setPeriodFilter={setPeriodFilter}
        customStart={customStart}
        setCustomStart={setCustomStart}
        customEnd={customEnd}
        setCustomEnd={setCustomEnd}
        typeFilter={typeFilter}
        setTypeFilter={setTypeFilter}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        sort={sort}
        setSort={setSort}
        shownCount={filteredClients.length}
        totalCount={clients.length}
        onNewClient={() => { resetForm(); setShowForm(true); }}
        onOpenTiers={() => setTiersOpen(true)}
      />


      {showForm && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 bg-background/80 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-card border border-border rounded-xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-sm font-semibold">{editing ? tr('admin.clients.editClient') : tr('admin.clients.newClient')}</h3>
              <button onClick={resetForm} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.clientType')}</label>
                <select
                  value={form.clientType || 'aluguel'}
                  onChange={e => {
                    const ct = e.target.value as 'aluguel' | 'venda';
                    setForm(p => ({
                      ...p,
                      clientType: ct,
                      paymentType: ct === 'venda' ? 'fixed' : 'percentage',
                      fixedValue: ct === 'venda' ? (p.fixedValue || 0) : 0,
                      percentageValue: ct === 'aluguel' ? (p.percentageValue || 0) : 0,
                    }));
                  }}
                  className={inputClass}
                  disabled={!!editing}
                >
                  <option value="aluguel">{tr('admin.clients.typeRental')}</option>
                  <option value="venda">{tr('admin.clients.typeSale')}</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.number')}</label>
                  <input value={form.number || ''} onChange={e => setForm(p => ({ ...p, number: e.target.value }))} className={inputClass} required />
                </div>
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.name')}</label>
                  <input value={form.name || ''} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} className={inputClass} required />
                </div>
              </div>

              {form.clientType !== 'venda' && (
                <>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.company')}</label>
                    <input value={form.companyName || ''} onChange={e => setForm(p => ({ ...p, companyName: e.target.value }))} className={inputClass} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.emailLogin')}</label>
                      <input type="email" value={form.email || ''} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} className={inputClass} required />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.password')}</label>
                      <input value={form.password || ''} onChange={e => setForm(p => ({ ...p, password: e.target.value }))} className={inputClass} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.notes')}</label>
                    <textarea value={form.observations || ''} onChange={e => setForm(p => ({ ...p, observations: e.target.value }))} className={`${inputClass} h-24 resize-none`} />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.waClient')}</label>
                      <input value={form.whatsappPhone || ''} onChange={e => setForm(p => ({ ...p, whatsappPhone: e.target.value }))} placeholder="5511999999999" className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.waGroup')}</label>
                      <input value={form.whatsappGroupLink || ''} onChange={e => setForm(p => ({ ...p, whatsappGroupLink: e.target.value }))} placeholder="https://chat.whatsapp.com/..." className={inputClass} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.partner')}</label>
                    <select
                      value={form.partnerId || ''}
                      onChange={e => setForm(p => ({ ...p, partnerId: e.target.value || null }))}
                      className={inputClass}
                    >
                      <option value="">{tr('admin.clients.noPartner')}</option>
                      {partners.map(pt => (
                        <option key={pt.id} value={pt.id}>{pt.name} ({pt.email})</option>
                      ))}
                    </select>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      {tr('admin.clients.partnerHint')}
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.basePct')}</label>
                    <input type="number" value={form.percentageValue || ''} onChange={e => setForm(p => ({ ...p, percentageValue: +e.target.value }))} className={inputClass} />
                    <p className="text-[10px] text-muted-foreground mt-1">{tr('admin.clients.basePctHint')}</p>
                  </div>
                  <div>
                    <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.planCredit')}</label>
                    <input type="number" step="0.01" value={form.planCredit ?? ''} onChange={e => setForm(p => ({ ...p, planCredit: parseFloat(e.target.value) || 0 }))} placeholder="0.00" className={inputClass} />
                    <p className="text-[10px] text-muted-foreground mt-1">{tr('admin.clients.planCreditHint')}</p>
                  </div>
                  {/* Metas semanais personalizadas (sobrescrevem os tiers globais) */}
                  <div className="bg-primary/5 border border-primary/20 rounded-lg p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-primary">{tr('admin.clients.customWeekly')}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {tr('admin.clients.customHint')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setForm(p => ({
                          ...p,
                          customTiers: [...(p.customTiers || []), { min_spend: 0, pct: 0 }],
                        }))}
                        className="text-[11px] px-2.5 py-1 rounded-md bg-primary/10 text-primary border border-primary/30 hover:bg-primary/20 shrink-0"
                      >
                        {tr('admin.clients.addGoal')}
                      </button>
                    </div>
                    {(form.customTiers && form.customTiers.length > 0) ? (
                      <div className="space-y-1.5">
                        {form.customTiers.map((t, idx) => (
                          <div key={idx} className="flex items-end gap-2 bg-background/40 border border-border rounded-md p-2">
                            <div className="flex-1">
                              <label className="block text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">{tr('admin.clients.spendAbove')}</label>
                              <input
                                type="number"
                                value={t.min_spend}
                                onChange={e => {
                                  const v = parseFloat(e.target.value) || 0;
                                  setForm(p => ({
                                    ...p,
                                    customTiers: (p.customTiers || []).map((x, i) => i === idx ? { ...x, min_spend: v } : x),
                                  }));
                                }}
                                className={inputClass}
                              />
                            </div>
                            <div className="w-20">
                              <label className="block text-[9px] uppercase tracking-wider text-muted-foreground mb-0.5">%</label>
                              <input
                                type="number"
                                step="0.1"
                                value={t.pct}
                                onChange={e => {
                                  const v = parseFloat(e.target.value) || 0;
                                  setForm(p => ({
                                    ...p,
                                    customTiers: (p.customTiers || []).map((x, i) => i === idx ? { ...x, pct: v } : x),
                                  }));
                                }}
                                className={inputClass}
                              />
                            </div>
                            <button
                              type="button"
                              onClick={() => setForm(p => ({
                                ...p,
                                customTiers: (p.customTiers || []).filter((_, i) => i !== idx),
                              }))}
                              className="p-2 rounded hover:bg-destructive/10 text-destructive"
                              title={tr('admin.clients.removeGoal')}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[11px] text-muted-foreground italic">
                        {tr('admin.clients.noCustom')}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.accAvailable')}</label>
                      <input type="number" value={form.adAccounts || 0} onChange={e => setForm(p => ({ ...p, adAccounts: +e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.accUsed')}</label>
                      <input type="number" value={form.usedAccounts || 0} onChange={e => setForm(p => ({ ...p, usedAccounts: +e.target.value }))} className={inputClass} />
                    </div>
                    <div>
                      <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.accBlocked')}</label>
                      <input type="number" value={form.blockedAccounts || 0} onChange={e => setForm(p => ({ ...p, blockedAccounts: +e.target.value }))} className={inputClass} />
                    </div>
                  </div>
                </>
              )}
              <button onClick={handleSave} disabled={saving} className="w-full bg-primary text-primary-foreground font-semibold py-2.5 rounded-lg hover:opacity-90 glow-box disabled:opacity-50">
                {saving ? tr('admin.clients.saving') : editing ? tr('admin.clients.saveChanges') : tr('admin.clients.register')}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Edit Commission Modal */}
      {editingCommission && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="fixed inset-0 bg-background/80 z-50 flex items-center justify-center p-4">
          <motion.div initial={{ scale: 0.95 }} animate={{ scale: 1 }} className="bg-card border border-border rounded-xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-sm font-semibold">
                {tr('admin.clients.edit')} {editingCommission.type === 'paid' ? tr('admin.clients.payment') : tr('admin.clients.entry')}
              </h3>
              <button onClick={() => setEditingCommission(null)} className="text-muted-foreground hover:text-foreground"><X size={18} /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.date')}</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button className={cn("flex items-center gap-2 w-full px-4 py-2.5 rounded-lg text-sm bg-secondary border border-border text-foreground hover:border-primary transition-colors")}>
                      <CalendarIcon size={14} />
                      {format(editCommDate, "dd/MM/yyyy", { locale: ptBR })}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar mode="single" selected={editCommDate} onSelect={(d) => d && setEditCommDate(d)} initialFocus className="p-3 pointer-events-auto" />
                  </PopoverContent>
                </Popover>
              </div>
              {editingCommission.type !== 'paid' && (
                <div>
                  <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.adSpend')}</label>
                  <input type="number" value={editCommAdSpend} onChange={e => {
                    setEditCommAdSpend(e.target.value);
                    const client = clients.find(c => c.id === editingCommission.clientId);
                    if (client) {
                      const newComm = calculateCommission(client, parseFloat(e.target.value) || 0);
                      setEditCommAmount(newComm.toString());
                    }
                  }} className={inputClass} />
                </div>
              )}
              <div>
                <label className="block text-xs text-muted-foreground mb-1">
                  {editingCommission.type === 'paid' ? tr('admin.clients.paidValue') : tr('admin.clients.commission')}
                </label>
                <input type="number" value={editCommAmount} onChange={e => setEditCommAmount(e.target.value)} className={inputClass} readOnly={editingCommission.type !== 'paid'} />
              </div>
              <div>
                <label className="block text-xs text-muted-foreground mb-1">{tr('admin.clients.note')}</label>
                <input value={editCommNote} onChange={e => setEditCommNote(e.target.value)} className={inputClass} />
              </div>
              <div className="flex gap-2">
                <button onClick={handleSaveEditCommission} className="flex-1 bg-primary text-primary-foreground font-semibold py-2.5 rounded-lg hover:opacity-90">
                  {tr('admin.clients.save')}
                </button>
                <button onClick={() => setEditingCommission(null)} className="px-4 py-2.5 rounded-lg border border-border text-muted-foreground hover:text-foreground">
                  {tr('admin.clients.cancel')}
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      <div className="space-y-3">
        {loading && (
          <div className="space-y-3">
            {[0, 1, 2].map(i => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 animate-pulse">
                <div className="h-4 w-1/3 bg-secondary rounded mb-3" />
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map(j => (
                    <div key={j} className="h-14 bg-secondary rounded-lg" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && clients.length === 0 && (
          <div className="bg-card border border-dashed border-border rounded-xl p-10 text-center">
            <UserPlus size={36} className="mx-auto text-muted-foreground/60 mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">{tr('admin.clients.emptyTitle')}</p>
            <p className="text-xs text-muted-foreground mb-4">{tr('admin.clients.emptyDesc')}</p>
            <button onClick={() => { resetForm(); setShowForm(true); }} className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:opacity-90 glow-box">
              <Plus size={14} /> {tr('admin.clients.registerFirst')}
            </button>
          </div>
        )}

        {!loading && clients.length > 0 && filteredClients.length === 0 && (
          <div className="bg-card border border-dashed border-border rounded-xl p-10 text-center">
            <Search size={32} className="mx-auto text-muted-foreground/60 mb-3" />
            <p className="text-sm font-medium text-foreground mb-1">{tr('admin.clients.noMatch')}</p>
            <button
              onClick={() => { setSearch(''); setTypeFilter('all'); setStatusFilter('all'); }}
              className="text-xs text-primary hover:underline mt-2"
            >
              {tr('admin.clients.clearFilters')}
            </button>
          </div>
        )}

        <AnimatePresence initial={false}>
          {!loading && filteredClients.map(({ c, acc }) => (
            <ClientCard
              key={c.id}
              client={c}
              totalAdSpend={acc.totalAdSpend}
              comissaoPendente={acc.comissaoPendente}
              comissaoPaga={acc.comissaoPaga}
              saldoPendente={acc.saldoPendente}
              saldoAtrasado={acc.saldoAtrasado}
              creditRemaining={acc.creditRemaining}
              audit={getBillingAudit(c.id)}
              status={getClientStatus(c.id)}
              spendByDay={spendByClient[c.id] || []}
              accounts={accountsByClient[c.id] || []}
              rateForWeekSpend={(weekSpend) => getClientTierPercentage(c, weekSpend)}
              isAdmin={isAdmin}
              showPayForm={showPaidForm === c.id}
              isSubmittingPayment={validatingPaymentClientId === c.id}
              paidAmount={paidAmount}
              setPaidAmount={setPaidAmount}
              paidDate={paidDate}
              setPaidDate={setPaidDate}
              onView={() => navigate(`/client-view/${c.id}`)}
              onEdit={() => handleEdit(c)}
              onDelete={() => handleDelete(c.id)}
              onResetPassword={() => handleResetPassword(c.id)}
              onTogglePayForm={() => setShowPaidForm(showPaidForm === c.id ? null : c.id)}
              onSubmitPay={() => handleAddPaid(c.id)}
              onOpenHistory={() => setHistoryClientId(c.id)}
            />
          ))}
        </AnimatePresence>
      </div>

      <TiersDialog
        open={tiersOpen}
        onOpenChange={setTiersOpen}
        tiersToShow={tiersToShow}
        tierDraft={tierDraft}
        commissionTiers={commissionTiers}
        updateTierDraft={updateTierDraft}
        addTier={addTier}
        removeTier={removeTier}
        saveTiers={saveTiers}
        cancelDraft={() => setTierDraft(null)}
        savingTiers={savingTiers}
      />

      <ClientHistoryDrawer
        open={!!historyClient}
        onOpenChange={(o) => { if (!o) setHistoryClientId(null); }}
        clientName={historyClient?.name || ''}
        commissions={historyClient ? getClientCommissions(historyClient.id) : []}
        onEdit={startEditCommission}
        onDelete={handleDeleteCommission}
      />
    </div>
  );
};

export default Clients;

