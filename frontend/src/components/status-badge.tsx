import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const STYLES: Record<string, string> = {
  Baru: "bg-sky-100 text-sky-800 border-sky-200",
  Ditugaskan: "bg-violet-100 text-violet-800 border-violet-200",
  "Dalam Proses": "bg-amber-100 text-amber-800 border-amber-200",
  Selesai: "bg-emerald-100 text-emerald-800 border-emerald-200",
  Ditolak: "bg-rose-100 text-rose-800 border-rose-200",
};

export const STATUS_CHART_COLORS: Record<string, string> = {
  Baru: "#0284c7",
  Ditugaskan: "#7c3aed",
  "Dalam Proses": "#d97706",
  Selesai: "#059669",
  Ditolak: "#dc2626",
};

function slug(status: string): string {
  return status.toLowerCase().replace(/\//g, "-").replace(/\s+/g, "-");
}

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5 font-medium", STYLES[status] ?? "bg-slate-100 text-slate-700 border-slate-200", className)}
      data-testid={`status-badge-${slug(status)}`}
    >
      {status === "Baru" && <span className="size-1.5 animate-pulse rounded-full bg-sky-500" aria-hidden />}
      {status}
    </Badge>
  );
}

export function statusSlug(status: string): string {
  return slug(status);
}
