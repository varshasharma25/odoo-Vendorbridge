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
import { ShoppingCart } from "lucide-react";
import { downloadCSV } from "@/lib/csv";

export const Route = createFileRoute("/_authenticated/purchase-orders/")({
  head: () => ({ meta: [{ title: "Purchase Orders — VendorBridge" }] }),
  component: POList,
});

function POList() {
  const { role } = useCurrentUser();
  const [rows, setRows] = useState<any[] | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("purchase_orders").select("id,po_number,total,status,created_at, profiles:vendor_id(company_name,email)").order("created_at", { ascending: false });
      setRows(data ?? []);
    })();
  }, []);

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader title="Purchase Orders" description="Track POs from issuance to fulfillment."
        actions={<Button variant="outline" onClick={() => downloadCSV("purchase-orders.csv", rows ?? [])}>Export CSV</Button>} />
      <Card className="shadow-elegant"><CardContent className="p-4">
        {rows === null ? <Skeleton className="h-32" /> :
          rows.length === 0 ? (
            <div className="text-center py-12">
              <ShoppingCart className="h-10 w-10 mx-auto text-muted-foreground/40" />
              <p className="mt-3 font-medium">No purchase orders yet</p>
              <p className="text-sm text-muted-foreground">POs are generated when you accept a quotation.</p>
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow><TableHead>PO #</TableHead>{role === "admin" && <TableHead>Vendor</TableHead>}<TableHead>Total</TableHead><TableHead>Status</TableHead><TableHead>Date</TableHead><TableHead></TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((p: any) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-sm">{p.po_number}</TableCell>
                    {role === "admin" && <TableCell>{p.profiles?.company_name ?? p.profiles?.email}</TableCell>}
                    <TableCell>${Number(p.total).toLocaleString()}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                    <TableCell className="text-muted-foreground text-sm">{new Date(p.created_at).toLocaleDateString()}</TableCell>
                    <TableCell className="text-right"><Button asChild variant="ghost" size="sm"><Link to="/purchase-orders/$id" params={{ id: p.id }}>Open</Link></Button></TableCell>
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
