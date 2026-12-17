import { ComplaintsTable } from "@/components/complaints-table";

export default function ComplaintsOpdPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Pengaduan Ditugaskan</h2>
        <p className="text-sm text-slate-500">
          Hanya pengaduan yang didisposisikan ke OPD Anda yang tampil di daftar ini.
        </p>
      </div>
      <ComplaintsTable scope="opd" />
    </div>
  );
}
