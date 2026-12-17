import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, CheckCircle2, ClipboardList, Clock, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CategoryBarChart, StatusDonut, TrendAreaChart } from "@/components/charts";
import { ComplaintDetailDialog } from "@/components/complaint-detail-dialog";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { apiGet } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { fmtDateTime, fmtNum } from "@/lib/format";
import type { DashboardStats } from "@/lib/types";

// Dashboard OPD — hanya statistik & antrean pengaduan yang ditugaskan ke OPD miliknya.
export default function DashboardOpd() {
  const { data: me } = useMe();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { data: stats, isPending, isError } = useQuery({
    queryKey: ["stats"],
    queryFn: () => apiGet<DashboardStats>("/dashboard/stats"),
  });

  return (
    <div className="space-y-6">
      {/* Banner OPD */}
      <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#0f2544] via-[#0a192f] to-[#1b3b6f] p-6 text-white">
        <div className="absolute -right-8 -top-8 size-40 rounded-full bg-white/5" aria-hidden />
        <div className="flex items-center gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
            <Building2 className="size-6" aria-hidden />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-sky-300">Dashboard Organisasi Perangkat Daerah</p>
            <h2 className="font-heading text-xl font-bold tracking-tight">{me?.opd_name ?? "OPD"}</h2>
            <p className="text-sm text-slate-300">Penanggung jawab: {me?.name ?? "-"}</p>
          </div>
        </div>
      </div>

      {isError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Gagal memuat statistik. Muat ulang halaman untuk mencoba lagi.
        </div>
      )}

      {/* KPI OPD */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <StatCard
          testId="kpi-opd-total"
          label="Total Ditugaskan"
          value={fmtNum(stats?.totals.total ?? 0)}
          hint="Seluruh pengaduan OPD ini"
          icon={<ClipboardList className="size-5" aria-hidden />}
          iconClassName="bg-[#0f2544]"
        />
        <StatCard
          testId="kpi-opd-ditugaskan"
          label="Perlu Tindak Lanjut"
          value={fmtNum(stats?.totals.ditugaskan ?? 0)}
          hint="Baru didisposisikan"
          icon={<Clock className="size-5" aria-hidden />}
          iconClassName="bg-sky-600"
        />
        <StatCard
          testId="kpi-opd-proses"
          label="Dalam Proses"
          value={fmtNum(stats?.totals.diproses ?? 0)}
          hint="Sedang dikerjakan petugas"
          icon={<Clock className="size-5" aria-hidden />}
          iconClassName="bg-amber-600"
        />
        <StatCard
          testId="kpi-opd-selesai"
          label="Selesai"
          value={fmtNum(stats?.totals.selesai ?? 0)}
          hint={stats?.avg_resolution_hours != null ? `Rata-rata ${String(stats.avg_resolution_hours).replace(".", ",")} jam` : undefined}
          icon={<CheckCircle2 className="size-5" aria-hidden />}
          iconClassName="bg-emerald-600"
        />
        <StatCard
          testId="kpi-opd-kinerja"
          label="Kinerja Penyelesaian"
          value={`${String(stats?.completion_pct ?? 0).replace(".", ",")}%`}
          hint="Target minimal 80%"
          icon={<Target className="size-5" aria-hidden />}
          iconClassName="bg-[#1b3b6f]"
        />
      </div>

      {/* Grafik OPD */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-base">Tren Pengaduan OPD</CardTitle>
            <CardDescription>Pengaduan yang ditugaskan ke OPD Anda, 14 hari terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            {isPending ? <div className="h-64 animate-pulse rounded-md bg-slate-100" /> : <TrendAreaChart data={stats?.daily ?? []} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base">Status Penanganan</CardTitle>
            <CardDescription>Antrean pengaduan OPD Anda</CardDescription>
          </CardHeader>
          <CardContent>
            {isPending ? (
              <div className="h-64 animate-pulse rounded-md bg-slate-100" />
            ) : (
              <StatusDonut totals={stats?.totals ?? { total: 0, baru: 0, ditugaskan: 0, diproses: 0, selesai: 0, ditolak: 0 }} />
            )}
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base">Kategori yang Ditangani</CardTitle>
          <CardDescription>Sesuai kewenangan {me?.opd_name ?? "OPD"}</CardDescription>
        </CardHeader>
        <CardContent>
          {isPending ? <div className="h-72 animate-pulse rounded-md bg-slate-100" /> : <CategoryBarChart data={stats?.by_category ?? []} />}
        </CardContent>
      </Card>

      {/* Antrean */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base">Antrean Terbaru</CardTitle>
          <CardDescription>5 pengaduan terakhir yang ditugaskan — klik Tindak Lanjut untuk memperbarui</CardDescription>
        </CardHeader>
        <CardContent>
          <Table data-testid="opd-queue-table">
            <TableHeader>
              <TableRow className="bg-slate-50/80">
                <TableHead className="w-32">No. Tiket</TableHead>
                <TableHead>Pelapor</TableHead>
                <TableHead className="hidden md:table-cell">Waktu Masuk</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending &&
                Array.from({ length: 3 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((_, j) => (
                      <TableCell key={j}>
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              {!isPending && !isError && (stats?.recent.length ?? 0) === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-sm text-slate-400">
                    Belum ada pengaduan yang ditugaskan ke OPD Anda.
                  </TableCell>
                </TableRow>
              )}
              {!isPending &&
                !isError &&
                stats?.recent.map((c) => (
                  <TableRow key={c.id} data-testid={`opd-queue-row-${c.ticket}`}>
                    <TableCell className="font-mono text-xs font-semibold">{c.ticket}</TableCell>
                    <TableCell className="text-sm">{c.sender_name}</TableCell>
                    <TableCell className="hidden whitespace-nowrap text-xs text-slate-500 md:table-cell">
                      {fmtDateTime(c.created_at)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="xs" onClick={() => setSelectedId(c.id)} data-testid={`opd-followup-button-${c.ticket}`}>
                        Tindak Lanjut
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ComplaintDetailDialog complaintId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
