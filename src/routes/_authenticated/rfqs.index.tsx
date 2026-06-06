import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileText, Plus, Search } from "lucide-react";
import { downloadCSV } from "@/lib/csv";

export const Route = createFileRoute("/_authenticated/rfqs/")({
  head: () => ({ meta: [{ title: "RFQs — VendorBridge" }] }),
  component: RFQList,
});

type RFQ = {
  id: string; title: string; category: string | null; status: string;
  deadline: string | null; created_at: string;
};

function RFQList() {
  const { role } = useCurrentUser();
  const [rows, setRows] = useState<RFQ[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    (async () => {
      const { data } = await supabase.from("rfqs").select("id,title,category,status,deadline,created_at").order("created_at", { ascending: false });
      setRows((data as RFQ[]) ?? []);
    })();
  }, []);

  const filtered = (rows ?? []).filter(
    (r) => !q || r.title.toLowerCase().includes(q.toLowerCase()) || (r.category ?? "").toLowerCase().includes(q.toLowerCase())
  );

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader
        title="Requests for Quotation"
        description={role === "admin" ? "Create and manage RFQs across your vendor network." : "RFQs you've been invited to quote on."}
        actions={
          <>
            <Button variant="outline" onClick={() => downloadCSV("rfqs.csv", filtered)}>Export CSV</Button>
            {role === "admin" && (
              <Button asChild><Link to="/rfqs/new"><Plus className="h-4 w-4 mr-2" />New RFQ</Link></Button>
            )}
          </>
        }
      />

      <Card className="shadow-elegant">
        <CardContent className="p-4">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search RFQs…" className="pl-9 max-w-sm" />
          </div>

          {rows === null ? (
            <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-10 w-10 mx-auto text-muted-foreground/40" />
              <p className="mt-3 font-medium">No RFQs yet</p>
              <p className="text-sm text-muted-foreground">{role === "admin" ? "Create your first RFQ to invite vendors." : "You'll see RFQs here once admins invite you."}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Deadline</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.title}</TableCell>
                    <TableCell className="text-muted-foreground">{r.category ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{r.deadline ? new Date(r.deadline).toLocaleDateString() : "—"}</TableCell>
                    <TableCell><StatusBadge status={r.status} /></TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" asChild>
                        <Link to="/rfqs/$id" params={{ id: r.id }}>Open</Link>
                      </Button>
                    </TableCell>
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
