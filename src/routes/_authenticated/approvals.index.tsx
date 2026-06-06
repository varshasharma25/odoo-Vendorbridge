import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { logAudit } from "@/lib/notify";

export const Route = createFileRoute("/_authenticated/approvals/")({
  head: () => ({ meta: [{ title: "Approvals — VendorBridge" }] }),
  component: Approvals,
});

function Approvals() {
  const { userId, role } = useCurrentUser();
  const [rows, setRows] = useState<any[] | null>(null);
  const [comments, setComments] = useState<Record<string, string>>({});

  async function load() {
    const query = supabase.from("approvals").select("*").order("created_at", { ascending: false });
    const { data } = role === "admin" ? await query : await query.eq("approver_id", userId ?? "");
    setRows(data ?? []);
  }
  useEffect(() => { if (userId) load(); }, [userId, role]);

  async function decide(id: string, status: "approved" | "rejected") {
    if (!userId) return;
    await supabase.from("approvals").update({ status, comments: comments[id] || null }).eq("id", id);
    await logAudit(userId, "Approval", `${status === "approved" ? "Approved" : "Rejected"} request`, { approval_id: id });
    toast.success(`Marked ${status}`);
    load();
  }

  return (
    <div className="max-w-4xl mx-auto">
      <PageHeader title="Approvals" description={role === "admin" ? "All approval requests across modules." : "Items awaiting your decision."} />
      {rows === null ? <Skeleton className="h-32" /> :
        rows.length === 0 ? (
          <Card><CardContent className="text-center py-12">
            <CheckCircle2 className="h-10 w-10 mx-auto text-muted-foreground/40" />
            <p className="mt-3 font-medium">Nothing to approve</p>
            <p className="text-sm text-muted-foreground">Approval requests will show up here.</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-3">
            {rows.map((a) => (
              <Card key={a.id}><CardContent className="pt-6 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-muted-foreground">{a.record_type} · Level {a.level}</p>
                    <p className="font-medium mt-1">Reference {a.record_id.slice(0, 8)}</p>
                    <p className="text-xs text-muted-foreground mt-1">Created {new Date(a.created_at).toLocaleString()}</p>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                {a.status === "pending" && a.approver_id === userId && (
                  <>
                    <Textarea rows={2} placeholder="Comments (optional)" value={comments[a.id] ?? ""} onChange={(e) => setComments({ ...comments, [a.id]: e.target.value })} />
                    <div className="flex gap-2 justify-end">
                      <Button variant="outline" onClick={() => decide(a.id, "rejected")}>Reject</Button>
                      <Button onClick={() => decide(a.id, "approved")}>Approve</Button>
                    </div>
                  </>
                )}
                {a.comments && <p className="text-sm text-muted-foreground border-l-2 border-border pl-3">{a.comments}</p>}
              </CardContent></Card>
            ))}
          </div>
        )
      }
    </div>
  );
}
