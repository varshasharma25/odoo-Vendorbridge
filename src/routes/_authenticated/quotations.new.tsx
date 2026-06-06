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

export const Route = createFileRoute("/_authenticated/quotations/new")({
  validateSearch: z.object({ rfq: z.string().optional() }),
  head: () => ({ meta: [{ title: "Submit Quotation — VendorBridge" }] }),
  component: NewQuotation,
});

function NewQuotation() {
  const { rfq: rfqId } = Route.useSearch();
  const { userId } = useCurrentUser();
  const navigate = useNavigate();
  const [rfq, setRfq] = useState<any>(null);
  const [rfqItems, setRfqItems] = useState<any[]>([]);
  const [prices, setPrices] = useState<Record<string, number>>({});
  const [days, setDays] = useState<number>(7);
  const [validity, setValidity] = useState("");
  const [terms, setTerms] = useState("");
  const [notes, setNotes] = useState("");
  const [attachment, setAttachment] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!rfqId) return;
    (async () => {
      const [{ data: r }, { data: it }] = await Promise.all([
        supabase.from("rfqs").select("*").eq("id", rfqId).maybeSingle(),
        supabase.from("rfq_items").select("*").eq("rfq_id", rfqId),
      ]);
      setRfq(r); setRfqItems(it ?? []);
    })();
  }, [rfqId]);

  if (!rfqId) return <div className="max-w-2xl mx-auto text-center py-12"><p>Please open this page from an RFQ.</p></div>;

  const total = rfqItems.reduce((s, it) => s + (prices[it.id] ?? 0) * Number(it.quantity), 0);

  async function submit(status: "draft" | "submitted") {
    if (!userId || !rfqId) return;
    setSaving(true);
    const { data: q, error } = await supabase.from("quotations").insert({
      rfq_id: rfqId, vendor_id: userId, total, delivery_days: days,
      validity_date: validity || null, terms: terms || null, notes: notes || null, attachment_url: attachment || null, status,
    }).select().single();
    if (error || !q) { setSaving(false); return toast.error(error?.message ?? "Failed"); }

    const lineItems = rfqItems.filter((it) => (prices[it.id] ?? 0) > 0).map((it) => ({
      quotation_id: q.id, rfq_item_id: it.id, description: it.description,
      quantity: Number(it.quantity), unit_price: prices[it.id], subtotal: prices[it.id] * Number(it.quantity),
    }));
    if (lineItems.length > 0) await supabase.from("quotation_items").insert(lineItems);

    if (status === "submitted" && rfq?.created_by) {
      await createNotification({ user_id: rfq.created_by, type: "quote_received", title: "New quotation received", message: `A vendor submitted a quote for "${rfq.title}"`, link: `/quotations/${q.id}` });
    }
    await logAudit(userId, "Quotation", `${status === "submitted" ? "Submitted" : "Saved draft"} quotation for "${rfq?.title}"`, { quotation_id: q.id });
    toast.success(status === "submitted" ? "Quotation submitted" : "Draft saved");
    navigate({ to: "/quotations/$id", params: { id: q.id } });
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Submit quotation" description={rfq?.title ?? ""} />
      <div className="grid gap-4">
        <Card><CardHeader><CardTitle className="text-base">Line item pricing</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {rfqItems.length === 0 && <p className="text-sm text-muted-foreground">No line items on this RFQ.</p>}
            {rfqItems.map((it) => (
              <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                <div className="col-span-6"><p className="text-sm font-medium">{it.description}</p><p className="text-xs text-muted-foreground">Qty {it.quantity} {it.unit ?? ""}</p></div>
                <div className="col-span-3"><Input type="number" min={0} step="0.01" placeholder="Unit price" value={prices[it.id] ?? ""} onChange={(e) => setPrices({ ...prices, [it.id]: Number(e.target.value) })} /></div>
                <div className="col-span-3 text-right text-sm font-medium">${((prices[it.id] ?? 0) * Number(it.quantity)).toLocaleString()}</div>
              </div>
            ))}
            <div className="flex justify-end pt-3 border-t border-border"><div className="text-lg font-semibold">Total: ${total.toLocaleString()}</div></div>
          </CardContent>
        </Card>
        <Card><CardHeader><CardTitle className="text-base">Terms</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div><Label>Delivery (days)</Label><Input type="number" min={1} value={days} onChange={(e) => setDays(Number(e.target.value))} /></div>
            <div><Label>Validity until</Label><Input type="date" value={validity} onChange={(e) => setValidity(e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Terms & conditions</Label><Textarea rows={2} value={terms} onChange={(e) => setTerms(e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Notes</Label><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Attachment URL</Label><Input value={attachment} onChange={(e) => setAttachment(e.target.value)} placeholder="https://…" /></div>
          </CardContent>
        </Card>
        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={() => submit("draft")}>Save draft</Button>
          <Button disabled={saving} onClick={() => submit("submitted")}>Submit quotation</Button>
        </div>
      </div>
    </div>
  );
}
