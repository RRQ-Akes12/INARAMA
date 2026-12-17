import { useQuery } from "@tanstack/react-query";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CategoryBarChart, StatusDonut, TrendAreaChart } from "@/components/charts";
import { StatCard } from "@/components/stat-card";
import { apiGet } from "@/lib/api";
import { fmtNum } from "@/lib/format";
import type { DashboardStats } from "@/lib/types";

// Halaman Laporan & Statistik (admin) — rekapitulasi kinerja OPD + ekspor CSV.
export default function LaporanPage() {
  const { data: stats, isPending, isError } = useQuery({
    queryKey: ["stats"],
    queryFn: () => apiGet<DashboardStats>("/dashboard/stats"),
  });

  const exportCsv = () => {
    const rows = [
      ["OPD", "Total Ditugaskan", "Selesai", "Kinerja (%)"],
      ...(stats?.by_opd ?? []).map((o) => [o.opd_name, String(o.total), String(o.selesai), String(o.pct)]),
    ];
    const csv = "\ufeff" + rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-kinerja-opd-inarama.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Laporan & Statistik</h2>
          <p className="text-sm text-slate-500">Rekapitulasi kinerja penanganan pengaduan per OPD.</p>
        </div>
        <Button variant="outline" onClick={exportCsv} disabled={isPending || (stats?.by_opd.length ?? 0) === 0} data-testid="laporan-export-button">
          <Download className="size-4" aria-hidden /> Ekspor CSV
        </Button>
      </div>

      {isError && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          Gagal memuat laporan. Muat ulang halaman untuk mencoba lagi.
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard
          testId="laporan-kpi-total"
          label="Total Pengaduan"
          value={fmtNum(stats?.totals.total ?? 0)}
          hint="Seluruh periode"
          icon={<Download className="size-5" aria-hidden />}
          iconClassName="bg-[#0f2544]"
        />
        <StatCard
          testId="laporan-kpi-selesai"
          label="Selesai"
          value={fmtNum(stats?.totals.selesai ?? 0)}
          hint="Tuntas ditangani OPD"
          icon={<Download className="size-5" aria-hidden />}
          iconClassName="bg-emerald-600"
        />
        <StatCard
          testId="laporan-kpct"
          label="Tingkat Penyelesaian"
          value={`${String(stats?.completion_pct ?? 0).replace(".", ",")}%`}
          hint="Selesai / total"
          icon={<Download className="size-5" aria-hidden />}
          iconClassName="bg-[#1b3b6f]"
        />
        <StatCard
          testId="laporan-kpi-sla"
          label="Rata-rata Penyelesaian"
          value={stats?.avg_resolution_hours != null ? `${String(stats.avg_resolution_hours).replace(".", ",")} jam` : "-"}
          hint="Sejak aduan diterima"
          icon={<Download className="size-5" aria-hidden />}
          iconClassName="bg-sky-700"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="font-heading text-base">Tren Pengaduan Harian</CardTitle>
            <CardDescription>14 hari terakhir (WITA)</CardDescription>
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
          <CardDescription>Sebaran aduan berdasarkan jenis layanan</CardDescription>
        </CardHeader>
        <CardContent>
          {isPending ? <div className="h-72 animate-pulse rounded-md bg-slate-100" /> : <CategoryBarChart data={stats?.by_category ?? []} />}
        </CardContent>
      </Card>

      {/* Kinerja OPD */}
      <Card>
        <CardHeader>
          <CardTitle className="font-heading text-base">Kinerja Penanganan per OPD</CardTitle>
          <CardDescription>Persentase pengaduan yang selesai ditangani oleh masing-masing instansi</CardDescription>
        </CardHeader>
        <CardContent>
          <Table data-testid="laporan-opd-table">
            <TableHeader>
              <TableRow className="bg-slate-50/80">
                <TableHead>OPD</TableHead>
                <TableHead className="text-center">Total Ditugaskan</TableHead>
                <TableHead className="text-center">Selesai</TableHead>
                <TableHead className="w-56">Kinerja</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isPending &&
                Array.from({ length: 4 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 4 }).map((_, j) => (
                      <TableCell key={j}>
                        <div className="h-4 animate-pulse rounded bg-slate-100" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              {!isPending && !isError && (stats?.by_opd.length ?? 0) === 0 && (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-sm text-slate-400">
                    Belum ada pengaduan yang didisposisikan ke OPD.
                  </TableCell>
                </TableRow>
              )}
              {!isPending &&
                !isError &&
                stats?.by_opd.map((o) => (
                  <TableRow key={o.opd_id ?? o.opd_name} data-testid={`laporan-opd-row-${o.opd_name.toLowerCase().replace(/[^a-z]+/g, "-")}`}>
                    <TableCell className="text-sm font-medium text-slate-900">{o.opd_name}</TableCell>
                    <TableCell className="text-center text-sm">{fmtNum(o.total)}</TableCell>
                    <TableCell className="text-center text-sm">{fmtNum(o.selesai)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${o.pct >= 80 ? "bg-emerald-500" : o.pct >= 50 ? "bg-amber-500" : "bg-rose-500"}`}
                            style={{ width: `${o.pct}%` }}
                          />
                        </div>
                        <span className="w-10 text-right text-xs font-semibold text-slate-700">{o.pct}%</span>
                      </div>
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
