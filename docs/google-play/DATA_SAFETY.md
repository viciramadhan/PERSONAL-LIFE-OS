# LIFORA — Google Play Data Safety Declaration

Dokumen ini disusun secara akurat sesuai praktik aktual pengumpulan, pemrosesan, penyimpanan, dan penghapusan data di kode sumber LIFORA (`com.lifora.app`).

---

## Ringkasan Deklarasi Play Console
| Pertanyaan Google Play Console | Jawaban Akurat | Penjelasan Teknis |
|---|---|---|
| Does your app collect or share any of the required user data types? | **Yes (Collects)** | Mengumpulkan data akun (Firebase Auth) dan data catatan kehidupan yang dimasukkan pengguna (Firestore & permintaan AI Advisor). |
| Is all of the user data collected by your app encrypted in transit? | **Yes** | Seluruh komunikasi menggunakan HTTPS/TLS (`cleartextTrafficPermitted="false"` di `network_security_config.xml`). |
| Do you provide a way for users to request that their data is deleted? | **Yes** | Tersedia langsung di dalam aplikasi (**Pengaturan → Hapus Akun Permanen**) dan didokumentasikan di URL publik `https://<DOMAIN_PRODUKSI_ANDA>/account-deletion`. |
| Does your app sell user data or share it with ad networks? | **No** | Tidak ada penjualan data dan tidak ada SDK iklan pihak ketiga. |

---

## Rincian Tipe Data yang Dikumpulkan

### 1. Personal Info
- **Name** (Nama Tampilan): Dikumpulkan saat registrasi/profil untuk personalisasi dan manajemen akun. **Required** (App functionality, Account management). Tidak dibagikan ke pihak ketiga untuk iklan.
- **Email address**: Dikumpulkan melalui Firebase Authentication untuk login, verifikasi email wajib, dan reset password. **Required** (App functionality, Account management, Security).
- **User IDs (Firebase UID)**: Dihasilkan oleh Firebase Authentication untuk mengisolasi data pribadi di Cloud Firestore (`/users/{uid}/...`). **Required** (App functionality, Account management, Fraud prevention & security).

### 2. Financial Info (User-Entered Personal Tracking)
- **Other financial info**: Catatan pemasukan, pengeluaran, tabungan, cicilan, aset, dan liabilitas yang dimasukkan secara sukarela oleh pengguna. **Optional** (App functionality). Disimpan terisolasi di Firestore milik akun tersebut dan dapat disertakan dalam ringkasan saat pengguna secara sadar menjalankan analisis AI Advisor.

### 3. Health and Fitness / Lifestyle Notes (User-Entered)
- **Fitness / Personal well-being notes**: Skor kepuasan hidup, mood harian, aktivitas kesehatan yang dicatat secara sukarela oleh pengguna. **Optional** (App functionality).

### 4. App Activity / User-Generated Content
- **Other user-generated content**: Catatan aktivitas harian, target 1–10 tahun, indikator KPI, pertanyaan yang dikirim ke AI Advisor, dan rekap bulanan. **Optional** (App functionality).

---

## Layanan Pihak Ketiga (Data Processors)
1. **Google Firebase Authentication**: Mengelola pendaftaran, login Email/Password, Google Sign-In, verifikasi email, dan token sesi secara aman.
2. **Google Cloud Firestore**: Menyimpan catatan pribadi pengguna dengan isolasi ketat per UID (`firestore.rules`).
3. **Google Gemini API (Server-Side melalui Backend LIFORA)**: Memproses ringkasan data terstruktur **hanya** ketika pengguna secara aktif menekan analisis atau mengirim pesan di menu AI Advisor. Tidak ada API key di dalam APK Android.

---

## Kebijakan Penghapusan & Retensi
- Pengguna dapat menghapus akun beserta seluruh 13 subkoleksi Firestore dan cache lokal langsung melalui **Pengaturan → Hapus Akun Permanen** (dengan re-autentikasi demi keamanan).
- URL informasi penghapusan akun untuk kolom Data Safety Play Console: `https://<DOMAIN_PRODUKSI_ANDA>/account-deletion`.
- URL Kebijakan Privasi publik: `https://<DOMAIN_PRODUKSI_ANDA>/privacy`.
