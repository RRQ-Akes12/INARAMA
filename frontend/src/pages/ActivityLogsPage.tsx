import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiGet } from "@/lib/api";
import { fmtDateTime, fmtNum } from "@/lib/format";
import type { ActivityListResponse } from "@/lib/types";

const ACTION_LABELS: Record<string, string> = {
  login: "Masuk",
  aduan_masuk: "Aduan Masuk",
  simulasi: "Simulasi WA",
  disposisi: "Disposisi",
  update_status: "Perbarui Status",
  buat_opd: "Tambah OPD",
  ubah_opd: "Ubah OPD",
  hapus_opd: "Hapus OPD",
  kirim_wa: "Kirim WA",
  lainnya: "Lainnya",
};

function roleBadge(role: string): { label: string; className: string } {
  if (role === "admin") return { label: "Admin", className: "bg-[#0f2544] text-white" };
  if (role === "opd") return { label: "OPD", className: "bg-violet-100 text-violet-700" };
  if (role === "warga") return { label: "Warga", className: "bg-sky-100 text-sky-700" };
  return { label: "Sistem", className: "bg-slate-100 text-slate-600" };
}

// Log aktivitas (audit trail) — admin.
export default function ActivityLogsPage() {
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);

  const { data, isPending, isError } = useQuery({
    queryKey: ["activity", action, page],
    queryFn: () => apiGet<ActivityListResponse>(`/activity-logs?action=${encodeURIComponent(action)}&page=${page}&page_size=15`),
    placeholderData: keepPreviousData,
  });

  const total = data?.total ?? 0;
  const totalPages = Math.max(Math.ceil(total / (data?.page_size ?? 15)), 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Log Aktivitas</h2>
          <p className="text-sm text-slate-500">Jejak audit seluruh aksi admin, OPD, dan pesan masuk warga.</p>
        </div>
        <Select
          value={action}
          onValueChange={(v: string) => {
            setAction(v);
            setPage(1);
          }}
        >
          <SelectTrigger className="w-52" data-testid="activity-filter-action">
            <SelectValue>{action ? (ACTION_LABELS[action] ?? action) : "Semua Jenis Aksi"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Jenis Aksi</SelectItem>
            {Object.entries(ACTION_LABELS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="pt-6">
          <Table data-testid="activity-table">
            <TableHeader>
              <TableRow className="bg-slate-50/80">
                <TableHead className="w-44">Waktu WITA</TableHead>
                <TableHead>Aktor</TableHead>
                <TableHead className="w-36">Aksi</TableHead>
                <TableHead>Detail Perubahan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending &&
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 4 }).map((_, j) => (
                      <TableCell key={j}>
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              {isError && (
                <TableRow>
                  <TableCell colSpan={4} className="py-10 text-center text-sm text-rose-600">
                    Gagal memuat log aktivitas. Muat ulang halaman.
                  </TableCell>
                </TableRow>
              )}
              {!isPending && !isError && (data?.items.length ?? 0) === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-12 text-center" data-testid="activity-empty-state">
                    <History className="mx-auto mb-2 size-8 text-slate-300" aria-hidden />
                    <p className="text-sm font-medium text-slate-500">Belum ada aktivitas pada filter ini.</p>
                  </TableCell>
                </TableRow>
              )}
              {!isPending &&
                !isError &&
                data?.items.map((a) => {
                  const rb = roleBadge(a.actor_role);
                  return (
                    <TableRow key={a.id} data-testid={`activity-row-${a.id}`}>
                      <TableCell className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(a.at)}</TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <span className="text-sm font-medium text-slate-900">{a.actor_name}</span>
                          <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${rb.className}`}>{rb.label}</span>
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">
                          {ACTION_LABELS[a.action] ?? a.action}
                        </span>
                      </TableCell>
                      <TableCell className="max-w-lg text-xs text-slate-600">{a.detail}</TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between border-t border-slate-200 px-1 pt-4" data-testid="activity-pagination">
            <p className="text-xs text-slate-500" data-testid="activity-page-info">
              Menampilkan {fmtNum(data?.items.length ?? 0)} dari {fmtNum(total)} aktivitas
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => Math.max(p - 1, 1))} data-testid="activity-page-prev">
                <ChevronLeft className="size-4" aria-hidden /> Sebelumnya
              </Button>
              <span className="text-xs text-slate-500">
                {page} / {totalPages}
              </span>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} data-testid="activity-page-next">
                Berikutnya <ChevronRight className="size-4" aria-hidden />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
