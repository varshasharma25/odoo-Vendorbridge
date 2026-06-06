import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { Search, Users, ShieldAlert } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_authenticated/vendors")({
  head: () => ({ meta: [{ title: "Vendors — VendorBridge" }] }),
  component: VendorsPage,
});

type Row = {
  id: string;
  first_name: string | null;
  last_name: string | null;
  email: string | null;
  company_name: string | null;
  country: string | null;
  vendor_category: string | null;
  photo_url: string | null;
  is_active: boolean;
  created_at: string;
};

function VendorsPage() {
  const { role, loading: roleLoading } = useCurrentUser();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("all");
  const [status, setStatus] = useState<string>("all");

  useEffect(() => {
    if (role !== "admin") return;
    (async () => {
      const { data } = await supabase
        .from("profiles")
        .select("id, first_name, last_name, email, company_name, country, vendor_category, photo_url, is_active, created_at")
        .order("created_at", { ascending: false });
      setRows((data as Row[]) ?? []);
    })();
  }, [role]);

  const categories = useMemo(() => {
    const s = new Set<string>();
    rows?.forEach((r) => r.vendor_category && s.add(r.vendor_category));
    return Array.from(s);
  }, [rows]);

  const filtered = useMemo(() => {
    if (!rows) return null;
    return rows.filter((r) => {
      const text = `${r.first_name ?? ""} ${r.last_name ?? ""} ${r.company_name ?? ""} ${r.email ?? ""}`.toLowerCase();
      if (q && !text.includes(q.toLowerCase())) return false;
      if (cat !== "all" && r.vendor_category !== cat) return false;
      if (status === "active" && !r.is_active) return false;
      if (status === "inactive" && r.is_active) return false;
      return true;
    });
  }, [rows, q, cat, status]);

  if (roleLoading) return <Skeleton className="h-64 w-full" />;
  if (role !== "admin") {
    return (
      <Card className="max-w-md mx-auto mt-12 shadow-elegant">
        <CardContent className="p-8 text-center space-y-3">
          <div className="h-12 w-12 rounded-full bg-warning/10 grid place-items-center mx-auto">
            <ShieldAlert className="h-5 w-5 text-warning" />
          </div>
          <h2 className="font-semibold">Admins only</h2>
          <p className="text-sm text-muted-foreground">The vendor directory is restricted to procurement administrators.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Vendor directory</h1>
          <p className="text-sm text-muted-foreground">All registered vendors across your procurement network.</p>
        </div>
      </div>

      <Card className="shadow-elegant">
        <CardHeader className="gap-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search vendors, companies, emails…" className="pl-9" />
            </div>
            <Select value={cat} onValueChange={setCat}>
              <SelectTrigger className="lg:w-56"><SelectValue placeholder="Category" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="lg:w-44"><SelectValue placeholder="Status" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" disabled>Add vendor</Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filtered === null ? (
            <div className="p-6 space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="p-16 text-center">
              <div className="h-12 w-12 rounded-full bg-muted grid place-items-center mx-auto">
                <Users className="h-5 w-5 text-muted-foreground" />
              </div>
              <h3 className="mt-3 font-medium">No vendors found</h3>
              <p className="text-sm text-muted-foreground mt-1">Adjust filters or invite vendors to register.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Country</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Joined</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((r) => {
                  const initials = `${r.first_name?.[0] ?? ""}${r.last_name?.[0] ?? ""}`.toUpperCase() || "V";
                  return (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={r.photo_url ?? undefined} />
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">{initials}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-medium text-sm">{r.first_name} {r.last_name}</p>
                            <p className="text-xs text-muted-foreground truncate">{r.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{r.company_name ?? "—"}</TableCell>
                      <TableCell>{r.vendor_category ? <Badge variant="secondary">{r.vendor_category}</Badge> : <span className="text-muted-foreground text-sm">—</span>}</TableCell>
                      <TableCell className="text-sm">{r.country ?? "—"}</TableCell>
                      <TableCell>
                        <Badge variant={r.is_active ? "default" : "outline"} className={r.is_active ? "bg-success/15 text-success hover:bg-success/15" : ""}>
                          {r.is_active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(r.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
