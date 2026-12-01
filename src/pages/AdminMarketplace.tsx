import { getNumberLocale } from "@/i18n/format";
import { tr } from '@/i18n';
import React, { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pencil, Trash2, Plus, Boxes, ShoppingBag, Package, ImageIcon, RefreshCw } from "lucide-react";
import { toast } from "sonner";

interface Product {
  id: string;
  name: string;
  slug: string;
  category: string;
  subcategory: string | null;
  country: string | null;
  description: string | null;
  warranty_terms: string | null;
  tags: string[] | null;
  cost_price: number;
  sale_price: number;
  discount_price: number | null;
  is_featured: boolean;
  is_new: boolean;
  active: boolean;
  image_url: string | null;
  sort_order: number;
}

interface Stock {
  id: string;
  product_id: string;
  payload: any;
  status: string;
  created_at: string;
  notes: string | null;
}

const fmtBRL = (n: number) =>
  new Intl.NumberFormat(getNumberLocale(), { style: "currency", currency: "BRL" }).format(n || 0);

const emptyProduct: Partial<Product> = {
  name: "",
  slug: "",
  category: "BM Facebook",
  subcategory: "",
  country: "BR",
  description: "",
  warranty_terms: "",
  tags: [],
  cost_price: 0,
  sale_price: 0,
  discount_price: null,
  is_featured: false,
  is_new: true,
  active: true,
  image_url: "",
  sort_order: 0,
};

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

const AdminMarketplace: React.FC = () => {
  const [tab, setTab] = useState<"products" | "stock" | "orders">("products");
  const [products, setProducts] = useState<Product[]>([]);
  const [stockMap, setStockMap] = useState<Record<string, { disp: number; res: number; ent: number }>>({});
  const [editing, setEditing] = useState<Partial<Product> | null>(null);
  const [stockFor, setStockFor] = useState<Product | null>(null);
  const [stockItems, setStockItems] = useState<Stock[]>([]);
  const [bulkText, setBulkText] = useState("");
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshProducts = async () => {
    const { data } = await supabase
      .from("products")
      .select("id,name,slug,category,subcategory,country,description,warranty_terms,tags,sale_price,discount_price,is_featured,is_new,active,image_url,sort_order,created_at,updated_at")
      .order("sort_order").order("created_at", { ascending: false });
    const base = ((data as any[]) || []).map((p) => ({ ...p, cost_price: 0 })) as Product[];

    // Admin/support-only helper returns cost_price separately
    const { data: costs } = await supabase.rpc("get_product_costs");
    const costMap = new Map<string, number>();
    ((costs as any[]) || []).forEach((c) => costMap.set(c.id, Number(c.cost_price) || 0));
    base.forEach((p) => { p.cost_price = costMap.get(p.id) ?? 0; });
    setProducts(base);

    const { data: stocks } = await supabase.from("product_stock").select("product_id, status");
    const m: Record<string, { disp: number; res: number; ent: number }> = {};
    (stocks || []).forEach((s: any) => {
      m[s.product_id] = m[s.product_id] || { disp: 0, res: 0, ent: 0 };
      if (s.status === "disponivel") m[s.product_id].disp++;
      else if (s.status === "reservado") m[s.product_id].res++;
      else if (s.status === "entregue") m[s.product_id].ent++;
    });
    setStockMap(m);
  };

  const refreshStockFor = async (productId: string) => {
    const { data } = await supabase
      .from("product_stock")
      .select("*")
      .eq("product_id", productId)
      .order("created_at", { ascending: false });
    setStockItems((data as Stock[]) || []);
  };

  const refreshOrders = async () => {
    const [{ data }, directory] = await Promise.all([
      supabase.from("orders")
        .select("*, clients(name, email), order_items(*, products(name)), payments(*)")
        .order("created_at", { ascending: false }).limit(200),
      supabase.rpc("get_staff_client_directory"),
    ]);
    const byId = new Map((directory.data ?? []).map(c => [c.id, c]));
    setOrders((data || []).map(r => ({ ...r, clients: r.clients ?? byId.get(r.client_id) ?? null })));
  };

  useEffect(() => {
    refreshProducts();
    refreshOrders();
  }, []);

  useEffect(() => {
    if (stockFor) refreshStockFor(stockFor.id);
  }, [stockFor]);

  const saveProduct = async () => {
    if (!editing?.name || !editing?.category) {
      toast.error(tr('amk.nameCatReq'));
      return;
    }
    setLoading(true);
    const payload = {
      name: editing.name,
      slug: editing.slug || slugify(editing.name),
      category: editing.category,
      subcategory: editing.subcategory || null,
      country: editing.country || null,
      description: editing.description || null,
      warranty_terms: editing.warranty_terms || null,
      tags: editing.tags || [],
      cost_price: Number(editing.cost_price) || 0,
      sale_price: Number(editing.sale_price) || 0,
      discount_price: editing.discount_price ? Number(editing.discount_price) : null,
      is_featured: !!editing.is_featured,
      is_new: !!editing.is_new,
      active: editing.active ?? true,
      image_url: editing.image_url || null,
      sort_order: Number(editing.sort_order) || 0,
    };
    const { error } = editing.id
      ? await supabase.from("products").update(payload).eq("id", editing.id)
      : await supabase.from("products").insert(payload);
    setLoading(false);
    if (error) toast.error(error.message);
    else {
      toast.success(editing.id ? tr('amk.updated') : tr('amk.created'));
      setEditing(null);
      refreshProducts();
    }
  };

  const deleteProduct = async (p: Product) => {
    if (!confirm(tr('amk.confirmDel', { name: p.name }))) return;
    const { error } = await supabase.from("products").delete().eq("id", p.id);
    if (error) toast.error(error.message);
    else {
      toast.success(tr('amk.deleted'));
      refreshProducts();
    }
  };

  const uploadImage = async (file: File) => {
    if (!editing) return;
    const ext = file.name.split(".").pop();
    const path = `${(editing.slug || slugify(editing.name || "img"))}-${Date.now()}.${ext}`;
    const { error: upErr } = await supabase.storage.from("product-images").upload(path, file, { upsert: true });
    if (upErr) {
      toast.error(tr('amk.imgErr', { msg: upErr.message }));
      return;
    }
    const { data } = supabase.storage.from("product-images").getPublicUrl(path);
    setEditing({ ...editing, image_url: data.publicUrl });
    toast.success(tr('amk.imgSent'));
  };

  const addBulkStock = async () => {
    if (!stockFor) return;
    const lines = bulkText.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return;
    const rows = lines.map((line) => {
      let payload: any;
      try {
        payload = JSON.parse(line);
      } catch {
        // Fallback: parse "email|password|extra"
        const parts = line.split("|").map((p) => p.trim());
        payload = { email: parts[0], password: parts[1] || "", extra: parts.slice(2).join(" | ") || undefined };
      }
      return { product_id: stockFor.id, payload, status: "disponivel" };
    });
    const { error } = await supabase.from("product_stock").insert(rows);
    if (error) toast.error(error.message);
    else {
      toast.success(tr('amk.unitsAdded', { n: rows.length }));
      setBulkText("");
      refreshStockFor(stockFor.id);
      refreshProducts();
    }
  };

  const deleteStockItem = async (id: string) => {
    if (!confirm(tr('amk.removeUnit'))) return;
    const { error } = await supabase.from("product_stock").delete().eq("id", id);
    if (error) toast.error(error.message);
    else {
      if (stockFor) refreshStockFor(stockFor.id);
      refreshProducts();
    }
  };

  const replaceAsset = async (s: Stock) => {
    if (!stockFor) return;
    const cost = Number(stockFor.cost_price) || 0;
    if (!confirm(tr('amk.confirmReplace', { name: stockFor.name, cost: fmtBRL(cost) }))) return;

    const today = new Date().toISOString().slice(0, 10);
    const { error: txErr } = await supabase.from("transactions").insert({
      date: today,
      type: "gasto",
      category: stockFor.category,
      subcategory: stockFor.subcategory || null,
      description: `Reposição de ativo: ${stockFor.name}`,
      amount: cost,
      quantidade: 1,
      custo_produto: cost,
    });
    if (txErr) {
      toast.error(tr('amk.txErr', { msg: txErr.message }));
      return;
    }

    const { error: delErr } = await supabase.from("product_stock").delete().eq("id", s.id);
    if (delErr) {
      toast.error(tr('amk.delErr', { msg: delErr.message }));
      return;
    }

    toast.success(tr('amk.replaced', { cost: fmtBRL(cost) }));
    refreshStockFor(stockFor.id);
    refreshProducts();
  };


  return (
    <div className="space-y-4">
      <Tabs value={tab} onValueChange={(v) => setTab(v as any)}>
        <TabsList>
          <TabsTrigger value="products">
            <Boxes size={14} className="mr-1.5" /> {tr('amk.products')}
          </TabsTrigger>
          <TabsTrigger value="stock">
            <Package size={14} className="mr-1.5" /> {tr('amk.stock')}
          </TabsTrigger>
          <TabsTrigger value="orders">
            <ShoppingBag size={14} className="mr-1.5" /> {tr('amk.orders')}
          </TabsTrigger>
        </TabsList>

        {/* PRODUTOS */}
        <TabsContent value="products" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-display font-semibold">{tr('amk.catalog')}</h2>
            <Button onClick={() => setEditing({ ...emptyProduct })}>
              <Plus size={14} className="mr-1.5" /> {tr('amk.newProduct')}
            </Button>
          </div>

          <div className="rounded-xl border border-border/60 bg-card/60 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr('amk.name')}</TableHead>
                  <TableHead>{tr('amk.category')}</TableHead>
                  <TableHead>{tr('amk.country')}</TableHead>
                  <TableHead>{tr('amk.cost')}</TableHead>
                  <TableHead>{tr('amk.sale')}</TableHead>
                  <TableHead>{tr('amk.margin')}</TableHead>
                  <TableHead>{tr('amk.stock')}</TableHead>
                  <TableHead>{tr('amk.status')}</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((p) => {
                  const final = p.discount_price ?? p.sale_price;
                  const margin = final - p.cost_price;
                  const marginPct = p.cost_price ? Math.round((margin / final) * 100) : 0;
                  const s = stockMap[p.id] || { disp: 0, res: 0, ent: 0 };
                  return (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.category}</TableCell>
                      <TableCell>{p.country || "—"}</TableCell>
                      <TableCell>{fmtBRL(p.cost_price)}</TableCell>
                      <TableCell>{fmtBRL(final)}</TableCell>
                      <TableCell>
                        <span className="text-emerald-400">{fmtBRL(margin)} ({marginPct}%)</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-xs">
                          <span className="text-emerald-400">{s.disp}</span> /{" "}
                          <span className="text-amber-400">{s.res}</span> /{" "}
                          <span className="text-muted-foreground">{s.ent}</span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {p.active ? <Badge variant="secondary">ativo</Badge> : <Badge variant="outline">inativo</Badge>}
                          {p.is_featured && <Badge>destaque</Badge>}
                          {p.is_new && <Badge variant="outline">novo</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" onClick={() => setEditing(p)}>
                            <Pencil size={14} />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => { setStockFor(p); setTab("stock"); }}>
                            <Package size={14} />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteProduct(p)}>
                            <Trash2 size={14} className="text-destructive" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {products.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center text-muted-foreground text-sm py-8">
                      {tr('amk.noProducts')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          <p className="text-[11px] text-muted-foreground" dangerouslySetInnerHTML={{ __html: tr('amk.legend') }} />
        </TabsContent>

        {/* ESTOQUE */}
        <TabsContent value="stock" className="space-y-4">
          <div className="flex items-center gap-3">
            <Label className="text-sm">{tr('amk.product')}</Label>
            <Select value={stockFor?.id || ""} onValueChange={(id) => setStockFor(products.find((p) => p.id === id) || null)}>
              <SelectTrigger className="w-72">
                <SelectValue placeholder={tr('amk.selectProduct')} />
              </SelectTrigger>
              <SelectContent>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {stockFor && (
            <>
              <div className="bg-card/60 border border-border/60 rounded-xl p-4 space-y-2">
                <Label className="text-sm">{tr('amk.bulk')}</Label>
                <p className="text-[11px] text-muted-foreground">
                  {tr('amk.bulkA')} (<code>{"{\"email\":\"x\",\"password\":\"y\"}"}</code>) {tr('amk.bulkB')} <code>{tr('amk.bulkFmt')}</code>.
                </p>
                <Textarea
                  rows={5}
                  value={bulkText}
                  onChange={(e) => setBulkText(e.target.value)}
                  placeholder={tr('amk.bulkPh')}
                />
                <Button onClick={addBulkStock} size="sm">
                  <Plus size={14} className="mr-1.5" /> {tr('amk.add')}
                </Button>
              </div>

              <div className="rounded-xl border border-border/60 bg-card/60 overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{tr('amk.status')}</TableHead>
                      <TableHead>{tr('amk.payload')}</TableHead>
                      <TableHead>{tr('amk.createdCol')}</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {stockItems.map((s) => (
                      <TableRow key={s.id}>
                        <TableCell>
                          <Badge variant={s.status === "disponivel" ? "secondary" : "outline"}>{tr(`mk.status.${s.status}`, { defaultValue: s.status })}</Badge>
                        </TableCell>
                        <TableCell>
                          <code className="text-[11px] text-muted-foreground line-clamp-1 max-w-md inline-block">
                            {JSON.stringify(s.payload)}
                          </code>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(s.created_at).toLocaleString(getNumberLocale())}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 justify-end">
                            {s.status === "disponivel" && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => replaceAsset(s)}
                                className="h-7 text-[11px] gap-1 border-primary/40 text-primary hover:bg-primary/10"
                                title={tr('amk.replaceTitle')}
                              >
                                <RefreshCw size={12} /> {tr('amk.replace')}
                              </Button>
                            )}
                            <Button variant="ghost" size="icon" onClick={() => deleteStockItem(s.id)}>
                              <Trash2 size={14} className="text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                    {stockItems.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={4} className="text-center text-muted-foreground text-sm py-6">
                          {tr('amk.noStock')}
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </TabsContent>

        {/* PEDIDOS */}
        <TabsContent value="orders" className="space-y-4">
          <div className="rounded-xl border border-border/60 bg-card/60 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{tr('amk.date')}</TableHead>
                  <TableHead>{tr('amk.client')}</TableHead>
                  <TableHead>{tr('amk.items')}</TableHead>
                  <TableHead>{tr('amk.total')}</TableHead>
                  <TableHead>{tr('amk.status')}</TableHead>
                  <TableHead>{tr('amk.delivery')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell className="text-xs">{new Date(o.created_at).toLocaleString(getNumberLocale())}</TableCell>
                    <TableCell>{o.clients?.name || "—"}</TableCell>
                    <TableCell className="text-xs">
                      {(o.order_items || []).map((it: any) => `${it.quantity}× ${it.products?.name || ""}`).join(" • ")}
                    </TableCell>
                    <TableCell className="font-semibold text-primary">{fmtBRL(o.total)}</TableCell>
                    <TableCell><Badge variant="outline">{tr(`mk.status.${o.status}`, { defaultValue: o.status })}</Badge></TableCell>
                    <TableCell><Badge variant="secondary">{o.delivery_mode}</Badge></TableCell>
                  </TableRow>
                ))}
                {orders.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground text-sm py-8">
                      {tr('amk.noOrders')}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal Produto */}
      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing?.id ? tr('amk.editProduct') : tr('amk.newProduct')}</DialogTitle>
          </DialogHeader>
          {editing && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">{tr('amk.nameReq')}</Label>
                  <Input value={editing.name || ""} onChange={(e) => setEditing({ ...editing, name: e.target.value, slug: editing.slug || slugify(e.target.value) })} />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.slug')}</Label>
                  <Input value={editing.slug || ""} onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })} />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.categoryReq')}</Label>
                  <Input value={editing.category || ""} onChange={(e) => setEditing({ ...editing, category: e.target.value })} placeholder="BM Facebook, TikTok Ads, Perfil Facebook, Proxy, Google Ads" />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.subcategory')}</Label>
                  <Input value={editing.subcategory || ""} onChange={(e) => setEditing({ ...editing, subcategory: e.target.value })} />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.country')}</Label>
                  <Input value={editing.country || ""} onChange={(e) => setEditing({ ...editing, country: e.target.value })} placeholder="BR / US / LATAM" />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.tags')}</Label>
                  <Input
                    value={(editing.tags || []).join(", ")}
                    onChange={(e) => setEditing({ ...editing, tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) })}
                  />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.costBrl')}</Label>
                  <Input type="number" step="0.01" value={editing.cost_price ?? 0} onChange={(e) => setEditing({ ...editing, cost_price: Number(e.target.value) })} />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.priceReq')}</Label>
                  <Input type="number" step="0.01" value={editing.sale_price ?? 0} onChange={(e) => setEditing({ ...editing, sale_price: Number(e.target.value) })} />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.discount')}</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editing.discount_price ?? ""}
                    onChange={(e) => setEditing({ ...editing, discount_price: e.target.value ? Number(e.target.value) : null })}
                  />
                </div>
                <div>
                  <Label className="text-xs">{tr('amk.sort')}</Label>
                  <Input type="number" value={editing.sort_order ?? 0} onChange={(e) => setEditing({ ...editing, sort_order: Number(e.target.value) })} />
                </div>
              </div>

              <div>
                <Label className="text-xs">{tr('amk.descLabel')}</Label>
                <Textarea rows={4} value={editing.description || ""} onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder={tr('amk.descPh')} />
              </div>

              <div>
                <Label className="text-xs">{tr('amk.warranty')}</Label>
                <Textarea rows={4} value={editing.warranty_terms || ""} onChange={(e) => setEditing({ ...editing, warranty_terms: e.target.value })}
                  placeholder={tr('amk.warrantyPh')} />
              </div>

              <div>
                <Label className="text-xs flex items-center gap-2"><ImageIcon size={12} /> {tr('amk.image')}</Label>
                <div className="flex items-center gap-3 mt-1">
                  <Input type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && uploadImage(e.target.files[0])} />
                  {editing.image_url && <img src={editing.image_url} alt="" className="w-12 h-12 rounded object-cover border border-border" />}
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-2"><Switch checked={!!editing.active} onCheckedChange={(v) => setEditing({ ...editing, active: v })} /> <span className="text-xs">{tr('amk.active')}</span></label>
                <label className="flex items-center gap-2"><Switch checked={!!editing.is_featured} onCheckedChange={(v) => setEditing({ ...editing, is_featured: v })} /> <span className="text-xs">{tr('amk.featured')}</span></label>
                <label className="flex items-center gap-2"><Switch checked={!!editing.is_new} onCheckedChange={(v) => setEditing({ ...editing, is_new: v })} /> <span className="text-xs">{tr('amk.novelty')}</span></label>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>{tr('amk.cancel')}</Button>
            <Button onClick={saveProduct} disabled={loading}>{loading ? tr('amk.saving') : tr('amk.save')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminMarketplace;
