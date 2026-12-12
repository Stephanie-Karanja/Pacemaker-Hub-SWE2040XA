import { MoveRight, TrendingDown, TrendingUp } from "lucide-react";
import type { Progress } from "@/lib/domain";

export function ProgressIcon({ p, className = "size-[18px]" }: { p: Progress; className?: string }) {
  if (p === "improving") return <TrendingUp className={className + " text-success"} aria-label="Improving" />;
  if (p === "noChange") return <MoveRight className={className + " text-warning"} aria-label="No change" />;
  return <TrendingDown className={className + " text-primary"} aria-label="Not improving" />;
}

