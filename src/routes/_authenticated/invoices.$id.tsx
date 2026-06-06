import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "sonner";
import { createNotification, logAudit } from "@/lib/notify";

export const Route = createFileRoute("/_authenticated/invoices/$id")({
  head: () => ({ meta: [{ title: "Invoice — VendorBridge" }] }),
  component: InvDetail,
});

function InvDetail() {
  const { id } = Route.useParams();
  const { userId, role } = useCurrentUser();
  const [iv, setIv] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [amount, setAmount] = useState(0);
  const [method, setMethod] = useState("bank_transfer");
  const [reference, setReference] = useState("");

  async function load() {
    const [{ data: i }, { data: p }] = await Promise.all([
      supabase.from("invoices").select("*, profiles:vendor_id(company_name,email,first_name,last_name), purchase_orders:po_id(po_number)").eq("id", id).maybeSingle(),
      supabase.from("payments").select("*").eq("invoice_id", id).order("payment_date", { ascending: false }),
    ]);
    setIv(i); setPayments(p ?? []); setLoading(false);
  }
  useEffect(() => { load(); }, [id]);

  async function setStatus(status: string) {
    if (!userId) return;
    await supabase.from("invoices").update({ status: status as any }).eq("id", id);
    if (iv?.vendor_id) {
      await createNotification({ user_id: iv.vendor_id, type: "invoice_status", title: `Invoice ${status}`, message: `Invoice ${iv.invoice_number} is now ${status}`, link: `/invoices/${id}` });
    }
    await logAudit(userId, "Invoice", `Invoice ${iv?.invoice_number} → ${status}`, { invoice_id: id });
    toast.success(`Marked ${status}`);
    load();
  }

  async function recordPayment() {
    if (!userId) return;
    if (amount <= 0) return toast.error("Enter an amount");
    await supabase.from("payments").insert({ invoice_id: id, amount, method, reference: reference || null });
    const paid = payments.reduce((s, p) => s + Number(p.amount), 0) + amount;
    if (paid >= Number(iv.total)) await supabase.from("invoices").update({ status: "paid" }).eq("id", id);
    await logAudit(userId, "Payment", `Recorded $${amount} payment on ${iv.invoice_number}`, { invoice_id: id });
    toast.success("Payment recorded");
    setAmount(0); setReference("");
    load();
  }

  if (loading) return <div className="max-w-4xl mx-auto space-y-3"><Skeleton className="h-12" /><Skeleton className="h-64" /></div>;
  if (!iv) return <div className="text-center py-12">Not found</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <PageHeader
        title={`Invoice ${iv.invoice_number}`}
        description={`${iv.profiles?.company_name ?? iv.profiles?.email} · ${iv.purchase_orders?.po_number ? "PO " + iv.purchase_orders.po_number : "Standalone"}`}
        actions={
          <>
            <StatusBadge status={iv.status} />
            {role === "admin" && iv.status === "pending" && (
              <>
                <Button variant="outline" onClick={() => setStatus("disputed")}>Dispute</Button>
                <Button onClick={() => setStatus("approved")}>Approve</Button>
              </>
            )}
          </>
        }
      />
      <Card><CardContent className="pt-6 grid sm:grid-cols-3 gap-4 text-sm">
        <div><p className="text-muted-foreground">Date</p><p>{new Date(iv.invoice_date).toLocaleDateString()}</p></div>
        <div><p className="text-muted-foreground">Due</p><p>{iv.due_date ? new Date(iv.due_date).toLocaleDateString() : "—"}</p></div>
        <div><p className="text-muted-foreground">Total</p><p className="font-semibold">${Number(iv.total).toLocaleString()}</p></div>
        <div><p className="text-muted-foreground">Subtotal</p><p>${Number(iv.subtotal).toLocaleString()}</p></div>
        <div><p className="text-muted-foreground">Tax</p><p>${Number(iv.tax).toLocaleString()}</p></div>
        {iv.attachment_url && <div><p className="text-muted-foreground">Attachment</p><a className="text-primary underline" href={iv.attachment_url} target="_blank" rel="noreferrer">View</a></div>}
        {iv.notes && <div className="sm:col-span-3"><p className="text-muted-foreground">Notes</p><p className="whitespace-pre-wrap">{iv.notes}</p></div>}
      </CardContent></Card>

      <Card><CardHeader><CardTitle className="text-base">Payments</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          {payments.length > 0 ? (
            <Table>
              <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Amount</TableHead><TableHead>Method</TableHead><TableHead>Reference</TableHead></TableRow></TableHeader>
              <TableBody>
                {payments.map((p) => (
                  <TableRow key={p.id}><TableCell>{new Date(p.payment_date).toLocaleDateString()}</TableCell><TableCell>${Number(p.amount).toLocaleString()}</TableCell><TableCell>{p.method ?? "—"}</TableCell><TableCell className="text-muted-foreground">{p.reference ?? "—"}</TableCell></TableRow>
                ))}
              </TableBody>
            </Table>
          ) : <p className="text-sm text-muted-foreground">No payments recorded.</p>}
          {role === "admin" && iv.status !== "paid" && (
            <div className="grid grid-cols-12 gap-2 items-end pt-3 border-t border-border">
              <div className="col-span-3"><Label>Amount</Label><Input type="number" step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
              <div className="col-span-3"><Label>Method</Label><Input value={method} onChange={(e) => setMethod(e.target.value)} /></div>
              <div className="col-span-4"><Label>Reference</Label><Input value={reference} onChange={(e) => setReference(e.target.value)} /></div>
              <div className="col-span-2"><Button className="w-full" onClick={recordPayment}>Record</Button></div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
