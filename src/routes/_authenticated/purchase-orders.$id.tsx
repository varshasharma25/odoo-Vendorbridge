import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Download } from "lucide-react";
import { toast } from "sonner";
import { logAudit } from "@/lib/notify";

export const Route = createFileRoute("/_authenticated/purchase-orders/$id")({
  head: () => ({ meta: [{ title: "Purchase Order — VendorBridge" }] }),
  component: PODetail,
});

function PODetail() {
  const { id } = Route.useParams();
  const { userId, role } = useCurrentUser();
  const [po, setPo] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    const [{ data: p }, { data: it }] = await Promise.all([
      supabase.from("purchase_orders").select("*, profiles:vendor_id(company_name,email,first_name,last_name)").eq("id", id).maybeSingle(),
      supabase.from("purchase_order_items").select("*").eq("po_id", id),
    ]);
    setPo(p); setItems(it ?? []); setLoading(false);
  }
  useEffect(() => { load(); }, [id]);

  async function updateStatus(status: string) {
    if (!userId) return;
    await supabase.from("purchase_orders").update({ status: status as any }).eq("id", id);
    await logAudit(userId, "PO", `PO ${po?.po_number} → ${status}`, { po_id: id });
    toast.success(`Marked ${status}`);
    load();
  }

  function downloadPDF() {
    const html = `<!DOCTYPE html><html><head><title>${po.po_number}</title>
      <style>body{font-family:system-ui;padding:40px;max-width:800px;margin:auto}h1{margin:0}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{text-align:left;padding:8px;border-bottom:1px solid #ddd}.right{text-align:right}.total{font-weight:600;font-size:18px}</style></head>
      <body><h1>Purchase Order</h1><p style="color:#666">${po.po_number} · ${new Date(po.created_at).toLocaleDateString()}</p>
      <h3>Vendor</h3><p>${po.profiles?.company_name ?? ""}<br>${po.profiles?.email ?? ""}</p>
      <h3>Delivery</h3><p>${po.delivery_address ?? "—"}</p>
      <table><thead><tr><th>Description</th><th>Qty</th><th class="right">Unit price</th><th class="right">Subtotal</th></tr></thead><tbody>
      ${items.map((i) => `<tr><td>${i.description}</td><td>${i.quantity}</td><td class="right">$${Number(i.unit_price).toFixed(2)}</td><td class="right">$${Number(i.subtotal).toFixed(2)}</td></tr>`).join("")}
      <tr><td colspan="3" class="right total">Total</td><td class="right total">$${Number(po.total).toLocaleString()}</td></tr>
      </tbody></table>
      <h3>Terms</h3><p>${po.terms ?? "—"}</p>
      <script>window.print()</script></body></html>`;
    const w = window.open("", "_blank");
    if (w) { w.document.write(html); w.document.close(); }
  }

  if (loading) return <div className="max-w-4xl mx-auto space-y-3"><Skeleton className="h-12" /><Skeleton className="h-64" /></div>;
  if (!po) return <div className="text-center py-12">Not found</div>;

  const isVendor = po.vendor_id === userId;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <PageHeader
        title={po.po_number}
        description={`Issued ${new Date(po.created_at).toLocaleDateString()} · ${po.profiles?.company_name ?? po.profiles?.email}`}
        actions={
          <>
            <StatusBadge status={po.status} />
            <Button variant="outline" onClick={downloadPDF}><Download className="h-4 w-4 mr-2" />PDF</Button>
            {isVendor && po.status === "issued" && <Button onClick={() => updateStatus("acknowledged")}>Acknowledge</Button>}
            {isVendor && po.status === "acknowledged" && <Button onClick={() => updateStatus("fulfilled")}>Mark fulfilled</Button>}
            {isVendor && (po.status === "issued" || po.status === "acknowledged") && (
              <Button asChild variant="outline"><Link to="/invoices/new" search={{ po: id }}>Submit invoice</Link></Button>
            )}
            {role === "admin" && po.status !== "cancelled" && po.status !== "fulfilled" && (
              <Button variant="outline" onClick={() => updateStatus("cancelled")}>Cancel</Button>
            )}
          </>
        }
      />
      <Card><CardHeader><CardTitle className="text-base">Items</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Description</TableHead><TableHead>Qty</TableHead><TableHead>Unit price</TableHead><TableHead className="text-right">Subtotal</TableHead></TableRow></TableHeader>
            <TableBody>
              {items.map((it) => (
                <TableRow key={it.id}><TableCell>{it.description}</TableCell><TableCell>{it.quantity}</TableCell><TableCell>${Number(it.unit_price).toFixed(2)}</TableCell><TableCell className="text-right">${Number(it.subtotal).toFixed(2)}</TableCell></TableRow>
              ))}
              <TableRow><TableCell colSpan={3} className="text-right font-semibold">Total</TableCell><TableCell className="text-right font-semibold">${Number(po.total).toLocaleString()}</TableCell></TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card><CardContent className="pt-6 grid sm:grid-cols-2 gap-4 text-sm">
        <div className="sm:col-span-2"><p className="text-muted-foreground">Delivery address</p><p>{po.delivery_address ?? "—"}</p></div>
        <div className="sm:col-span-2"><p className="text-muted-foreground">Terms</p><p className="whitespace-pre-wrap">{po.terms ?? "—"}</p></div>
      </CardContent></Card>
    </div>
  );
}
