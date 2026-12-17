import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { Landmark, Loader2 } from "lucide-react";
import { useMe } from "@/lib/auth";

// Gate per rute: sesi belum ada → /login; role tidak cocok → dashboard sesuai role.
// Verifikasi role tetap dilakukan ulang oleh server di setiap endpoint (fail-closed).
export function ProtectedRoute({ role, children }: { role?: "admin" | "opd"; children: ReactNode }) {
  const { data: me, isPending, isError } = useMe();

  if (isPending) {
    return (
      <div className="grid min-h-svh place-items-center bg-[#0f2544] text-white">
        <div className="flex flex-col items-center gap-4">
          <div className="grid size-14 place-items-center rounded-xl bg-white/10">
            <Landmark className="size-7" />
          </div>
          <p className="font-heading text-xl font-bold tracking-tight">INARAMA</p>
          <Loader2 className="size-5 animate-spin text-sky-400" aria-label="Memuat" />
        </div>
      </div>
    );
  }
  if (isError || !me) return <Navigate to="/login" replace />;
  if (role && me.role !== role) return <Navigate to="/" replace />;
  return <>{children}</>;
}
