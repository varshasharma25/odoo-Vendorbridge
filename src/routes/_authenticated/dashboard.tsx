import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  FileText,
  TrendingUp,
  Clock,
  Plus,
  Sparkles,
  ArrowUpRight,
  ClipboardList,
  CheckCircle2,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  LineChart,
} from "recharts";
import { useCurrentUser } from "@/hooks/use-current-user";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — VendorBridge" }] }),
  component: Dashboard,
});

const spendData = [
  { month: "Jan", spend: 142 }, { month: "Feb", spend: 168 }, { month: "Mar", spend: 154 },
  { month: "Apr", spend: 198 }, { month: "May", spend: 213 }, { month: "Jun", spend: 241 },
  { month: "Jul", spend: 226 }, { month: "Aug", spend: 268 }, { month: "Sep", spend: 287 },
  { month: "Oct", spend: 312 }, { month: "Nov", spend: 296 }, { month: "Dec", spend: 334 },
];

const perfData = [
  { name: "On-time", v: 92 }, { name: "Quality", v: 88 },
  { name: "Cost", v: 81 }, { name: "Compliance", v: 95 }, { name: "Response", v: 86 },
];

const rfqTrend = [
  { w: "W1", issued: 8, responded: 6 }, { w: "W2", issued: 12, responded: 10 },
  { w: "W3", issued: 9, responded: 8 }, { w: "W4", issued: 15, responded: 13 },
  { w: "W5", issued: 11, responded: 9 }, { w: "W6", issued: 18, responded: 16 },
];

function Dashboard() {
  const { profile, role, loading } = useCurrentUser();
  const [vendorCount, setVendorCount] = useState<number | null>(null);
  const [recent, setRecent] = useState<{ id: string; module: string; action: string; created_at: string }[]>([]);

  useEffect(() => {
    (async () => {
      const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true });
      setVendorCount(count ?? 0);
      const { data } = await supabase
        .from("audit_logs")
        .select("id, module, action, created_at")
        .order("created_at", { ascending: false })
        .limit(8);
      setRecent((data as typeof recent) ?? []);
    })();
  }, []);

  const isAdmin = role === "admin";
  const greeting = profile?.first_name ? `Welcome back, ${profile.first_name}` : "Welcome back";

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Sparkles className="h-3 w-3" /> {isAdmin ? "Procurement command center" : "Vendor workspace"}
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight mt-1">{greeting}</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {isAdmin ? "Here's how your procurement operations are tracking today." : "Track your RFQs, quotes, and orders in one place."}
          </p>
        </div>
        <div className="flex gap-2">
          {isAdmin && (
            <Button asChild variant="outline"><Link to="/vendors"><Users className="h-4 w-4 mr-2" />Vendors</Link></Button>
          )}
          <Button asChild><Link to="/rfqs"><Plus className="h-4 w-4 mr-2" />{isAdmin ? "Create RFQ" : "View RFQs"}</Link></Button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label={isAdmin ? "Active Vendors" : "My Profile Score"} value={isAdmin ? (vendorCount ?? "—") : "82%"} delta="+12" trend="up" icon={Users} tone="primary" loading={loading && vendorCount === null} />
        <Kpi label="Open RFQs" value={0} delta="0" trend="flat" icon={FileText} tone="warning" />
        <Kpi label={isAdmin ? "Procurement Value" : "Awarded Value"} value="$0" delta="—" trend="flat" icon={TrendingUp} tone="success" />
        <Kpi label="Pending Approvals" value={0} delta="0" trend="flat" icon={Clock} tone="accent" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 shadow-elegant">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle className="text-base">Monthly procurement spend</CardTitle>
              <CardDescription>Trailing 12 months · $K</CardDescription>
            </div>
            <Badge variant="secondary" className="gap-1"><ArrowUpRight className="h-3 w-3 text-success" />+18% YoY</Badge>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <AreaChart data={spendData} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Area type="monotone" dataKey="spend" stroke="var(--color-primary)" strokeWidth={2} fill="url(#g1)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="text-base">Vendor performance</CardTitle>
            <CardDescription>Weighted score · top quartile</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <BarChart data={perfData} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Bar dataKey="v" fill="var(--color-success)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 shadow-elegant">
          <CardHeader>
            <CardTitle className="text-base">RFQ response trends</CardTitle>
            <CardDescription>Issued vs responded · 6 weeks</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer>
              <LineChart data={rfqTrend} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="w" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Line type="monotone" dataKey="issued" stroke="var(--color-primary)" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="responded" stroke="var(--color-warning)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="shadow-elegant">
          <CardHeader>
            <CardTitle className="text-base">Recent activity</CardTitle>
            <CardDescription>Audit feed</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {recent.length === 0 && (
              <div className="text-center py-8">
                <ClipboardList className="h-8 w-8 mx-auto text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground mt-2">No activity yet</p>
                <p className="text-xs text-muted-foreground">Actions across the ERP will show up here.</p>
              </div>
            )}
            {recent.map((r) => (
              <div key={r.id} className="flex items-start gap-3 text-sm">
                <div className="h-7 w-7 rounded-full bg-accent grid place-items-center shrink-0">
                  <CheckCircle2 className="h-3.5 w-3.5 text-accent-foreground" />
                </div>
                <div className="min-w-0">
                  <p className="font-medium truncate">{r.action}</p>
                  <p className="text-xs text-muted-foreground">{r.module} · {new Date(r.created_at).toLocaleString()}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function Kpi({
  label, value, delta, trend, icon: Icon, tone, loading,
}: {
  label: string;
  value: number | string;
  delta: string;
  trend: "up" | "down" | "flat";
  icon: typeof Users;
  tone: "primary" | "success" | "warning" | "accent";
  loading?: boolean;
}) {
  const toneClasses: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    success: "bg-success/10 text-success",
    warning: "bg-warning/10 text-warning",
    accent: "bg-accent text-accent-foreground",
  };
  return (
    <Card className="shadow-elegant">
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <div className={`h-9 w-9 rounded-lg grid place-items-center ${toneClasses[tone]}`}>
            <Icon className="h-4 w-4" />
          </div>
          <Badge variant="outline" className="text-[10px] font-medium">
            {trend === "up" ? "↗" : trend === "down" ? "↘" : "→"} {delta}
          </Badge>
        </div>
        <div className="mt-4">
          <p className="text-xs text-muted-foreground uppercase tracking-wider">{label}</p>
          {loading ? <Skeleton className="h-7 w-20 mt-1" /> : <p className="text-2xl font-semibold mt-1">{value}</p>}
        </div>
      </CardContent>
    </Card>
  );
}
