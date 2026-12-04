import React, { useEffect, useState } from 'react';
import { Check, Plus, Wallet, X, Zap } from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { QUICK_LOG_TEMPLATES } from '../data/defaultData';
import { getTodayInPeriod } from './UXHelpers';
import type { DivisionId, TransactionType } from '../types/lifeos';

interface QuickInputSheetProps {
  open: boolean;
  initialMode?: 'activity' | 'finance';
  onClose: () => void;
}

const DIVISION_QUICK_CHOICES: Array<{ id: DivisionId; label: string; defaultCategory: string }> = [
  { id: 'health', label: 'Kesehatan', defaultCategory: 'Olahraga & Istirahat' },
  { id: 'family', label: 'Keluarga', defaultCategory: 'Waktu Keluarga' },
  { id: 'career', label: 'Pekerjaan', defaultCategory: 'Fokus Kerja' },
  { id: 'financial', label: 'Keuangan', defaultCategory: 'Kelola Keuangan' },
  { id: 'personal_dev', label: 'Belajar', defaultCategory: 'Pengembangan Diri' },
  { id: 'happiness', label: 'Kebahagiaan', defaultCategory: 'Hobi & Syukur' },
  { id: 'income', label: 'Penghasilan', defaultCategory: 'Karya & Penghasilan' },
];

const CONDITION_LEVELS = [
  { score: 1, label: 'Berat' },
  { score: 2, label: 'Kurang' },
  { score: 3, label: 'Cukup' },
  { score: 4, label: 'Baik' },
  { score: 5, label: 'Sangat Baik' },
];

const QUICK_AMOUNTS = [25000, 50000, 100000, 250000, 500000];

export const QuickInputSheet: React.FC<QuickInputSheetProps> = ({
  open,
  initialMode = 'activity',
  onClose,
}) => {
  const { state, addDailyLog, addTransaction, showToast } = useLifeOS();
  const [mode, setMode] = useState<'activity' | 'finance'>(initialMode);

  // Activity form (< 30 seconds)
  const [activityText, setActivityText] = useState('');
  const [divisionId, setDivisionId] = useState<DivisionId>('health');
  const [conditionScore, setConditionScore] = useState(4);
  const [activityNotes, setActivityNotes] = useState('');

  // Simple Finance form
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txAmount, setTxAmount] = useState('');
  const [txCategory, setTxCategory] = useState(
    state.financeState.customExpenseCategories[0] || 'Kebutuhan Pokok'
  );
  const [txDate, setTxDate] = useState(() => getTodayInPeriod(state.activePeriod));
  const [txNotes, setTxNotes] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setTxDate(getTodayInPeriod(state.activePeriod));
    }
  }, [open, initialMode, state.activePeriod]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const financeCategories =
    txType === 'income'
      ? state.financeState.customIncomeCategories
      : state.financeState.customExpenseCategories;

  const handleQuickTemplate = (tpl: (typeof QUICK_LOG_TEMPLATES)[number]) => {
    addDailyLog({
      date: getTodayInPeriod(state.activePeriod),
      time: new Date().toTimeString().slice(0, 5),
      divisionId: tpl.divisionId,
      category: tpl.category,
      title: tpl.title,
      numericValue: tpl.numericValue,
      unit: tpl.unit,
      mood: tpl.mood,
      satisfaction: tpl.satisfaction,
      notes: '',
    });
    onClose();
  };

  const handleActivitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityText.trim()) {
      showToast('error', 'Tuliskan dulu secara singkat apa yang Anda lakukan.');
      return;
    }
    const chosen = DIVISION_QUICK_CHOICES.find((c) => c.id === divisionId);
    addDailyLog({
      date: getTodayInPeriod(state.activePeriod),
      time: new Date().toTimeString().slice(0, 5),
      divisionId,
      category: chosen?.defaultCategory || 'Aktivitas',
      title: activityText.trim(),
      numericValue: null,
      mood: conditionScore,
      satisfaction: conditionScore,
      notes: activityNotes.trim(),
    });
    setActivityText('');
    setActivityNotes('');
    setConditionScore(4);
    onClose();
  };

  const handleFinanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(txAmount);
    if (!Number.isFinite(amountNum) || amountNum <= 0) {
      showToast('error', 'Masukkan nominal yang valid lebih dari Rp 0.');
      return;
    }
    const res = addTransaction({
      type: txType,
      category: txCategory || financeCategories[0] || 'Lainnya',
      amount: amountNum,
      date: txDate,
      notes: txNotes.trim(),
    });
    if (!res.ok) {
      showToast('error', res.error || 'Gagal mencatat transaksi.');
      return;
    }
    setTxAmount('');
    setTxNotes('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-input-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
      >
        {/* Mobile grab handle */}
        <div className="sm:hidden pt-3 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700" />
        </div>

        {/* Sheet Header */}
        <div className="px-5 pt-3 sm:pt-5 pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2
              id="quick-input-title"
              className="text-base sm:text-lg font-bold text-slate-900 dark:text-white"
            >
              Catat Cepat
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cukup isi hal pokok — selesai kurang dari 30 detik.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir catat cepat"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-5 pt-3">
          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('activity')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'activity'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Plus className="w-4 h-4" />
              Aktivitas
            </button>
            <button
              type="button"
              onClick={() => setMode('finance')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                mode === 'finance'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Wallet className="w-4 h-4" />
              Keuangan
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {mode === 'activity' ? (
            <div className="space-y-5">
              {/* 1-Tap Instant Templates */}
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                  <Zap className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  Atau langsung catat dalam 1 ketukan:
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {QUICK_LOG_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleQuickTemplate(tpl)}
                      className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 bg-slate-50 dark:bg-slate-950/60 text-left text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <form id="quick-activity-form" onSubmit={handleActivitySubmit} className="space-y-4">
                <div>
                  <label
                    htmlFor="quick-activity-input"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    1. Apa yang dilakukan?
                  </label>
                  <input
                    id="quick-activity-input"
                    type="text"
                    value={activityText}
                    onChange={(e) => setActivityText(e.target.value)}
                    placeholder="Contoh: Jalan pagi 30 menit, makan malam bersama keluarga"
                    className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:border-teal-500 focus:outline-none"
                  />
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                    2. Termasuk kategori apa?
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {DIVISION_QUICK_CHOICES.map((choice) => {
                      const active = divisionId === choice.id;
                      return (
                        <button
                          key={choice.id}
                          type="button"
                          onClick={() => setDivisionId(choice.id)}
                          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? 'border-teal-600 bg-teal-600 text-white'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:border-teal-500/50'
                          }`}
                        >
                          {choice.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                    3. Bagaimana hasil atau kondisi hari ini?
                  </p>
                  <div className="grid grid-cols-5 gap-1.5">
                    {CONDITION_LEVELS.map((lvl) => {
                      const active = conditionScore === lvl.score;
                      return (
                        <button
                          key={lvl.score}
                          type="button"
                          onClick={() => setConditionScore(lvl.score)}
                          className={`min-h-[48px] px-1.5 py-2 rounded-xl border flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                            active
                              ? 'border-teal-600 bg-teal-600/10 text-teal-700 dark:text-teal-300'
                              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          <span className="font-mono text-sm font-bold">{lvl.score}</span>
                          <span className="text-[10px] leading-tight text-center">{lvl.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="quick-activity-notes"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    4. Catatan tambahan <span className="text-xs font-normal text-slate-400">(opsional)</span>
                  </label>
                  <input
                    id="quick-activity-notes"
                    type="text"
                    value={activityNotes}
                    onChange={(e) => setActivityNotes(e.target.value)}
                    placeholder="Contoh: Badan terasa lebih segar setelah istirahat cukup"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </form>
            </div>
          ) : (
            <form id="quick-finance-form" onSubmit={handleFinanceSubmit} className="space-y-4">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                  1. Jenis transaksi
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'expense', label: 'Pengeluaran' },
                    { id: 'income', label: 'Pemasukan' },
                    { id: 'saving', label: 'Tabungan / Investasi' },
                    { id: 'debt_payment', label: 'Cicilan Utang' },
                  ].map((item) => {
                    const active = txType === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          const next = item.id as TransactionType;
                          setTxType(next);
                          const cats =
                            next === 'income'
                              ? state.financeState.customIncomeCategories
                              : state.financeState.customExpenseCategories;
                          setTxCategory(cats[0] || 'Lainnya');
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="quick-tx-amount"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  2. Nominal (Rp)
                </label>
                <input
                  id="quick-tx-amount"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="Contoh: 75000"
                  className="w-full min-h-[48px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-base font-mono tabular-nums text-slate-900 dark:text-white focus:border-teal-500 focus:outline-none"
                />
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {QUICK_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setTxAmount(String((Number(txAmount) || 0) + amt))}
                      className="min-h-[36px] px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer"
                    >
                      +{(amt / 1000).toLocaleString('id-ID')}rb
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                  3. Kategori siap pakai
                </p>
                <div className="flex flex-wrap gap-2">
                  {financeCategories.map((cat) => {
                    const active = txCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setTxCategory(cat)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-teal-600 bg-teal-600/10 text-teal-700 dark:text-teal-300'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="quick-tx-date"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    4. Tanggal
                  </label>
                  <input
                    id="quick-tx-date"
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label
                    htmlFor="quick-tx-notes"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                  >
                    5. Keterangan <span className="text-xs font-normal text-slate-400">(opsional)</span>
                  </label>
                  <input
                    id="quick-tx-notes"
                    type="text"
                    value={txNotes}
                    onChange={(e) => setTxNotes(e.target.value)}
                    placeholder="Contoh: Belanja mingguan"
                    className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </form>
          )}
        </div>

        {/* Fixed Bottom Action Bar */}
        <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-end gap-2.5 pb-safe">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            form={mode === 'activity' ? 'quick-activity-form' : 'quick-finance-form'}
            className="min-h-[46px] flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
          >
            <Check className="w-4 h-4" />
            {mode === 'activity' ? 'Simpan Aktivitas' : 'Simpan Transaksi'}
          </button>
        </div>
      </div>
    </div>
  );
};
