import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export const Route = createFileRoute("/_authenticated/quotations/$id")({
  head: () => ({ meta: [{ title: "Quotation — VendorBridge" }] }),
  component: QDetail,
});

function QDetail() {
  const { id } = Route.useParams();
  const [q, setQ] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [{ data: qd }, { data: it }] = await Promise.all([
        supabase.from("quotations").select("*, rfqs:rfq_id(id,title), profiles:vendor_id(company_name,email,first_name,last_name)").eq("id", id).maybeSingle(),
        supabase.from("quotation_items").select("*").eq("quotation_id", id),
      ]);
      setQ(qd); setItems(it ?? []); setLoading(false);
    })();
  }, [id]);

  if (loading) return <div className="max-w-4xl mx-auto space-y-3"><Skeleton className="h-12" /><Skeleton className="h-64" /></div>;
  if (!q) return <div className="text-center py-12">Not found</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <PageHeader
        title={`Quotation for ${q.rfqs?.title}`}
        description={`From ${q.profiles?.company_name ?? q.profiles?.email}`}
        actions={<><StatusBadge status={q.status} /><Button asChild variant="outline"><Link to="/rfqs/$id" params={{ id: q.rfqs?.id }}>View RFQ</Link></Button></>}
      />
      <Card><CardHeader><CardTitle className="text-base">Line items</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader><TableRow><TableHead>Description</TableHead><TableHead>Qty</TableHead><TableHead>Unit price</TableHead><TableHead className="text-right">Subtotal</TableHead></TableRow></TableHeader>
            <TableBody>
              {items.map((it) => (
                <TableRow key={it.id}><TableCell>{it.description}</TableCell><TableCell>{it.quantity}</TableCell><TableCell>${Number(it.unit_price).toFixed(2)}</TableCell><TableCell className="text-right">${Number(it.subtotal).toFixed(2)}</TableCell></TableRow>
              ))}
              <TableRow><TableCell colSpan={3} className="text-right font-semibold">Total</TableCell><TableCell className="text-right font-semibold">${Number(q.total).toLocaleString()}</TableCell></TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Card><CardContent className="pt-6 grid sm:grid-cols-2 gap-4 text-sm">
        <div><p className="text-muted-foreground">Delivery</p><p className="font-medium">{q.delivery_days ? `${q.delivery_days} days` : "—"}</p></div>
        <div><p className="text-muted-foreground">Valid until</p><p className="font-medium">{q.validity_date ? new Date(q.validity_date).toLocaleDateString() : "—"}</p></div>
        <div className="sm:col-span-2"><p className="text-muted-foreground">Terms</p><p className="whitespace-pre-wrap">{q.terms ?? "—"}</p></div>
        <div className="sm:col-span-2"><p className="text-muted-foreground">Notes</p><p className="whitespace-pre-wrap">{q.notes ?? "—"}</p></div>
        {q.attachment_url && <div className="sm:col-span-2"><a className="text-primary underline" href={q.attachment_url} target="_blank" rel="noreferrer">Attachment</a></div>}
      </CardContent></Card>
    </div>
  );
}
