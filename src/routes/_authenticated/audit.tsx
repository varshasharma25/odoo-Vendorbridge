import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { ScrollText } from "lucide-react";

export const Route = createFileRoute("/_authenticated/audit")({
  head: () => ({ meta: [{ title: "Audit logs — VendorBridge" }] }),
  component: AuditPage,
});

type Row = { id: string; user_id: string | null; module: string; action: string; created_at: string };

function AuditPage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("audit_logs")
        .select("id, user_id, module, action, created_at")
        .order("created_at", { ascending: false })
        .limit(100);
      setRows((data as Row[]) ?? []);
    })();
  }, []);

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Audit logs</h1>
        <p className="text-sm text-muted-foreground">Full history of actions across the ERP.</p>
      </div>
      <Card className="shadow-elegant">
        <CardHeader>
          <CardTitle className="text-base">Recent events</CardTitle>
          <CardDescription>Latest 100 entries</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {!rows || rows.length === 0 ? (
            <div className="p-16 text-center">
              <div className="h-12 w-12 rounded-full bg-muted grid place-items-center mx-auto">
                <ScrollText className="h-5 w-5 text-muted-foreground" />
              </div>
              <h3 className="mt-3 font-medium">No audit events yet</h3>
              <p className="text-sm text-muted-foreground mt-1">Actions across the platform will appear here.</p>
            </div>
          ) : (
            <Table>
              <TableHeader><TableRow>
                <TableHead>Time</TableHead><TableHead>Module</TableHead><TableHead>Action</TableHead><TableHead>User</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-sm text-muted-foreground whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</TableCell>
                    <TableCell><Badge variant="secondary" className="capitalize">{r.module}</Badge></TableCell>
                    <TableCell className="text-sm">{r.action}</TableCell>
                    <TableCell className="text-xs text-muted-foreground font-mono">{r.user_id?.slice(0, 8) ?? "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
