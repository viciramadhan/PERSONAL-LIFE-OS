function renderPublicPage(title: string, subtitle: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title} — LIFORA</title>
  <meta name="description" content="${subtitle}" />
  <style>
    :root { color-scheme: dark light; }
    body {
      margin: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background: #0B1120;
      color: #E2E8F0;
      line-height: 1.65;
    }
    .wrap { max-width: 760px; margin: 0 auto; padding: 36px 20px 64px; }
    header { border-bottom: 1px solid #1E293B; padding-bottom: 20px; margin-bottom: 28px; }
    .brand { font-size: 13px; font-weight: 700; letter-spacing: 0.12em; color: #2DD4BF; text-transform: uppercase; }
    h1 { margin: 8px 0 6px; font-size: 28px; color: #FFFFFF; }
    .sub { margin: 0; font-size: 14px; color: #94A3B8; }
    h2 { margin: 28px 0 10px; font-size: 18px; color: #F8FAFC; }
    p, li { font-size: 15px; color: #CBD5E1; }
    ul, ol { padding-left: 20px; }
    li { margin-bottom: 6px; }
    .card { background: #0E1629; border: 1px solid #1E293B; border-radius: 14px; padding: 18px 20px; margin: 20px 0; }
    a { color: #2DD4BF; text-decoration: none; }
    a:hover { text-decoration: underline; }
    nav { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 32px; padding-top: 20px; border-top: 1px solid #1E293B; font-size: 13px; }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand">LIFORA · Live Better. Stay Balanced. Build Your Future.</div>
      <h1>${title}</h1>
      <p class="sub">${subtitle}</p>
    </header>
    <main>${bodyHtml}</main>
    <nav>
      <a href="/">Buka Aplikasi LIFORA</a>
      <a href="/privacy">Kebijakan Privasi</a>
      <a href="/terms">Syarat Penggunaan</a>
      <a href="/account-deletion">Penghapusan Akun</a>
    </nav>
  </div>
</body>
</html>`;
}

export function renderPrivacyPolicyHtml(): string {
  return renderPublicPage(
    'Kebijakan Privasi LIFORA',
    'Terakhir diperbarui: Desember 2026 · Paket Android: com.lifora.app',
    `
    <p>Kebijakan Privasi ini menjelaskan bagaimana <strong>LIFORA</strong> (<em>Live Better. Stay Balanced. Build Your Future.</em>) mengumpulkan, menggunakan, menyimpan, melindungi, dan menghapus data pribadi pengguna pada aplikasi web, PWA, dan Android (<code>com.lifora.app</code>).</p>

    <h2>1. Data yang Dikumpulkan</h2>
    <ul>
      <li><strong>Informasi Akun &amp; Autentikasi:</strong> Nama tampilan, alamat email, dan User ID (UID) yang dikelola oleh Google Firebase Authentication (Email/Password dan Google Sign-In). LIFORA tidak pernah menyimpan password secara manual di Firestore atau penyimpanan lokal.</li>
      <li><strong>Data Kehidupan Pribadi (Input Pengguna):</strong> Catatan aktivitas harian, mood/kepuasan, rencana tindakan, indikator KPI, target 1–10 tahun, penilaian keseimbangan hidup, transaksi keuangan, aset/utang, dan rekap bulanan yang Anda masukkan sendiri.</li>
      <li><strong>Data Permintaan AI Advisor:</strong> Saat Anda secara eksplisit meminta analisis atau mengirim pertanyaan ke AI Advisor, ringkasan konteks kehidupan Anda dikirim melalui koneksi terenkripsi HTTPS ke server LIFORA untuk diproses oleh layanan Google Gemini AI.</li>
    </ul>

    <h2>2. Tujuan Penggunaan Data</h2>
    <ul>
      <li>Menyediakan fungsi inti aplikasi: dashboard keseimbangan hidup, pencatatan harian, pengelolaan keuangan pribadi, dan rekap historis.</li>
      <li>Menyinkronkan data pribadi Anda secara aman antarperangkat melalui Cloud Firestore.</li>
      <li>Menyediakan analisis strategis berbasis bukti melalui AI Advisor sesuai permintaan Anda.</li>
    </ul>

    <h2>3. Tidak Ada Penjualan Data &amp; Tidak Ada Iklan</h2>
    <div class="card">
      <p style="margin:0;">LIFORA <strong>tidak menjual, menyewakan, atau membagikan data pribadi Anda</strong> kepada broker data atau jaringan iklan pihak ketiga. LIFORA tidak memuat SDK iklan.</p>
    </div>

    <h2>4. Penyimpanan, Enkripsi &amp; Isolasi Akun</h2>
    <ul>
      <li>Seluruh komunikasi antara aplikasi Android/web dan server menggunakan enkripsi <strong>HTTPS/TLS</strong>.</li>
      <li>Data Firestore diisolasi ketat per akun di ruang <code>/users/{uid}/...</code> dengan syarat autentikasi aktif dan email terverifikasi.</li>
      <li>Semua endpoint AI Advisor di server memverifikasi Firebase ID Token dan menerapkan pembatasan kuota (rate limiting).</li>
      <li>Saat pengguna keluar (logout), cache lokal milik akun tersebut dibersihkan dari perangkat.</li>
    </ul>

    <h2>5. Hak Pengguna: Ekspor &amp; Penghapusan Data</h2>
    <p>Anda dapat mengunduh cadangan seluruh data dalam format JSON atau CSV kapan saja dari menu <strong>Pengaturan</strong>. Anda juga dapat menghapus akun beserta seluruh data terkait secara permanen melalui menu <strong>Pengaturan &rarr; Hapus Akun</strong>. Lihat detail lengkap pada halaman <a href="/account-deletion">Penghapusan Akun LIFORA</a>.</p>

    <h2>6. Kontak Pengembang</h2>
    <p>Untuk pertanyaan terkait privasi atau permintaan penghapusan data, hubungi pengembang LIFORA melalui alamat email dukungan resmi yang tercantum di halaman Google Play Store LIFORA atau repository resmi <code>viciramadhan/PERSONAL-LIFE-OS</code>.</p>
    `
  );
}

export function renderTermsHtml(): string {
  return renderPublicPage(
    'Syarat Penggunaan LIFORA',
    'Terakhir diperbarui: Desember 2026 · Aplikasi Web & Android (com.lifora.app)',
    `
    <h2>1. Penerimaan Ketentuan</h2>
    <p>Dengan membuat akun atau menggunakan aplikasi <strong>LIFORA</strong>, Anda menyetujui Syarat Penggunaan dan <a href="/privacy">Kebijakan Privasi</a> ini.</p>

    <h2>2. Akun &amp; Keamanan</h2>
    <ul>
      <li>Akses ke LIFORA memerlukan akun yang valid dengan alamat email terverifikasi.</li>
      <li>Anda bertanggung jawab menjaga kerahasiaan kredensial akun dan perangkat Anda.</li>
      <li>Anda setuju untuk tidak menyalahgunakan layanan API atau mencoba mengakses data akun pengguna lain.</li>
    </ul>

    <h2>3. Sifat Informasi &amp; Batasan AI Advisor</h2>
    <p>LIFORA adalah sistem manajemen kehidupan pribadi untuk membantu refleksi dan perencanaan mandiri. Rekomendasi AI Advisor disusun dari data yang Anda masukkan dan <strong>bukan merupakan nasihat keuangan berlisensi, diagnosis medis, atau layanan kesehatan mental profesional</strong>. LIFORA tidak menjanjikan hasil finansial, kesehatan, atau produktivitas tertentu.</p>

    <h2>4. Kepemilikan Data &amp; Penghapusan Akun</h2>
    <p>Seluruh catatan yang Anda buat tetap menjadi milik Anda. Anda dapat mengekspor data atau menghapus akun secara permanen kapan saja melalui menu Pengaturan di dalam aplikasi.</p>
    `
  );
}

export function renderAccountDeletionHtml(): string {
  return renderPublicPage(
    'Penghapusan Akun & Data LIFORA',
    'Panduan penghapusan akun permanen untuk aplikasi LIFORA (com.lifora.app)',
    `
    <div class="card">
      <p style="margin:0;"><strong>Ringkasan:</strong> Pengguna LIFORA dapat menghapus akun dan seluruh data pribadi terkait secara langsung dari dalam aplikasi kapan saja tanpa harus menghubungi admin.</p>
    </div>

    <h2>Cara Menghapus Akun dari Dalam Aplikasi LIFORA</h2>
    <ol>
      <li>Buka aplikasi <strong>LIFORA</strong> (Android atau Web) dan masuk dengan akun Anda.</li>
      <li>Buka menu <strong>Pengaturan</strong> (ikon roda gigi di pojok kanan atas pada Android atau kiri bawah pada desktop).</li>
      <li>(Opsional) Unduh cadangan data JSON/CSV terlebih dahulu jika Anda ingin menyimpan salinan pribadi.</li>
      <li>Gulir ke bagian <strong>Hapus Akun &amp; Data Pribadi</strong> lalu ketuk <strong>Hapus Akun Permanen</strong>.</li>
      <li>Lakukan konfirmasi ulang identitas (masukkan password atau autentikasi ulang Google) dan ketik <code>HAPUS AKUN</code>.</li>
    </ol>

    <h2>Data yang Dihapus Secara Permanen</h2>
    <ul>
      <li>Akun autentikasi pada <strong>Firebase Authentication</strong> (email, nama tampilan, kredensial login).</li>
      <li>Seluruh dokumen pribadi di <strong>Cloud Firestore</strong> pada ruang <code>/users/{uid}/</code>: profil, pembobotan divisi, indikator KPI, visi 10 tahun, target strategis, daftar tindakan, catatan aktivitas harian, transaksi keuangan, aset/utang, penilaian keseimbangan hidup, rekap bulanan, catatan audit, rekomendasi AI, dan peringatan.</li>
      <li>Seluruh cache lokal milik akun tersebut pada perangkat aktif.</li>
    </ul>

    <h2>Kebijakan Retensi Data</h2>
    <p>Penghapusan data dilakukan secara langsung saat Anda menyelesaikan konfirmasi di dalam aplikasi. Tidak ada data profil atau catatan kehidupan pribadi yang dipertahankan setelah proses selesai, kecuali log teknis server sementara yang otomatis terhapus sesuai kebijakan infrastruktur standar (maksimal 30 hari) dan tidak memuat catatan pribadi pengguna.</p>
    `
  );
}
