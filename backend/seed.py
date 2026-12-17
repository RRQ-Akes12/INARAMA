"""Seed data INARAMA — idempoten (dilewati bila users sudah terisi). Tanpa drop koleksi.

Jalankan: cd /app/backend && python seed.py
Akun: admin@saburaijua.go.id / Admin123!  ·  akun OPD: <kode>@saburaijua.go.id / Opd123!
"""

import asyncio
import uuid
from datetime import datetime, timedelta, timezone

from lib.auth import hash_password
from lib.db import client, db, ensure_indexes

YEAR = datetime.now(timezone.utc).year
NOW = datetime.now(timezone.utc)

ADMIN = {
    "name": "Admin Pengelola INARAMA",
    "email": "admin@saburaijua.go.id",
    "password": "Admin123!",
    "role": "admin",
}

# code, name, officer, email, phone, categories
OPDS = [
    ("PUPR-01", "Dinas Pekerjaan Umum dan Penataan Ruang", "Ir. Marinus Riwu Kaho", "pupr@saburaijua.go.id", "6281250000101", ["Infrastruktur/Jalan"]),
    ("DINKES-02", "Dinas Kesehatan", "dr. Getrude Sabon", "dinkes@saburaijua.go.id", "6281250000102", ["Kesehatan"]),
    ("DISDIK-03", "Dinas Pendidikan dan Kebudayaan", "Marsel Lede, S.Pd.", "disdik@saburaijua.go.id", "6281250000103", ["Pendidikan"]),
    ("PAM-04", "Perumda Air Minum Tirta Raijua", "Yulius Haba, S.T.", "tirta@saburaijua.go.id", "6281250000104", ["Air Bersih"]),
    ("DLH-05", "Dinas Lingkungan Hidup", "Petronela Rai, S.Si.", "dlh@saburaijua.go.id", "6281250000105", ["Lingkungan"]),
    ("KOMINFO-06", "Dinas Komunikasi, Informatika dan Persandian", "Yohanis Doko, S.Kom.", "diskominfo@saburaijua.go.id", "6281250000106", ["Pelayanan Publik"]),
    ("SATPOL-07", "Satuan Polisi Pamong Praja", "Robert Hurek", "satpolpp@saburaijua.go.id", "6281250000107", ["Lainnya"]),
]

OPD_BY_CATEGORY = {
    "Infrastruktur/Jalan": "PUPR-01",
    "Kesehatan": "DINKES-02",
    "Pendidikan": "DISDIK-03",
    "Air Bersih": "PAM-04",
    "Lingkungan": "DLH-05",
    "Pelayanan Publik": "KOMINFO-06",
    "Lainnya": "SATPOL-07",
}

MEDIA_URLS = [
    "https://images.unsplash.com/photo-1690950966690-2f46f3d59fe6?crop=entropy&cs=srgb&fm=jpg&q=85",
    "https://images.unsplash.com/photo-1732115234692-3ee71d5363af?crop=entropy&cs=srgb&fm=jpg&q=85",
    "https://images.pexels.com/photos/34356770/pexels-photo-34356770.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    "https://images.pexels.com/photos/41013782/pexels-photo-41013782.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
]

# (sender, phone, category, kecamatan, message, status, hours_ago, media_idx|None, resolved_hours|None, reject_note)
COMPLAINTS = [
    ("Yohanes Bala", "628123456701", "Infrastruktur/Jalan", "Sabu Barat", "Jalan poros Seba-Napun berlubang besar di depan pasar, membahayakan pengendara sepeda motor. Sudah ada yang jatuh kemarin sore.", "Selesai", 24 * 13, 0, 62.5, None),
    ("Petrus Riwu Kaho", "628123456702", "Infrastruktur/Jalan", "Raijua", "Jembatan kayu penghubung Desa Sawo ke jalan raya sudah lapuk, tidak aman dilintasi mobil pick up warga.", "Dalam Proses", 24 * 5, None, None, None),
    ("Martha Rai Haba", "628123456703", "Infrastruktur/Jalan", "Sabu Barat", "Drainase di Jalan Diponegoro Kelurahan Seba tersumbat, air menggenang setiap hujan turun.", "Baru", 8, None, None, None),
    ("Simon Toda", "628123456704", "Infrastruktur/Jalan", "Sabu Tengah", "Jalan menuju SD Gero rusak parah setelah hujan, angkutan sekolah sulit melintas pagi hari.", "Ditugaskan", 30, None, None, None),
    ("Kristina Doko", "628123456705", "Infrastruktur/Jalan", "Sabu Tengah", "Aspal jalan kampung Menia hilang terkikis hujan, butuh penataan ulang sebelum musim libur sekolah.", "Selesai", 24 * 10, None, 84.0, None),
    ("Gabriel Lede", "628123456706", "Air Bersih", "Sabu Barat", "Pipa distribusi air bersih bocor di dekat pompa Ledetadu, air terbuang terus-menerus setiap hari.", "Selesai", 24 * 8, 1, 40.0, None),
    ("Elsa Riwu", "628123456707", "Air Bersih", "Sabu Barat", "Air PDAM Tirta Raijua tidak mengalir selama 5 hari di Lingkungan Kampung Lobohedu, Kelurahan Seba.", "Ditugaskan", 52, None, None, None),
    ("Frans Hurek", "628123456708", "Air Bersih", "Raijua", "Sumur bor desa kami kering, warga harus berjalan 2 km mencari air bersih setiap pagi.", "Selesai", 24 * 12, None, 96.0, None),
    ("Ana Sabon", "628123456709", "Pendidikan", "Sabu Barat", "Ruang kelas SD Inpres Ledeate atapnya bocor, saat hujan siswa belajar sambil tergenang air.", "Baru", 5, 3, None, None),
    ("Yulius Sabon", "628123456710", "Pendidikan", "Sabu Timur", "Guru honorer SMP di Sabu Timur belum menerima insentif selama 3 bulan, mohon info statusnya.", "Dalam Proses", 24 * 4, None, None, None),
    ("Bertha Kaho", "628123456711", "Pendidikan", "Sabu Barat", "Meja kursi SMA Negeri 1 Seba banyak yang rusak, jumlah tidak memadai untuk siswa kelas XI.", "Ditugaskan", 26, None, None, None),
    ("Dominikus Sabon", "628123456712", "Kesehatan", "Sabu Tengah", "Stok obat dasar di Puskesmas Menia sering kosong, pasien disuruh beli obat ke apotek luar pulau.", "Selesai", 24 * 9, None, 55.5, None),
    ("Agustina Rai", "628123456713", "Kesehatan", "Sabu Timur", "Petugas posyandu Desa Hilihedodo memohon tambahan vitamin A untuk balita bulan ini.", "Selesai", 24 * 7, None, 30.0, None),
    ("Theresia Lede", "628123456714", "Kesehatan", "Raijua", "Puskesmas Raijua belum memiliki tenaga dokter gigi selama hampir setahun.", "Baru", 11, None, None, None),
    ("Yohanis Kedang", "628123456715", "Pelayanan Publik", "Sabu Barat", "Pencetakan KTP di Dinas Dukcapil lambat, berkas saya sudah 2 bulan belum selesai dicetak.", "Selesai", 24 * 11, None, 70.0, None),
    ("Sofia Riwu", "628123456716", "Pelayanan Publik", "Liae", "Sinyal internet di Desa Mudatolu sering hilang sehingga layanan administrasi daring terganggu.", "Dalam Proses", 24 * 3, None, None, None),
    ("Anton Bala", "628123456717", "Pelayanan Publik", "Sabu Barat", "Antrian pengurusan kartu keluarga tidak tertib, nomor antrian tidak berjalan sesuai urutan.", "Ditugaskan", 20, None, None, None),
    ("Paulus Haba", "628123456718", "Lingkungan", "Sabu Barat", "Pengangkutan sampah di pasar Seba tidak terjadwal, sampah menumpuk dan menimbulkan bau.", "Ditolak", 24 * 6, None, None, "Pengangkutan sampah pasar berada di bawah pengelolaan Pasar Rakyat — telah diarahkan ke pengelola pasar."),
    ("Josepina Haba", "628123456719", "Lingkungan", "Raijua", "Sampah plastik menumpuk di pesisir pantai Sawo, dikhawatirkan merusak terumbu karang.", "Selesai", 24 * 14, 2, 100.0, None),
    ("Maria Kedang", "628123456720", "Lingkungan", "Sabu Barat", "Selokan di Kampung Lobohedu meluap saat hujan karena tersumbat sampah rumah tangga.", "Baru", 3, None, None, None),
    ("Yohanes Seba", "628123456721", "Lainnya", "Sabu Barat", "Bangunan liar di bahu jalan dekat SMK Seba mengganggu lalu lintas dan pejalan kaki.", "Selesai", 24 * 13, None, 48.0, None),
    ("Lidwina Sabon", "628123456722", "Lainnya", "Sabu Barat", "Tenda pedagang di alun-alun tidak tertata dan tidak ada pengawasan pada malam hari.", "Ditolak", 24 * 8, None, None, "Penataan alun-alun sedang menjadi program Pemkab — pengaduan digabung ke program penataan berjalan."),
    ("Gregorius Haba", "628123456723", "Lainnya", "Hawu Mehara", "Kandang ternak liar di area pemukiman Hawu Mehara mengganggu kebersihan lingkungan warga.", "Ditugaskan", 34, None, None, None),
    ("Vensentius Doko", "628123456724", "Infrastruktur/Jalan", "Sabu Timur", "Trotoar depan kantor camat Sabu Timur rusak, pejalan kaki terpaksa berjalan di badan jalan.", "Selesai", 24 * 9, None, 58.0, None),
    ("Rudolf Lede", "628123456725", "Air Bersih", "Raijua", "Kebocoran pipa utama jalur Raijua-Sawo belum diperbaiki hampir 2 minggu, banyak air terbuang.", "Dalam Proses", 24 * 2, None, None, None),
    ("Magdalena Rai", "628123456726", "Pendidikan", "Sabu Timur", "SD Gero Damedo butuh perbaikan pagar dan WC siswa, kondisi saat ini tidak aman.", "Dalam Proses", 24 * 6, None, None, None),
    ("Bernadus Kaho", "628123456727", "Kesehatan", "Sabu Tengah", "Ambulans Puskesmas Sabu Tengah sering mogok saat ada rujukan darurat ke Seba.", "Baru", 6, None, None, None),
    ("Ferdinand Sabon", "628123456728", "Pelayanan Publik", "Liae", "Layanan internet kantor camat Liae sering mati, pelayanan surat-menyurat terhambat berhari-hari.", "Ditolak", 24 * 5, None, None, "Gangguan jaringan di Liae sedang ditangani penyedia layanan — eskalasi telah dikirim ke provider."),
    ("Imelda Haba", "628123456729", "Infrastruktur/Jalan", "Sabu Barat", "Lampu jalan padam di Kelurahan Seba sisi timur sejak 2 minggu, jalan gelap total malam hari.", "Ditugaskan", 16, None, None, None),
    ("Clemens Rai", "628123456730", "Lingkungan", "Hawu Mehara", "Asap dan abu pembakaran lahan pekarangan mengganggu pernapasan warga Hawu Mehara.", "Baru", 2, None, None, None),
]

# status → (tipe entri tambahan, catatan contoh)
PROCESS_NOTES = [
    "Petugas telah meninjau lokasi dan mengambil dokumentasi lapangan.",
    "Koordinasi dengan kepala desa dan RT setempat telah dilakukan.",
]
FINISH_NOTES = [
    "Pengerjaan selesai 100% dan telah diverifikasi oleh pengawas lapangan.",
    "Penanganan tuntas. Warga setempat menyatakan puas atas hasil kerja.",
    "Perbaikan rampung; perawatan berkala dijadwalkan petugas teknik.",
]


def h(hours: float) -> datetime:
    return NOW - timedelta(hours=hours)


async def main() -> None:
    await ensure_indexes()
    if await db.users.find_one({}):
        print("Seed dilewati — data sudah ada di database.")
        return

    admin_doc = {
        "id": str(uuid.uuid4()),
        "name": ADMIN["name"],
        "email": ADMIN["email"],
        "password_hash": hash_password(ADMIN["password"]),
        "role": ADMIN["role"],
        "opd_id": None,
        "is_active": True,
        "created_at": NOW - timedelta(days=90),
    }
    await db.users.insert_one(admin_doc)
    admin_actor = {"id": admin_doc["id"], "name": ADMIN["name"], "email": ADMIN["email"], "role": "admin"}

    opd_by_code: dict[str, dict] = {}
    for code, name, officer, email, phone, categories in OPDS:
        opd_doc = {
            "id": str(uuid.uuid4()),
            "code": code,
            "name": name,
            "officer": officer,
            "email": email,
            "phone": phone,
            "categories": categories,
            "is_active": True,
            "created_at": NOW - timedelta(days=80),
        }
        await db.opds.insert_one(opd_doc)
        opd_by_code[code] = opd_doc
        await db.users.insert_one(
            {
                "id": f"usr-{opd_doc['id']}",
                "name": officer,
                "email": email,
                "password_hash": hash_password("Opd123!"),
                "role": "opd",
                "opd_id": opd_doc["id"],
                "is_active": True,
                "created_at": NOW - timedelta(days=80),
            }
        )
        await db.activity_logs.insert_one(
            {
                "id": str(uuid.uuid4()),
                "at": NOW - timedelta(days=80) + timedelta(minutes=len(opd_by_code)),
                "actor_name": ADMIN["name"],
                "actor_role": "admin",
                "action": "buat_opd",
                "detail": f"Menambahkan OPD {name} ({code})",
            }
        )

    counter = 0
    for idx, (sender, phone, category, kecamatan, message, status, hours_ago, media_idx, resolved, reject_note) in enumerate(COMPLAINTS):
        counter += 1
        ticket = f"ADU-{YEAR}-{counter:04d}"
        created = h(hours_ago)
        opd = opd_by_code[OPD_BY_CATEGORY[category]]
        officer = next(o for _, _, o, _, _, _ in OPDS if o)
        officer_name = opd["officer"]
        media_url = MEDIA_URLS[media_idx] if media_idx is not None else None

        complaint = {
            "id": str(uuid.uuid4()),
            "ticket": ticket,
            "source": "simulasi" if idx % 9 == 4 else "whatsapp",
            "sender_name": sender,
            "sender_phone": phone,
            "category": category,
            "kecamatan": kecamatan,
            "location_note": None,
            "message": message,
            "status": status,
            "priority": ["Sedang", "Tinggi", "Sedang", "Rendah", "Tinggi", "Sedang"][idx % 6],
            "assigned_opd_id": None,
            "assigned_opd_name": None,
            "media_count": 1 if media_url else 0,
            "media_preview": media_url,
            "created_at": created,
            "updated_at": created,
            "finished_at": None,
            "resolved_hours": None,
        }
        updates: list[dict] = []
        updates.append(
            {
                "id": str(uuid.uuid4()),
                "complaint_id": complaint["id"],
                "at": created,
                "actor_name": sender,
                "actor_role": "warga",
                "type": "masuk",
                "status": "Baru",
                "note": "Pengaduan diterima via WhatsApp",
            }
        )
        # pesan masuk + auto-reply bot
        await db.whatsapp_messages.insert_one(
            {
                "id": str(uuid.uuid4()),
                "direction": "masuk",
                "wa_id": phone,
                "contact_name": sender,
                "type": "image" if media_url else "text",
                "body": message,
                "media_url": media_url,
                "ticket": ticket,
                "status": "diterima",
                "created_at": created,
            }
        )
        await db.whatsapp_messages.insert_one(
            {
                "id": str(uuid.uuid4()),
                "direction": "keluar",
                "wa_id": phone,
                "contact_name": sender,
                "type": "text",
                "body": (
                    f"Terima kasih, pengaduan Anda telah tercatat di INARAMA — Pemkab Sabu Raijua.\n"
                    f"No. Tiket: {ticket}\nKategori: {category}\n"
                    "Petugas kami akan menindaklanjuti maksimal 1x24 jam."
                ),
                "media_url": None,
                "ticket": ticket,
                "status": "simulasi",
                "created_at": created + timedelta(minutes=1),
            }
        )
        await db.webhook_logs.insert_one(
            {
                "id": str(uuid.uuid4()),
                "at": created,
                "source": complaint["source"],
                "payload_id": f"WBA{100000 + idx}",
                "messages": 1,
                "http_status": 200,
                "processing_ms": 240 + (idx * 13) % 160,
                "tickets": [ticket],
                "error": None,
            }
        )
        await db.activity_logs.insert_one(
            {
                "id": str(uuid.uuid4()),
                "at": created,
                "actor_name": sender,
                "actor_role": "warga",
                "action": "aduan_masuk",
                "detail": f"{ticket} ({category}) dari {sender} ({phone})",
            }
        )

        if media_url:
            await db.complaint_media.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "complaint_id": complaint["id"],
                    "type": "image",
                    "url": media_url,
                    "caption": "Lampiran foto dari pelapor",
                    "created_at": created,
                }
            )

        if status in {"Ditugaskan", "Dalam Proses", "Selesai"}:
            assigned_at = created + timedelta(hours=3)
            complaint["assigned_opd_id"] = opd["id"]
            complaint["assigned_opd_name"] = opd["name"]
            complaint["assigned_by"] = ADMIN["name"]
            complaint["assign_note"] = f"Mohon ditindaklanjuti sesuai kewenangan {opd['name']}."
            complaint["updated_at"] = assigned_at
            updates.append(
                {
                    "id": str(uuid.uuid4()),
                    "complaint_id": complaint["id"],
                    "at": assigned_at,
                    "actor_name": ADMIN["name"],
                    "actor_role": "admin",
                    "type": "disposisi",
                    "status": "Ditugaskan",
                    "note": f"Disposisi ke {opd['name']} (prioritas {complaint['priority']})",
                }
            )
            await db.complaint_assignments.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "complaint_id": complaint["id"],
                    "opd_id": opd["id"],
                    "opd_name": opd["name"],
                    "priority": complaint["priority"],
                    "note": complaint["assign_note"],
                    "assigned_by_name": ADMIN["name"],
                    "assigned_by_role": "admin",
                    "at": assigned_at,
                }
            )
            await db.activity_logs.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "at": assigned_at,
                    "actor_name": ADMIN["name"],
                    "actor_role": "admin",
                    "action": "disposisi",
                    "detail": f"{ticket} → {opd['name']} (prioritas {complaint['priority']})",
                }
            )
            await db.whatsapp_messages.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "direction": "keluar",
                    "wa_id": phone,
                    "contact_name": sender,
                    "type": "text",
                    "body": (
                        f"Pembaruan tiket {ticket}:\nPengaduan Anda telah ditugaskan ke {opd['name']}.\n"
                        f"Prioritas: {complaint['priority']}. Progres akan kami kabarkan."
                    ),
                    "media_url": None,
                    "ticket": ticket,
                    "status": "simulasi",
                    "created_at": assigned_at + timedelta(minutes=1),
                }
            )

        if status in {"Dalam Proses", "Selesai"}:
            process_at = assigned_at + timedelta(hours=20)
            note = PROCESS_NOTES[idx % len(PROCESS_NOTES)]
            complaint["updated_at"] = process_at
            updates.append(
                {
                    "id": str(uuid.uuid4()),
                    "complaint_id": complaint["id"],
                    "at": process_at,
                    "actor_name": officer_name,
                    "actor_role": "opd",
                    "type": "tindak_lanjut",
                    "status": "Dalam Proses",
                    "note": note,
                }
            )
            await db.activity_logs.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "at": process_at,
                    "actor_name": officer_name,
                    "actor_role": "opd",
                    "action": "update_status",
                    "detail": f"{ticket} → Dalam Proses: {note}",
                }
            )

        if status == "Selesai":
            finished = created + timedelta(hours=resolved or 48)
            finish_note = FINISH_NOTES[idx % len(FINISH_NOTES)]
            complaint["status"] = "Selesai"
            complaint["finished_at"] = finished
            complaint["resolved_hours"] = resolved
            complaint["updated_at"] = finished
            updates.append(
                {
                    "id": str(uuid.uuid4()),
                    "complaint_id": complaint["id"],
                    "at": finished,
                    "actor_name": officer_name,
                    "actor_role": "opd",
                    "type": "selesai",
                    "status": "Selesai",
                    "note": finish_note,
                }
            )
            await db.activity_logs.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "at": finished,
                    "actor_name": officer_name,
                    "actor_role": "opd",
                    "action": "update_status",
                    "detail": f"{ticket} → Selesai: {finish_note}",
                }
            )
            await db.whatsapp_messages.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "direction": "keluar",
                    "wa_id": phone,
                    "contact_name": sender,
                    "type": "text",
                    "body": (
                        f"Pembaruan tiket {ticket}:\nStatus: Selesai\nCatatan: {finish_note}\n"
                        "Terima kasih telah melapor ke INARAMA."
                    ),
                    "media_url": None,
                    "ticket": ticket,
                    "status": "simulasi",
                    "created_at": finished + timedelta(minutes=1),
                }
            )

        if status == "Ditolak":
            rejected_at = created + timedelta(hours=6)
            complaint["status"] = "Ditolak"
            complaint["finished_at"] = rejected_at
            complaint["updated_at"] = rejected_at
            updates.append(
                {
                    "id": str(uuid.uuid4()),
                    "complaint_id": complaint["id"],
                    "at": rejected_at,
                    "actor_name": ADMIN["name"],
                    "actor_role": "admin",
                    "type": "ditolak",
                    "status": "Ditolak",
                    "note": reject_note,
                }
            )
            await db.activity_logs.insert_one(
                {
                    "id": str(uuid.uuid4()),
                    "at": rejected_at,
                    "actor_name": ADMIN["name"],
                    "actor_role": "admin",
                    "action": "update_status",
                    "detail": f"{ticket} → Ditolak: {reject_note}",
                }
            )

        complaint["media_count"] = 1 if media_url else 0
        await db.complaints.insert_one(complaint)
        for u in updates:
            await db.complaint_updates.insert_one(u)

    await db.counters.update_one(
        {"key": f"ticket-{YEAR}"}, {"$set": {"seq": counter}}, upsert=True
    )
    await db.activity_logs.insert_one(
        {
            "id": str(uuid.uuid4()),
            "at": NOW - timedelta(hours=1),
            "actor_name": ADMIN["name"],
            "actor_role": "admin",
            "action": "login",
            "detail": "Masuk sebagai admin",
        }
    )
    print(f"Seed selesai: {len(OPDS)} OPD, {counter} pengaduan, akun admin + {len(OPDS)} akun OPD dibuat.")

    client.close()


if __name__ == "__main__":
    asyncio.run(main())
