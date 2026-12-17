import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { AppShell } from "@/components/app-shell";
import { ProtectedRoute } from "@/components/protected-route";
import { useMe } from "@/lib/auth";
import ActivityLogsPage from "@/pages/ActivityLogsPage";
import ComplaintsAdminPage from "@/pages/ComplaintsAdminPage";
import ComplaintsOpdPage from "@/pages/ComplaintsOpdPage";
import DashboardAdmin from "@/pages/DashboardAdmin";
import DashboardOpd from "@/pages/DashboardOpd";
import LaporanPage from "@/pages/LaporanPage";
import Login from "@/pages/Login";
import OpdManage from "@/pages/OpdManage";
import RiwayatOpdPage from "@/pages/RiwayatOpdPage";
import WhatsappInbox from "@/pages/WhatsappInbox";

// Dashboard "/" mengikuti role sesi yang aktif (admin ↔ OPD).
function RoleDashboard() {
  const { data: me } = useMe();
  return me?.role === "opd" ? <DashboardOpd /> : <DashboardAdmin />;
}

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <AppShell>
                <RoleDashboard />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/pengaduan"
          element={
            <ProtectedRoute role="admin">
              <AppShell>
                <ComplaintsAdminPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/opd"
          element={
            <ProtectedRoute role="admin">
              <AppShell>
                <OpdManage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/whatsapp"
          element={
            <ProtectedRoute role="admin">
              <AppShell>
                <WhatsappInbox />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/aktivitas"
          element={
            <ProtectedRoute role="admin">
              <AppShell>
                <ActivityLogsPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/laporan"
          element={
            <ProtectedRoute role="admin">
              <AppShell>
                <LaporanPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/pengaduan-opd"
          element={
            <ProtectedRoute role="opd">
              <AppShell>
                <ComplaintsOpdPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route
          path="/riwayat-opd"
          element={
            <ProtectedRoute role="opd">
              <AppShell>
                <RiwayatOpdPage />
              </AppShell>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster />
    </>
  );
}
