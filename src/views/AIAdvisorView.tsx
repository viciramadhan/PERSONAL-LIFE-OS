import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  FileText,
  Loader2,
  Lock,
  LogIn,
  MessageSquare,
  PlusCircle,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import { InfoTooltip, formatPeriodLabel } from '../components/UXHelpers';
import type { AIRecommendation, AIRecommendationItem, AdvisorMode } from '../types/lifeos';

type AdvisorTab = 'chat' | 'deep';

const READY_QUESTIONS: Array<{ question: string; hint: string }> = [
  {
    question: 'Bagaimana kondisi kehidupan saya bulan ini?',
    hint: 'Ringkasan menyeluruh dari semua aspek hidup Anda',
  },
  {
    question: 'Apa yang perlu saya prioritaskan?',
    hint: 'Fokus utama yang paling berdampak untuk minggu ini',
  },
  {
    question: 'Bagaimana kondisi keuangan saya?',
    hint: 'Cek arus kas, tabungan, dan dana darurat Anda',
  },
  {
    question: 'Apakah kehidupan saya sudah seimbang?',
    hint: 'Bandingkan perhatian di kesehatan, keluarga, dan karier',
  },
  {
    question: 'Apa yang perlu saya perbaiki minggu ini?',
    hint: 'Langkah kecil dan realistis agar kondisi membaik',
  },
  {
    question: 'Apakah target 10 tahun saya masih realistis?',
    hint: 'Selaraskan kebiasaan harian dengan arah jangka panjang',
  },
];

const ADVISOR_MODES: Array<{
  mode: AdvisorMode;
  title: string;
  desc: string;
}> = [
  {
    mode: 'monthly_review',
    title: 'Tinjauan Bulanan Lengkap',
    desc: 'Gambaran kondisi bulan ini, perkembangan baik, risiko, dan 3 prioritas berikutnya.',
  },
  {
    mode: 'life_balance',
    title: 'Cek Keseimbangan Hidup',
    desc: 'Lihat aspek yang terlalu penuh atau justru kurang mendapat perhatian.',
  },
  {
    mode: 'goal_progress',
    title: 'Evaluasi Target Utama',
    desc: 'Ulas target yang berjalan lancar dan yang tertunda secara jujur.',
  },
  {
    mode: 'financial_scenario',
    title: 'Simulasi Keuangan',
    desc: 'Lihat dampak perubahan pemasukan, pengeluaran, dan tabungan sesuai asumsi Anda.',
  },
  {
    mode: 'early_warning',
    title: 'Tinjauan Peringatan Dini',
    desc: 'Pahami pola peringatan yang muncul dan langkah pencegahan ringan.',
  },
  {
    mode: 'strategic_recommendations',
    title: 'Rekomendasi Langkah Prioritas',
    desc: 'Hubungkan kebiasaan bulanan dengan rencana hidup jangka panjang.',
  },
  {
    mode: 'ten_year_review',
    title: 'Tinjauan Visi 10 Tahun',
    desc: 'Pastikan langkah hari ini tetap selaras dengan nilai hidup Anda.',
  },
];

function renderFormattedReply(content: string) {
  const lines = content.split('\n');
  return (
    <div className="space-y-1.5">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;
        const isSectionHeading = /^[1-5]\.\s+/.test(line);
        if (isSectionHeading) {
          return (
            <p
              key={idx}
              className="pt-2 first:pt-0 text-xs font-bold text-teal-700 dark:text-teal-300"
            >
              {line}
            </p>
          );
        }
        return (
          <p key={idx} className="text-xs leading-relaxed text-slate-800 dark:text-slate-100">
            {line}
          </p>
        );
      })}
    </div>
  );
}

export const AIAdvisorView: React.FC = () => {
  const {
    state,
    authUser,
    handleGoogleSignIn,
    kpiEvaluation,
    runAdvisorAnalysis,
    sendAdvisorChat,
    adoptRecommendationToAction,
    showToast,
  } = useLifeOS();

  const [activeSubTab, setActiveSubTab] = useState<AdvisorTab>('chat');
  const [selectedMode, setSelectedMode] = useState<AdvisorMode>('monthly_review');
  const [analyzing, setAnalyzing] = useState(false);
  const [activeReport, setActiveReport] = useState<AIRecommendation | null>(
    state.aiRecommendations[0] || null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Financial scenario assumptions (user-controlled)
  const [incomeGrowthPct, setIncomeGrowthPct] = useState(8);
  const [expenseCutPct, setExpenseCutPct] = useState(5);
  const [expectedReturnPct, setExpectedReturnPct] = useState(7);
  const [horizonYears, setHorizonYears] = useState(5);

  // Chat state
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [adoptedKeys, setAdoptedKeys] = useState<Record<string, boolean>>({});
  const chatBottomRef = useRef<HTMLDivElement | null>(null);

  const periodLabel = useMemo(() => formatPeriodLabel(state.activePeriod), [state.activePeriod]);

  const handleSendChat = async (text?: string) => {
    const content = (text ?? chatInput).trim();
    if (!content || chatSending) return;
    if (content.length > 1500) {
      setErrorMsg('Pertanyaan maksimal 1.500 karakter agar tetap fokus.');
      return;
    }
    setChatInput('');
    setChatSending(true);
    setErrorMsg(null);
    const res = await sendAdvisorChat(content);
    setChatSending(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Maaf, AI Advisor LIFORA sedang tidak bisa dihubungi.');
      showToast('error', res.error || 'Gagal menghubungi AI Advisor.');
      return;
    }
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 80);
  };

  const handleRunAnalysis = async (modeToRun: AdvisorMode) => {
    setSelectedMode(modeToRun);
    setAnalyzing(true);
    setErrorMsg(null);
    const assumptions =
      modeToRun === 'financial_scenario'
        ? {
            kenaikanPemasukanTahunanPersen: incomeGrowthPct,
            efisiensiPengeluaranPersen: expenseCutPct,
            asumsiImbalHasilInvestasiTahunanPersen: expectedReturnPct,
            horizonProyeksiTahun: horizonYears,
            catatan: 'Simulasi berdasarkan asumsi pengguna, bukan jaminan hasil.',
          }
        : undefined;

    const res = await runAdvisorAnalysis(modeToRun, assumptions);
    setAnalyzing(false);
    if (!res.ok || !res.recommendation) {
      setErrorMsg(res.error || 'Gagal membuat analisis dari AI Advisor LIFORA.');
      showToast('error', res.error || 'Gagal membuat analisis.');
      return;
    }
    setActiveReport(res.recommendation);
    showToast('success', 'Analisis LIFORA selesai disusun berdasarkan data Anda.');
  };

  const handleAdopt = (item: AIRecommendationItem, key: string) => {
    const res = adoptRecommendationToAction(item);
    if (res.ok) {
      setAdoptedKeys((prev) => ({ ...prev, [key]: true }));
    } else {
      showToast('error', res.error || 'Gagal menambahkan ke Daftar Tindakan.');
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
            Asisten Pribadi LIFORA · {periodLabel}
          </p>
          <div className="flex items-center gap-2 mt-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              AI Advisor
            </h1>
            <InfoTooltip
              label="Tentang AI Advisor LIFORA"
              explanation="AI Advisor LIFORA membaca catatan kehidupan, keuangan, dan target Anda yang sudah tersimpan untuk memberi saran yang tenang dan realistis. AI tidak pernah mengarang data atau mengubah catatan tanpa izin Anda."
            />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-500 shrink-0" />
            Berdasarkan data Anda (Kelengkapan Data{' '}
            <span className="font-mono tabular-nums font-medium text-slate-700 dark:text-slate-200">
              {Math.round(kpiEvaluation.dataCoveragePercent)}%
            </span>
            ) · Dilindungi autentikasi akun Google & batas aman.
          </p>
        </div>

        {/* Clean 2-tab switch */}
        <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('chat')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'chat'
                ? 'bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Tanya AI Advisor
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('deep')}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeSubTab === 'deep'
                ? 'bg-teal-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Analisis & Simulasi
          </button>
        </div>
      </div>

      {/* Clear, calm authentication gate for protected AI endpoints */}
      {!authUser && (
        <section className="rounded-2xl border border-teal-500/30 bg-teal-50/70 dark:bg-teal-950/30 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-600/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Masuk dengan Google untuk mengaktifkan AI Advisor LIFORA
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Demi melindungi privasi data pribadi dan keamanan layanan AI, setiap permintaan ke AI Advisor diverifikasi dengan sesi akun Google Anda.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleGoogleSignIn()}
            className="min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            Masuk dengan Google
          </button>
        </section>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3.5 text-xs text-rose-700 dark:text-rose-300"
        >
          {errorMsg}
        </div>
      )}

      {/* TAB 1: NATURAL CONVERSATIONAL PERSONAL ASSISTANT */}
      {activeSubTab === 'chat' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Ready-to-use 6 Questions Panel */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 space-y-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Pertanyaan Siap Pakai
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Ketuk salah satu pertanyaan di bawah untuk langsung mendapat panduan 5 bagian.
                </p>
              </div>
              <div className="space-y-2">
                {READY_QUESTIONS.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={chatSending}
                    onClick={() => handleSendChat(item.question)}
                    className="w-full min-h-[48px] text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/60 hover:bg-teal-500/5 px-3.5 py-2.5 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <p className="text-xs font-semibold text-slate-900 dark:text-white leading-snug">
                      {item.question}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {item.hint}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Main Assistant Conversation */}
          <section className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-4 sm:p-5 flex flex-col min-h-[540px] max-h-[720px]">
            <div className="pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Percakapan dengan Asisten Kehidupan
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Jawaban disusun rapi: Kondisi saat ini · Temuan penting · Risiko · Rekomendasi · Prioritas berikutnya
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {state.chatHistory.length === 0 ? (
                <div className="py-10 px-4 text-center max-w-md mx-auto">
                  <div className="w-11 h-11 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center mx-auto mb-3">
                    <Sparkles className="w-5 h-5 text-teal-600 dark:text-teal-400" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Halo, {state.profile.displayName}
                  </h3>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Anda bisa memilih salah satu pertanyaan siap pakai di samping, atau tulis apa pun yang sedang Anda pikirkan soal kesehatan, keluarga, pekerjaan, dan keuangan Anda.
                  </p>
                </div>
              ) : (
                state.chatHistory.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[94%] sm:max-w-[88%] rounded-2xl px-4 py-3 ${
                        msg.role === 'user'
                          ? 'bg-teal-600 text-white text-xs leading-relaxed'
                          : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/80'
                      }`}
                    >
                      {msg.role === 'user' ? msg.content : renderFormattedReply(msg.content)}
                    </div>

                    {msg.structuredItems && msg.structuredItems.length > 0 && (
                      <div className="mt-2.5 space-y-2 w-full max-w-[94%] sm:max-w-[88%]">
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          Ingin menjadikan saran ini bagian dari Daftar Tindakan Anda?
                        </p>
                        {msg.structuredItems.map((si, idx) => {
                          const k = `${msg.id}-${idx}`;
                          const adopted = adoptedKeys[k];
                          return (
                            <div
                              key={k}
                              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/80 p-3.5 text-xs space-y-1.5"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {si.title}
                                </p>
                                <button
                                  type="button"
                                  disabled={adopted}
                                  onClick={() => handleAdopt(si, k)}
                                  className="min-h-[36px] inline-flex items-center justify-center gap-1.5 px-3 rounded-lg border border-teal-500/40 text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 disabled:opacity-60 text-xs font-medium shrink-0 cursor-pointer"
                                >
                                  {adopted ? (
                                    <>
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Sudah di Daftar Tindakan
                                    </>
                                  ) : (
                                    <>
                                      <PlusCircle className="w-3.5 h-3.5" /> Tambah ke Daftar Tindakan
                                    </>
                                  )}
                                </button>
                              </div>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                                <span className="font-medium text-slate-800 dark:text-slate-200">
                                  Langkah:
                                </span>{' '}
                                {si.suggestedAction}
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="font-medium">Dasar data:</span> {si.supportingData}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ))
              )}

              {chatSending && (
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-teal-500" />
                  Sedang membaca catatan Anda dan menyusun saran...
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendChat();
              }}
              className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2"
            >
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Tulis pertanyaan Anda, mis. 'Apa yang paling perlu saya jaga bulan ini?'"
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                disabled={chatSending || !chatInput.trim()}
                className="min-h-[44px] min-w-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                aria-label="Kirim pertanyaan"
              >
                <Send className="w-4 h-4" />
                <span className="hidden sm:inline">Kirim</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* TAB 2: DEEP STRUCTURED ANALYSIS & FINANCIAL SCENARIO SIMULATOR */}
      {activeSubTab === 'deep' && (
        <div className="space-y-5">
          {/* 7 Modes Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ADVISOR_MODES.map((m) => {
              const isSelected = selectedMode === m.mode;
              return (
                <button
                  key={m.mode}
                  type="button"
                  disabled={analyzing}
                  onClick={() => handleRunAnalysis(m.mode)}
                  className={`min-h-[88px] text-left rounded-2xl border p-4 transition-colors cursor-pointer disabled:opacity-60 ${
                    isSelected
                      ? 'border-teal-500 bg-teal-500/8 dark:bg-teal-500/10'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 hover:border-teal-500/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">
                      {m.title}
                    </span>
                    {analyzing && isSelected ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500 shrink-0" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-teal-500 shrink-0" />
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                    {m.desc}
                  </p>
                </button>
              );
            })}
          </section>

          {/* Financial Scenario Controls */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2">
                <Sliders className="w-4 h-4 text-teal-500" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Atur Asumsi Simulasi Keuangan
                </h2>
                <InfoTooltip
                  label="Asumsi Simulasi"
                  explanation="Geser angka di bawah untuk melihat perkiraan dampak terhadap tabungan Anda. Ini adalah simulasi berdasarkan pilihan Anda, bukan jaminan hasil."
                />
              </div>
              <button
                type="button"
                disabled={analyzing}
                onClick={() => handleRunAnalysis('financial_scenario')}
                className="min-h-[42px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                {analyzing && selectedMode === 'financial_scenario'
                  ? 'Menghitung simulasi...'
                  : 'Jalankan Simulasi Keuangan'}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <div className="flex justify-between text-slate-500 mb-1.5">
                  <span>Kenaikan Pemasukan/Thn</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {incomeGrowthPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={incomeGrowthPct}
                  onChange={(e) => setIncomeGrowthPct(Number(e.target.value))}
                  className="w-full accent-teal-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-slate-500 mb-1.5">
                  <span>Hemat Pengeluaran</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {expenseCutPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={30}
                  value={expenseCutPct}
                  onChange={(e) => setExpenseCutPct(Number(e.target.value))}
                  className="w-full accent-teal-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-slate-500 mb-1.5">
                  <span>Perkiraan Hasil Tabungan/Thn</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {expectedReturnPct}%
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={15}
                  value={expectedReturnPct}
                  onChange={(e) => setExpectedReturnPct(Number(e.target.value))}
                  className="w-full accent-teal-600"
                />
              </div>
              <div>
                <div className="flex justify-between text-slate-500 mb-1.5">
                  <span>Jangka Waktu</span>
                  <span className="font-mono tabular-nums font-medium text-slate-900 dark:text-white">
                    {horizonYears} tahun
                  </span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={horizonYears}
                  onChange={(e) => setHorizonYears(Number(e.target.value))}
                  className="w-full accent-teal-600"
                />
              </div>
            </div>
          </section>

          {/* 5-Section Structured Report Output */}
          <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-5">
            {analyzing ? (
              <div className="py-14 flex flex-col items-center justify-center text-center">
                <Loader2 className="w-8 h-8 animate-spin text-teal-500 mb-3" />
                <p className="text-sm font-medium text-slate-900 dark:text-white">
                  Menyusun laporan berdasarkan data Anda...
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Membaca skor kehidupan, keseimbangan, arus kas, dan target aktif.
                </p>
              </div>
            ) : !activeReport ? (
              <div className="py-12 flex flex-col items-center justify-center text-center px-4">
                <Compass className="w-9 h-9 text-teal-500/70 mb-3" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Pilih Salah Satu Analisis di Atas
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
                  Laporan akan disusun secara runtut dalam 5 bagian: Kondisi saat ini, Temuan penting, Risiko yang perlu diperhatikan, Rekomendasi tindakan, dan Prioritas berikutnya.
                </p>
                <button
                  type="button"
                  onClick={() => handleRunAnalysis('monthly_review')}
                  className="mt-4 min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
                >
                  Buat Tinjauan Bulanan Sekarang
                </button>
              </div>
            ) : (
              <>
                {/* 1. Kondisi saat ini */}
                <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                  <p className="text-xs text-slate-500">
                    Tingkat Keyakinan Data:{' '}
                    <strong className="text-teal-600 dark:text-teal-400">
                      {activeReport.confidenceLevel === 'high'
                        ? 'Tinggi'
                        : activeReport.confidenceLevel === 'medium'
                          ? 'Menengah'
                          : 'Rendah (Data Masih Terbatas)'}
                    </strong>{' '}
                    · {new Date(activeReport.createdAt).toLocaleString('id-ID')}
                  </p>
                  <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                    {activeReport.title}
                  </h2>
                  <p className="mt-3 text-xs font-semibold text-teal-700 dark:text-teal-300">
                    1. Kondisi saat ini
                  </p>
                  <p className="mt-1 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    {activeReport.summary}
                  </p>
                </div>

                {/* 2. Temuan penting & 3. Risiko yang perlu diperhatikan */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
                  <div className="space-y-2">
                    <h3 className="font-semibold text-teal-700 dark:text-teal-300">
                      2. Temuan penting
                    </h3>
                    {activeReport.facts.length > 0 ? (
                      <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4">
                        {activeReport.facts.map((f, i) => (
                          <li key={i}>{f}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-slate-500">Belum ada temuan tambahan dari data saat ini.</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-semibold text-amber-700 dark:text-amber-300">
                      3. Risiko yang perlu diperhatikan
                    </h3>
                    {activeReport.risks && activeReport.risks.length > 0 ? (
                      <ul className="space-y-1.5 text-slate-600 dark:text-slate-300 list-disc pl-4">
                        {activeReport.risks.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-slate-500">
                        Tidak ada risiko besar yang menonjol pada data saat ini.
                      </p>
                    )}

                    {activeReport.assumptions.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                        <p className="font-medium text-slate-700 dark:text-slate-200 mb-1">
                          Asumsi & Batasan Data:
                        </p>
                        <ul className="space-y-1 text-slate-500 dark:text-slate-400 list-disc pl-4">
                          {activeReport.assumptions.map((a, i) => (
                            <li key={i}>{a}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>

                {/* 4. Rekomendasi tindakan */}
                <div className="space-y-3">
                  <h3 className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                    4. Rekomendasi tindakan
                  </h3>
                  {activeReport.items.map((item, idx) => {
                    const adoptKey = `${activeReport.id}-${idx}`;
                    const adopted = adoptedKeys[adoptKey];
                    return (
                      <div
                        key={adoptKey}
                        className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
                            {idx + 1}. {item.title}
                          </h4>
                          <span className="font-mono text-[11px] text-teal-600 dark:text-teal-400 shrink-0">
                            Keyakinan:{' '}
                            {item.confidenceLevel === 'high'
                              ? 'Tinggi'
                              : item.confidenceLevel === 'low'
                                ? 'Rendah'
                                : 'Menengah'}
                          </span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300">
                          <strong className="text-slate-800 dark:text-slate-200">
                            Dasar data:
                          </strong>{' '}
                          {item.supportingData}
                        </p>
                        <p className="text-slate-600 dark:text-slate-300">
                          <strong className="text-slate-800 dark:text-slate-200">Mengapa penting:</strong>{' '}
                          {item.reasoning}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400">
                          <strong>Asumsi:</strong> {item.assumptions}
                        </p>
                        <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <p className="text-teal-700 dark:text-teal-300 font-medium">
                            Langkah disarankan: {item.suggestedAction}
                          </p>
                          <button
                            type="button"
                            disabled={adopted}
                            onClick={() => handleAdopt(item, adoptKey)}
                            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-teal-500/40 text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 disabled:opacity-60 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            {adopted ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" /> Masuk Daftar Tindakan
                              </>
                            ) : (
                              <>
                                <PlusCircle className="w-3.5 h-3.5" /> Tambah ke Daftar Tindakan
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* 5. Prioritas berikutnya */}
                {activeReport.items.length > 0 && (
                  <div className="rounded-xl border border-teal-500/30 bg-teal-500/8 dark:bg-teal-500/10 p-4 space-y-1.5">
                    <h3 className="text-xs font-semibold text-teal-700 dark:text-teal-300">
                      5. Prioritas berikutnya
                    </h3>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {activeReport.items[0].title}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Mulai dari langkah ini terlebih dahulu: {activeReport.items[0].suggestedAction}
                    </p>
                  </div>
                )}

                {activeReport.reflectionQuestions && activeReport.reflectionQuestions.length > 0 && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 p-4 text-xs space-y-1.5">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Pertanyaan Refleksi untuk Anda
                    </h3>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {activeReport.reflectionQuestions.map((q, i) => (
                        <li key={i}>{q}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
