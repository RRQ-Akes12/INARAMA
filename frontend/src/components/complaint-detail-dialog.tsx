import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  MessageSquare,
  Send,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { StatusBadge } from "@/components/status-badge";
import { apiGet, apiPost } from "@/lib/api";
import { useMe } from "@/lib/auth";
import { fmtDateTime, fmtPhone } from "@/lib/format";
import { PRIORITIES } from "@/lib/types";
import type {
  AssignRequest,
  ComplaintDetail,
  FollowUpRequest,
  OpdListItem,
  TicketResponse,
} from "@/lib/types";

const TYPE_META: Record<string, { label: string; icon: LucideIcon; className: string }> = {
  masuk: { label: "Pengaduan diterima", icon: MessageSquare, className: "bg-sky-100 text-sky-700" },
  disposisi: { label: "Disposisi ke OPD", icon: ArrowRightLeft, className: "bg-violet-100 text-violet-700" },
  tindak_lanjut: { label: "Tindak lanjut", icon: Clock, className: "bg-amber-100 text-amber-700" },
  selesai: { label: "Selesai", icon: CheckCircle2, className: "bg-emerald-100 text-emerald-700" },
  ditolak: { label: "Ditolak", icon: XCircle, className: "bg-rose-100 text-rose-700" },
};

function roleLabel(role: string): string {
  if (role === "admin") return "Admin Pengelola";
  if (role === "opd") return "Petugas OPD";
  if (role === "warga") return "Pelapor";
  return role;
}

// Panel disposisi — khusus Admin Pengelola.
function DisposisiPanel({ complaint }: { complaint: ComplaintDetail }) {
  const qc = useQueryClient();
  const { data: opds } = useQuery({ queryKey: ["opds"], queryFn: () => apiGet<OpdListItem[]>("/opds") });
  const [opdId, setOpdId] = useState(complaint.assigned_opd_id ?? "");
  const [priority, setPriority] = useState(complaint.priority);
  const [note, setNote] = useState("");

  const invalidateAll = () => {
    for (const key of ["complaint", "complaints", "stats", "wa-contacts", "wa-messages", "wa-webhook-logs", "activity", "opds"]) {
      void qc.invalidateQueries({ queryKey: [key] });
    }
  };

  const assign = useMutation({
    mutationFn: (body: AssignRequest) => apiPost<TicketResponse>(`/complaints/${complaint.id}/assign`, body),
    onSuccess: (res) => {
      toast.success("Disposisi terkirim", { description: `${complaint.ticket} ditugaskan ke OPD terpilih.` });
      invalidateAll();
      void res;
    },
    onError: (error) => toast.error("Disposisi gagal", { description: error instanceof Error ? error.message : undefined }),
  });

  const reject = useMutation({
    mutationFn: (body: FollowUpRequest) => apiPost<TicketResponse>(`/complaints/${complaint.id}/updates`, body),
    onSuccess: () => {
      toast.success("Pengaduan ditolak", { description: `${complaint.ticket} ditandai Ditolak.` });
      invalidateAll();
    },
    onError: (error) => toast.error("Gagal menolak pengaduan", { description: error instanceof Error ? error.message : undefined }),
  });

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="font-heading text-sm font-semibold text-slate-900">Disposisi ke OPD</p>
      <p className="mb-3 mt-0.5 text-xs text-slate-500">Tugaskan penanganan pengaduan ini ke instansi yang berwenang.</p>
      <div className="space-y-3">
        <div className="grid gap-1.5">
          <Label>OPD Tujuan</Label>
          <Select value={opdId} onValueChange={(v: string) => setOpdId(v)}>
            <SelectTrigger data-testid="disposisi-opd-select">
              <SelectValue>{opdId ? ((opds ?? []).find((o) => o.id === opdId)?.name ?? opdId) : "Pilih OPD"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {(opds ?? []).map((o) => (
                <SelectItem key={o.id} value={o.id}>
                  {o.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label>Prioritas</Label>
          <Select value={priority} onValueChange={(v: string) => setPriority(v)}>
            <SelectTrigger data-testid="disposisi-priority-select">
              <SelectValue>{priority}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {PRIORITIES.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="disposisi-note">Catatan Instruksi Disposisi</Label>
          <Textarea
            id="disposisi-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="cth. Mohon survei lokasi dalam 1x24 jam dan laporkan rencana perbaikan."
            data-testid="disposisi-note-input"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Button
            disabled={!opdId || assign.isPending}
            onClick={() => assign.mutate({ opd_id: opdId, priority, note: note.trim() || null })}
            data-testid="disposisi-submit-button"
          >
            <Send className="size-4" aria-hidden /> {assign.isPending ? "Mengirim..." : "Kirim Disposisi"}
          </Button>
          <Button
            variant="outline"
            className="border-rose-200 text-rose-700 hover:bg-rose-50"
            disabled={reject.isPending}
            onClick={() => reject.mutate({ status: "Ditolak", note: note.trim() || "Pengaduan tidak memenuhi kriteria tindak lanjut." })}
            data-testid="complaint-reject-button"
          >
            <XCircle className="size-4" aria-hidden /> Tolak Pengaduan
          </Button>
        </div>
      </div>
    </div>
  );
}

// Panel tindak lanjut — khusus Petugas OPD.
function FollowUpPanel({ complaint }: { complaint: ComplaintDetail }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState("Dalam Proses");
  const [note, setNote] = useState("");
  const [proof, setProof] = useState("");

  const followUp = useMutation({
    mutationFn: (body: FollowUpRequest) => apiPost<TicketResponse>(`/complaints/${complaint.id}/updates`, body),
    onSuccess: () => {
      toast.success("Tindak lanjut terkirim", { description: `Status ${complaint.ticket} diperbarui.` });
      for (const key of ["complaint", "complaints", "stats", "wa-contacts", "wa-messages", "wa-webhook-logs", "activity"]) {
        void qc.invalidateQueries({ queryKey: [key] });
      }
    },
    onError: (error) => toast.error("Gagal mengirim tindak lanjut", { description: error instanceof Error ? error.message : undefined }),
  });

  const unchanged = status === complaint.status && note.trim() === "";

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="font-heading text-sm font-semibold text-slate-900">Tindak Lanjut OPD</p>
      <p className="mb-3 mt-0.5 text-xs text-slate-500">Perbarui status penanganan dan beri catatan untuk pelapor.</p>
      <div className="space-y-3">
        <div className="grid gap-1.5">
          <Label>Status Penanganan</Label>
          <Select value={status} onValueChange={(v: string) => setStatus(v)}>
            <SelectTrigger data-testid="followup-status-select">
              <SelectValue>{status}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Dalam Proses">Dalam Proses</SelectItem>
              <SelectItem value="Selesai">Selesai</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="followup-note">Catatan Tindak Lanjut</Label>
          <Textarea
            id="followup-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="cth. Tim teknis telah meninjau lokasi; perbaikan dijadwalkan pekan ini."
            data-testid="followup-note-input"
          />
        </div>
        <div className="grid gap-1.5">
          <Label htmlFor="followup-proof">URL Bukti Foto Penanganan (opsional)</Label>
          <Textarea
            id="followup-proof"
            value={proof}
            onChange={(e) => setProof(e.target.value)}
            rows={2}
            placeholder="https://..."
            data-testid="followup-proof-input"
          />
        </div>
        <Button
          className="w-full"
          disabled={unchanged || followUp.isPending}
          onClick={() =>
            followUp.mutate({
              status,
              note: note.trim() || null,
              proof_url: proof.trim() || null,
            })
          }
          data-testid="followup-submit-button"
        >
          <Send className="size-4" aria-hidden /> {followUp.isPending ? "Mengirim..." : "Kirim Tindak Lanjut"}
        </Button>
      </div>
    </div>
  );
}

function Timeline({ complaint }: { complaint: ComplaintDetail }) {
  return (
    <ol className="relative space-y-4 border-l border-slate-200 pl-6">
      {complaint.updates.map((u) => {
        const meta = TYPE_META[u.type] ?? { label: u.type, icon: FileText, className: "bg-slate-100 text-slate-600" };
        const Icon = meta.icon;
        return (
          <li key={u.id} className="relative" data-testid={`timeline-item-${u.type}`}>
            <span className={`absolute -left-[37px] grid size-7 place-items-center rounded-full ring-4 ring-white ${meta.className}`}>
              <Icon className="size-3.5" aria-hidden />
            </span>
            <p className="text-sm font-medium text-slate-900">{meta.label}</p>
            <p className="text-xs text-slate-500">
              {u.actor_name} · {roleLabel(u.actor_role)} · {fmtDateTime(u.at)}
            </p>
            {u.note && <p className="mt-1 rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">{u.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

// Modal detail pengaduan: data pelapor, media, timeline, panel aksi sesuai role.
export function ComplaintDetailDialog({ complaintId, onClose }: { complaintId: string | null; onClose: () => void }) {
  const { data: me } = useMe();
  const open = complaintId !== null;
  const [preview, setPreview] = useState<string | null>(null);
  const { data: complaint, isPending, isError } = useQuery({
    queryKey: ["complaint", complaintId],
    queryFn: () => apiGet<ComplaintDetail>(`/complaints/${complaintId}`),
    enabled: open,
  });

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-3xl">
          {isPending && (
            <div className="space-y-3 py-6">
              <div className="h-6 w-48 animate-pulse rounded bg-slate-100" />
              <div className="h-24 animate-pulse rounded bg-slate-100" />
              <div className="h-40 animate-pulse rounded bg-slate-100" />
            </div>
          )}
          {isError && (
            <div className="py-10 text-center">
              <XCircle className="mx-auto mb-2 size-8 text-rose-400" aria-hidden />
              <p className="text-sm font-medium text-slate-600">Pengaduan tidak ditemukan atau sudah tidak dapat diakses.</p>
            </div>
          )}
          {complaint && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-3 font-heading">
                  <span className="font-mono text-lg">{complaint.ticket}</span>
                  <StatusBadge status={complaint.status} />
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {complaint.source === "whatsapp" ? "via WhatsApp" : "via Simulasi WhatsApp"}
                  </span>
                </DialogTitle>
                <DialogDescription>
                  Diterima {fmtDateTime(complaint.created_at)} · Kategori {complaint.category}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-6 md:grid-cols-5">
                {/* Kolom kiri: data pengaduan */}
                <div className="space-y-5 md:col-span-3">
                  <div>
                    <p className="mb-2 font-heading text-sm font-semibold text-slate-900">Data Pelapor</p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-4 text-sm" data-testid="complaint-sender-info">
                      <span className="text-xs text-slate-500">Nama</span>
                      <span className="font-medium text-slate-900">{complaint.sender_name}</span>
                      <span className="text-xs text-slate-500">Nomor WhatsApp</span>
                      <span className="font-medium text-slate-900">{fmtPhone(complaint.sender_phone)}</span>
                      <span className="text-xs text-slate-500">Kecamatan</span>
                      <span className="font-medium text-slate-900">
                        {complaint.kecamatan ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5 text-slate-400" aria-hidden /> {complaint.kecamatan}
                          </span>
                        ) : (
                          "—"
                        )}
                      </span>
                      <span className="text-xs text-slate-500">Prioritas</span>
                      <span className="font-medium text-slate-900">{complaint.priority}</span>
                    </div>
                  </div>

                  <div>
                    <p className="mb-2 font-heading text-sm font-semibold text-slate-900">Isi Pengaduan</p>
                    <blockquote className="rounded-lg border-l-4 border-[#0f2544] bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
                      {complaint.message}
                    </blockquote>
                  </div>

                  {complaint.media.length > 0 && (
                    <div>
                      <p className="mb-2 font-heading text-sm font-semibold text-slate-900">
                        Lampiran Media ({complaint.media.length})
                      </p>
                      <div className="grid grid-cols-3 gap-2">
                        {complaint.media.map((m, i) => (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => setPreview(m.url)}
                            className="group overflow-hidden rounded-md border border-slate-200"
                            data-testid={`complaint-media-thumb-${i}`}
                          >
                            <img
                              src={m.url}
                              alt={m.caption ?? "Lampiran pengaduan"}
                              className="aspect-square w-full object-cover transition-transform duration-200 group-hover:scale-105"
                              loading="lazy"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <p className="mb-3 font-heading text-sm font-semibold text-slate-900">Riwayat Status</p>
                    <Timeline complaint={complaint} />
                  </div>
                </div>

                {/* Kolom kanan: panel aksi */}
                <div className="space-y-4 md:col-span-2">
                  <div className="rounded-lg border border-slate-200 bg-white p-4">
                    <p className="font-heading text-sm font-semibold text-slate-900">Ringkasan Penanganan</p>
                    <div className="mt-2 space-y-2 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500">OPD Tujuan</span>
                        <span className="text-right text-xs font-medium text-slate-900">
                          {complaint.assigned_opd_name ?? "Belum didisposisikan"}
                        </span>
                      </div>
                      <div className="border-t border-slate-100" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500">Prioritas</span>
                        <span className="text-xs font-medium text-slate-900">{complaint.priority}</span>
                      </div>
                      <div className="border-t border-slate-100" />
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-500">Terakhir diperbarui</span>
                        <span className="text-xs font-medium text-slate-900">{fmtDateTime(complaint.updated_at)}</span>
                      </div>
                      {complaint.resolved_hours !== null && (
                        <>
                          <div className="border-t border-slate-100" />
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs text-slate-500">Waktu penyelesaian</span>
                            <span className="text-xs font-medium text-emerald-700">{complaint.resolved_hours} jam</span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  {me?.role === "admin" && <DisposisiPanel complaint={complaint} />}
                  {me?.role === "opd" && <FollowUpPanel complaint={complaint} />}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Lightbox media */}
      <Dialog open={preview !== null} onOpenChange={(o) => !o && setPreview(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-heading">Lampiran Pengaduan</DialogTitle>
            <DialogDescription>Klik di luar gambar untuk menutup.</DialogDescription>
          </DialogHeader>
          {preview && <img src={preview} alt="Lampiran pengaduan" className="max-h-[70vh] w-full rounded-lg object-contain" />}
        </DialogContent>
      </Dialog>
    </>
  );
}
