import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { downloadCSV } from "@/lib/csv";

export const Route = createFileRoute("/_authenticated/reports/")({
  head: () => ({ meta: [{ title: "Reports — VendorBridge" }] }),
  component: Reports,
});

const COLORS = ["var(--color-primary)", "var(--color-success)", "var(--color-warning)", "var(--color-destructive)", "var(--color-accent)"];

function Reports() {
  const [pos, setPos] = useState<any[] | null>(null);
  const [invs, setInvs] = useState<any[] | null>(null);
  const [rfqs, setRfqs] = useState<any[] | null>(null);

  useEffect(() => {
    (async () => {
      const [{ data: p }, { data: i }, { data: r }] = await Promise.all([
        supabase.from("purchase_orders").select("id,total,status,created_at, profiles:vendor_id(company_name,email)"),
        supabase.from("invoices").select("id,total,status,invoice_date"),
        supabase.from("rfqs").select("id,status"),
      ]);
      setPos(p ?? []); setInvs(i ?? []); setRfqs(r ?? []);
    })();
  }, []);

  if (!pos || !invs || !rfqs) return <div className="max-w-[1400px] mx-auto"><PageHeader title="Reports" /><div className="grid sm:grid-cols-2 gap-4"><Skeleton className="h-72" /><Skeleton className="h-72" /></div></div>;

  const spendByMonth: Record<string, number> = {};
  pos.forEach((p) => { const m = new Date(p.created_at).toLocaleDateString("en-US", { month: "short", year: "2-digit" }); spendByMonth[m] = (spendByMonth[m] ?? 0) + Number(p.total); });
  const spendChart = Object.entries(spendByMonth).map(([month, value]) => ({ month, value }));

  const topVendors: Record<string, number> = {};
  pos.forEach((p: any) => { const n = p.profiles?.company_name ?? p.profiles?.email ?? "Unknown"; topVendors[n] = (topVendors[n] ?? 0) + Number(p.total); });
  const topChart = Object.entries(topVendors).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);

  const poStatus = countBy(pos, "status");
  const invStatus = countBy(invs, "status");

  const rfqCount = rfqs.length, openCount = rfqs.filter((r) => r.status === "open").length, awardedCount = rfqs.filter((r) => r.status === "awarded").length, poCount = pos.length;
  const funnel = [{ stage: "RFQs", v: rfqCount }, { stage: "Open", v: openCount }, { stage: "Awarded", v: awardedCount }, { stage: "POs", v: poCount }];

  return (
    <div className="max-w-[1400px] mx-auto space-y-6">
      <PageHeader title="Reports & analytics" description="Procurement insights at a glance."
        actions={<Button variant="outline" onClick={() => downloadCSV("procurement-spend.csv", spendChart)}>Export spend</Button>} />

      <div className="grid lg:grid-cols-2 gap-4">
        <Card><CardHeader><CardTitle className="text-base">Procurement spend by month</CardTitle><CardDescription>Sum of PO totals</CardDescription></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <LineChart data={spendChart} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="month" fontSize={11} stroke="var(--color-muted-foreground)" tickLine={false} axisLine={false} />
                <YAxis fontSize={11} stroke="var(--color-muted-foreground)" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Line type="monotone" dataKey="value" stroke="var(--color-primary)" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card><CardHeader><CardTitle className="text-base">Top vendors by value</CardTitle><CardDescription>Top 6 by PO total</CardDescription></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <BarChart data={topChart} layout="vertical" margin={{ left: 50, right: 16, top: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-border)" horizontal={false} />
                <XAxis type="number" fontSize={11} stroke="var(--color-muted-foreground)" tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" fontSize={11} stroke="var(--color-muted-foreground)" tickLine={false} axisLine={false} width={120} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Bar dataKey="value" fill="var(--color-primary)" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card><CardHeader><CardTitle className="text-base">RFQ → PO funnel</CardTitle></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <BarChart data={funnel} margin={{ left: -20, right: 8, top: 8, bottom: 0 }}>
                <CartesianGrid stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="stage" fontSize={11} stroke="var(--color-muted-foreground)" tickLine={false} axisLine={false} />
                <YAxis fontSize={11} stroke="var(--color-muted-foreground)" tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
                <Bar dataKey="v" fill="var(--color-success)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card><CardHeader><CardTitle className="text-base">Status distribution</CardTitle><CardDescription>POs (inner) · Invoices (outer)</CardDescription></CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie data={poStatus} dataKey="value" nameKey="name" outerRadius={70}>
                  {poStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Pie data={invStatus} dataKey="value" nameKey="name" innerRadius={85} outerRadius={110}>
                  {invStatus.map((_, i) => <Cell key={i} fill={COLORS[(i + 2) % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--color-border)", background: "var(--color-card)" }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function countBy(arr: any[], key: string) {
  const acc: Record<string, number> = {};
  arr.forEach((x) => { const k = x[key] ?? "unknown"; acc[k] = (acc[k] ?? 0) + 1; });
  return Object.entries(acc).map(([name, value]) => ({ name, value }));
}
