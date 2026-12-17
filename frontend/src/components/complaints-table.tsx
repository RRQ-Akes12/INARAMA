import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Inbox, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ComplaintDetailDialog } from "@/components/complaint-detail-dialog";
import { StatusBadge, statusSlug } from "@/components/status-badge";
import { apiGet } from "@/lib/api";
import { fmtDateTime, fmtNum, fmtPhone } from "@/lib/format";
import { CATEGORIES, STATUS_LIST } from "@/lib/types";
import type { ComplaintListResponse, OpdListItem } from "@/lib/types";

function tabSlug(s: string): string {
  return s === "" ? "semua" : statusSlug(s);
}

// Tabel pengaduan responsif dengan tab status, pencarian, filter, dan pagination.
// Shell halaman tetap dirender meski fetch gagal (degradasi parsial, bukan halaman kosong).
export function ComplaintsTable({ scope }: { scope: "admin" | "opd" }) {
  const [tab, setTab] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [opdId, setOpdId] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const params = new URLSearchParams({ page: String(page), page_size: "10" });
  if (tab) params.set("status", tab);
  if (q.trim()) params.set("q", q.trim());
  if (category && category !== "all") params.set("category", category);
  if (scope === "admin" && opdId && opdId !== "all") params.set("opd_id", opdId);

  const { data, isPending, isError } = useQuery({
    queryKey: ["complaints", scope, tab, q, category, opdId, page],
    queryFn: () => apiGet<ComplaintListResponse>(`/complaints?${params.toString()}`),
    placeholderData: keepPreviousData,
  });

  const { data: opds } = useQuery({
    queryKey: ["opds"],
    queryFn: () => apiGet<OpdListItem[]>("/opds"),
    enabled: scope === "admin",
  });

  const opdMap = new Map((opds ?? []).map((o) => [o.id, o.name]));
  const total = data?.total ?? 0;
  const size = data?.page_size ?? 10;
  const shown = data?.items.length ?? 0;
  const from = total === 0 ? 0 : (data?.page ?? 1) * size - size + 1;
  const to = (data?.page ?? 1) * size - Math.max((data?.page ?? 1) * size - total, 0);
  const totalPages = Math.max(Math.ceil(total / size), 1);

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <Input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder="Cari tiket, nama pelapor, nomor WA..."
            className="pl-9"
            data-testid="complaints-search-input"
          />
        </div>
        <div className="flex gap-3">
          <Select
            value={category}
            onValueChange={(v: string) => {
              setCategory(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-full sm:w-48" data-testid="complaints-filter-category">
              <SelectValue>{category ? category : "Semua Kategori"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kategori</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {scope === "admin" && (
            <Select
              value={opdId}
              onValueChange={(v: string) => {
                setOpdId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-full sm:w-52" data-testid="complaints-filter-opd">
                <SelectValue>{opdId ? (opdMap.get(opdId) ?? opdId) : "Semua OPD"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Semua OPD</SelectItem>
                {(opds ?? []).map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      {/* Tab status */}
      <Tabs value={tab} onValueChange={(v: string) => { setTab(v); setPage(1); }}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="" data-testid="complaints-tab-semua">
            Semua
          </TabsTrigger>
          {STATUS_LIST.map((s) => (
            <TabsTrigger key={s} value={s} data-testid={`complaints-tab-${statusSlug(s)}`}>
              {s === "Baru" ? "Baru (Perlu Disposisi)" : s}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {/* Tabel */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <Table data-testid="complaints-table">
          <TableHeader>
            <TableRow className="bg-slate-50/80">
              <TableHead className="w-32">No. Tiket</TableHead>
              <TableHead>Waktu Masuk</TableHead>
              <TableHead>Pelapor</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead className="min-w-56">Ringkasan Aduan</TableHead>
              <TableHead>OPD Tujuan</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-20 text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isPending &&
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={`skel-${i}`}>
                  {Array.from({ length: 8 }).map((__, j) => (
                    <TableCell key={j}>
                      <div className="h-4 animate-pulse rounded bg-slate-100" />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            {isError && (
              <TableRow>
                <TableCell colSpan={8} className="py-10 text-center text-sm text-rose-600">
                  Gagal memuat pengaduan. Periksa koneksi lalu muat ulang halaman.
                </TableCell>
              </TableRow>
            )}
            {!isPending && !isError && (data?.items.length ?? 0) === 0 && (
              <TableRow>
                <TableCell colSpan={8} className="py-12 text-center" data-testid="complaints-empty-state">
                  <Inbox className="mx-auto mb-2 size-8 text-slate-300" aria-hidden />
                  <p className="text-sm font-medium text-slate-500">Tidak ada pengaduan pada filter ini.</p>
                </TableCell>
              </TableRow>
            )}
            {!isPending &&
              !isError &&
              data?.items.map((c) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer transition-colors hover:bg-slate-50/80"
                  onClick={() => setSelectedId(c.id)}
                  data-testid={`complaint-row-${c.ticket}`}
                >
                  <TableCell className="font-mono text-xs font-semibold text-slate-900">{c.ticket}</TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(c.created_at)}</TableCell>
                  <TableCell>
                    <span className="block text-sm font-medium text-slate-900">{c.sender_name}</span>
                    <span className="block text-xs text-slate-500">{fmtPhone(c.sender_phone)}</span>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">{c.category}</TableCell>
                  <TableCell>
                    <span className="line-clamp-2 max-w-72 text-xs text-slate-600">{c.message}</span>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">{c.assigned_opd_name ?? "—"}</TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(c.id);
                      }}
                      data-testid={`complaint-detail-button-${c.ticket}`}
                    >
                      Detail
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-3" data-testid="complaints-pagination">
          <p className="text-xs text-slate-500" data-testid="complaints-page-info">
            Menampilkan {fmtNum(from)}–{fmtNum(to)} dari {fmtNum(total)} pengaduan
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              data-testid="complaints-page-prev"
            >
              <ChevronLeft className="size-4" aria-hidden /> Sebelumnya
            </Button>
            <span className="text-xs text-slate-500">
              {page} / {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              data-testid="complaints-page-next"
            >
              Berikutnya <ChevronRight className="size-4" aria-hidden />
            </Button>
          </div>
        </div>
      </div>

      <ComplaintDetailDialog complaintId={selectedId} onClose={() => setSelectedId(null)} />
    </div>
  );
}
