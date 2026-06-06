import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";

export function ComingSoon({
  icon: Icon, title, description, tag = "Coming in next release",
}: { icon: LucideIcon; title: string; description: string; tag?: string }) {
  return (
    <div className="max-w-2xl mx-auto pt-12">
      <Card className="shadow-elegant">
        <CardContent className="p-12 text-center space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 grid place-items-center mx-auto">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          <div className="space-y-2">
            <p className="text-xs uppercase tracking-wider text-primary font-medium">{tag}</p>
            <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">{description}</p>
          </div>
          <Button asChild variant="outline"><Link to="/dashboard">Back to dashboard</Link></Button>
        </CardContent>
      </Card>
    </div>
  );
}
