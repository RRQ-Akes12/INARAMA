"""Domain constants for INARAMA — statuses, categories, kecamatan, priorities."""

STATUSES = ["Baru", "Ditugaskan", "Dalam Proses", "Selesai", "Ditolak"]
FOLLOWUP_STATUSES = ["Dalam Proses", "Selesai", "Ditolak"]
OPD_FOLLOWUP_STATUSES = ["Dalam Proses", "Selesai"]
PRIORITIES = ["Rendah", "Sedang", "Tinggi", "Darurat"]

CATEGORIES = [
    "Infrastruktur/Jalan",
    "Pendidikan",
    "Kesehatan",
    "Air Bersih",
    "Pelayanan Publik",
    "Lingkungan",
    "Lainnya",
]

KECAMATAN = ["Sabu Barat", "Sabu Tengah", "Sabu Timur", "Raijua", "Hawu Mehara", "Liae"]

CATEGORY_KEYWORDS: dict[str, list[str]] = {
    "Infrastruktur/Jalan": ["jalan", "jembatan", "lubang", "aspal", "rusak jalan", "drainase", "gorong"],
    "Pendidikan": ["sekolah", "guru", "siswa", "pelajar", "murid", "pendidikan", "uai", "ruang kelas"],
    "Kesehatan": ["puskesmas", "dokter", "kesehatan", "obat", "pasien", "rumah sakit", "bidan", "posyandu"],
    "Air Bersih": ["air", "pipa", "sumur", "keran", "air minum", "kekeringan", "pair"],
    "Pelayanan Publik": ["ktp", "kk", "kartu keluarga", "akta", "layanan", "surat", "dukcapil", "pelayanan", "internet", "sinyal"],
    "Lingkungan": ["sampah", "lingkungan", "banjir", "kebersihan", "tpa", "pantai kotor"],
    "Lainnya": [],
}

KECAMATAN_KEYWORDS: dict[str, list[str]] = {
    "Sabu Barat": ["sabu barat", "seba", "bolou", "kel. seba", "kelurahan seba"],
    "Sabu Tengah": ["sabu tengah", "menia", "hilimejaya"],
    "Sabu Timur": ["sabu timur", "hilihedodo", "damedo"],
    "Raijua": ["raijua", "sawo"],
    "Hawu Mehara": ["hawu mehara", "hawumehera", "uebliu"],
    "Liae": ["liae", "mudatolu"],
}

ACTIONS = [
    "login",
    "aduan_masuk",
    "simulasi",
    "disposisi",
    "update_status",
    "buat_opd",
    "ubah_opd",
    "hapus_opd",
    "kirim_wa",
]
