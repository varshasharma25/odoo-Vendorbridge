import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { createNotification, logAudit } from "@/lib/notify";

export const Route = createFileRoute("/_authenticated/invoices/new")({
  validateSearch: z.object({ po: z.string().optional() }),
  head: () => ({ meta: [{ title: "New Invoice — VendorBridge" }] }),
  component: NewInvoice,
});

function NewInvoice() {
  const { po: poId } = Route.useSearch();
  const { userId } = useCurrentUser();
  const navigate = useNavigate();
  const [po, setPo] = useState<any>(null);
  const [number, setNumber] = useState(`INV-${Date.now().toString().slice(-6)}`);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [due, setDue] = useState("");
  const [subtotal, setSubtotal] = useState(0);
  const [tax, setTax] = useState(0);
  const [notes, setNotes] = useState("");
  const [attachment, setAttachment] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!poId) return;
    (async () => {
      const { data } = await supabase.from("purchase_orders").select("*").eq("id", poId).maybeSingle();
      setPo(data);
      if (data) setSubtotal(Number(data.total));
    })();
  }, [poId]);

  const total = subtotal + tax;

  async function submit() {
    if (!userId) return;
    if (!number.trim()) return toast.error("Invoice number is required");
    setSaving(true);
    const { data: iv, error } = await supabase.from("invoices").insert({
      invoice_number: number, po_id: poId || null, vendor_id: userId,
      invoice_date: date, due_date: due || null, subtotal, tax, total,
      status: "pending", attachment_url: attachment || null, notes: notes || null,
    }).select().single();
    if (error || !iv) { setSaving(false); return toast.error(error?.message ?? "Failed"); }
    if (po?.created_by) {
      await createNotification({ user_id: po.created_by, type: "invoice_submitted", title: "Invoice submitted", message: `Invoice ${number} for PO ${po.po_number}`, link: `/invoices/${iv.id}` });
    }
    await logAudit(userId, "Invoice", `Submitted invoice ${number}`, { invoice_id: iv.id });
    toast.success("Invoice submitted");
    navigate({ to: "/invoices/$id", params: { id: iv.id } });
  }

  return (
    <div className="max-w-2xl mx-auto">
      <PageHeader title="Submit invoice" description={po ? `Against PO ${po.po_number}` : "Standalone invoice"} />
      <Card><CardHeader><CardTitle className="text-base">Invoice details</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div><Label>Invoice number *</Label><Input value={number} onChange={(e) => setNumber(e.target.value)} /></div>
          <div><Label>Invoice date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div><Label>Due date</Label><Input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></div>
          <div></div>
          <div><Label>Subtotal</Label><Input type="number" step="0.01" value={subtotal} onChange={(e) => setSubtotal(Number(e.target.value))} /></div>
          <div><Label>Tax</Label><Input type="number" step="0.01" value={tax} onChange={(e) => setTax(Number(e.target.value))} /></div>
          <div className="sm:col-span-2 flex justify-end pt-2 border-t border-border text-lg font-semibold">Total: ${total.toLocaleString()}</div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
          <div className="sm:col-span-2"><Label>Attachment URL</Label><Input value={attachment} onChange={(e) => setAttachment(e.target.value)} placeholder="https://…" /></div>
        </CardContent>
      </Card>
      <div className="flex justify-end mt-4"><Button disabled={saving} onClick={submit}>Submit invoice</Button></div>
    </div>
  );
}
