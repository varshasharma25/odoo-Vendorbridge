import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, CheckCheck } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/notifications")({
  head: () => ({ meta: [{ title: "Notifications — VendorBridge" }] }),
  component: NotificationsPage,
});

function NotificationsPage() {
  const { userId } = useCurrentUser();
  const [rows, setRows] = useState<any[] | null>(null);

  async function load() {
    if (!userId) return;
    const { data } = await supabase.from("notifications").select("*").eq("user_id", userId).order("created_at", { ascending: false });
    setRows(data ?? []);
  }
  useEffect(() => { load(); }, [userId]);

  async function markAll() {
    if (!userId) return;
    await supabase.from("notifications").update({ read: true }).eq("user_id", userId).eq("read", false);
    load();
  }
  async function markOne(id: string) {
    await supabase.from("notifications").update({ read: true }).eq("id", id);
    load();
  }

  return (
    <div className="max-w-3xl mx-auto">
      <PageHeader title="Notifications" description="Activity directed at you across the ERP."
        actions={<Button variant="outline" onClick={markAll}><CheckCheck className="h-4 w-4 mr-2" />Mark all read</Button>} />
      {rows === null ? <Skeleton className="h-40" /> :
        rows.length === 0 ? (
          <Card><CardContent className="text-center py-12">
            <Bell className="h-10 w-10 mx-auto text-muted-foreground/40" />
            <p className="mt-3 font-medium">You're all caught up</p>
            <p className="text-sm text-muted-foreground">New activity will appear here.</p>
          </CardContent></Card>
        ) : (
          <div className="space-y-2">
            {rows.map((n) => (
              <Card key={n.id} className={!n.read ? "border-primary/40" : ""}>
                <CardContent className="pt-4 pb-4 flex items-start gap-3">
                  <div className={`h-2 w-2 rounded-full mt-2 shrink-0 ${n.read ? "bg-muted-foreground/30" : "bg-primary"}`} />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{n.title}</p>
                    {n.message && <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>}
                    <p className="text-xs text-muted-foreground mt-1">{new Date(n.created_at).toLocaleString()}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    {n.link && <Button asChild size="sm" variant="ghost"><Link to={n.link}>View</Link></Button>}
                    {!n.read && <Button size="sm" variant="ghost" onClick={() => markOne(n.id)}>Mark read</Button>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )
      }
    </div>
  );
}
