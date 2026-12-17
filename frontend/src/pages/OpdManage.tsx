import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Building2, Pencil, Power, Trash2, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/api";
import { CATEGORIES } from "@/lib/types";
import type { OpdCreate, OpdListItem, OpdUpdate } from "@/lib/types";

interface FormState {
  code: string;
  name: string;
  officer: string;
  email: string;
  phone: string;
  password: string;
  categories: string[];
  is_active: boolean;
}

const EMPTY_FORM: FormState = {
  code: "",
  name: "",
  officer: "",
  email: "",
  phone: "",
  password: "",
  categories: [],
  is_active: true,
};

// Halaman Kelola OPD (admin): CRUD instansi + akun login OPD, statistik kinerja.
export default function OpdManage() {
  const qc = useQueryClient();
  const { data: opds, isPending, isError } = useQuery({
    queryKey: ["opds"],
    queryFn: () => apiGet<OpdListItem[]>("/opds"),
  });

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<OpdListItem | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<OpdListItem | null>(null);

  const invalidate = () => {
    for (const key of ["opds", "stats", "activity"]) {
      void qc.invalidateQueries({ queryKey: [key] });
    }
  };

  const save = useMutation({
    mutationFn: (payload: { id?: string; body: OpdCreate | OpdUpdate }) =>
      payload.id ? apiPut(`/opds/${payload.id}`, payload.body as OpdUpdate) : apiPost("/opds", payload.body),
    onSuccess: (_, payload) => {
      toast.success(payload.id ? "OPD diperbarui" : "OPD ditambahkan", {
        description: payload.id ? undefined : "Akun login OPD ikut dibuat dengan email & kata sandi yang diisi.",
      });
      invalidate();
      setFormOpen(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    },
    onError: (error) =>
      toast.error("Gagal menyimpan OPD", {
        description: error instanceof Error ? error.message : undefined,
      }),
  });

  const toggleActive = useMutation({
    mutationFn: (opd: OpdListItem) => apiPut(`/opds/${opd.id}`, { is_active: !opd.is_active } satisfies OpdUpdate),
    onSuccess: (_, opd) => {
      toast.success(opd.is_active ? `${opd.name} dinonaktifkan` : `${opd.name} diaktifkan kembali`);
      invalidate();
    },
    onError: (error) => toast.error("Gagal mengubah status OPD", { description: error instanceof Error ? error.message : undefined }),
  });

  const remove = useMutation({
    mutationFn: (opd: OpdListItem) => apiDelete(`/opds/${opd.id}`),
    onSuccess: (_, opd) => {
      toast.success(`${opd.name} dihapus`, { description: "Akun login OPD terkait juga dinonaktifkan dari sistem." });
      invalidate();
      setDeleteTarget(null);
    },
    onError: (error) => toast.error("Gagal menghapus OPD", { description: error instanceof Error ? error.message : undefined }),
  });

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormOpen(true);
  };

  const openEdit = (opd: OpdListItem) => {
    setEditing(opd);
    setForm({
      code: opd.code,
      name: opd.name,
      officer: opd.officer,
      email: opd.email,
      phone: opd.phone,
      password: "",
      categories: opd.categories,
      is_active: opd.is_active,
    });
    setFormOpen(true);
  };

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const valid =
    form.code.trim() !== "" &&
    form.name.trim() !== "" &&
    form.officer.trim() !== "" &&
    form.email.trim() !== "" &&
    form.phone.trim() !== "" &&
    (editing ? true : form.password.length >= 6);

  const submit = () => {
    const base = {
      code: form.code.trim(),
      name: form.name.trim(),
      officer: form.officer.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      categories: form.categories,
      is_active: form.is_active,
    };
    if (editing) {
      save.mutate({ id: editing.id, body: { ...base, ...(form.password ? { password: form.password } : {}) } });
    } else {
      save.mutate({ body: { ...base, password: form.password } });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Kelola OPD</h2>
          <p className="text-sm text-slate-500">
            Organisasi Perangkat Daerah penerima disposisi pengaduan Kabupaten Sabu Raijua.
          </p>
        </div>
        <Button onClick={openCreate} data-testid="opd-create-button">
          <UserPlus className="size-4" aria-hidden /> Tambah OPD
        </Button>
      </div>

      <Card>
        <CardContent className="pt-6">
          <div className="overflow-x-auto">
            <Table data-testid="opd-table">
              <TableHeader>
                <TableRow className="bg-slate-50/80">
                  <TableHead className="w-28">Kode OPD</TableHead>
                  <TableHead className="min-w-56">Nama Instansi</TableHead>
                  <TableHead className="min-w-44">Kontak Resmi</TableHead>
                  <TableHead className="min-w-40">Kategori Tanggung Jawab</TableHead>
                  <TableHead className="text-center">Aduan</TableHead>
                  <TableHead className="w-36">Kinerja</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isPending &&
                  Array.from({ length: 4 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <TableCell key={j}>
                          <div className="h-4 animate-pulse rounded bg-slate-100" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                {isError && (
                  <TableRow>
                    <TableCell colSpan={8} className="py-10 text-center text-sm text-rose-600">
                      Gagal memuat daftar OPD. Muat ulang halaman.
                    </TableCell>
                  </TableRow>
                )}
                {!isPending && !isError && (opds?.length ?? 0) === 0 && (
                  <TableRow>
                    <TableCell colSpan={8} className="py-12 text-center" data-testid="opd-empty-state">
                      <Building2 className="mx-auto mb-2 size-8 text-slate-300" aria-hidden />
                      <p className="text-sm font-medium text-slate-500">Belum ada OPD terdaftar. Tambahkan OPD pertama.</p>
                    </TableCell>
                  </TableRow>
                )}
                {!isPending &&
                  !isError &&
                  opds?.map((opd) => {
                    const pct = opd.total ? Math.round((opd.selesai / opd.total) * 100) : 0;
                    return (
                      <TableRow key={opd.id} data-testid={`opd-row-${opd.code}`}>
                        <TableCell className="font-mono text-xs font-semibold">{opd.code}</TableCell>
                        <TableCell>
                          <span className="block text-sm font-medium text-slate-900">{opd.name}</span>
                          <span className="block text-xs text-slate-500">{opd.officer}</span>
                        </TableCell>
                        <TableCell>
                          <span className="block text-xs text-slate-900">{opd.email}</span>
                          <span className="block text-xs text-slate-500">{opd.phone}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1">
                            {opd.categories.length === 0 && <span className="text-xs text-slate-400">—</span>}
                            {opd.categories.map((c) => (
                              <span key={c} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {c}
                              </span>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="text-center text-sm">
                          <span className="font-semibold text-slate-900">{opd.total}</span>
                          <span className="text-slate-400"> / {opd.selesai} selesai</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full rounded-full ${pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-rose-500"}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <span className="text-xs font-medium text-slate-700">{pct}%</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span
                            className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              opd.is_active ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
                            }`}
                            data-testid={`opd-status-${opd.code}`}
                          >
                            {opd.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon-xs" aria-label={`Edit ${opd.name}`} onClick={() => openEdit(opd)} data-testid={`opd-edit-${opd.code}`}>
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={opd.is_active ? `Nonaktifkan ${opd.name}` : `Aktifkan ${opd.name}`}
                              onClick={() => toggleActive.mutate(opd)}
                              data-testid={`opd-toggle-${opd.code}`}
                            >
                              <Power className={`size-3.5 ${opd.is_active ? "text-emerald-600" : "text-slate-400"}`} />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon-xs"
                              aria-label={`Hapus ${opd.name}`}
                              className="text-rose-600 hover:bg-rose-50"
                              onClick={() => setDeleteTarget(opd)}
                              data-testid={`opd-delete-${opd.code}`}
                            >
                              <Trash2 className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Tambah/Edit OPD */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle className="font-heading">{editing ? `Edit OPD — ${editing.name}` : "Tambah OPD Baru"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Kosongkan kata sandi bila tidak ingin mengubahnya."
                : "Akun login OPD otomatis dibuat dengan email dan kata sandi di bawah."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-1">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="opd-code">Kode OPD</Label>
                <Input id="opd-code" value={form.code} onChange={(e) => set("code", e.target.value)} placeholder="cth. PUPR-01" data-testid="opd-form-code" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="opd-name">Nama Instansi</Label>
                <Input id="opd-name" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="cth. Dinas PUPR" data-testid="opd-form-name" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="opd-officer">Pejabat Penanggung Jawab</Label>
                <Input id="opd-officer" value={form.officer} onChange={(e) => set("officer", e.target.value)} placeholder="Nama pejabat" data-testid="opd-form-officer" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="opd-phone">No. WhatsApp Resmi</Label>
                <Input id="opd-phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="62812xxxxxxx" data-testid="opd-form-phone" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <Label htmlFor="opd-email">Email Akun</Label>
                <Input id="opd-email" type="email" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="opd@saburaijua.go.id" data-testid="opd-form-email" />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="opd-password">Kata Sandi {editing ? "(opsional)" : ""}</Label>
                <Input
                  id="opd-password"
                  type="password"
                  value={form.password}
                  onChange={(e) => set("password", e.target.value)}
                  placeholder={editing ? "Biarkan kosong bila tidak diubah" : "Minimal 6 karakter"}
                  data-testid="opd-form-password"
                />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Kategori Tanggung Jawab</Label>
              <div className="grid grid-cols-2 gap-2 rounded-lg border border-slate-200 p-3">
                {CATEGORIES.map((c) => (
                  <label key={c} className="flex items-center gap-2 text-sm text-slate-700">
                    <Checkbox
                      checked={form.categories.includes(c)}
                      onCheckedChange={(checked: boolean) =>
                        set(
                          "categories",
                          checked ? [...form.categories, c] : form.categories.filter((x) => x !== c),
                        )
                      }
                      data-testid={`opd-form-category-${c.toLowerCase().replace(/[^a-z]+/g, "-")}`}
                    />
                    {c}
                  </label>
                ))}
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <Checkbox checked={form.is_active} onCheckedChange={(checked: boolean) => set("is_active", checked)} data-testid="opd-form-active" />
              OPD aktif menerima disposisi
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)} data-testid="opd-form-cancel">
              Batal
            </Button>
            <Button disabled={!valid || save.isPending} onClick={submit} data-testid="opd-form-submit">
              {save.isPending ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Tambah OPD"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog konfirmasi hapus */}
      <Dialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Hapus OPD?</DialogTitle>
            <DialogDescription>
              {deleteTarget && (
                <>
                  {deleteTarget.name} ({deleteTarget.code}) beserta akun loginnya akan dihapus dari sistem. Riwayat
                  pengaduan yang pernah ditugaskan tetap tersimpan. Tindakan ini tidak dapat dibatalkan.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} data-testid="opd-delete-cancel">
              Batal
            </Button>
            <Button
              variant="destructive"
              disabled={remove.isPending}
              onClick={() => deleteTarget && remove.mutate(deleteTarget)}
              data-testid="opd-delete-confirm-button"
            >
              {remove.isPending ? "Menghapus..." : "Ya, Hapus OPD"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
