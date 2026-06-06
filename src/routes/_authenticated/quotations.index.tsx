import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClipboardList } from "lucide-react";
import { downloadCSV } from "@/lib/csv";

export const Route = createFileRoute("/_authenticated/quotations/")({
  head: () => ({ meta: [{ title: "Quotations — VendorBridge" }] }),
  component: QList,
});

function QList() {
  const { role } = useCurrentUser();
  const [rows, setRows] = useState<any[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("quotations").select("id,total,status,delivery_days,created_at, rfqs:rfq_id(title), profiles:vendor_id(company_name,email)").order("created_at", { ascending: false });
      setRows(data ?? []);
    })();
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader
        title="Quotations"
        description={role === "admin" ? "All quotations received from vendors." : "Quotations you've submitted."}
        actions={<Button variant="outline" onClick={() => downloadCSV("quotations.csv", rows ?? [])}>Export CSV</Button>}
      />
      <Card className="shadow-elegant"><CardContent className="p-4">
        {rows === null ? <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div> :
          rows.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList className="h-10 w-10 mx-auto text-muted-foreground/40" />
              <p className="mt-3 font-medium">No quotations yet</p>
              <p className="text-sm text-muted-foreground">Submit a quote against an open RFQ to see it here.</p>
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>RFQ</TableHead>{role === "admin" && <TableHead>Vendor</TableHead>}<TableHead>Total</TableHead><TableHead>Delivery</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((q: any) => (
                  <TableRow key={q.id}>
                    <TableCell className="font-medium">{q.rfqs?.title ?? "—"}</TableCell>
                    {role === "admin" && <TableCell>{q.profiles?.company_name ?? q.profiles?.email}</TableCell>}
                    <TableCell>${Number(q.total).toLocaleString()}</TableCell>
                    <TableCell>{q.delivery_days ? `${q.delivery_days}d` : "—"}</TableCell>
                    <TableCell><StatusBadge status={q.status} /></TableCell>
                    <TableCell className="text-right"><Button asChild variant="ghost" size="sm"><Link to="/quotations/$id" params={{ id: q.id }}>Open</Link></Button></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )
        }
      </CardContent></Card>
    </div>
  );
}
