import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { createNotification, logAudit } from "@/lib/notify";

export const Route = createFileRoute("/_authenticated/rfqs/new")({
  head: () => ({ meta: [{ title: "New RFQ — VendorBridge" }] }),
  component: NewRFQ,
});

type Vendor = { id: string; first_name: string | null; last_name: string | null; company_name: string | null; email: string | null };
type Item = { description: string; quantity: number; unit: string; specifications: string };

function NewRFQ() {
  const { userId, role } = useCurrentUser();
  const navigate = useNavigate();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [deadline, setDeadline] = useState("");
  const [items, setItems] = useState<Item[]>([{ description: "", quantity: 1, unit: "pcs", specifications: "" }]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (role !== "admin") return;
    (async () => {
      const { data: ur } = await supabase.from("user_roles").select("user_id").eq("role", "vendor");
      const vendorIds = (ur ?? []).map((r) => r.user_id);
      if (vendorIds.length === 0) return setVendors([]);
      const { data } = await supabase.from("profiles").select("id,first_name,last_name,company_name,email").in("id", vendorIds);
      setVendors((data as Vendor[]) ?? []);
    })();
  }, [role]);

  if (role && role !== "admin") {
    return <div className="max-w-2xl mx-auto text-center py-12"><p className="text-muted-foreground">Only admins can create RFQs.</p></div>;
  }

  function addItem() { setItems([...items, { description: "", quantity: 1, unit: "pcs", specifications: "" }]); }
  function removeItem(i: number) { setItems(items.filter((_, idx) => idx !== i)); }
  function updateItem(i: number, patch: Partial<Item>) { setItems(items.map((it, idx) => idx === i ? { ...it, ...patch } : it)); }

  async function save(status: "draft" | "open") {
    if (!userId) return;
    if (!title.trim()) return toast.error("Title is required");
    if (status === "open" && selected.size === 0) return toast.error("Invite at least one vendor to publish");
    setSaving(true);
    const { data: rfq, error } = await supabase.from("rfqs").insert({
      title, description: description || null, category: category || null,
      deadline: deadline ? new Date(deadline).toISOString() : null,
      status, created_by: userId,
    }).select().single();
    if (error || !rfq) { setSaving(false); return toast.error(error?.message ?? "Failed"); }

    const validItems = items.filter((i) => i.description.trim());
    if (validItems.length > 0) {
      await supabase.from("rfq_items").insert(validItems.map((i) => ({
        rfq_id: rfq.id, description: i.description, quantity: i.quantity, unit: i.unit || null, specifications: i.specifications || null,
      })));
    }
    if (selected.size > 0) {
      await supabase.from("rfq_vendors").insert(Array.from(selected).map((vendor_id) => ({ rfq_id: rfq.id, vendor_id })));
      if (status === "open") {
        await Promise.all(Array.from(selected).map((vid) => createNotification({
          user_id: vid, type: "rfq_invite", title: "New RFQ invitation",
          message: `You've been invited to quote on "${title}"`, link: `/rfqs/${rfq.id}`,
        })));
      }
    }
    await logAudit(userId, "RFQ", `${status === "open" ? "Published" : "Saved draft of"} RFQ "${title}"`, { rfq_id: rfq.id });
    toast.success(status === "open" ? "RFQ published" : "Draft saved");
    navigate({ to: "/rfqs/$id", params: { id: rfq.id } });
  }

  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader title="New RFQ" description="Define what you need and invite vendors to quote." />
      <div className="grid gap-4">
        <Card><CardHeader><CardTitle className="text-base">Details</CardTitle></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label>Title *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Office furniture procurement Q1" /></div>
            <div><Label>Category</Label><Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Furniture" /></div>
            <div><Label>Deadline</Label><Input type="datetime-local" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
            <div className="sm:col-span-2"><Label>Description</Label><Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Scope, delivery expectations, evaluation criteria…" /></div>
          </CardContent>
        </Card>

        <Card><CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Line items</CardTitle>
          <Button variant="outline" size="sm" onClick={addItem}><Plus className="h-3.5 w-3.5 mr-1" />Add</Button>
        </CardHeader>
          <CardContent className="space-y-3">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-start">
                <Input className="col-span-5" placeholder="Description" value={it.description} onChange={(e) => updateItem(i, { description: e.target.value })} />
                <Input className="col-span-2" type="number" min={1} value={it.quantity} onChange={(e) => updateItem(i, { quantity: Number(e.target.value) })} />
                <Input className="col-span-2" placeholder="Unit" value={it.unit} onChange={(e) => updateItem(i, { unit: e.target.value })} />
                <Input className="col-span-2" placeholder="Specs" value={it.specifications} onChange={(e) => updateItem(i, { specifications: e.target.value })} />
                <Button variant="ghost" size="icon" className="col-span-1" onClick={() => removeItem(i)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card><CardHeader><CardTitle className="text-base">Invite vendors</CardTitle></CardHeader>
          <CardContent>
            {vendors.length === 0 ? (
              <p className="text-sm text-muted-foreground">No vendors registered yet.</p>
            ) : (
              <div className="grid gap-2 sm:grid-cols-2">
                {vendors.map((v) => {
                  const checked = selected.has(v.id);
                  return (
                    <label key={v.id} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/40 cursor-pointer">
                      <Checkbox checked={checked} onCheckedChange={(c) => {
                        const s = new Set(selected); c ? s.add(v.id) : s.delete(v.id); setSelected(s);
                      }} />
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">{v.company_name ?? `${v.first_name ?? ""} ${v.last_name ?? ""}`.trim() ?? "Vendor"}</p>
                        <p className="text-xs text-muted-foreground truncate">{v.email}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button variant="outline" disabled={saving} onClick={() => save("draft")}>Save draft</Button>
          <Button disabled={saving} onClick={() => save("open")}>Publish</Button>
        </div>
      </div>
    </div>
  );
}
