import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { CheckCircle2, Landmark, Loader2, LogIn, MessageSquare, Send, ShieldCheck, UserRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { login, useMe } from "@/lib/auth";

const ADMIN_EMAIL = "admin@saburaijua.go.id";
const ADMIN_PASSWORD = "Admin123!";
const OPD_EMAIL = "pupr@saburaijua.go.id";
const OPD_PASSWORD = "Opd123!";

function errDetail(e: unknown): string {
  const body = (e as { body?: { detail?: string } })?.body;
  return body?.detail ?? "Periksa email dan kata sandi Anda.";
}

export default function Login() {
  const { data: me, isPending } = useMe();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState<"admin" | "opd" | "form" | null>(null);

  if (!isPending && me) return <Navigate to="/" replace />;

  const doLogin = async (em: string, pw: string, kind: "admin" | "opd" | "form") => {
    setPending(kind);
    try {
      await login(em, pw);
      navigate("/", { replace: true });
    } catch (e) {
      toast.error("Gagal masuk", { description: errDetail(e) });
      setPending(null);
    }
  };

  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      {/* Panel showcase institusional */}
      <div className="relative hidden overflow-hidden bg-[#0a192f] lg:flex lg:flex-col lg:justify-between">
        <div
          className="absolute inset-0 bg-cover bg-center opacity-25"
          style={{ backgroundImage: "url(https://images.pexels.com/photos/1532435/pexels-photo-1532435.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940)" }}
          aria-hidden
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#0f2544]/95 via-[#0a192f]/90 to-[#1b3b6f]/85" aria-hidden />
        <div className="relative p-10">
          <div className="flex items-center gap-3">
            <div className="grid size-12 place-items-center rounded-xl bg-white/10 text-white ring-1 ring-white/20">
              <Landmark className="size-6" aria-hidden />
            </div>
            <div>
              <p className="font-heading text-2xl font-bold tracking-tight text-white">INARAMA</p>
              <p className="text-sm text-slate-300">Informasi Pengaduan Masyarakat</p>
            </div>
          </div>
        </div>
        <div className="relative max-w-lg p-10">
          <p className="font-heading text-4xl font-bold leading-tight tracking-tight text-white">
            Saluran pengaduan warga Kabupaten Sabu Raijua, tuntas terpantau.
          </p>
          <ul className="mt-8 space-y-4 text-sm text-slate-200">
            <li className="flex items-start gap-3">
              <MessageSquare className="mt-0.5 size-5 shrink-0 text-sky-400" aria-hidden />
              Pengaduan masuk langsung melalui WhatsApp Business Cloud API (Meta).
            </li>
            <li className="flex items-start gap-3">
              <Send className="mt-0.5 size-5 shrink-0 text-sky-400" aria-hidden />
              Disposisi otomatis tercatat ke OPD terkait dengan nomor tiket resmi.
            </li>
            <li className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-sky-400" aria-hidden />
              Pemantauan tindak lanjut hingga selesai, lengkap dengan log aktivitas.
            </li>
          </ul>
        </div>
        <div className="relative flex items-center gap-2 p-10 text-xs text-slate-400">
          <ShieldCheck className="size-4 text-emerald-400" aria-hidden />
          Pemerintah Kabupaten Sabu Raijua · Nusa Tenggara Timur · Zona WITA
        </div>
      </div>

      {/* Kartu autentikasi */}
      <div className="flex items-center justify-center bg-white p-6 sm:p-10">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="grid size-11 place-items-center rounded-xl bg-[#0f2544] text-white">
              <Landmark className="size-5" aria-hidden />
            </div>
            <div>
              <p className="font-heading text-xl font-bold tracking-tight">INARAMA</p>
              <p className="text-xs text-slate-500">Pengaduan Masyarakat Sabu Raijua</p>
            </div>
          </div>

          <h1 className="font-heading text-2xl font-bold tracking-tight text-slate-900">Masuk ke INARAMA</h1>
          <p className="mt-1 text-sm text-slate-500">Panel Admin Pengelola dan Petugas OPD.</p>

          <div className="mt-6 space-y-3" data-testid="login-presets">
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => doLogin(ADMIN_EMAIL, ADMIN_PASSWORD, "admin")}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left transition-all duration-200 hover:border-[#0f2544] hover:shadow-md disabled:opacity-60"
              data-testid="login-preset-admin"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#0f2544] text-white">
                <ShieldCheck className="size-4.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">Masuk sebagai Admin Pengelola</span>
                <span className="block truncate text-xs text-slate-500">{ADMIN_EMAIL}</span>
              </span>
              {pending === "admin" ? <Loader2 className="size-4 animate-spin text-slate-400" /> : <LogIn className="size-4 text-slate-400" aria-hidden />}
            </button>
            <button
              type="button"
              disabled={pending !== null}
              onClick={() => doLogin(OPD_EMAIL, OPD_PASSWORD, "opd")}
              className="flex w-full items-center gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-left transition-all duration-200 hover:border-[#1b3b6f] hover:shadow-md disabled:opacity-60"
              data-testid="login-preset-opd"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-md bg-[#1b3b6f] text-white">
                <UserRound className="size-4.5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-900">Masuk sebagai Petugas OPD</span>
                <span className="block truncate text-xs text-slate-500">Dinas PUPR — {OPD_EMAIL}</span>
              </span>
              {pending === "opd" ? <Loader2 className="size-4 animate-spin text-slate-400" /> : <LogIn className="size-4 text-slate-400" aria-hidden />}
            </button>
          </div>

          <div className="my-6 flex items-center gap-3 text-[11px] uppercase tracking-wider text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> atau masuk manual <span className="h-px flex-1 bg-slate-200" />
          </div>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void doLogin(email, password, "form");
            }}
            data-testid="login-form"
          >
            <div className="grid gap-1.5">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@saburaijua.go.id"
                required
                data-testid="login-email-input"
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="login-password">Kata Sandi</Label>
              <Input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                data-testid="login-password-input"
              />
            </div>
            <Button type="submit" className="w-full" disabled={pending !== null} data-testid="login-submit-button">
              {pending === "form" ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogIn className="size-4" aria-hidden />}
              {pending === "form" ? "Memproses..." : "Masuk"}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Akses terbatas bagi perangkat daerah Pemkab Sabu Raijua. Akun dibuat oleh Admin Pengelola.
          </p>
        </div>
      </div>
    </div>
  );
}
