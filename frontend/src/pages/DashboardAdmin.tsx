import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2, Clock, FileText, Inbox, TrendingUp } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CategoryBarChart, StatusDonut, TrendAreaChart } from "@/components/charts";
import { StatCard } from "@/components/stat-card";
import { StatusBadge } from "@/components/status-badge";
import { apiGet } from "@/lib/api";
import { fmtDateTime, fmtNum } from "@/lib/format";
import type { DashboardStats } from "@/lib/types";

export default function DashboardAdmin() {
  const { data: stats, isPending, isError } = useQuery({
    queryKey: ["stats"],
    queryFn: () => apiGet<DashboardStats>("/dashboard/stats"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Ringkasan Pengaduan</h2>
        <p className="text-sm text-slate-500">Kabupaten Sabu Raijua · Nusa Tenggara Timur · 14 hari terakhir</p>
      </div>

      {/* KPI */}
      {isError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Gagal memuat statistik. Muat ulang halaman untuk mencoba lagi.
        </div>
      )}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-5">
        <StatCard
          testId="kpi-total"
          label="Total Pengaduan"
          value={fmtNum(stats?.totals.total ?? 0)}
          hint="Seluruh periode"
          icon={<FileText className="size-5" aria-hidden />}
          iconClassName="bg-[#0f2544]"
        />
        <StatCard
          testId="kpi-baru"
          label="Aduan Baru"
          value={fmtNum(stats?.totals.baru ?? 0)}
          hint="Perlu disposisi"
          icon={<Inbox className="size-5" aria-hidden />}
          iconClassName="bg-sky-600"
        />
        <StatCard
          testId="kpi-proses"
          label="Sedang Ditangani"
          value={fmtNum((stats?.totals.ditugaskan ?? 0) + (stats?.totals.diproses ?? 0))}
          hint={`${fmtNum(stats?.totals.ditugaskan ?? 0)} ditugaskan · ${fmtNum(stats?.totals.diproses ?? 0)} diproses`}
          icon={<Clock className="size-5" aria-hidden />}
          iconClassName="bg-amber-600"
        />
        <StatCard
          testId="kpi-selesai"
          label="Selesai (Tuntas)"
          value={fmtNum(stats?.totals.selesai ?? 0)}
          hint={
            stats?.avg_resolution_hours != null
              ? `Rata-rata ${String(stats.avg_resolution_hours).replace(".", ",")} jam`
              : undefined
          }
          icon={<CheckCircle2 className="size-5" aria-hidden />}
          iconClassName="bg-emerald-600"
        />
        <StatCard
          testId="kpi-completion"
          label="Tingkat Penyelesaian"
          value={`${String(stats?.completion_pct ?? 0).replace(".", ",")}%`}
          hint="Selesai dari total aduan"
          icon={<TrendingUp className="size-5" aria-hidden />}
          iconClassName="bg-[#1b3b6f]"
        />
      </div>

      {/* Grafik */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-base">Tren Pengaduan Harian</CardTitle>
            <CardDescription>14 hari terakhir (zona WITA)</CardDescription>
          </CardHeader>
          <CardContent>
            {isPending ? <div className="h-64 animate-pulse rounded-md bg-slate-100" /> : <TrendAreaChart data={stats?.daily ?? []} />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="font-heading text-base">Distribusi Status</CardTitle>
            <CardDescription>Komposisi seluruh pengaduan</CardDescription>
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
          <CardTitle className="font-heading text-base">Pengaduan per Kategori Layanan</CardTitle>
          <CardDescription>Enam kecamatan: Sabu Barat, Sabu Tengah, Sabu Timur, Raijua, Hawu Mehara, Liae</CardDescription>
        </CardHeader>
        <CardContent>
          {isPending ? <div className="h-72 animate-pulse rounded-md bg-slate-100" /> : <CategoryBarChart data={stats?.by_category ?? []} />}
        </CardContent>
      </Card>

      {/* Pengaduan terbaru */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle className="font-heading text-base">Pengaduan Terbaru</CardTitle>
            <CardDescription>5 aduan terakhir yang masuk</CardDescription>
          </div>
          <Link
            to="/pengaduan"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#1d4ed8] transition-colors hover:text-[#0f2544]"
            data-testid="dashboard-link-all-complaints"
          >
            Lihat semua <ArrowRight className="size-4" aria-hidden />
          </Link>
        </CardHeader>
        <CardContent>
          <Table data-testid="dashboard-recent-table">
            <TableHeader>
              <TableRow className="bg-slate-50/80">
                <TableHead className="w-32">No. Tiket</TableHead>
                <TableHead>Pelapor</TableHead>
                <TableHead>Kategori</TableHead>
                <TableHead className="hidden md:table-cell">Waktu Masuk</TableHead>
                <TableHead>Status</TableHead>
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
                    Belum ada pengaduan masuk.
                  </TableCell>
                </TableRow>
              )}
              {!isPending &&
                !isError &&
                stats?.recent.map((c) => (
                  <TableRow key={c.id} className="transition-colors hover:bg-slate-50/80" data-testid={`dashboard-recent-row-${c.ticket}`}>
                    <TableCell className="font-mono text-xs font-semibold">{c.ticket}</TableCell>
                    <TableCell className="text-sm">{c.sender_name}</TableCell>
                    <TableCell className="text-xs text-slate-600">{c.category}</TableCell>
                    <TableCell className="hidden whitespace-nowrap text-xs text-slate-500 md:table-cell">
                      {fmtDateTime(c.created_at)}
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={c.status} />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
