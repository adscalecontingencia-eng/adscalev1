import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Allowlist explícita de tabelas e colunas permitidas para consultas estruturadas e parametrizadas.
// Execução de SQL bruto foi desativada por segurança.
const ALLOWED_TABLES: Record<string, readonly string[]> = {
  transactions: ["id", "date", "type", "category", "description", "amount", "client_id", "status", "due_date", "paid_at", "payment_method", "quantidade", "valor_venda", "custo_produto"],
  commissions: ["id", "client_id", "date", "amount", "ad_spend", "type", "status", "billing_week_start", "billing_week_end", "percentual_aplicado", "valor_pago", "valor_pendente"],
  clients: ["id", "name", "company_name", "email", "payment_type", "percentage_value", "fixed_value", "approval_status", "is_agency", "created_at"],
  partners: ["id", "name", "email", "commission_pct", "status", "created_at"],
  partner_commissions: ["id", "partner_id", "client_id", "base_amount", "pct_applied", "amount", "status", "paid_at", "created_at"],
  meta_ad_accounts: ["id", "meta_account_id", "name", "status", "account_status", "currency", "amount_spent", "bm_id", "archived_at", "last_synced_at"],
  meta_business_managers: ["id", "meta_bm_id", "name", "status", "created_at"],
  meta_ad_insights: ["id", "ad_account_id", "date", "spend", "impressions", "clicks", "currency", "spend_original", "fx_rate"],
  marketplace_products: ["id", "name", "category", "price", "status", "created_at"],
  marketplace_orders: ["id", "product_id", "amount", "status", "paid_at", "created_at"],
  product_stock: ["id", "product_id", "status", "created_at"],
  commission_tiers: ["id", "name", "min_spend", "percentage", "created_at"],
};

const ALLOWED_OPS = new Set(["eq", "neq", "gt", "gte", "lt", "lte", "ilike", "is", "in"]);
const MAX_LIMIT = 500;

const genericError = (status: number, msg: string) =>
  new Response(JSON.stringify({ erro: msg }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

interface StructuredFilter {
  coluna: string;
  op?: string;
  valor: unknown;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    if (req.method !== "POST") return genericError(405, "Método não permitido. Use POST.");

    const body = await req.json().catch(() => ({}));
    const { chave, sql, tabela, colunas, filtros, ordem, limite } = body || {};

    const secretKey = Deno.env.get("N8N_SECRET_KEY");
    if (!chave || !secretKey || chave !== secretKey) return genericError(401, "Chave secreta inválida");

    if (sql !== undefined) {
      return genericError(
        400,
        "Execução de SQL bruto desativada por segurança. Envie parâmetros estruturados: tabela, colunas, filtros, ordem e limite.",
      );
    }

    if (typeof tabela !== "string" || !Object.prototype.hasOwnProperty.call(ALLOWED_TABLES, tabela)) {
      return genericError(403, "Tabela não permitida");
    }
    const allowedCols = ALLOWED_TABLES[tabela];
    const allowedColSet = new Set(allowedCols);

    let selectedCols: string[] = [...allowedCols];
    if (Array.isArray(colunas) && colunas.length > 0) {
      for (const c of colunas) {
        if (typeof c !== "string" || !allowedColSet.has(c)) {
          return genericError(400, "Coluna inválida ou não permitida");
        }
      }
      selectedCols = colunas;
    }

    const rowLimit = Math.min(MAX_LIMIT, Math.max(1, Number(limite) || 100));

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    let query: any = admin.from(tabela).select(selectedCols.join(",")).limit(rowLimit);

    if (Array.isArray(filtros)) {
      if (filtros.length > 20) return genericError(400, "Muitos filtros");
      for (const f of filtros as StructuredFilter[]) {
        if (!f || typeof f.coluna !== "string" || !allowedColSet.has(f.coluna)) {
          return genericError(400, "Coluna de filtro inválida");
        }
        const op = typeof f.op === "string" ? f.op.toLowerCase() : "eq";
        if (!ALLOWED_OPS.has(op)) return genericError(400, "Operador de filtro inválido");
        if (op === "in") {
          if (!Array.isArray(f.valor) || f.valor.length > 100) return genericError(400, "Valor inválido para operador 'in'");
          query = query.in(f.coluna, f.valor);
        } else {
          query = query[op](f.coluna, f.valor);
        }
      }
    }

    if (ordem && typeof ordem === "object") {
      const col = (ordem as { coluna?: unknown }).coluna;
      const asc = (ordem as { asc?: unknown }).asc !== false;
      if (typeof col !== "string" || !allowedColSet.has(col)) {
        return genericError(400, "Coluna de ordenação inválida");
      }
      query = query.order(col, { ascending: asc });
    }

    const { data, error } = await query;
    if (error) {
      console.error("[executar-sql] query error:", error.message);
      return genericError(400, "Falha ao executar a consulta");
    }

    return new Response(JSON.stringify({ dados: data ?? [], total: (data ?? []).length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[executar-sql] handler error:", (err as Error).message);
    return genericError(500, "Erro interno. Tente novamente.");
  }
});
