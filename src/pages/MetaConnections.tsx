import { useEffect, useMemo, useState } from "react";
import { tr } from '@/i18n';
import { getDateLocale } from '@/i18n/format';
import { supabase } from "@/integrations/supabase/client";
import { fetchAllRows } from "@/lib/fetch-all";
import { liveAccounts, computeMetaStats } from "@/lib/meta-account-stats";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "sonner";
import {
  RefreshCw, Search, AlertTriangle, X, Building2, Inbox, ShieldCheck, Download,
} from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale";
import MetaKpiBar from "@/components/meta/MetaKpiBar";
import BmSidebar from "@/components/meta/BmSidebar";
import AccountCard, { type AccountCardData } from "@/components/meta/AccountCard";
import AccountDetailSheet from "@/components/meta/AccountDetailSheet";
import SystemUserHelp from "@/components/meta/SystemUserHelp";
import TokenExpiryBanner from "@/components/meta/TokenExpiryBanner";
import AreaResponsibles from "@/components/support/AreaResponsibles";
import AdsPermissionErrorsPanel from "@/components/ads/AdsPermissionErrorsPanel";
import ArchivedAccountsPanel from "@/components/ads/ArchivedAccountsPanel";
import MetaBanReport from "@/components/meta/MetaBanReport";
import { exportActiveAccountsCsv, exportArchivedAccountsCsv } from "@/lib/meta-export";

type BM = {
  id: string; meta_bm_id: string; name: string; status: string | null;
  verification_status: string | null; is_disabled: boolean | null; account_count: number | null;
  pixel_count: number | null; page_count: number | null;
  last_synced_at: string | null;
};
type Account = AccountCardData & {
  account_created_time: string | null;
  timezone_name: string | null;
  spend_cap: number | null;
  billing_cycle: string | null;
  owner_business_name: string | null;
  owner_business_id: string | null;
  account_status: number | null;
  shared_with_businesses: { id: string; name: string; verification_status?: string | null }[] | null;
};
type Assignment = { ad_account_id: string; client_id: string; active: boolean };
type Client = { id: string; name: string; email: string; company_name?: string | null };

export default function MetaConnections() {
  const [bms, setBms] = useState<BM[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [job, setJob] = useState<{
    id: string; status: string; progress_current: number; progress_total: number;
    synced_count: number; message: string | null; errors: any[]; created_at?: string | null; updated_at?: string | null;
  } | null>(null);

  const [selectedBm, setSelectedBm] = useState<string>("all"); // bmId | "all" | "none"
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterClient, setFilterClient] = useState<string>("all");
  const [filterScore, setFilterScore] = useState<string>("all");
  const [filterOwnerBmId, setFilterOwnerBmId] = useState<string>("");
  const [detail, setDetail] = useState<Account | null>(null);
  const [mobileBmOpen, setMobileBmOpen] = useState(false);
  const [panelKey, setPanelKey] = useState(0);


  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    const [b, a, asn, cl] = await Promise.all([
      supabase.from("meta_business_managers").select("*").neq("status", "removed").order("name"),
      fetchAllRows((f, t) => supabase.from("meta_ad_accounts").select("*").is("archived_at", null).order("score", { ascending: true }).order("id").range(f, t)),
      fetchAllRows((f, t) => supabase.from("meta_ad_account_assignments").select("ad_account_id, client_id, active").eq("active", true).order("ad_account_id").range(f, t)),
      supabase.from("clients").select("id, name, email, company_name").order("name"),
    ]);
    if (!b.error) setBms((b.data as BM[]) || []);
    if (!a.error) setAccounts(((a.data as unknown) as Account[]) || []);
    if (!asn.error) setAssignments((asn.data as Assignment[]) || []);
    if (!cl.error) setClients((cl.data as Client[]) || []);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Atualiza o painel a cada sincronização — inclusive as automáticas ou
  // iniciadas em outra aba: retoma o job em andamento, recarrega os números
  // a cada 20s enquanto ele roda e de novo quando termina.
  useEffect(() => {
    let cancelled = false;
    const attachRunning = async () => {
      const { data } = await supabase
        .from("meta_sync_jobs").select("*")
        .in("status", ["pending", "running"])
        .gte("updated_at", new Date(Date.now() - 2 * 60 * 1000).toISOString())
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (cancelled || !data) return;
      setSyncing(true);
      setJob((cur) => cur ?? {
        id: data.id, status: data.status, progress_current: data.progress_current,
        progress_total: data.progress_total, synced_count: data.synced_count,
        message: data.message, errors: (data.errors as any) || [], created_at: data.created_at, updated_at: data.updated_at,
      });
    };
    attachRunning();
    const channel = supabase
      .channel("meta-sync-jobs-watch")
      .on("postgres_changes", { event: "*", schema: "public", table: "meta_sync_jobs" }, (payload) => {
        const j: any = payload.new;
        if (!j?.id) return;
        if (j.status === "completed") load(true);
        else if (j.status === "pending" || j.status === "running") attachRunning();
      })
      .subscribe();
    return () => { cancelled = true; supabase.removeChannel(channel); };
  }, []);

  useEffect(() => {
    if (!syncing) return;
    const t = setInterval(() => load(true), 20000);
    return () => clearInterval(t);
  }, [syncing]);

  // Realtime sync job + polling fallback (caso realtime não esteja disponível)
  useEffect(() => {
    if (!job?.id) return;
    const jobId = job.id;
    let finished = false;

    const applyJob = (j: any) => {
      if (!j || finished) return;
      const lastUpdateMs = new Date(j.updated_at || j.started_at || j.created_at || Date.now()).getTime();
      const stale = ["pending", "running"].includes(j.status) && Date.now() - lastUpdateMs > 2 * 60 * 1000;
      if (stale) {
        finished = true;
        setSyncing(false);
        setJob({
          id: j.id,
          status: "failed",
          progress_current: j.progress_current || 0,
          progress_total: j.progress_total || 1,
          synced_count: j.synced_count || 0,
          message: tr('meta.conn.expired'),
          errors: j.errors || [],
          created_at: j.created_at,
          updated_at: j.updated_at,
        });
        toast.error(tr('meta.conn.expiredRetry'));
        setTimeout(() => setJob(null), 5000);
        return;
      }
      setJob({
        id: j.id, status: j.status, progress_current: j.progress_current,
        progress_total: j.progress_total, synced_count: j.synced_count,
        message: j.message, errors: j.errors || [], created_at: j.created_at, updated_at: j.updated_at,
      });
      if (j.status === "completed" || j.status === "failed") {
        finished = true;
        setSyncing(false);
        if (j.status === "completed") {
          toast.success(tr('meta.conn.synced', { n: j.synced_count }));
          load();
        } else {
          toast.error(j.message || tr('meta.conn.syncFailed'));
        }
        setTimeout(() => setJob(null), 5000);
      }
    };

    const channel = supabase
      .channel(`sync-job-${jobId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "meta_sync_jobs", filter: `id=eq.${jobId}` },
        (payload) => applyJob(payload.new),
      )
      .subscribe();

    // Polling fallback a cada 3s — garante que a UI atualize mesmo sem realtime
    const interval = setInterval(async () => {
      if (finished) return;
      const { data } = await supabase.from("meta_sync_jobs").select("*").eq("id", jobId).maybeSingle();
      applyJob(data);
    }, 3000);

    return () => {
      finished = true;
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [job?.id]);

  const [syncingBmId, setSyncingBmId] = useState<string | null>(null);
  const syncSingleBm = async (bmId: string) => {
    setSyncingBmId(bmId);
    try {
      const { data, error } = await supabase.functions.invoke("meta-sync", { body: { action: "sync_single_bm", bm_id: bmId } });
      if (error) throw error;
      if ((data as any)?.erro) throw new Error((data as any).erro);
      toast.success(tr('meta.conn.bmSynced', { bm: (data as any).bm, n: (data as any).contas }));
      await load();
    } catch (e: any) {
      toast.error(tr('meta.conn.bmSyncError', { msg: e.message }));
    } finally {
      setSyncingBmId(null);
    }
  };

  const sync = async () => {
    setSyncing(true);
    try {
      const { data, error } = await supabase.functions.invoke("meta-sync", {
        body: { action: "start_sync_accounts" },
      });
      if (error) throw error;
      if ((data as any)?.erro) throw new Error((data as any).erro);
      const jobId = (data as any).job_id;
      const { data: j } = await supabase.from("meta_sync_jobs").select("*").eq("id", jobId).single();
      if (j) {
        setJob({
          id: j.id, status: j.status, progress_current: j.progress_current,
          progress_total: j.progress_total, synced_count: j.synced_count,
          message: j.message, errors: (j.errors as any) || [], created_at: j.created_at, updated_at: j.updated_at,
        });
      }
      toast.info(tr('meta.conn.bgStarted'));

      // Após iniciar a descoberta de contas/BMs, dispara também o refresh de
      // gastos (insights) dos últimos 3 dias em paralelo — assim o botão
      // "Sincronizar" atualiza tanto a estrutura quanto o gasto de cada conta.
      supabase.functions
        .invoke("meta-sync", { body: { action: "sync_insights" } })
        .catch(() => {
          /* best-effort — o job principal continua rodando mesmo se insights falhar */
        });
    } catch (e: any) {
      toast.error(tr('meta.conn.syncError', { msg: e.message }));
      setSyncing(false);
    }
  };

  const assign = async (ad_account_id: string, client_id: string | null) => {
    try {
      const action = client_id ? "assign" : "unassign";
      // Optimistic update
      setAssignments((prev) => {
        const others = prev.filter((p) => p.ad_account_id !== ad_account_id);
        return client_id ? [...others, { ad_account_id, client_id, active: true }] : others;
      });
      const { data, error } = await supabase.functions.invoke("meta-assign-account", {
        body: { action, ad_account_id, client_id },
      });
      if (error) throw error;
      if ((data as any)?.erro) throw new Error((data as any).erro);
      toast.success(client_id ? tr('meta.conn.assigned') : tr('meta.conn.unassigned'));
    } catch (e: any) {
      toast.error(tr('meta.conn.fail', { msg: e.message }));
      await load();
    }
  };

  const bmName = useMemo(() => {
    const m = new Map(bms.map((b) => [b.id, b.name]));
    return (id: string | null) => (id ? m.get(id) || "—" : tr('meta.conn.noBm'));
  }, [bms]);

  const bmVerifiedMap = useMemo(() => {
    const m = new Map<string, boolean>();
    bms.forEach((b) => m.set(b.id, (b.verification_status || "").toLowerCase().includes("verified")));
    return m;
  }, [bms]);

  const currentClient = useMemo(() => {
    const m = new Map(assignments.map((a) => [a.ad_account_id, a.client_id]));
    return (accId: string) => m.get(accId) || null;
  }, [assignments]);

  // Contas realmente identificadas pela API (não arquivadas, vistas na última
  // sincronização e sem erro de permissão) — regra em src/lib/meta-account-stats.ts.
  const apiAccounts = useMemo(() => liveAccounts(accounts as any[]) as Account[], [accounts]);

  const staleCount = accounts.length - apiAccounts.length;


  const filtered = useMemo(() => {
    return apiAccounts.filter((a) => {

      // BM
      if (selectedBm === "none") { if (a.bm_id) return false; }
      else if (selectedBm !== "all" && a.bm_id !== selectedBm) return false;
      // Status
      if (filterStatus === "active" && a.status !== "active") return false;
      if (filterStatus === "blocked" && a.status === "active") return false;
      // Client
      const cId = currentClient(a.id);
      if (filterClient === "unassigned" && cId) return false;
      if (filterClient !== "all" && filterClient !== "unassigned" && cId !== filterClient) return false;
      // Score
      if (filterScore !== "all") {
        const lbl = a.score_label || "—";
        if (filterScore === "ok" && lbl !== "OK" && lbl !== "Bom" && (a.score || 0) < 70) return false;
        if (filterScore === "warn" && lbl !== tr('meta.conn.attention')) return false;
        if (filterScore === "crit" && lbl !== tr('meta.conn.critical')) return false;
      }
      if (search && !`${a.name} ${a.meta_account_id}`.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterOwnerBmId.trim()) {
        const q = filterOwnerBmId.trim().replace(/[^0-9]/g, "");
        if (!q) return false;
        // Mostrar contas compartilhadas COM a BM digitada (lista 'agencies' da conta).
        const shared = Array.isArray(a.shared_with_businesses) ? a.shared_with_businesses : [];
        const matchShared = shared.some((b: any) => String(b?.id || "").includes(q));
        if (!matchShared) return false;
      }
      return true;
    });
  }, [apiAccounts, selectedBm, filterStatus, filterClient, filterScore, search, currentClient, filterOwnerBmId]);

  const stats = useMemo(() => computeMetaStats(apiAccounts as any[], assignments), [apiAccounts, assignments]);


  const lastSyncAt = useMemo(() => {
    const dates = [
      ...bms.map((b) => b.last_synced_at),
      ...accounts.map((a: any) => a.last_synced_at),
    ].filter(Boolean) as string[];
    if (!dates.length) return null;
    return new Date(Math.max(...dates.map((d) => new Date(d).getTime())));
  }, [bms, accounts]);

  const hasFilters = filterStatus !== "all" || filterClient !== "all" || filterScore !== "all" || !!search || !!filterOwnerBmId.trim();
  const clearFilters = () => { setFilterStatus("all"); setFilterClient("all"); setFilterScore("all"); setSearch(""); setFilterOwnerBmId(""); };

  const stageEvents = useMemo(() => {
    const rows = Array.isArray(job?.errors) ? job.errors : [];
    return rows.filter((e: any) => e?.kind === "stage");
  }, [job?.errors]);

  const progressPct = job?.progress_total
    ? Math.min(100, Math.round((job.progress_current / job.progress_total) * 100))
    : 0;

  const stageStatusLabel = (status: string) => {
    if (status === "running") return "varrendo";
    if (status === "done") return "ok";
    if (status === "error") return "erro";
    if (status === "skipped") return "ignorado";
    return status;
  };

  const sidebarNode = (
    <BmSidebar
      bms={bms}
      accounts={apiAccounts}
      selected={selectedBm}
      onSelect={(v) => { setSelectedBm(v); setMobileBmOpen(false); }}
      onSyncBm={syncSingleBm}
      syncingBmId={syncingBmId}
    />
  );

  return (
    <div className="space-y-4">
      <TokenExpiryBanner />
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-display font-bold text-foreground">{tr('meta.conn.title')}</h2>
          <p className="text-xs text-muted-foreground">
            {lastSyncAt
              ? <>{tr('meta.conn.lastSync', { when: formatDistanceToNowStrict(lastSyncAt, { locale: getDateLocale() }) })}</>
              : tr('meta.conn.noSyncs')}
            {lastSyncAt && (Date.now() - lastSyncAt.getTime()) > 6 * 3600 * 1000 && (
              <Badge variant="secondary" className="ml-2 bg-yellow-500/15 text-yellow-400 border-yellow-500/30">stale</Badge>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <MetaBanReport bms={bms} accounts={apiAccounts} />
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              exportActiveAccountsCsv().catch((e) => toast.error(tr('meta.conn.exportActiveFail') + " " + (e?.message || e)));
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            {tr('meta.conn.exportActive')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              exportArchivedAccountsCsv().catch((e) => toast.error(tr('meta.conn.exportArchivedFail') + " " + (e?.message || e)));
            }}
          >
            <Download className="h-4 w-4 mr-2" />
            {tr('meta.conn.exportArchived')}
          </Button>
          <Button size="sm" disabled={syncing} onClick={sync}>
            <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? "animate-spin" : ""}`} />
            {syncing && job
              ? tr('meta.conn.syncingPct', { pct: job.progress_total ? Math.round((job.progress_current / job.progress_total) * 100) : 0 })
              : tr('meta.conn.syncAll')}
          </Button>
        </div>
      </div>

      <AreaResponsibles area="meta_connections" title={tr('meta.conn.owners')} />
      <AdsPermissionErrorsPanel refreshKey={bms.length + panelKey} onChanged={() => { setPanelKey((k) => k + 1); load(); }} />
      <ArchivedAccountsPanel refreshKey={bms.length + panelKey} />



      {/* Sync job progress */}
      {job && (
        <Card className="p-3 border-primary/40 bg-primary/5 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium">
              <RefreshCw className={`h-4 w-4 text-primary ${job.status === "running" ? "animate-spin" : ""}`} />
              {job.status === "completed" ? tr('meta.conn.done') :
               job.status === "failed" ? tr('meta.conn.syncFailed') :
               tr('meta.conn.bg')}
            </div>
            <Badge variant={job.status === "failed" ? "destructive" : "default"}>
              {tr('meta.conn.jobBadge', { n: job.synced_count, pct: progressPct })}
            </Badge>
          </div>
          {job.progress_total > 0 && (
            <div className="h-1.5 rounded-full bg-muted overflow-hidden">
              <div
                className={`h-full transition-all ${job.status === "failed" ? "bg-destructive" : "bg-primary"}`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          )}
          {job.message && (
            <p className="text-xs text-muted-foreground">
              {job.message.startsWith("Retry") && <AlertTriangle className="inline h-3 w-3 mr-1 text-yellow-400" />}
              {job.message}
            </p>
          )}
          {stageEvents.length > 0 && (
            <div className="grid gap-1.5 pt-1">
              {stageEvents.map((stage: any) => (
                <div key={stage.key} className="flex flex-wrap items-center gap-2 rounded-md border border-border/60 bg-background/40 px-2.5 py-2 text-xs">
                  <Badge
                    variant={stage.status === "error" ? "destructive" : stage.status === "done" ? "default" : "secondary"}
                    className="h-5"
                  >
                    {stageStatusLabel(stage.status)}
                  </Badge>
                  <span className="font-mono text-foreground">{stage.endpoint}</span>
                  {stage.token && <span className="text-muted-foreground">{stage.token}</span>}
                  {typeof stage.found === "number" && <span className="text-muted-foreground">{stage.found} encontradas</span>}
                  {stage.detail && <span className="min-w-0 flex-1 truncate text-muted-foreground">{stage.detail}</span>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* KPIs */}
      <MetaKpiBar
        active={stats.active}
        total={stats.total}
        blocked={stats.blocked}
        assigned={stats.assigned}
        unassigned={stats.unassigned}
      />

      {staleCount > 0 && (
        <p className="text-xs text-muted-foreground -mt-2">
          {tr('meta.conn.stale', { n: staleCount })}
        </p>
      )}


      <SystemUserHelp />

      {/* Mobile BM selector */}
      <div className="lg:hidden">
        <Sheet open={mobileBmOpen} onOpenChange={setMobileBmOpen}>
          <SheetTrigger asChild>
            <Button variant="outline" className="w-full justify-start gap-2">
              <Building2 className="h-4 w-4" />
              {selectedBm === "all" ? tr('meta.conn.allBms') : selectedBm === "none" ? tr('meta.conn.noBm') : bmName(selectedBm)}
              <span className="ml-auto text-xs text-muted-foreground">{tr('meta.conn.change')}</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] p-3">
            {sidebarNode}
          </SheetContent>
        </Sheet>
      </div>

      {/* Main layout */}
      <div className="grid lg:grid-cols-[260px_1fr] gap-4 items-start">
        <div className="hidden lg:block">{sidebarNode}</div>

        <div className="space-y-3 min-w-0">
          {/* Filters */}
          <Card className="p-3 space-y-2">
            <div className="flex flex-wrap gap-2 items-center">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  className="pl-9 h-9"
                  placeholder={tr('meta.conn.search')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger className="w-[140px] h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{tr('meta.conn.allStatus')}</SelectItem>
                  <SelectItem value="active">{tr('meta.conn.active')}</SelectItem>
                  <SelectItem value="blocked">{tr('meta.conn.blocked')}</SelectItem>
                </SelectContent>
              </Select>
              <Select value={filterClient} onValueChange={setFilterClient}>
                <SelectTrigger className="w-[180px] h-9"><SelectValue placeholder={tr('meta.conn.client')} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{tr('meta.conn.allClients')}</SelectItem>
                  <SelectItem value="unassigned">{tr('meta.conn.noClientDash')}</SelectItem>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={filterScore} onValueChange={setFilterScore}>
                <SelectTrigger className="w-[140px] h-9"><SelectValue placeholder={tr('meta.conn.health')} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{tr('meta.conn.allHealth')}</SelectItem>
                  <SelectItem value="ok">{tr('meta.conn.ok70')}</SelectItem>
                  <SelectItem value="warn">{tr('meta.conn.attention')}</SelectItem>
                  <SelectItem value="crit">{tr('meta.conn.critical')}</SelectItem>
                </SelectContent>
              </Select>
              <Input
                className="h-9 w-[220px] font-mono text-xs"
                placeholder={tr('meta.conn.sharedPh')}
                value={filterOwnerBmId}
                onChange={(e) => setFilterOwnerBmId(e.target.value)}
              />
            </div>

            {hasFilters && (
              <div className="flex flex-wrap gap-1.5 items-center pt-1">
                {filterStatus !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    {tr('meta.conn.statusLbl')} {filterStatus === "active" ? tr('meta.conn.active') : tr('meta.conn.blocked')}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterStatus("all")} />
                  </Badge>
                )}
                {filterClient !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    {tr('meta.conn.clientLbl')} {filterClient === "unassigned" ? tr('meta.conn.noClient') : clients.find((c) => c.id === filterClient)?.name}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterClient("all")} />
                  </Badge>
                )}
                {filterScore !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    {tr('meta.conn.healthLbl')} {filterScore === "ok" ? "OK" : filterScore === "warn" ? tr('meta.conn.attention') : tr('meta.conn.critical')}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterScore("all")} />
                  </Badge>
                )}
                {search && (
                  <Badge variant="secondary" className="gap-1">
                    "{search}"
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSearch("")} />
                  </Badge>
                )}
                {filterOwnerBmId.trim() && (
                  <Badge variant="secondary" className="gap-1">
                    {tr('meta.conn.sharedLbl')} <span className="font-mono">{filterOwnerBmId.trim()}</span>
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setFilterOwnerBmId("")} />
                  </Badge>
                )}
                <button onClick={clearFilters} className="text-xs text-muted-foreground hover:text-foreground ml-1">
                  {tr('meta.conn.clearAll')}
                </button>
              </div>
            )}
          </Card>

          {/* Result count */}
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>
              <ShieldCheck className="inline h-3 w-3 mr-1" />
              {filtered.length} {filtered.length === 1 ? tr('meta.conn.count1') : tr('meta.conn.countN')}
              {selectedBm !== "all" && <> {tr('meta.conn.inLbl')} <span className="text-foreground font-medium">{selectedBm === "none" ? tr('meta.conn.noBm') : bmName(selectedBm)}</span></>}
            </span>
          </div>

          {/* Account cards */}
          {loading ? (
            <div className="space-y-2.5">
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-[180px]" />)}
            </div>
          ) : filtered.length === 0 ? (
            <Card className="p-10 text-center">
              <Inbox className="h-10 w-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                {tr('meta.conn.none')}
                {hasFilters && <> {tr('meta.conn.withFilters')}</>}.
              </p>
              {hasFilters && (
                <Button size="sm" variant="ghost" className="mt-3" onClick={clearFilters}>{tr('meta.conn.clearFilters')}</Button>
              )}
            </Card>
          ) : (
            <div className="space-y-2.5">
              {filtered.map((a) => (
                <AccountCard
                  key={a.id}
                  account={a}
                  bmName={bmName(a.bm_id)}
                  bmVerified={a.bm_id ? bmVerifiedMap.get(a.bm_id) : false}
                  clients={clients}
                  currentClientId={currentClient(a.id)}
                  onAssign={(cid) => assign(a.id, cid)}
                  onOpenDetail={() => setDetail(a)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <AccountDetailSheet
        account={detail}
        bmName={detail ? bmName(detail.bm_id) : ""}
        clientName={detail ? clients.find((c) => c.id === currentClient(detail.id))?.name || null : null}
        onClose={() => setDetail(null)}
      />
    </div>
  );
}
