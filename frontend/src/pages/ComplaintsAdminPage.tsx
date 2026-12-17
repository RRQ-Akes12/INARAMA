import { ComplaintsTable } from "@/components/complaints-table";

export default function ComplaintsAdminPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Semua Pengaduan</h2>
        <p className="text-sm text-slate-500">
          Kelola, filter, dan disposisikan seluruh pengaduan warga ke OPD terkait.
        </p>
      </div>
      <ComplaintsTable scope="admin" />
    </div>
  );
}
