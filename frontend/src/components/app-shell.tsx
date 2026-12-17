import { useState, type ReactNode } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Bell,
  Building2,
  CheckCircle2,
  ClipboardList,
  FileText,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { SimulateDialog } from "@/components/simulate-dialog";
import { StatusBadge } from "@/components/status-badge";
import { apiGet } from "@/lib/api";
import { useLogout, useMe } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { DashboardStats } from "@/lib/types";

const TITLES: Record<string, string> = {
  "/": "Dashboard Utama",
  "/pengaduan": "Semua Pengaduan",
  "/opd": "Kelola OPD",
  "/whatsapp": "Pesan WhatsApp",
  "/aktivitas": "Log Aktivitas",
  "/laporan": "Laporan & Statistik",
  "/pengaduan-opd": "Pengaduan Ditugaskan",
  "/riwayat-opd": "Riwayat Tindak Lanjut",
};

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  badge?: "baru" | "ditugaskan" | "api";
}

const ADMIN_NAV: NavItem[] = [
  { to: "/", label: "Dashboard Utama", icon: LayoutDashboard },
  { to: "/pengaduan", label: "Semua Pengaduan", icon: FileText, badge: "baru" },
  { to: "/opd", label: "Kelola OPD", icon: Building2 },
  { to: "/whatsapp", label: "Pesan WhatsApp", icon: MessageSquare, badge: "api" },
  { to: "/aktivitas", label: "Log Aktivitas", icon: History },
  { to: "/laporan", label: "Laporan & Statistik", icon: BarChart3 },
];

const OPD_NAV: NavItem[] = [
  { to: "/", label: "Dashboard OPD", icon: LayoutDashboard },
  { to: "/pengaduan-opd", label: "Pengaduan Ditugaskan", icon: ClipboardList, badge: "ditugaskan" },
  { to: "/riwayat-opd", label: "Riwayat Tindak Lanjut", icon: CheckCircle2 },
];

function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w[0] ?? "").toUpperCase())
    .join("");
}

function navSlug(label: string): string {
  return label.toLowerCase().replace(/\s+/g, "-");
}

function SidebarNav({
  role,
  stats,
  onNavigate,
}: {
  role: "admin" | "opd" | undefined;
  stats?: DashboardStats;
  onNavigate?: () => void;
}) {
  const items = role === "admin" ? ADMIN_NAV : OPD_NAV;
  return (
    <div className="flex h-full flex-col bg-[#0f2544]">
      <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
        <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-white/10 text-white">
          <Landmark className="size-5" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="font-heading text-lg font-bold tracking-tight text-white">INARAMA</p>
          <p className="truncate text-[11px] text-slate-400">Pengaduan Masyarakat</p>
        </div>
      </div>
      <p className="px-5 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
        Kabupaten Sabu Raijua · NTT
      </p>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            onClick={onNavigate}
            data-testid={`nav-${navSlug(item.label)}`}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors duration-150",
                isActive ? "bg-[#1b3b6f] text-white" : "text-slate-300 hover:bg-white/5 hover:text-white",
              )
            }
          >
            <item.icon className="size-4.5 shrink-0" aria-hidden />
            <span className="flex-1">{item.label}</span>
            {item.badge === "baru" && (stats?.totals.baru ?? 0) > 0 && (
              <span className="rounded-full bg-sky-400 px-1.5 py-0.5 text-[10px] font-bold text-[#0f2544]">
                {stats?.totals.baru}
              </span>
            )}
            {item.badge === "ditugaskan" && (stats?.totals.ditugaskan ?? 0) > 0 && (
              <span className="rounded-full bg-amber-400 px-1.5 py-0.5 text-[10px] font-bold text-[#0f2544]">
                {stats?.totals.ditugaskan}
              </span>
            )}
            {item.badge === "api" && (
              <span className="rounded-full bg-emerald-400/90 px-1.5 py-0.5 text-[10px] font-bold text-[#052e16]">
                API
              </span>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 px-4 py-3 text-[11px] leading-relaxed text-slate-400">
        Terhubung WhatsApp Business Cloud API — mode simulasi aktif hingga kredensial Meta diisi.
      </div>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { data: me } = useMe();
  const { pathname } = useLocation();
  const [mobileNav, setMobileNav] = useState(false);
  const logout = useLogout();
  const { data: stats } = useQuery({
    queryKey: ["stats"],
    queryFn: () => apiGet<DashboardStats>("/dashboard/stats"),
    staleTime: 15_000,
    retry: false,
  });

  const title = TITLES[pathname] ?? "INARAMA";

  return (
    <div className="min-h-svh bg-[#f8fafc]">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        <SidebarNav role={me?.role} stats={stats} />
      </aside>

      {/* Sidebar mobile (Sheet) */}
      <Sheet open={mobileNav} onOpenChange={setMobileNav}>
        <SheetContent side="left" className="w-64 p-0" showCloseButton={false}>
          <SheetTitle className="sr-only">Menu Navigasi</SheetTitle>
          <SidebarNav role={me?.role} stats={stats} onNavigate={() => setMobileNav(false)} />
        </SheetContent>
      </Sheet>

      <div className="lg:pl-64">
        {/* Topbar */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setMobileNav(true)}
            aria-label="Buka menu"
            data-testid="mobile-nav-button"
          >
            <Menu className="size-5" />
          </Button>
          <div className="min-w-0">
            <h1 className="truncate font-heading text-base font-semibold tracking-tight text-slate-900">{title}</h1>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {me?.role === "admin" && <SimulateDialog />}

            {/* Notifikasi pengaduan terbaru */}
            <Popover>
              <PopoverTrigger
                render={
                  <Button variant="ghost" size="icon" aria-label="Notifikasi pengaduan" data-testid="notification-button" />
                }
              >
                <span className="relative">
                  <Bell className="size-5" />
                  {(stats?.totals.baru ?? 0) > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-rose-500" aria-hidden />
                  )}
                </span>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-80 p-0">
                <div className="border-b border-slate-100 px-4 py-3 font-heading text-sm font-semibold">
                  Pengaduan Terbaru
                </div>
                <div className="max-h-72 overflow-y-auto">
                  {(stats?.recent ?? []).length === 0 && (
                    <p className="px-4 py-6 text-center text-sm text-slate-400">Belum ada pengaduan masuk.</p>
                  )}
                  {(stats?.recent ?? []).map((c) => (
                    <div key={c.id} className="flex items-start gap-3 border-b border-slate-50 px-4 py-3 last:border-0" data-testid={`notification-item-${c.ticket}`}>
                      <div className="min-w-0 flex-1">
                        <p className="font-mono text-xs font-semibold text-slate-900">{c.ticket}</p>
                        <p className="truncate text-xs text-slate-500">
                          {c.sender_name} · {timeAgo(c.created_at)}
                        </p>
                      </div>
                      <StatusBadge status={c.status} className="shrink-0" />
                    </div>
                  ))}
                </div>
              </PopoverContent>
            </Popover>

            {/* Menu pengguna */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button variant="ghost" className="gap-2.5 pl-1.5 pr-2.5" data-testid="user-menu-button" />
                }
              >
                <span className="grid size-8 place-items-center rounded-full bg-[#0f2544] text-xs font-bold text-white">
                  {initials(me?.name ?? "?")}
                </span>
                <span className="hidden text-left sm:block">
                  <span className="block max-w-40 truncate text-sm font-semibold leading-tight">{me?.name}</span>
                  <span className="block text-[11px] leading-tight text-slate-500">
                    {me?.role === "admin" ? "Admin Pengelola" : (me?.opd_name ?? "Petugas OPD")}
                  </span>
                </span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  <span className="block truncate">{me?.name}</span>
                  <span className="block truncate text-xs font-normal text-slate-500">{me?.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={() => logout.mutate()} data-testid="logout-menu-item">
                  <LogOut className="size-4" aria-hidden /> Keluar
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
