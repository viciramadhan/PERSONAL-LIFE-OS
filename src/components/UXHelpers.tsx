import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  HelpCircle,
  Sparkles,
  X,
} from 'lucide-react';

const MONTHS_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

export function formatPeriodLabel(period: string): string {
  const [year, month] = period.split('-');
  const idx = Number(month) - 1;
  if (!year || idx < 0 || idx > 11) return period;
  return `${MONTHS_ID[idx]} ${year}`;
}

export function getTodayInPeriod(activePeriod: string): string {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  if (`${yyyy}-${mm}` === activePeriod) {
    return `${yyyy}-${mm}-${dd}`;
  }
  return `${activePeriod}-02`;
}

/**
 * Accessible tooltip explaining domain terms in everyday Bahasa Indonesia.
 * Works on click/tap (mobile-friendly) and closes on outside click or Escape.
 */
interface InfoTooltipProps {
  label: string;
  explanation: string;
}

export const InfoTooltip: React.FC<InfoTooltipProps> = ({ label, explanation }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        aria-label={`Penjelasan tentang ${label}`}
        aria-expanded={open}
        className="inline-flex items-center justify-center w-6 h-6 -m-1 rounded-full text-slate-400 hover:text-teal-600 dark:hover:text-teal-400 focus-visible:outline-2 focus-visible:outline-teal-500 cursor-pointer"
      >
        <HelpCircle className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="tooltip"
          onClick={(e) => e.stopPropagation()}
          className="absolute z-50 left-0 sm:left-auto sm:right-0 top-7 w-64 sm:w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-3.5 text-left"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold text-slate-900 dark:text-white">{label}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup penjelasan"
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {explanation}
          </p>
        </div>
      )}
    </div>
  );
};

/**
 * Confirmation dialog for important or destructive actions (no window.confirm).
 */
interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  tone = 'danger',
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      onClick={onCancel}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-xl space-y-4"
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                : 'bg-teal-500/10 text-teal-600 dark:text-teal-400'
            }`}
          >
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3
              id="confirm-dialog-title"
              className="text-base font-semibold text-slate-900 dark:text-white"
            >
              {title}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {description}
            </p>
          </div>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-medium text-white cursor-pointer ${
              tone === 'danger'
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-teal-600 hover:bg-teal-700'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Helpful empty state that explains what will appear and offers a direct action.
 */
interface EmptyStateCardProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyStateCard: React.FC<EmptyStateCardProps> = ({
  title,
  description,
  actionLabel,
  onAction,
}) => (
  <div className="rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40 p-6 sm:p-8 text-center">
    <p className="text-sm font-semibold text-slate-900 dark:text-white">{title}</p>
    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
      {description}
    </p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-4 inline-flex items-center justify-center gap-1.5 min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium transition-colors cursor-pointer"
      >
        {actionLabel}
        <ArrowRight className="w-4 h-4" />
      </button>
    )}
  </div>
);

/**
 * Gentle inline onboarding guide for first-time users (never a blocking arrival popup).
 */
interface InlineOnboardingBannerProps {
  onQuickLog: () => void;
  onOpenAdvisor: () => void;
  onDismiss: () => void;
}

export const InlineOnboardingBanner: React.FC<InlineOnboardingBannerProps> = ({
  onQuickLog,
  onOpenAdvisor,
  onDismiss,
}) => {
  return (
    <section
      aria-label="Panduan Memulai Cepat"
      className="rounded-2xl border border-teal-500/30 bg-teal-50/70 dark:bg-teal-950/30 p-5 sm:p-6 space-y-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Selamat datang di LIFORA
            </h2>
            <p className="text-xs font-medium text-teal-700 dark:text-teal-300">
              Live Better. Stay Balanced. Build Your Future.
            </p>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              LIFORA membantu Anda menjaga keseimbangan hidup dengan cara sederhana—cukup 3 langkah ringan:
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Tutup panduan memulai"
          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-white/60 dark:hover:bg-slate-800/60 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
        <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="font-semibold text-slate-900 dark:text-white">
            01. Lihat ringkasan di Beranda
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Cek kondisi hidup, apa yang sudah baik, dan 1 prioritas terbaik hari ini dalam hitungan detik.
          </p>
        </div>
        <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="font-semibold text-slate-900 dark:text-white">
            02. Catat dalam 30 detik
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Tekan tombol + Catat Aktivitas kapan saja untuk mencatat kegiatan atau transaksi keuangan dengan kategori siap pakai.
          </p>
        </div>
        <div className="rounded-xl bg-white/80 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5">
          <p className="font-semibold text-slate-900 dark:text-white">
            03. Diskusi dengan AI Advisor
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            Tanyakan kondisi bulan ini atau keseimbangan hidup Anda—AI menjawab berdasarkan catatan nyata Anda.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={() => {
            onDismiss();
            onQuickLog();
          }}
          className="min-h-[44px] px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
        >
          Mulai Catat Aktivitas Pertama
        </button>
        <button
          type="button"
          onClick={() => {
            onDismiss();
            onOpenAdvisor();
          }}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-teal-600 dark:text-teal-400" />
          Tanya AI Advisor
        </button>
        <button
          type="button"
          onClick={onDismiss}
          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          Saya sudah paham
        </button>
      </div>
    </section>
  );
};
