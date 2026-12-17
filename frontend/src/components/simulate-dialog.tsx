import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ImagePlus, MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { apiPost } from "@/lib/api";
import { CATEGORIES, KECAMATAN } from "@/lib/types";
import type { SimulateRequest, SimulateResponse } from "@/lib/types";

const EMPTY = { sender_name: "", phone: "", category: "auto", kecamatan: "Sabu Barat", message: "", media_url: "" };

// Modal "Simulasi Pesan WhatsApp Masuk" — membangun payload webhook Meta dan menjalankan
// pipeline pemrosesan yang identik dengan webhook asli (mode simulasi sesuai spesifikasi).
export function SimulateDialog() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: (body: SimulateRequest) => apiPost<SimulateResponse>("/whatsapp/simulate", body),
    onSuccess: (res) => {
      toast.success("Pesan simulasi diproses", {
        description: res.ticket ? `Tiket ${res.ticket} berhasil dibuat.` : undefined,
      });
      for (const key of ["complaints", "complaint", "stats", "wa-contacts", "wa-messages", "wa-webhook-logs", "activity"]) {
        void qc.invalidateQueries({ queryKey: [key] });
      }
      setOpen(false);
      setForm(EMPTY);
    },
    onError: (error) => {
      toast.error("Simulasi gagal diproses", {
        description: error instanceof Error ? error.message : "Silakan coba lagi.",
      });
    },
  });

  const set = (key: keyof typeof EMPTY, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const valid = form.sender_name.trim() !== "" && form.phone.trim() !== "" && form.message.trim() !== "";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Button size="sm" className="gap-2" onClick={() => setOpen(true)} data-testid="simulate-dialog-trigger">
        <MessageSquarePlus className="size-4" aria-hidden />
        Simulasi WA
      </Button>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">Simulasi Pesan WhatsApp Masuk</DialogTitle>
          <DialogDescription>
            Meniru webhook Meta Cloud API: pesan diproses lewat pipeline yang sama dengan pesan asli.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-1">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="sim-name">Nama Pelapor</Label>
              <Input
                id="sim-name"
                value={form.sender_name}
                onChange={(e) => set("sender_name", e.target.value)}
                placeholder="cth. Yohanes Bala"
                data-testid="simulate-input-name"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="sim-phone">Nomor WhatsApp</Label>
              <Input
                id="sim-phone"
                value={form.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder="6281234567890"
                inputMode="numeric"
                data-testid="simulate-input-phone"
              />
              <p className="text-[11px] text-slate-400">Awali dengan 62 tanpa tanda +.</p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label>Kategori</Label>
              <Select value={form.category} onValueChange={(v: string) => set("category", v)}>
                <SelectTrigger data-testid="simulate-input-category">
                  <SelectValue>{form.category === "auto" ? "Deteksi otomatis" : form.category}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="auto">Deteksi otomatis dari pesan</SelectItem>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Kecamatan</Label>
              <Select value={form.kecamatan} onValueChange={(v: string) => set("kecamatan", v)}>
                <SelectTrigger data-testid="simulate-input-kecamatan">
                  <SelectValue>{form.kecamatan || "Pilih kecamatan"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {KECAMATAN.map((k) => (
                    <SelectItem key={k} value={k}>
                      {k}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="sim-message">Isi Pesan Pengaduan</Label>
            <Textarea
              id="sim-message"
              value={form.message}
              onChange={(e) => set("message", e.target.value)}
              rows={4}
              placeholder="cth. Jalan depan rumah berlubang dan menggenang saat hujan..."
              data-testid="simulate-input-message"
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="sim-media" className="flex items-center gap-1.5">
              <ImagePlus className="size-3.5 text-slate-400" aria-hidden /> URL Foto Lampiran (opsional)
            </Label>
            <Input
              id="sim-media"
              value={form.media_url}
              onChange={(e) => set("media_url", e.target.value)}
              placeholder="https://..."
              data-testid="simulate-input-media"
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)} data-testid="simulate-cancel-button">
            Batal
          </Button>
          <Button
            disabled={!valid || mutation.isPending}
            onClick={() =>
              mutation.mutate({
                sender_name: form.sender_name.trim(),
                phone: form.phone.trim(),
                category: form.category,
                kecamatan: form.kecamatan,
                message: form.message.trim(),
                media_url: form.media_url.trim() || null,
              })
            }
            data-testid="simulate-submit-button"
          >
            {mutation.isPending ? "Memproses..." : "Kirim Pesan Simulasi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
