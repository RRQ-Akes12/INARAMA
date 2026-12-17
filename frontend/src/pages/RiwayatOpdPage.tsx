import { useQuery } from "@tanstack/react-query";
import { History } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusBadge } from "@/components/status-badge";
import { apiGet } from "@/lib/api";
import { fmtDateTime } from "@/lib/format";
import type { TimelineEntry } from "@/lib/types";

// Riwayat tindak lanjut OPD — seluruh update yang dibuat petugas untuk pengaduan miliknya.
export default function RiwayatOpdPage() {
  const { data: updates, isPending, isError } = useQuery({
    queryKey: ["my-updates"],
    queryFn: () => apiGet<TimelineEntry[]>("/complaints/my-updates"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Riwayat Tindak Lanjut</h2>
        <p className="text-sm text-slate-500">Seluruh catatan penanganan yang pernah dikirim untuk pengaduan OPD Anda.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table data-testid="riwayat-table">
            <TableHeader>
              <TableRow className="bg-slate-50/80">
                <TableHead className="w-44">Waktu</TableHead>
                <TableHead className="w-32">No. Tiket</TableHead>
                <TableHead className="w-36">Status</TableHead>
                <TableHead>Petugas</TableHead>
                <TableHead className="min-w-56">Catatan Tindak Lanjut</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending &&
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <TableCell key={j}>
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              {isError && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-sm text-rose-600">
                    Gagal memuat riwayat. Muat ulang halaman.
                  </TableCell>
                </TableRow>
              )}
              {!isPending && !isError && (updates?.length ?? 0) === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-12 text-center" data-testid="riwayat-empty-state">
                    <History className="mx-auto mb-2 size-8 text-slate-300" aria-hidden />
                    <p className="text-sm font-medium text-slate-500">Belum ada tindak lanjut yang dikirim.</p>
                  </TableCell>
                </TableRow>
              )}
              {!isPending &&
                !isError &&
                updates?.map((u) => (
                  <TableRow key={u.id} data-testid={`riwayat-row-${u.ticket ?? u.id}`}>
                    <TableCell className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(u.at)}</TableCell>
                    <TableCell className="font-mono text-xs font-semibold">{u.ticket ?? "-"}</TableCell>
                    <TableCell>{u.status ? <StatusBadge status={u.status} /> : <span className="text-xs text-slate-400">—</span>}</TableCell>
                    <TableCell className="text-sm">{u.actor_name}</TableCell>
                    <TableCell className="max-w-md text-xs text-slate-600">{u.note ?? "—"}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
