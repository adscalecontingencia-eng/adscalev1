import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  AlertOctagon,
  Building2,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Search,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";
import { tr } from "@/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  banReportCsvRows,
  buildBmBanReport,
  isBannedAdAccount,
  type BanReportAccount,
  type BanReportBm,
  type BmBanReportRow,
} from "@/lib/meta-ban-report";

type Filter = "all" | "bm" | "total" | "partial";

function csvText(rows: (string | number | null)[][]) {
  const escape = (value: string | number | null) => {
    if (value === null || value === undefined) return "";
    let text = String(value);
    // Impede que nomes de ativos sejam interpretados como fórmulas no Excel.
    if (/^[\t ]*[=+\-@]/.test(text)) text = `'${text}`;
    return /[",;\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return rows.map((row) => row.map(escape).join(";")).join("\r\n");
}

function exportCsv(rows: BmBanReportRow[]) {
  const blob = new Blob(["\ufeff" + csvText(banReportCsvRows(rows))], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `relatorio-banimentos-meta_${format(new Date(), "yyyy-MM-dd_HH-mm")}.csv`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function accountStatus(account: BanReportAccount) {
  if (account.account_status === 1) return tr("meta.banReport.active");
  if (account.account_status === 2) return tr("meta.banReport.banned");
  if (account.account_status === 101) return tr("meta.banReport.closed");
  return tr("meta.banReport.otherStatus", { code: account.account_status ?? "—" });
}

export default function MetaBanReport({
  bms,
  accounts,
}: {
  bms: BanReportBm[];
  accounts: BanReportAccount[];
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const report = useMemo(() => buildBmBanReport(bms, accounts), [bms, accounts]);
  const counts = useMemo(() => ({
    bm: report.filter((row) => row.bmBanned).length,
    affected: report.filter((row) => row.bannedAccounts.length > 0).length,
    total: report.filter((row) => row.accountScope === "all").length,
    accounts: report.reduce((sum, row) => sum + row.bannedAccounts.length, 0),
  }), [report]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return report.filter((row) => {
      if (filter === "bm" && !row.bmBanned) return false;
      if (filter === "total" && row.accountScope !== "all") return false;
      if (filter === "partial" && row.accountScope !== "partial") return false;
      if (!query) return true;
      const haystack = [
        row.bm.name,
        row.bm.meta_bm_id,
        ...row.accounts.flatMap((account) => [account.name, account.meta_account_id]),
      ].join(" ").toLowerCase();
      return haystack.includes(query);
    });
  }, [report, search, filter]);

  const toggle = (id: string) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button size="sm" variant="outline" className="gap-2">
          <ShieldAlert className="h-4 w-4 text-destructive" />
          {tr("meta.banReport.open")}
          {report.length > 0 && <Badge variant="destructive">{report.length}</Badge>}
        </Button>
      </SheetTrigger>
      <SheetContent className="w-full sm:max-w-4xl overflow-y-auto">
        <SheetHeader className="pr-8">
          <SheetTitle className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-destructive" />
            {tr("meta.banReport.title")}
          </SheetTitle>
          <SheetDescription>{tr("meta.banReport.desc")}</SheetDescription>
        </SheetHeader>

        <div className="mt-5 grid grid-cols-2 gap-2 md:grid-cols-4">
          <Card className="p-3">
            <p className="text-[11px] text-muted-foreground">{tr("meta.banReport.kpiBm")}</p>
            <p className="mt-1 text-2xl font-bold text-destructive">{counts.bm}</p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] text-muted-foreground">{tr("meta.banReport.kpiAffected")}</p>
            <p className="mt-1 text-2xl font-bold">{counts.affected}</p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] text-muted-foreground">{tr("meta.banReport.kpiTotal")}</p>
            <p className="mt-1 text-2xl font-bold">{counts.total}</p>
          </Card>
          <Card className="p-3">
            <p className="text-[11px] text-muted-foreground">{tr("meta.banReport.kpiAccounts")}</p>
            <p className="mt-1 text-2xl font-bold">{counts.accounts}</p>
          </Card>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tr("meta.banReport.search")}
              className="pl-9"
            />
          </div>
          <Select value={filter} onValueChange={(value) => setFilter(value as Filter)}>
            <SelectTrigger className="w-[210px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{tr("meta.banReport.filterAll")}</SelectItem>
              <SelectItem value="bm">{tr("meta.banReport.filterBm")}</SelectItem>
              <SelectItem value="total">{tr("meta.banReport.filterTotal")}</SelectItem>
              <SelectItem value="partial">{tr("meta.banReport.filterPartial")}</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            disabled={report.length === 0}
            onClick={() => {
              exportCsv(report);
              toast.success(tr("meta.banReport.exported"));
            }}
          >
            <Download className="mr-2 h-4 w-4" />
            {tr("meta.banReport.export")}
          </Button>
        </div>

        <div className="mt-4 space-y-3 pb-8">
          {filtered.length === 0 ? (
            <Card className="p-10 text-center">
              <ShieldAlert className="mx-auto mb-3 h-9 w-9 text-muted-foreground" />
              <p className="font-medium">{tr("meta.banReport.noResults")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{tr("meta.banReport.noResultsHint")}</p>
            </Card>
          ) : filtered.map((row) => {
            const isExpanded = expanded.has(row.bm.id);
            return (
              <Card key={row.bm.id} className="overflow-hidden border-border/80">
                <div className="p-4">
                  <div className="flex items-start gap-3">
                    <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-semibold text-foreground">{row.bm.name}</h3>
                        {row.bmBanned && (
                          <Badge variant="destructive" className="gap-1">
                            <AlertOctagon className="h-3 w-3" />
                            {tr("meta.banReport.bmBanned")}
                          </Badge>
                        )}
                        {row.accountScope === "all" && (
                          <Badge variant="destructive">{tr("meta.banReport.allBanned")}</Badge>
                        )}
                        {row.accountScope === "partial" && (
                          <Badge variant="secondary">{tr("meta.banReport.partial")}</Badge>
                        )}
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-foreground">ID: {row.bm.meta_bm_id}</p>
                      <p className="mt-2 text-xs text-muted-foreground">
                        {tr("meta.banReport.accountsSummary", {
                          banned: row.bannedAccounts.length,
                          active: row.activeAccounts.length,
                          total: row.accounts.length,
                        })}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" asChild title={tr("meta.banReport.openMeta")}>
                      <a
                        href={`https://business.facebook.com/settings/info?business_id=${row.bm.meta_bm_id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={tr("meta.banReport.openMeta")}
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </Button>
                  </div>

                  {row.accounts.length > 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-3 w-full justify-between"
                      onClick={() => toggle(row.bm.id)}
                      aria-expanded={isExpanded}
                    >
                      {tr("meta.banReport.accountDetails", { n: row.accounts.length })}
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </Button>
                  )}
                </div>

                {isExpanded && (
                  <div className="border-t border-border bg-background/40">
                    {row.accounts.map((account) => (
                      <div
                        key={account.id}
                        className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-border/60 px-4 py-3 last:border-0"
                      >
                        <div className="min-w-[180px] flex-1">
                          <p className="text-sm font-medium">{account.name}</p>
                          <p className="font-mono text-[11px] text-muted-foreground">{account.meta_account_id}</p>
                        </div>
                        <Badge variant={isBannedAdAccount(account) ? "destructive" : account.account_status === 1 ? "secondary" : "outline"}>
                          {accountStatus(account)}
                        </Badge>
                        {isBannedAdAccount(account) && (
                          <span className="w-full text-xs text-muted-foreground sm:w-auto sm:max-w-[260px] sm:truncate">
                            {tr("meta.banReport.reason")}: {account.disable_reason_label || tr("meta.banReport.unknownReason")}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </SheetContent>
    </Sheet>
  );
}
