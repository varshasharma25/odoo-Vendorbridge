import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const TONES: Record<string, string> = {
  draft: "bg-muted text-muted-foreground border-border",
  open: "bg-primary/10 text-primary border-primary/20",
  submitted: "bg-primary/10 text-primary border-primary/20",
  pending: "bg-warning/10 text-warning border-warning/20",
  issued: "bg-primary/10 text-primary border-primary/20",
  acknowledged: "bg-accent text-accent-foreground border-border",
  approved: "bg-success/10 text-success border-success/20",
  accepted: "bg-success/10 text-success border-success/20",
  awarded: "bg-success/10 text-success border-success/20",
  fulfilled: "bg-success/10 text-success border-success/20",
  paid: "bg-success/10 text-success border-success/20",
  rejected: "bg-destructive/10 text-destructive border-destructive/20",
  cancelled: "bg-destructive/10 text-destructive border-destructive/20",
  withdrawn: "bg-muted text-muted-foreground border-border",
  closed: "bg-muted text-muted-foreground border-border",
  disputed: "bg-destructive/10 text-destructive border-destructive/20",
};

export function StatusBadge({ status }: { status: string | null | undefined }) {
  const s = (status ?? "").toLowerCase();
  return (
    <Badge variant="outline" className={cn("capitalize font-medium", TONES[s] ?? TONES.draft)}>
      {s || "—"}
    </Badge>
  );
}
