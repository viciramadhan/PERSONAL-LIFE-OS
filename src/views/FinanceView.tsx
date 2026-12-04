import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLifeOS } from '../context/LifeOSContext';
import {
  computeFinancialSummary,
  formatIDR,
  type FinancialReportScope,
} from '../engines/financialEngine';
import {
  ConfirmDialog,
  EmptyStateCard,
  InfoTooltip,
  getTodayInPeriod,
} from '../components/UXHelpers';
import type { TransactionType } from '../types/lifeos';

interface FinanceViewProps {
  onOpenQuickFinance: () => void;
}

export const FinanceView: React.FC<FinanceViewProps> = ({ onOpenQuickFinance }) => {
  const {
    state,
    addTransaction,
    deleteTransaction,
    updateFinanceState,
    showToast,
  } = useLifeOS();

  const [section, setSection] = useState<'arus_kas' | 'neraca'>('arus_kas');
  const [finScope, setFinScope] = useState<FinancialReportScope>('monthly');

  // Quick inline transaction form
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txCategory, setTxCategory] = useState(
    state.financeState.customExpenseCategories[0] || 'Kebutuhan Pokok'
  );
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(() => getTodayInPeriod(state.activePeriod));
  const [txNotes, setTxNotes] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  // Search & Filter for transactions
  const [txSearch, setTxSearch] = useState('');
  const [txTypeFilter, setTxTypeFilter] = useState<'all' | TransactionType>('all');

  // Assets, Liabilities, Financial Goals quick add
  const [assetName, setAssetName] = useState('');
  const [assetValue, setAssetValue] = useState('');
  const [debtName, setDebtName] = useState('');
  const [debtBalance, setDebtBalance] = useState('');
  const [debtMonthly, setDebtMonthly] = useState('');
  const [fgName, setFgName] = useState('');
  const [fgTarget, setFgTarget] = useState('');
  const [fgCurrent, setFgCurrent] = useState('');

  // Autosave indicator for Emergency Fund
  const [savedHint, setSavedHint] = useState(false);

  // Confirm delete dialog
  const [pendingDelete, setPendingDelete] = useState<{
    kind: 'tx' | 'asset' | 'debt' | 'goal';
    id: string;
    label: string;
  } | null>(null);

  const financialSummary = useMemo(
    () =>
      computeFinancialSummary(
        state.transactions,
        state.financeState,
        state.activePeriod,
        finScope
      ),
    [state.transactions, state.financeState, state.activePeriod, finScope]
  );

  const availableCategories =
    txType === 'income'
      ? state.financeState.customIncomeCategories
      : state.financeState.customExpenseCategories;

  const filteredTransactions = useMemo(() => {
    let list = state.transactions;
    if (txTypeFilter !== 'all') {
      list = list.filter((t) => t.type === txTypeFilter);
    }
    if (txSearch.trim()) {
      const q = txSearch.trim().toLowerCase();
      list = list.filter(
        (t) =>
          t.category.toLowerCase().includes(q) ||
          t.notes.toLowerCase().includes(q) ||
          t.date.includes(q)
      );
    }
    return list;
  }, [state.transactions, txSearch, txTypeFilter]);

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const amountNum = Number(txAmount);
    const res = addTransaction({
      type: txType,
      category: txCategory || availableCategories[0] || 'Lainnya',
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
  };

  const handleAddCustomCategory = () => {
    const clean = newCategoryName.trim();
    if (!clean) return;
    updateFinanceState((prev) => {
      if (txType === 'income') {
        if (prev.customIncomeCategories.includes(clean)) return prev;
        return { ...prev, customIncomeCategories: [...prev.customIncomeCategories, clean] };
      }
      if (prev.customExpenseCategories.includes(clean)) return prev;
      return { ...prev, customExpenseCategories: [...prev.customExpenseCategories, clean] };
    });
    setTxCategory(clean);
    setNewCategoryName('');
    showToast('success', `Kategori "${clean}" berhasil ditambahkan.`);
  };

  const triggerAutosaveBadge = () => {
    setSavedHint(true);
    window.setTimeout(() => setSavedHint(false), 2000);
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    if (pendingDelete.kind === 'tx') {
      deleteTransaction(pendingDelete.id);
      showToast('info', 'Transaksi dihapus.');
    } else if (pendingDelete.kind === 'asset') {
      updateFinanceState((p) => ({
        ...p,
        assets: p.assets.filter((x) => x.id !== pendingDelete.id),
      }));
      showToast('info', 'Aset dihapus.');
    } else if (pendingDelete.kind === 'debt') {
      updateFinanceState((p) => ({
        ...p,
        liabilities: p.liabilities.filter((x) => x.id !== pendingDelete.id),
      }));
      showToast('info', 'Catatan utang dihapus.');
    } else if (pendingDelete.kind === 'goal') {
      updateFinanceState((p) => ({
        ...p,
        financialGoals: p.financialGoals.filter((x) => x.id !== pendingDelete.id),
      }));
      showToast('info', 'Target tabungan dihapus.');
    }
    setPendingDelete(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Keuangan · {financialSummary.periodLabel}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Keuangan Pribadi
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pantau pemasukan, pengeluaran, tabungan, aset, dan utang secara jernih dan tenang.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-slate-800/80 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => setSection('arus_kas')}
            className={`flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
              section === 'arus_kas'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Arus Kas & Transaksi
          </button>
          <button
            type="button"
            onClick={() => setSection('neraca')}
            className={`flex-1 sm:flex-none min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer ${
              section === 'neraca'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Aset, Utang & Tabungan
          </button>
        </div>
      </div>

      {/* Period Filter + 4 Key Summary Cards */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto">
          {[
            { id: 'monthly', label: 'Bulanan' },
            { id: 'quarterly', label: 'Kuartalan' },
            { id: 'annual', label: 'Tahunan' },
            { id: 'all', label: 'Semua' },
          ].map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => setFinScope(sc.id as FinancialReportScope)}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                finScope === sc.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-500'
              }`}
            >
              {sc.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenQuickFinance}
          className="min-h-[42px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-medium cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Catat Transaksi Cepat
        </button>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Total Pemasukan
          </p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
            {formatIDR(financialSummary.totalIncome, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Uang masuk periode ini</p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5">
          <p className="text-xs text-slate-500 flex items-center gap-1.5">
            <TrendingDown className="w-4 h-4 text-rose-500" />
            Total Pengeluaran
          </p>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatIDR(financialSummary.totalExpenses, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Cicilan utang: {formatIDR(financialSummary.totalDebtPayments, true)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <span>Sisa Kas Bersih</span>
            <InfoTooltip
              label="Sisa Kas & Rasio Tabungan"
              explanation="Selisih antara pemasukan dan seluruh pengeluaran pada periode ini. Rasio tabungan menunjukkan persen pemasukan yang berhasil disisihkan."
            />
          </div>
          <p
            className={`mt-2 text-xl font-bold font-mono tabular-nums ${
              financialSummary.netCashFlow >= 0
                ? 'text-teal-600 dark:text-teal-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {financialSummary.netCashFlow >= 0 ? '+' : ''}
            {formatIDR(financialSummary.netCashFlow, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Rasio tabungan:{' '}
            {financialSummary.savingsRatio !== null ? `${financialSummary.savingsRatio}%` : '—'}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-4 sm:p-5">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Wallet className="w-4 h-4 text-teal-500" />
            <span>Kekayaan Bersih</span>
            <InfoTooltip
              label="Kekayaan Bersih"
              explanation="Total seluruh aset yang Anda miliki dikurangi sisa utang saat ini."
            />
          </div>
          <p className="mt-2 text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {formatIDR(financialSummary.netWorth, true)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Aset {formatIDR(financialSummary.totalAssets, true)} · Utang{' '}
            {formatIDR(financialSummary.totalLiabilities, true)}
          </p>
        </div>
      </section>

      {/* SECTION 1: ARUS KAS & TRANSAKSI */}
      {section === 'arus_kas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Simple Input Form */}
          <form
            onSubmit={handleAddTransaction}
            className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4 h-fit"
          >
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Catat Pemasukan atau Pengeluaran
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Pilih jenis dan kategori siap pakai, lalu masukkan nominalnya.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'expense', label: 'Pengeluaran' },
                { id: 'income', label: 'Pemasukan' },
                { id: 'saving', label: 'Tabungan' },
                { id: 'debt_payment', label: 'Bayar Utang' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    const next = t.id as TransactionType;
                    setTxType(next);
                    const cats =
                      next === 'income'
                        ? state.financeState.customIncomeCategories
                        : state.financeState.customExpenseCategories;
                    setTxCategory(cats[0] || 'Lainnya');
                  }}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                    txType === t.id
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Nominal (Rp)
              </label>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={txAmount}
                onChange={(e) => setTxAmount(e.target.value)}
                placeholder="Contoh: 250000"
                className="w-full min-h-[46px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-base font-mono tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2">
                Pilih Kategori
              </p>
              <div className="flex flex-wrap gap-1.5">
                {availableCategories.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setTxCategory(c)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium cursor-pointer ${
                      txCategory === c
                        ? 'border-teal-600 bg-teal-600/10 text-teal-700 dark:text-teal-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-slate-500 mb-1">Tanggal</label>
                <input
                  type="date"
                  value={txDate}
                  onChange={(e) => setTxDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Keterangan (Opsional)</label>
                <input
                  type="text"
                  value={txNotes}
                  onChange={(e) => setTxNotes(e.target.value)}
                  placeholder="Contoh: Belanja kebutuhan rumah"
                  className="w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold cursor-pointer"
            >
              Simpan Transaksi
            </button>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="Tambah kategori baru..."
                className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={handleAddCustomCategory}
                className="min-h-[42px] px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                + Kategori
              </button>
            </div>
          </form>

          {/* Right Column: Explained Chart + Searchable Transactions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Pengeluaran Terbesar per Kategori
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 mb-3">
                Membantu melihat pos pengeluaran mana yang paling banyak menyerap anggaran Anda.
              </p>
              {financialSummary.expenseByCategory.length === 0 ? (
                <EmptyStateCard
                  title="Belum ada pengeluaran tercatat"
                  description="Begitu Anda mencatat pengeluaran pada periode ini, grafik kategori terbesar akan tampil otomatis di sini."
                />
              ) : (
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={financialSummary.expenseByCategory.slice(0, 6)}
                      layout="vertical"
                      margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.2} />
                      <XAxis
                        type="number"
                        tickFormatter={(v) => formatIDR(Number(v), true)}
                        tick={{ fill: '#94A3B8', fontSize: 10 }}
                      />
                      <YAxis
                        type="category"
                        dataKey="category"
                        width={108}
                        tick={{ fill: '#94A3B8', fontSize: 11 }}
                      />
                      <Tooltip
                        formatter={(val) => formatIDR(Number(val))}
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderColor: '#1E293B',
                          borderRadius: '0.75rem',
                          fontSize: '12px',
                          color: '#F8FAFC',
                        }}
                      />
                      <Bar dataKey="amount" name="Jumlah" fill="#0D9488" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Riwayat Transaksi ({filteredTransactions.length})
                </h3>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1 sm:w-48">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="search"
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                      placeholder="Cari transaksi..."
                      className="w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <select
                    aria-label="Filter jenis transaksi"
                    value={txTypeFilter}
                    onChange={(e) => setTxTypeFilter(e.target.value as 'all' | TransactionType)}
                    className="min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-white"
                  >
                    <option value="all">Semua</option>
                    <option value="income">Pemasukan</option>
                    <option value="expense">Pengeluaran</option>
                    <option value="saving">Tabungan</option>
                    <option value="debt_payment">Utang</option>
                  </select>
                </div>
              </div>

              {filteredTransactions.length === 0 ? (
                <EmptyStateCard
                  title="Tidak ada transaksi ditemukan"
                  description="Catat pemasukan atau pengeluaran pertama Anda menggunakan formulir di samping."
                />
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-80 overflow-y-auto">
                  {filteredTransactions.slice(0, 30).map((tx) => (
                    <div
                      key={tx.id}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                          {tx.category}
                          {tx.notes ? ` — ${tx.notes}` : ''}
                        </p>
                        <p className="text-xs text-slate-500">
                          {tx.date} ·{' '}
                          {tx.type === 'income'
                            ? 'Pemasukan'
                            : tx.type === 'expense'
                              ? 'Pengeluaran'
                              : tx.type === 'saving'
                                ? 'Tabungan'
                                : 'Cicilan Utang'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm font-mono font-semibold tabular-nums ${
                            tx.type === 'income'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.type === 'saving'
                                ? 'text-teal-600 dark:text-teal-400'
                                : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {tx.type === 'income' ? '+' : '-'}
                          {formatIDR(tx.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setPendingDelete({
                              kind: 'tx',
                              id: tx.id,
                              label: `${tx.category} (${formatIDR(tx.amount)})`,
                            })
                          }
                          aria-label={`Hapus transaksi ${tx.category}`}
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: ASET, UTANG, DANA DARURAT & TARGET TABUNGAN */}
      {section === 'neraca' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Dana Darurat & Aset */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Dana Darurat & Aset
                  </h2>
                  <InfoTooltip
                    label="Dana Darurat"
                    explanation="Simpanan khusus untuk keadaan tak terduga (misalnya 6–12 kali pengeluaran bulanan). Perubahan angka tersimpan otomatis."
                  />
                </div>
                <span className="text-xs font-mono font-semibold text-teal-600 dark:text-teal-400">
                  {financialSummary.emergencyFundProgressPercent}%
                </span>
              </div>
              <div className="mt-2 h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-teal-600 rounded-full transition-all"
                  style={{ width: `${financialSummary.emergencyFundProgressPercent}%` }}
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Tersedia (Rp)</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={state.financeState.emergencyFundCurrent}
                    onChange={(e) => {
                      updateFinanceState((p) => ({
                        ...p,
                        emergencyFundCurrent: Math.max(0, Number(e.target.value) || 0),
                      }));
                      triggerAutosaveBadge();
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">Target (Rp)</label>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={state.financeState.emergencyFundTarget}
                    onChange={(e) => {
                      updateFinanceState((p) => ({
                        ...p,
                        emergencyFundTarget: Math.max(0, Number(e.target.value) || 0),
                      }));
                      triggerAutosaveBadge();
                    }}
                    className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                  />
                </div>
              </div>
              {savedHint && (
                <p className="mt-1.5 text-[11px] text-teal-600 dark:text-teal-400">
                  Tersimpan otomatis
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Daftar Aset ({formatIDR(financialSummary.totalAssets, true)})
              </p>
              {state.financeState.assets.length === 0 ? (
                <p className="text-xs text-slate-500">Belum ada aset yang dicatat.</p>
              ) : (
                state.financeState.assets.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-700 dark:text-slate-300 truncate">{a.name}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-white">
                        {formatIDR(a.value, true)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({ kind: 'asset', id: a.id, label: a.name })
                        }
                        aria-label={`Hapus aset ${a.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                <input
                  type="text"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  placeholder="Contoh: Tabungan / Emas"
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
                />
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    inputMode="numeric"
                    value={assetValue}
                    onChange={(e) => setAssetValue(e.target.value)}
                    placeholder="Nilai Rp"
                    className="flex-1 sm:w-28 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!assetName.trim() || Number(assetValue) <= 0) {
                        showToast('error', 'Isi nama aset dan nilainya lebih dari Rp 0.');
                        return;
                      }
                      updateFinanceState((p) => ({
                        ...p,
                        assets: [
                          ...p.assets,
                          {
                            id: `ast-${Date.now()}`,
                            name: assetName.trim(),
                            category: 'Aset',
                            value: Number(assetValue),
                          },
                        ],
                      }));
                      setAssetName('');
                      setAssetValue('');
                      showToast('success', 'Aset ditambahkan.');
                    }}
                    aria-label="Tambah aset"
                    className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-teal-600 text-white cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Utang & Cicilan */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Daftar Utang & Cicilan
              </h2>
              <span className="text-xs font-mono font-semibold text-rose-500">
                {formatIDR(financialSummary.totalLiabilities, true)}
              </span>
            </div>

            {state.financeState.liabilities.length === 0 ? (
              <p className="text-xs text-emerald-600 dark:text-emerald-400 py-2">
                Tidak ada utang tercatat saat ini.
              </p>
            ) : (
              <div className="space-y-2.5">
                {state.financeState.liabilities.map((l) => (
                  <div
                    key={l.id}
                    className="flex items-start justify-between gap-2 text-xs pb-2.5 border-b border-slate-100 dark:border-slate-800/70 last:border-0"
                  >
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white">{l.name}</p>
                      <p className="text-[11px] text-slate-500">
                        Cicilan {formatIDR(l.monthlyPayment, true)}/bln
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono font-medium tabular-nums text-slate-900 dark:text-white">
                        {formatIDR(l.balance, true)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({ kind: 'debt', id: l.id, label: l.name })
                        }
                        aria-label={`Hapus utang ${l.name}`}
                        className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={debtName}
                onChange={(e) => setDebtName(e.target.value)}
                placeholder="Nama utang (contoh: KPR Rumah)"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  value={debtBalance}
                  onChange={(e) => setDebtBalance(e.target.value)}
                  placeholder="Sisa Rp"
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={debtMonthly}
                  onChange={(e) => setDebtMonthly(e.target.value)}
                  placeholder="Cicilan/bln"
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!debtName.trim() || Number(debtBalance) <= 0) {
                      showToast('error', 'Isi nama utang dan sisa nominalnya.');
                      return;
                    }
                    updateFinanceState((p) => ({
                      ...p,
                      liabilities: [
                        ...p.liabilities,
                        {
                          id: `lia-${Date.now()}`,
                          name: debtName.trim(),
                          category: 'Utang',
                          balance: Number(debtBalance),
                          monthlyPayment: Number(debtMonthly) || 0,
                          interestRate: 0,
                        },
                      ],
                    }));
                    setDebtName('');
                    setDebtBalance('');
                    setDebtMonthly('');
                    showToast('success', 'Catatan utang ditambahkan.');
                  }}
                  aria-label="Tambah utang"
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-teal-600 text-white cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Target Tabungan & Keuangan */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/75 p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Target Tabungan
              </h2>
              <span className="text-xs font-mono font-semibold text-teal-600 dark:text-teal-400">
                {financialSummary.financialGoalProgressPercent}%
              </span>
            </div>

            {state.financeState.financialGoals.length === 0 ? (
              <p className="text-xs text-slate-500 py-2">
                Belum ada target tabungan khusus. Tambahkan target seperti dana pendidikan atau liburan keluarga.
              </p>
            ) : (
              <div className="space-y-3">
                {state.financeState.financialGoals.map((fg) => {
                  const pct =
                    fg.targetAmount > 0
                      ? Math.min(100, Math.round((fg.currentAmount / fg.targetAmount) * 100))
                      : 0;
                  return (
                    <div key={fg.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-slate-900 dark:text-white truncate">
                          {fg.name}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-mono text-teal-600 dark:text-teal-400">{pct}%</span>
                          <button
                            type="button"
                            onClick={() =>
                              setPendingDelete({ kind: 'goal', id: fg.id, label: fg.name })
                            }
                            aria-label={`Hapus target ${fg.name}`}
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                        <div className="h-full bg-teal-600 rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="text-[11px] font-mono text-slate-500">
                        {formatIDR(fg.currentAmount, true)} / {formatIDR(fg.targetAmount, true)}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <input
                type="text"
                value={fgName}
                onChange={(e) => setFgName(e.target.value)}
                placeholder="Nama target (contoh: Dana Pendidikan)"
                className="w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-white"
              />
              <div className="flex gap-2">
                <input
                  type="number"
                  inputMode="numeric"
                  value={fgCurrent}
                  onChange={(e) => setFgCurrent(e.target.value)}
                  placeholder="Terkumpul"
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={fgTarget}
                  onChange={(e) => setFgTarget(e.target.value)}
                  placeholder="Target Rp"
                  className="flex-1 min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!fgName.trim() || Number(fgTarget) <= 0) {
                      showToast('error', 'Isi nama target dan nominal targetnya.');
                      return;
                    }
                    updateFinanceState((p) => ({
                      ...p,
                      financialGoals: [
                        ...p.financialGoals,
                        {
                          id: `fg-${Date.now()}`,
                          name: fgName.trim(),
                          currentAmount: Number(fgCurrent) || 0,
                          targetAmount: Number(fgTarget),
                          targetDate: '2028-12-31',
                        },
                      ],
                    }));
                    setFgName('');
                    setFgCurrent('');
                    setFgTarget('');
                    showToast('success', 'Target tabungan ditambahkan.');
                  }}
                  aria-label="Tambah target tabungan"
                  className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl bg-teal-600 text-white cursor-pointer shrink-0"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Konfirmasi penghapusan"
        description={`Yakin ingin menghapus "${pendingDelete?.label || ''}"? Data yang dihapus tidak dapat dikembalikan.`}
        confirmLabel="Ya, Hapus"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
};
