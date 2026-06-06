import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useCurrentUser } from "@/hooks/use-current-user";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Loader2, Save } from "lucide-react";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "My Profile — VendorBridge" }] }),
  component: ProfilePage,
});

const COUNTRIES = ["India", "United States", "United Kingdom", "Germany", "Singapore", "United Arab Emirates", "Australia", "Canada"];
const CATEGORIES = ["Raw Materials", "IT & Software", "Logistics", "Office Supplies", "Manufacturing", "Professional Services", "MRO"];

function ProfilePage() {
  const { profile, role, userId, loading, reload } = useCurrentUser();
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(profile); }, [profile]);

  if (loading || !form) {
    return <div className="text-sm text-muted-foreground">Loading profile…</div>;
  }

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) =>
    setForm((f) => (f ? { ...f, [k]: v } : f));

  async function save() {
    if (!userId || !form) return;
    setSaving(true);
    const { error } = await supabase.from("profiles").update({
      first_name: form.first_name,
      last_name: form.last_name,
      phone: form.phone,
      company_name: form.company_name,
      country: form.country,
      gst_number: form.gst_number,
      vendor_category: form.vendor_category,
      bio: form.bio,
    }).eq("id", userId);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
    await supabase.from("audit_logs").insert({ user_id: userId, module: "profile", action: "Profile updated" });
    reload();
  }

  const initials = `${form.first_name?.[0] ?? ""}${form.last_name?.[0] ?? ""}`.toUpperCase() || "U";

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">My Profile</h1>
          <p className="text-sm text-muted-foreground">Keep your vendor details current to qualify for more RFQs.</p>
        </div>
        <Badge variant={role === "admin" ? "default" : "secondary"} className="capitalize">{role}</Badge>
      </div>

      <Card className="shadow-elegant">
        <CardHeader>
          <CardTitle>Company information</CardTitle>
          <CardDescription>This information appears on RFQ invitations and purchase orders.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              <AvatarImage src={form.photo_url ?? undefined} />
              <AvatarFallback className="bg-primary text-primary-foreground">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-medium">{form.first_name} {form.last_name}</p>
              <p className="text-sm text-muted-foreground">{form.email}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="First name"><Input value={form.first_name ?? ""} onChange={(e) => set("first_name", e.target.value)} /></Field>
            <Field label="Last name"><Input value={form.last_name ?? ""} onChange={(e) => set("last_name", e.target.value)} /></Field>
            <Field label="Phone"><Input value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Company"><Input value={form.company_name ?? ""} onChange={(e) => set("company_name", e.target.value)} /></Field>
            <Field label="Country">
              <Select value={form.country ?? ""} onValueChange={(v) => set("country", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="GST / Tax #"><Input value={form.gst_number ?? ""} onChange={(e) => set("gst_number", e.target.value)} /></Field>
            <Field label="Vendor category">
              <Select value={form.vendor_category ?? ""} onValueChange={(v) => set("vendor_category", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
          </div>

          <Field label="About">
            <textarea
              className="w-full min-h-24 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={form.bio ?? ""}
              onChange={(e) => set("bio", e.target.value)}
            />
          </Field>

          <div className="flex justify-end">
            <Button onClick={save} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save changes
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm">{label}</Label>
      {children}
    </div>
  );
}
