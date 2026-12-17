import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  hint?: string;
  icon: ReactNode;
  iconClassName?: string;
  testId?: string;
}

// Kartu metrik gaya Bootstrap card: border tegas, latar putih, ikon berwarna.
export function StatCard({ label, value, hint, icon, iconClassName, testId }: StatCardProps) {
  return (
    <div
      className={cn(
        "rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200",
        "hover:border-slate-300 hover:shadow-md",
      )}
      data-testid={testId ?? "stat-card"}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-medium text-slate-500">{label}</p>
          <p className="mt-1 font-heading text-2xl font-bold tracking-tight text-slate-900">{value}</p>
          {hint && <p className="mt-1 truncate text-xs text-slate-400">{hint}</p>}
        </div>
        <div
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-lg text-white",
            iconClassName ?? "bg-slate-700",
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
