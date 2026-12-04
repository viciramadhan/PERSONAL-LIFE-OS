# LIFORA

**Live Better. Stay Balanced. Build Your Future.**

LIFORA adalah aplikasi manajemen kehidupan pribadi (*Personal Life Management System*) yang membantu Anda menjaga keseimbangan kesehatan, keluarga, karier, keuangan, pengembangan diri, kebahagiaan, dan arah masa depan 1, 3, 5, hingga 10 tahun.

> **Filosofi LIFORA:** Hidup yang lebih baik bukan tentang memaksimalkan produktivitas semata, melainkan membangun hidup yang seimbang, bermakna, sehat secara finansial, dan berkelanjutan.

---

## Fitur Utama

1. **Beranda 5-Pertanyaan** — Ringkasan kondisi hidup saat ini, hal yang sudah berjalan baik, hal yang perlu diperhatikan, prioritas hari ini, dan satu tindakan terbaik hari ini.
2. **Aktivitas & Pencatatan Cepat (`+ Catat Aktivitas`)** — Catat kegiatan harian atau transaksi keuangan dalam kurang dari 30 detik dengan templat 1-ketuk, kategori siap pakai, serta Daftar Tindakan (maksimal 3 prioritas utama aktif).
3. **Perkembangan** — Target Utama (tahunan, triwulanan, bulanan), Visi 10 Tahun, Keseimbangan Hidup, Indikator & Bobot (validasi tepat 100%, data kosong tidak pernah dihitung nol), Peringatan Dini, dan Rekap Bulanan terkunci dengan jejak audit.
4. **Keuangan** — Pemasukan, pengeluaran, arus kas bersih, rasio tabungan, aset, utang, kekayaan bersih, dana darurat, dan proteksi anti-duplikasi transaksi.
5. **AI Advisor LIFORA** — Asisten kehidupan pribadi berbasis Gemini dengan 6 pertanyaan siap pakai, jawaban terstruktur 5 bagian (*Kondisi saat ini, Temuan penting, Risiko yang perlu diperhatikan, Rekomendasi tindakan, Prioritas berikutnya*), serta Simulasi Keuangan — berlandaskan data nyata tanpa mengarang angka.

---

## Keamanan & Integritas Data

- **Verifikasi Token Firebase di Server**: Seluruh endpoint AI (`/api/advisor/chat` & `/api/advisor/analyze`) mewajibkan `Authorization: Bearer <Firebase ID Token>` yang diverifikasi dengan `firebase-admin`.
- **Rate Limiting & Validasi Payload**: Batas permintaan per menit dan harian per akun/IP, batas panjang pesan (`1.500` karakter), batas ukuran body JSON (`128 KB`), dan validasi skema input/output.
- **Kunci API Server-Side**: `GEMINI_API_KEY` hanya dibaca di server (`process.env`) dan tidak pernah terekspos ke browser.
- **Isolasi Data Pengguna**: Aturan `firestore.rules` membatasi seluruh koleksi secara ketat pada `/users/{userId}/...`, memblokir perubahan langsung pada rekap terkunci (`snapshots`) tanpa `auditRecords`, dan cache lokal dipisahkan per akun dengan migrasi aman dari data lama.
- **Sinkronisasi Tahan Konflik & Offline-First**: Perubahan offline tetap tersimpan di perangkat, digabungkan berbasis stempel waktu terbaru saat online, dan disinkronkan otomatis saat koneksi pulih.

---

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

### Variabel Lingkungan (`.env`)

Lihat `.env.example`:
- `GEMINI_API_KEY` — Kunci API Gemini untuk layanan server-side AI Advisor.
- `APP_URL` — URL publik aplikasi saat di-deploy.

---

## Pengujian & Build Produksi

```bash
# TypeScript check
npm run lint

# Audit mesin, keamanan, sinkronisasi & simulasi 12 bulan
npm run test:audit

# Validasi aturan keamanan Firestore
npx eslint firestore.rules

# Build produksi (termasuk PWA & Service Worker)
npm run build
```

---

## Deployment

1. Pastikan `GEMINI_API_KEY` dikonfigurasi sebagai secret pada environment server (mis. Cloud Run / AI Studio Secrets).
2. Pastikan `firestore.rules` telah di-deploy ke proyek Firebase Anda.
3. Jalankan `npm run build` lalu jalankan server produksi dengan `NODE_ENV=production npm start`.
