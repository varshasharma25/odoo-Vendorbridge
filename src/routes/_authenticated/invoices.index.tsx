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
import { Receipt } from "lucide-react";
import { downloadCSV } from "@/lib/csv";

export const Route = createFileRoute("/_authenticated/invoices/")({
  head: () => ({ meta: [{ title: "Invoices — VendorBridge" }] }),
  component: InvList,
});

function InvList() {
  const { role } = useCurrentUser();
  const [rows, setRows] = useState<any[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("invoices").select("id,invoice_number,total,status,invoice_date,due_date, profiles:vendor_id(company_name,email), purchase_orders:po_id(po_number)").order("invoice_date", { ascending: false });
      setRows(data ?? []);
    })();
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader title="Invoices" description="Track invoices and payments."
        actions={<Button variant="outline" onClick={() => downloadCSV("invoices.csv", rows ?? [])}>Export CSV</Button>} />
      <Card className="shadow-elegant"><CardContent className="p-4">
        {rows === null ? <Skeleton className="h-32" /> :
          rows.length === 0 ? (
            <div className="text-center py-12">
              <Receipt className="h-10 w-10 mx-auto text-muted-foreground/40" />
              <p className="mt-3 font-medium">No invoices yet</p>
              <p className="text-sm text-muted-foreground">{role === "vendor" ? "Submit an invoice from a PO to get started." : "Invoices submitted by vendors will appear here."}</p>
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>Invoice #</TableHead><TableHead>PO</TableHead>{role === "admin" && <TableHead>Vendor</TableHead>}<TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((iv: any) => (
                  <TableRow key={iv.id}>
                    <TableCell className="font-mono text-sm">{iv.invoice_number}</TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">{iv.purchase_orders?.po_number ?? "—"}</TableCell>
                    {role === "admin" && <TableCell>{iv.profiles?.company_name ?? iv.profiles?.email}</TableCell>}
                    <TableCell>${Number(iv.total).toLocaleString()}</TableCell>
                    <TableCell><StatusBadge status={iv.status} /></TableCell>
                    <TableCell className="text-muted-foreground text-sm">{new Date(iv.invoice_date).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right"><Button asChild variant="ghost" size="sm"><Link to="/invoices/$id" params={{ id: iv.id }}>Open</Link></Button></TableCell>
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
