# LIFORA — Google Play App Access & Reviewer Guide

Karena LIFORA mewajibkan login terverifikasi sebelum mengakses fitur inti, Google Play Console mewajibkan penyediaan kredensial akun demo khusus untuk tim reviewer Google Play (**App content → App access → All or some functionality is restricted**).

> **PERINGATAN KEAMANAN:** Jangan pernah menggunakan akun pribadi pemilik aplikasi sebagai akun reviewer, dan **JANGAN** menampilkan password reviewer di dalam kode sumber atau UI publik aplikasi.

---

## Langkah Menyiapkan Akun Demo Reviewer

1. Di Firebase Console (`rapid-glazing-plvvl`) → **Authentication → Sign-in method**, pastikan provider **Email/Password** dan **Google** berstatus **Enabled**.
2. Buat akun khusus reviewer di Firebase Authentication (misalnya: `reviewer-demo@lifora.app` atau alamat email khusus tim uji yang terpisah dari akun pribadi) dan setel password kuat khusus review.
3. **Verifikasi email akun reviewer** (atau tandai `emailVerified = true` pada akun demo tersebut melalui tautan verifikasi) karena LIFORA secara ketat memblokir email yang belum terverifikasi.
4. Masuk satu kali menggunakan akun reviewer tersebut dan isi beberapa data contoh non-pribadi yang realistis (2–3 aktivitas harian, 2–3 transaksi keuangan, 1 target, dan penilaian keseimbangan hidup) agar tim reviewer langsung melihat fungsi dashboard, grafik, dan AI Advisor tanpa menyentuh data pribadi siapa pun.
5. Pastikan akun demo tetap aktif selama seluruh proses review Google Play.

---

## Instruksi untuk Kolom "App Access" di Google Play Console

Salin dan sesuaikan teks berikut pada bagian **App Access Instructions** di Play Console:

- **Instruction Name:** `LIFORA Reviewer Demo Account`
- **Username / Email:** *(masukkan email akun demo reviewer yang sudah dibuat dan diverifikasi)*
- **Password:** *(masukkan password akun demo reviewer di kolom aman Play Console — bukan di repo publik)*
- **Any other information required:**
  1. Launch LIFORA (`com.lifora.app`).
  2. On the login screen (*Selamat Datang Kembali*), enter the demo email and password above and tap **Masuk**. (Google Sign-In and new account registration with email verification are also supported.)
  3. After login, you will land on **Beranda** (Home Dashboard) showing Life Score, Life Balance, Financial Summary, Health, Family, Goals, and Daily Priorities.
  4. Tap **+ Catat Aktivitas** to test quick activity or financial transaction logging.
  5. Navigate across the 5 bottom tabs: **Beranda**, **Aktivitas**, **Progres**, **Keuangan**, and **AI Advisor** (tap any analysis card or send a question to test server-authenticated Gemini analysis).
  6. Tap the **Settings (gear)** icon in the top-right corner to review Profile, Cloud Sync status, Privacy Policy, Terms of Service, JSON/CSV data export, and **Hapus Akun Permanen** (please do not delete the shared demo account during review unless testing with a newly registered test account).
