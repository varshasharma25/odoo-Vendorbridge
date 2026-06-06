import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Settings — VendorBridge" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const { profile, role } = useCurrentUser();
  const [dark, setDark] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  function toggleDark(v: boolean) {
    setDark(v);
    document.documentElement.classList.toggle("dark", v);
    localStorage.setItem("vb-theme", v ? "dark" : "light");
  }

  async function signOut() {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">Preferences and account controls.</p>
      </div>

      <Card className="shadow-elegant">
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Customize how VendorBridge looks on your device.</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between">
          <div>
            <Label className="text-sm">Dark mode</Label>
            <p className="text-xs text-muted-foreground">Reduce glare in low-light environments.</p>
          </div>
          <Switch checked={dark} onCheckedChange={toggleDark} />
        </CardContent>
      </Card>

      <Card className="shadow-elegant">
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>Signed in as {profile?.email}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="text-sm"><span className="text-muted-foreground">Role:</span> <span className="capitalize font-medium">{role}</span></div>
          <div className="text-sm"><span className="text-muted-foreground">Company:</span> <span className="font-medium">{profile?.company_name ?? "—"}</span></div>
          <Button variant="outline" onClick={signOut}>Sign out</Button>
        </CardContent>
      </Card>
    </div>
  );
}
