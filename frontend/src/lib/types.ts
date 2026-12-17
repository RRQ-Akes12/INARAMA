// Hand-written mirrors of the backend Pydantic models (backend/models/*.py) — nothing infers
// across the Python boundary; keep both sides in sync in the same edit.

export interface UserPublic {
  id: string;
  name: string;
  email: string;
  role: "admin" | "opd";
  opd_id: string | null;
  opd_name: string | null;
}

export interface LoginResponse {
  user: UserPublic;
}

export interface Opd {
  id: string;
  code: string;
  name: string;
  officer: string;
  email: string;
  phone: string;
  categories: string[];
  is_active: boolean;
  created_at: string;
}

export interface OpdListItem extends Opd {
  total: number;
  selesai: number;
}

export interface OpdCreate {
  code: string;
  name: string;
  officer: string;
  email: string;
  phone: string;
  categories: string[];
  password: string;
  is_active: boolean;
}

export interface OpdUpdate {
  code?: string;
  name?: string;
  officer?: string;
  email?: string;
  phone?: string;
  categories?: string[];
  is_active?: boolean;
  password?: string;
}

export interface MediaItem {
  id: string;
  type: string;
  url: string;
  caption: string | null;
  created_at: string;
}

export interface TimelineEntry {
  id: string;
  complaint_id?: string | null;
  ticket?: string | null;
  at: string;
  actor_name: string;
  actor_role: string;
  type: string; // masuk | disposisi | tindak_lanjut | selesai | ditolak
  status: string | null;
  note: string | null;
}

export interface Complaint {
  id: string;
  ticket: string;
  source: string;
  sender_name: string;
  sender_phone: string;
  category: string;
  kecamatan: string;
  location_note: string | null;
  message: string;
  status: string;
  priority: string;
  assigned_opd_id: string | null;
  assigned_opd_name: string | null;
  media_count: number;
  media_preview: string | null;
  created_at: string;
  updated_at: string;
  finished_at: string | null;
  resolved_hours: number | null;
}

export interface ComplaintDetail extends Complaint {
  media: MediaItem[];
  updates: TimelineEntry[];
}

export interface ComplaintListResponse {
  items: Complaint[];
  total: number;
  page: number;
  page_size: number;
}

export interface AssignRequest {
  opd_id: string;
  priority: string;
  note?: string | null;
}

export interface FollowUpRequest {
  status: string;
  note?: string | null;
  proof_url?: string | null;
}

export interface TicketResponse {
  ticket: string;
}

export interface WaMessage {
  id: string;
  direction: "masuk" | "keluar";
  wa_id: string;
  contact_name: string;
  type: string;
  body: string;
  media_url: string | null;
  ticket: string | null;
  status: string;
  created_at: string;
}

export interface WaContact {
  wa_id: string;
  name: string;
  last_message: string;
  last_at: string;
  total: number;
}

export interface WebhookLog {
  id: string;
  at: string;
  source: string;
  payload_id: string | null;
  messages: number;
  http_status: number;
  processing_ms: number;
  tickets: string[];
  error: string | null;
}

export interface SimulateRequest {
  sender_name: string;
  phone: string;
  category: string;
  kecamatan: string;
  message: string;
  media_url?: string | null;
}

export interface SimulateResponse {
  ticket: string | null;
  received: boolean;
}

export interface StatusTotals {
  total: number;
  baru: number;
  ditugaskan: number;
  diproses: number;
  selesai: number;
  ditolak: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface DailyCount {
  date: string;
  count: number;
}

export interface OpdPerformance {
  opd_id: string | null;
  opd_name: string;
  total: number;
  selesai: number;
  pct: number;
}

export interface DashboardStats {
  totals: StatusTotals;
  completion_pct: number;
  avg_resolution_hours: number | null;
  by_category: CategoryCount[];
  daily: DailyCount[];
  by_opd: OpdPerformance[];
  recent: Complaint[];
}

export interface ActivityLog {
  id: string;
  at: string;
  actor_name: string;
  actor_role: string;
  action: string;
  detail: string;
}

export interface ActivityListResponse {
  items: ActivityLog[];
  total: number;
  page: number;
  page_size: number;
}

// Domain constants (mirror lib/constants.py)
export const STATUS_LIST = ["Baru", "Ditugaskan", "Dalam Proses", "Selesai", "Ditolak"] as const;
export const CATEGORIES = [
  "Infrastruktur/Jalan",
  "Pendidikan",
  "Kesehatan",
  "Air Bersih",
  "Pelayanan Publik",
  "Lingkungan",
  "Lainnya",
] as const;
export const KECAMATAN = ["Sabu Barat", "Sabu Tengah", "Sabu Timur", "Raijua", "Hawu Mehara", "Liae"] as const;
export const PRIORITIES = ["Rendah", "Sedang", "Tinggi", "Darurat"] as const;
export const OPD_FOLLOWUP_STATUSES = ["Dalam Proses", "Selesai"] as const;

export const STATUS_LABELS: Record<string, string> = {
  Baru: "Baru",
  Ditugaskan: "Ditugaskan",
  "Dalam Proses": "Dalam Proses",
  Selesai: "Selesai",
  Ditolak: "Ditolak",
};
