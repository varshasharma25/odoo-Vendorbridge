import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { createNotification, logAudit } from "@/lib/notify";

export const Route = createFileRoute("/_authenticated/rfqs/$id")({
  head: () => ({ meta: [{ title: "RFQ — VendorBridge" }] }),
  component: RFQDetail,
});

function RFQDetail() {
  const { id } = Route.useParams();
  const { userId, role } = useCurrentUser();
  const navigate = useNavigate();
  const [rfq, setRfq] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [invited, setInvited] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const [{ data: r }, { data: it }, { data: inv }, { data: qs }] = await Promise.all([
      supabase.from("rfqs").select("*").eq("id", id).maybeSingle(),
      supabase.from("rfq_items").select("*").eq("rfq_id", id),
      supabase.from("rfq_vendors").select("vendor_id, profiles:vendor_id(id,first_name,last_name,company_name,email)").eq("rfq_id", id),
      supabase.from("quotations").select("id,vendor_id,total,status,delivery_days,created_at, profiles:vendor_id(company_name,first_name,last_name,email)").eq("rfq_id", id).order("total"),
    ]);
    setRfq(r); setItems(it ?? []); setInvited(inv ?? []); setQuotes(qs ?? []);
    setLoading(false);
  }
  useEffect(() => { load(); }, [id]);

  async function markAwarded(quoteId: string, vendorId: string) {
    if (!userId) return;
    await supabase.from("quotations").update({ status: "accepted" }).eq("id", quoteId);
    await supabase.from("rfqs").update({ status: "awarded" }).eq("id", id);
    await createNotification({ user_id: vendorId, type: "quote_accepted", title: "Quotation accepted", message: `Your quote for "${rfq?.title}" was accepted`, link: `/quotations/${quoteId}` });
    await logAudit(userId, "RFQ", `Awarded RFQ "${rfq?.title}"`, { rfq_id: id, quotation_id: quoteId });
    toast.success("RFQ awarded");
    load();
  }

  async function generatePO(quoteId: string, vendorId: string, total: number) {
    if (!userId) return;
    const { data: numRow } = await supabase.rpc("generate_po_number");
    const po_number = (numRow as string) ?? `PO-${Date.now()}`;
    const { data: po, error } = await supabase.from("purchase_orders").insert({
      po_number, quotation_id: quoteId, rfq_id: id, vendor_id: vendorId, total, status: "issued", created_by: userId,
    }).select().single();
    if (error || !po) return toast.error(error?.message ?? "Failed");

    const { data: qItems } = await supabase.from("quotation_items").select("*").eq("quotation_id", quoteId);
    if (qItems && qItems.length > 0) {
      await supabase.from("purchase_order_items").insert(qItems.map((q: any) => ({
        po_id: po.id, description: q.description, quantity: q.quantity, unit_price: q.unit_price, subtotal: q.subtotal,
      })));
    }
    await createNotification({ user_id: vendorId, type: "po_issued", title: "Purchase order issued", message: `PO ${po_number} has been issued to you`, link: `/purchase-orders/${po.id}` });
    await logAudit(userId, "PO", `Issued ${po_number}`, { po_id: po.id });
    toast.success(`Purchase order ${po_number} created`);
    navigate({ to: "/purchase-orders/$id", params: { id: po.id } });
  }

  if (loading) return <div className="max-w-5xl mx-auto space-y-3"><Skeleton className="h-12" /><Skeleton className="h-48" /><Skeleton className="h-48" /></div>;
  if (!rfq) return <div className="max-w-2xl mx-auto text-center py-12"><p>RFQ not found.</p></div>;

  const isAdmin = role === "admin";
  const alreadyQuoted = quotes.some((q) => q.vendor_id === userId);

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <PageHeader
        title={rfq.title}
        description={rfq.category ? `${rfq.category} · ${rfq.deadline ? "Due " + new Date(rfq.deadline).toLocaleDateString() : "No deadline"}` : undefined}
        actions={
          <>
            <StatusBadge status={rfq.status} />
            {!isAdmin && rfq.status === "open" && !alreadyQuoted && (
              <Button asChild><Link to="/quotations/new" search={{ rfq: id }}>Submit quotation</Link></Button>
            )}
          </>
        }
      />
      {rfq.description && <Card><CardContent className="pt-6 text-sm whitespace-pre-wrap">{rfq.description}</CardContent></Card>}

      <Card><CardHeader><CardTitle className="text-base">Line items</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Description</TableHead><TableHead>Qty</TableHead><TableHead>Unit</TableHead><TableHead>Specs</TableHead></TableRow></TableHeader>
            <TableBody>
              {items.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">No items</TableCell></TableRow>}
              {items.map((it) => (
                <TableRow key={it.id}><TableCell>{it.description}</TableCell><TableCell>{it.quantity}</TableCell><TableCell>{it.unit ?? "—"}</TableCell><TableCell className="text-muted-foreground">{it.specifications ?? "—"}</TableCell></TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {isAdmin && (
        <>
          <Card><CardHeader><CardTitle className="text-base">Invited vendors ({invited.length})</CardTitle></CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              {invited.length === 0 ? <p className="text-sm text-muted-foreground">None invited</p> :
                invited.map((v: any) => (
                  <span key={v.vendor_id} className="text-xs px-2 py-1 rounded-md bg-muted">{v.profiles?.company_name ?? v.profiles?.email ?? v.vendor_id.slice(0, 8)}</span>
                ))}
            </CardContent>
          </Card>

          <Card><CardHeader><CardTitle className="text-base">Quotations received ({quotes.length})</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader><TableRow><TableHead>Vendor</TableHead><TableHead>Total</TableHead><TableHead>Delivery</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {quotes.length === 0 && <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">No quotations yet</TableCell></TableRow>}
                  {quotes.map((q: any) => (
                    <TableRow key={q.id}>
                      <TableCell className="font-medium">{q.profiles?.company_name ?? q.profiles?.email}</TableCell>
                      <TableCell>${Number(q.total).toLocaleString()}</TableCell>
                      <TableCell>{q.delivery_days ? `${q.delivery_days}d` : "—"}</TableCell>
                      <TableCell><StatusBadge status={q.status} /></TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button variant="ghost" size="sm" asChild><Link to="/quotations/$id" params={{ id: q.id }}>View</Link></Button>
                        {q.status !== "accepted" && rfq.status !== "awarded" && (
                          <Button size="sm" onClick={() => markAwarded(q.id, q.vendor_id)}>Accept</Button>
                        )}
                        {q.status === "accepted" && (
                          <Button size="sm" variant="default" onClick={() => generatePO(q.id, q.vendor_id, Number(q.total))}>Create PO</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
