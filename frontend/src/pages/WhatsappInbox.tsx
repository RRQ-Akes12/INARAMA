import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Inbox, MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SimulateDialog } from "@/components/simulate-dialog";
import { apiGet } from "@/lib/api";
import { fmtDateTime, fmtNum, fmtPhone, fmtTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { WaContact, WaMessage, WebhookLog } from "@/lib/types";

// Inbox WhatsApp (admin): daftar kontak + utas percakapan + log webhook Meta.
export default function WhatsappInbox() {
  const [selectedWa, setSelectedWa] = useState<string | null>(null);

  const { data: contacts, isPending: contactsPending } = useQuery({
    queryKey: ["wa-contacts"],
    queryFn: () => apiGet<WaContact[]>("/whatsapp/contacts"),
  });
  const activeWa = selectedWa ?? contacts?.[0]?.wa_id ?? null;
  const activeContact = contacts?.find((c) => c.wa_id === activeWa);

  const { data: messages, isPending: messagesPending } = useQuery({
    queryKey: ["wa-messages", activeWa],
    queryFn: () => apiGet<WaMessage[]>(`/whatsapp/messages?wa_id=${encodeURIComponent(activeWa ?? "")}&order=asc&page_size=200`),
    enabled: activeWa !== null,
  });

  const { data: logs } = useQuery({
    queryKey: ["wa-webhook-logs"],
    queryFn: () => apiGet<WebhookLog[]>("/whatsapp/webhook-logs"),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-heading text-xl font-bold tracking-tight text-slate-900">Pesan WhatsApp</h2>
          <p className="text-sm text-slate-500">
            Kotak masuk WhatsApp Business Cloud API — pesan masuk warga dan balasan otomatis INARAMA.
          </p>
        </div>
        <SimulateDialog />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Daftar kontak */}
        <Card className="lg:col-span-1">
          <CardContent className="max-h-[520px] overflow-y-auto p-2">
            {contactsPending && (
              <div className="space-y-2 p-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-md bg-slate-100" />
                ))}
              </div>
            )}
            {!contactsPending && (contacts?.length ?? 0) === 0 && (
              <div className="p-8 text-center" data-testid="wa-contacts-empty">
                <Inbox className="mx-auto mb-2 size-8 text-slate-300" aria-hidden />
                <p className="text-sm text-slate-500">Belum ada pesan masuk.</p>
                <p className="mt-1 text-xs text-slate-400">Gunakan tombol Simulasi WA untuk menguji.</p>
              </div>
            )}
            {!contactsPending &&
              contacts?.map((c) => (
                <button
                  key={c.wa_id}
                  type="button"
                  onClick={() => setSelectedWa(c.wa_id)}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-md px-3 py-3 text-left transition-colors duration-150",
                    activeWa === c.wa_id ? "bg-[#eff6ff]" : "hover:bg-slate-50",
                  )}
                  data-testid={`wa-contact-${c.wa_id}`}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#0f2544] text-xs font-bold text-white">
                    {c.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-slate-900">{c.name}</span>
                      <span className="shrink-0 text-[10px] text-slate-400">{fmtTime(c.last_at)}</span>
                    </span>
                    <span className="block truncate text-xs text-slate-500">{c.last_message}</span>
                    <span className="block text-[10px] text-slate-400">{fmtPhone(c.wa_id)}</span>
                  </span>
                </button>
              ))}
          </CardContent>
        </Card>

        {/* Utas percakapan */}
        <Card className="lg:col-span-2">
          <div className="flex items-center gap-3 border-b border-slate-200 px-5 py-3">
            <span className="grid size-9 place-items-center rounded-full bg-emerald-600 text-xs font-bold text-white">
              <MessageSquare className="size-4" aria-hidden />
            </span>
            <div>
              <p className="text-sm font-semibold text-slate-900" data-testid="wa-thread-name">
                {activeContact?.name ?? "Pilih percakapan"}
              </p>
              <p className="text-xs text-slate-500">{activeWa ? fmtPhone(activeWa) : "-"}</p>
            </div>
          </div>
          <CardContent className="flex h-[460px] flex-col gap-3 overflow-y-auto bg-[#f8fafc] p-5" data-testid="wa-thread">
            {messagesPending && (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className={cn("h-12 w-2/3 animate-pulse rounded-xl bg-slate-200/70", i % 2 ? "self-end" : "self-start")} />
                ))}
              </div>
            )}
            {!messagesPending && activeWa === null && (
              <div className="grid flex-1 place-items-center text-sm text-slate-400">Pilih kontak untuk melihat percakapan.</div>
            )}
            {!messagesPending && activeWa !== null && (messages?.length ?? 0) === 0 && (
              <div className="grid flex-1 place-items-center text-sm text-slate-400">Belum ada pesan pada percakapan ini.</div>
            )}
            {!messagesPending &&
              messages?.map((m) => (
                <div
                  key={m.id}
                  className={cn(
                    "max-w-[78%] rounded-xl px-3.5 py-2.5 shadow-sm",
                    m.direction === "masuk"
                      ? "self-start rounded-bl-sm border border-slate-200 bg-white"
                      : "self-end rounded-br-sm bg-[#dcf8c6]",
                  )}
                  data-testid={`wa-message-${m.id}`}
                >
                  {m.media_url && (
                    <img src={m.media_url} alt="Lampiran" className="mb-2 max-h-44 rounded-md border border-black/5 object-cover" loading="lazy" />
                  )}
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{m.body}</p>
                  <p className="mt-1 text-right text-[10px] text-slate-500">
                    {fmtTime(m.created_at)}
                    {m.direction === "keluar" && (
                      <span className={cn("ml-1.5 font-medium", m.status === "terkirim" && "text-emerald-700", m.status === "simulasi" && "text-slate-500", m.status === "gagal" && "text-rose-600")}>
                        {m.status === "terkirim" ? "✓ Terkirim" : m.status === "simulasi" ? "Simulasi" : "Gagal"}
                      </span>
                    )}
                  </p>
                  {m.ticket && (
                    <p className="mt-1 inline-block rounded bg-white/70 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                      {m.ticket}
                    </p>
                  )}
                </div>
              ))}
          </CardContent>
        </Card>
      </div>

      {/* Log webhook */}
      <Card>
        <CardContent className="pt-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h3 className="font-heading text-base font-semibold text-slate-900">Log Webhook Meta Cloud API</h3>
              <p className="text-xs text-slate-500">50 pemanggilan webhook terakhir (termasuk simulasi) beserta hasil pemrosesannya.</p>
            </div>
          </div>
          <Table data-testid="wa-webhook-log-table">
            <TableHeader>
              <TableRow className="bg-slate-50/80">
                <TableHead className="w-44">Waktu</TableHead>
                <TableHead>Sumber</TableHead>
                <TableHead>Payload ID</TableHead>
                <TableHead className="text-center">Pesan</TableHead>
                <TableHead className="text-center">HTTP</TableHead>
                <TableHead>Tiket Dihasilkan</TableHead>
                <TableHead className="text-right">Durasi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(logs?.length ?? 0) === 0 && !logs && (
                <TableRow>
                  <TableCell colSpan={7} className="py-8 text-center text-sm text-slate-400">
                    Belum ada panggilan webhook tercatat.
                  </TableCell>
                </TableRow>
              )}
              {logs?.map((l) => (
                <TableRow key={l.id} data-testid={`wa-webhook-log-${l.id}`}>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">{fmtDateTime(l.at)}</TableCell>
                  <TableCell>
                    <Badge variant={l.source === "webhook" ? "secondary" : "outline"} className="text-[10px]">
                      {l.source === "webhook" ? "Webhook Meta" : "Simulasi"}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{l.payload_id ?? "-"}</TableCell>
                  <TableCell className="text-center text-sm">{fmtNum(l.messages)}</TableCell>
                  <TableCell className="text-center">
                    <span className="inline-flex rounded bg-emerald-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-700">
                      {l.http_status} OK
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{l.tickets.length > 0 ? l.tickets.join(", ") : (l.error ?? "-")}</TableCell>
                  <TableCell className="text-right text-xs text-slate-500">{l.processing_ms} ms</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
