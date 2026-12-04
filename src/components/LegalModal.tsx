import React from 'react';
import { ShieldCheck, FileText, X } from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms';

interface LegalModalProps {
  open: boolean;
  docType: LegalDocType;
  onChangeDoc: (docType: LegalDocType) => void;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  open,
  docType,
  onChangeDoc,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm"
    >
      <div className="w-full max-w-2xl max-h-[85vh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0E1629] shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            {docType === 'privacy' ? (
              <ShieldCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            ) : (
              <FileText className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            )}
            <h2
              id="legal-modal-title"
              className="text-base font-bold text-slate-900 dark:text-white truncate"
            >
              {docType === 'privacy' ? 'Kebijakan Privasi LIFORA' : 'Syarat Penggunaan LIFORA'}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dokumen legal"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 flex items-center gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
          <button
            type="button"
            onClick={() => onChangeDoc('privacy')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              docType === 'privacy'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Kebijakan Privasi
          </button>
          <button
            type="button"
            onClick={() => onChangeDoc('terms')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              docType === 'terms'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            Syarat Penggunaan
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {docType === 'privacy' ? (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terakhir diperbarui: Desember 2026 · Berlaku untuk aplikasi web, PWA, dan Android LIFORA (com.lifora.app).
              </p>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  1. Data yang Kami Kumpulkan
                </h3>
                <p>
                  LIFORA mengumpulkan data yang Anda berikan secara langsung agar aplikasi dapat berfungsi:
                </p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    <strong>Informasi Akun:</strong> Nama tampilan, alamat email, dan pengenal akun (UID) melalui Firebase Authentication (Email/Password atau Google Sign-In). LIFORA tidak pernah menyimpan password Anda secara manual.
                  </li>
                  <li>
                    <strong>Catatan Kehidupan Pribadi:</strong> Aktivitas harian, target, indikator KPI, penilaian keseimbangan hidup, catatan keuangan (pemasukan, pengeluaran, aset, utang), rekap bulanan, dan preferensi profil yang Anda input sendiri.
                  </li>
                  <li>
                    <strong>Permintaan AI Advisor:</strong> Saat Anda menekan tombol analisis atau mengirim pertanyaan di AI Advisor, ringkasan data terstruktur Anda dikirim melalui koneksi terenkripsi HTTPS ke server LIFORA untuk diproses oleh layanan Gemini AI.
                  </li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  2. Penggunaan & Penyimpanan Data
                </h3>
                <p>
                  Data Anda disimpan secara terisolasi berdasarkan UID pada Google Cloud Firestore dan cache lokal terenkapsulasi di perangkat Anda untuk mendukung penggunaan offline. LIFORA <strong>tidak menjual data Anda</strong> dan <strong>tidak menampilkan iklan pihak ketiga</strong>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  3. Keamanan & Isolasi Akun
                </h3>
                <p>
                  Setiap akses database dibatasi oleh aturan keamanan Firestore berbasis UID dengan email terverifikasi. Seluruh permintaan ke AI Advisor diverifikasi dengan Firebase ID Token di sisi server dan dilindungi pembatasan kuota (rate limiting). Saat Anda keluar (logout), cache lokal akun aktif dibersihkan dari perangkat.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  4. Hak Ekspor & Penghapusan Akun
                </h3>
                <p>
                  Anda dapat mengekspor seluruh data Anda dalam format JSON/CSV kapan saja melalui menu <strong>Pengaturan</strong>. Anda juga dapat menghapus akun beserta seluruh data pribadi terkait di Firestore dan Firebase Authentication melalui menu <strong>Pengaturan → Hapus Akun</strong> atau halaman publik <code>/account-deletion</code>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  5. Kontak Privasi
                </h3>
                <p>
                  Pertanyaan terkait privasi dan penghapusan data dapat dikirimkan ke tim pengembang LIFORA melalui halaman dukungan resmi repository atau email kontak pengembang yang tercantum di halaman Google Play Store LIFORA.
                </p>
              </section>
            </>
          ) : (
            <>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Terakhir diperbarui: Desember 2026 · LIFORA — Live Better. Stay Balanced. Build Your Future.
              </p>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  1. Penggunaan Aplikasi
                </h3>
                <p>
                  LIFORA adalah alat bantu perencanaan kehidupan pribadi, pencatatan aktivitas, pemantauan keseimbangan hidup, dan pencatatan keuangan mandiri. Anda wajib menggunakan akun pribadi yang sah dengan email terverifikasi.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  2. Batasan Rekomendasi AI Advisor
                </h3>
                <p>
                  Analisis dan rekomendasi dari AI Advisor LIFORA disusun berdasarkan data yang Anda catat sebagai bahan pertimbangan refleksi pribadi. LIFORA <strong>bukan</strong> penasihat keuangan berlisensi, tenaga medis, maupun psikolog klinis, dan tidak menjamin hasil finansial atau kesehatan tertentu. Semua keputusan tetap berada di tangan Anda.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  3. Kepemilikan Data & Tanggung Jawab Akun
                </h3>
                <p>
                  Seluruh catatan yang Anda buat adalah milik Anda. Anda bertanggung jawab menjaga kerahasiaan kredensial login dan perangkat yang digunakan. Kami menyarankan ekspor cadangan data berkala.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  4. Penghentian & Penghapusan Akun
                </h3>
                <p>
                  Anda bebas menghentikan penggunaan dan menghapus akun kapan saja melalui menu Pengaturan. Penghapusan akun bersifat permanen dan tidak dapat dibatalkan.
                </p>
              </section>
            </>
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <a
            href={docType === 'privacy' ? '/privacy' : '/terms'}
            target="_blank"
            rel="noreferrer"
            className="text-xs font-medium text-teal-600 dark:text-teal-400 hover:underline"
          >
            Buka versi halaman publik
          </a>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
