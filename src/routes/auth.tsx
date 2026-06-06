import { useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Eye, EyeOff, Loader2, Building2, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/auth")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Sign in — VendorBridge" },
      { name: "description", content: "Sign in or register to access VendorBridge ERP." },
    ],
  }),
  component: AuthPage,
});

function passwordScore(p: string) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p)) s++;
  if (/[0-9]/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

function AuthPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<"login" | "register">("login");

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      {/* Illustration panel */}
      <div className="hidden lg:flex flex-col justify-between p-12 bg-gradient-to-br from-primary to-[oklch(0.42_0.21_262)] text-primary-foreground relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 pointer-events-none">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-white blur-3xl" />
        </div>
        <div className="flex items-center gap-2 relative">
          <div className="h-9 w-9 rounded-xl bg-white/15 backdrop-blur grid place-items-center">
            <Building2 className="h-5 w-5" />
          </div>
          <span className="text-lg font-semibold tracking-tight">VendorBridge</span>
        </div>
        <div className="relative space-y-6 max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Procurement & vendor operations, finally on one bridge.
          </h1>
          <p className="text-primary-foreground/80 leading-relaxed">
            RFQs, quotations, approvals, purchase orders, and invoices — orchestrated end-to-end with audit-grade visibility.
          </p>
          <div className="grid grid-cols-2 gap-4 pt-4">
            {[
              { k: "Vendors onboarded", v: "12,400+" },
              { k: "RFQ cycle time", v: "−38%" },
              { k: "Avg. savings", v: "11.2%" },
              { k: "Approval SLA", v: "< 24h" },
            ].map((s) => (
              <div key={s.k} className="rounded-xl bg-white/10 backdrop-blur p-4">
                <div className="text-2xl font-semibold">{s.v}</div>
                <div className="text-xs text-primary-foreground/70 mt-1">{s.k}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="relative text-xs text-primary-foreground/60 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4" /> SOC 2 ready · ISO 27001 controls
        </div>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="h-9 w-9 rounded-xl bg-primary grid place-items-center text-primary-foreground">
              <Building2 className="h-5 w-5" />
            </div>
            <span className="text-lg font-semibold tracking-tight">VendorBridge</span>
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab(v as "login" | "register")}>
            <TabsList className="grid grid-cols-2 w-full mb-6">
              <TabsTrigger value="login">Sign in</TabsTrigger>
              <TabsTrigger value="register">Create account</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <LoginForm onSuccess={() => navigate({ to: "/dashboard" })} />
            </TabsContent>
            <TabsContent value="register">
              <RegisterForm onSuccess={() => navigate({ to: "/dashboard" })} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

function LoginForm({ onSuccess }: { onSuccess: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back");
    onSuccess();
  }

  async function forgot() {
    if (!email) return toast.error("Enter your email first");
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) return toast.error(error.message);
    toast.success("Reset email sent");
  }

  return (
    <Card className="shadow-elegant border-border">
      <CardHeader>
        <CardTitle>Welcome back</CardTitle>
        <CardDescription>Sign in to your VendorBridge workspace.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={submit}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="password">Password</Label>
              <button type="button" onClick={forgot} className="text-xs text-primary hover:underline">
                Forgot?
              </button>
            </div>
            <div className="relative">
              <Input id="password" type={show ? "text" : "password"} required value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input type="checkbox" className="rounded border-border" /> Remember me
          </label>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Sign in
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

const COUNTRIES = ["India", "United States", "United Kingdom", "Germany", "Singapore", "United Arab Emirates", "Australia", "Canada"];
const CATEGORIES = ["Raw Materials", "IT & Software", "Logistics", "Office Supplies", "Manufacturing", "Professional Services", "MRO"];

function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    company_name: "",
    country: "",
    gst_number: "",
    vendor_category: "",
    bio: "",
    role: "vendor" as "vendor" | "admin",
    password: "",
  });
  const [photo, setPhoto] = useState<string | null>(null);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const score = passwordScore(form.password);

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(file);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (score < 3) return toast.error("Choose a stronger password");
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: {
        emailRedirectTo: window.location.origin,
        data: {
          first_name: form.first_name,
          last_name: form.last_name,
          phone: form.phone,
          company_name: form.company_name,
          country: form.country,
          gst_number: form.gst_number,
          vendor_category: form.vendor_category,
          bio: form.bio,
          role: form.role,
          photo_url: photo,
        },
      },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Account created");
    onSuccess();
  }

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Card className="shadow-elegant border-border">
      <CardHeader>
        <CardTitle>Create your account</CardTitle>
        <CardDescription>Register as a vendor or workspace administrator.</CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={submit}>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-muted overflow-hidden grid place-items-center text-muted-foreground border border-border">
              {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : <Building2 className="h-6 w-6" />}
            </div>
            <div>
              <Label htmlFor="photo" className="text-sm">Profile photo</Label>
              <Input id="photo" type="file" accept="image/*" onChange={onPhoto} className="mt-1" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Field label="First name"><Input required value={form.first_name} onChange={(e) => set("first_name", e.target.value)} /></Field>
            <Field label="Last name"><Input required value={form.last_name} onChange={(e) => set("last_name", e.target.value)} /></Field>
          </div>
          <Field label="Email"><Input type="email" required value={form.email} onChange={(e) => set("email", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone"><Input value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
            <Field label="Company"><Input required value={form.company_name} onChange={(e) => set("company_name", e.target.value)} /></Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Country">
              <Select value={form.country} onValueChange={(v) => set("country", v)}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field label="GST / Tax #"><Input value={form.gst_number} onChange={(e) => set("gst_number", e.target.value)} /></Field>
          </div>
          <Field label="Vendor category">
            <Select value={form.vendor_category} onValueChange={(v) => set("vendor_category", v)}>
              <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
              <SelectContent>{CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field label="Role">
            <Select value={form.role} onValueChange={(v) => set("role", v as "vendor" | "admin")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="vendor">Vendor</SelectItem>
                <SelectItem value="admin">Procurement Admin</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          <Field label="Additional info">
            <textarea
              className="w-full min-h-20 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={form.bio}
              onChange={(e) => set("bio", e.target.value)}
              placeholder="Capabilities, certifications, references…"
            />
          </Field>
          <div className="space-y-2">
            <Label>Password</Label>
            <div className="relative">
              <Input type={show ? "text" : "password"} required value={form.password} onChange={(e) => set("password", e.target.value)} />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex gap-1">
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className={`h-1 flex-1 rounded-full ${
                    i < score ? (score < 2 ? "bg-destructive" : score < 3 ? "bg-warning" : "bg-success") : "bg-border"
                  }`}
                />
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Use 8+ chars with uppercase, numbers, and a symbol.</p>
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create account
          </Button>
          <p className="text-xs text-muted-foreground text-center">
            By continuing you agree to the <Link to="/auth" className="underline">terms</Link>.
          </p>
        </form>
      </CardContent>
    </Card>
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
