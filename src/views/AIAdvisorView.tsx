import React, { useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Loader2,
  PlusCircle,
  Send,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { useLifeOS } from '../context/LifeOSContext';
import type { AIRecommendation, AIRecommendationItem, AdvisorMode } from '../types/lifeos';

const ADVISOR_MODES: Array<{
  mode: AdvisorMode;
  title: string;
  desc: string;
}> = [
  {
    mode: 'monthly_review',
    title: 'Monthly Life Review',
    desc: 'Laporan terstruktur bulanan: kondisi menyeluruh, kemajuan, ketidakseimbangan, risiko, dan 3 prioritas.',
  },
  {
    mode: 'life_balance',
    title: 'Life Balance Analysis',
    desc: 'Evaluasi Priority Gap, distribusi waktu jam/minggu, dan keseimbangan lintas 7 divisi.',
  },
  {
    mode: 'goal_progress',
    title: 'Goal Progress Analysis',
    desc: 'Audit progres tujuan tahunan/kuartalan, tujuan tertunda, dan pembedaan faktor eksternal vs kendali pribadi.',
  },
  {
    mode: 'financial_scenario',
    title: 'Financial Scenario Analysis',
    desc: 'Pemodelan skenario tabungan, arus kas, dan trade-off berdasarkan asumsi yang Anda tentukan.',
  },
  {
    mode: 'early_warning',
    title: 'Life Early Warning',
    desc: 'Tinjauan strategis atas peringatan dini aktif dan langkah pencegahan realistis.',
  },
  {
    mode: 'strategic_recommendations',
    title: 'Strategic Recommendations',
    desc: 'Rekomendasi konkret yang menjembatani aksi bulanan dengan arah hidup jangka panjang.',
  },
  {
    mode: 'ten_year_review',
    title: '10-Year Goal Review',
    desc: 'Evaluasi keselarasan langkah saat ini terhadap visi 1, 3, 5, dan 10 tahun beserta nilai inti Anda.',
  },
];

const QUICK_PROMPTS = [
  'Berdasarkan data bulan ini, 3 penyesuaian paling realistis apa yang sebaiknya saya fokuskan?',
  'Mengapa keseimbangan keluarga dan kesehatan saya tertekan meski karier meningkat?',
  'Bantu saya merefleksikan tujuan yang tertunda tanpa menghakimi.',
  'Analisis arus kas dan rasio tabungan saya — trade-off apa yang perlu saya pertimbangkan?',
];

export const AIAdvisorView: React.FC = () => {
  const {
    state,
    runAdvisorAnalysis,
    sendAdvisorChat,
    adoptRecommendationToAction,
    showToast,
  } = useLifeOS();

  const [selectedMode, setSelectedMode] = useState<AdvisorMode>('monthly_review');
  const [analyzing, setAnalyzing] = useState(false);
  const [activeReport, setActiveReport] = useState<AIRecommendation | null>(
    state.aiRecommendations[0] || null
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // User-defined financial scenario assumptions
  const [incomeGrowthPct, setIncomeGrowthPct] = useState(8);
  const [expenseCutPct, setExpenseCutPct] = useState(5);
  const [expectedReturnPct, setExpectedReturnPct] = useState(7);
  const [horizonYears, setHorizonYears] = useState(5);

  // Interactive chat state
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [adoptedKeys, setAdoptedKeys] = useState<Record<string, boolean>>({});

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
            catatan: 'Simulasi asumsi pengguna, bukan jaminan finansial.',
          }
        : undefined;

    const res = await runAdvisorAnalysis(modeToRun, assumptions);
    setAnalyzing(false);
    if (!res.ok || !res.recommendation) {
      setErrorMsg(res.error || 'Gagal menjalankan analisis Gemini AI.');
      showToast('error', res.error || 'Gagal menghubungi AI Advisor.');
      return;
    }
    setActiveReport(res.recommendation);
    showToast('success', 'Laporan analisis berbasis bukti selesai dibuat.');
  };

  const handleSendChat = async (text?: string) => {
    const content = (text ?? chatInput).trim();
    if (!content || chatSending) return;
    setChatInput('');
    setChatSending(true);
    setErrorMsg(null);
    const res = await sendAdvisorChat(content);
    setChatSending(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Gagal menghubungi AI Advisor.');
      showToast('error', res.error || 'Gagal menghubungi AI Advisor.');
    }
  };

  const handleAdopt = (item: AIRecommendationItem, key: string) => {
    const res = adoptRecommendationToAction(item);
    if (res.ok) {
      setAdoptedKeys((prev) => ({ ...prev, [key]: true }));
    } else {
      showToast('error', res.error || 'Gagal menambahkan ke Action Planner.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-teal-600 dark:text-teal-400">
          AI Strategic Life Advisor · Berbasis Bukti Data Aktual Anda
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Penasihat Kehidupan Strategis
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-teal-500 shrink-0" />
          Memisahkan Fakta, Asumsi, & Rekomendasi · Tidak pernah mengarang data atau mengubah catatan Anda tanpa persetujuan.
        </p>
      </div>

      {/* 7 Structured Analysis Modes */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {ADVISOR_MODES.map((m) => {
          const isSelected = selectedMode === m.mode;
          return (
            <button
              key={m.mode}
              type="button"
              disabled={analyzing}
              onClick={() => handleRunAnalysis(m.mode)}
              className={`text-left rounded-2xl border p-4 transition-colors cursor-pointer disabled:opacity-60 ${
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

      {/* Financial Scenario User-Defined Assumptions Panel */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-teal-500" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
              Parameter Asumsi Financial Scenario (Kendali Pengguna)
            </h2>
          </div>
          <button
            type="button"
            disabled={analyzing}
            onClick={() => handleRunAnalysis('financial_scenario')}
            className="px-3.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            {analyzing && selectedMode === 'financial_scenario'
              ? 'Memodelkan...'
              : 'Jalankan Simulasi Finansial'}
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          <div>
            <div className="flex justify-between text-slate-500 mb-1">
              <span>Pertumbuhan Pendapatan/Thn</span>
              <span className="font-mono text-slate-900 dark:text-white">{incomeGrowthPct}%</span>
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
            <div className="flex justify-between text-slate-500 mb-1">
              <span>Efisiensi Pengeluaran</span>
              <span className="font-mono text-slate-900 dark:text-white">{expenseCutPct}%</span>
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
            <div className="flex justify-between text-slate-500 mb-1">
              <span>Asumsi Imbal Hasil/Thn</span>
              <span className="font-mono text-slate-900 dark:text-white">{expectedReturnPct}%</span>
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
            <div className="flex justify-between text-slate-500 mb-1">
              <span>Horizon Proyeksi</span>
              <span className="font-mono text-slate-900 dark:text-white">{horizonYears} tahun</span>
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

      {errorMsg && (
        <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-700 dark:text-rose-300">
          {errorMsg}
        </div>
      )}

      {/* Main Split: Structured Evidence-Based Report + Conversational Advisor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Structured Analysis Output */}
        <section className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-5">
          {analyzing ? (
            <div className="py-16 flex flex-col items-center justify-center text-center">
              <Loader2 className="w-8 h-8 animate-spin text-teal-500 mb-3" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Menganalisis data kehidupan aktual Anda...
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Membaca KPI terukur, Life Balance, arus kas, tujuan, dan tren historis.
              </p>
            </div>
          ) : !activeReport ? (
            <div className="py-16 flex flex-col items-center justify-center text-center px-4">
              <Compass className="w-9 h-9 text-teal-500/70 mb-3" />
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Pilih Mode Analisis di Atas
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md leading-relaxed">
                AI Strategic Life Advisor akan menyusun laporan berbasis fakta data Anda lengkap dengan data pendukung, alasan, asumsi, tingkat keyakinan, dan opsi tindakan.
              </p>
              <button
                type="button"
                onClick={() => handleRunAnalysis('monthly_review')}
                className="mt-4 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-medium cursor-pointer"
              >
                Mulai Monthly Life Review
              </button>
            </div>
          ) : (
            <>
              <div className="border-b border-slate-100 dark:border-slate-800 pb-4">
                <p className="text-xs text-slate-500">
                  Tingkat Keyakinan:{' '}
                  <strong className="text-teal-600 dark:text-teal-400">
                    {activeReport.confidenceLevel === 'high'
                      ? 'Tinggi'
                      : activeReport.confidenceLevel === 'medium'
                        ? 'Menengah'
                        : 'Rendah (Data Terbatas)'}
                  </strong>{' '}
                  · {new Date(activeReport.createdAt).toLocaleString('id-ID')}
                </p>
                <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                  {activeReport.title}
                </h2>
                <p className="mt-2 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeReport.summary}
                </p>
              </div>

              {/* Facts vs Assumptions separation */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                {activeReport.facts.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Fakta dari Data Tercatat
                    </h3>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {activeReport.facts.map((f, i) => (
                        <li key={i}>{f}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {activeReport.assumptions.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      Asumsi & Keterbatasan Data
                    </h3>
                    <ul className="space-y-1 text-slate-600 dark:text-slate-300 list-disc pl-4">
                      {activeReport.assumptions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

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

              {/* Evidence-based recommendations */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Rekomendasi Strategis Terprioritas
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
                          0{idx + 1}. {item.title}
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
                        <strong className="text-slate-800 dark:text-slate-200">Data Pendukung:</strong>{' '}
                        {item.supportingData}
                      </p>
                      <p className="text-slate-600 dark:text-slate-300">
                        <strong className="text-slate-800 dark:text-slate-200">Alasan:</strong>{' '}
                        {item.reasoning}
                      </p>
                      <p className="text-slate-500 dark:text-slate-400">
                        <strong>Asumsi:</strong> {item.assumptions}
                      </p>
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <p className="text-teal-700 dark:text-teal-300 font-medium">
                          Aksi Disarankan: {item.suggestedAction}
                        </p>
                        <button
                          type="button"
                          disabled={adopted}
                          onClick={() => handleAdopt(item, adoptKey)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-500/40 text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 disabled:opacity-60 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          {adopted ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> Masuk Action Planner
                            </>
                          ) : (
                            <>
                              <PlusCircle className="w-3.5 h-3.5" /> Adopsi ke Action Planner
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>

        {/* Interactive Conversational Advisor */}
        <section className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 flex flex-col h-[640px]">
          <div className="pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Diskusi Strategis dengan Advisor
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Tanyakan evaluasi progres, skenario keputusan, atau refleksi bulanan Anda.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3.5">
            {state.chatHistory.length === 0 ? (
              <div className="space-y-2.5">
                <p className="text-xs text-slate-500">Contoh pertanyaan berbasis data Anda:</p>
                {QUICK_PROMPTS.map((q, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleSendChat(q)}
                    className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 p-3 text-xs text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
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
                    className={`max-w-[92%] rounded-2xl px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-100'
                    }`}
                  >
                    {msg.content}
                  </div>
                  {msg.structuredItems && msg.structuredItems.length > 0 && (
                    <div className="mt-2 space-y-2 w-full">
                      {msg.structuredItems.map((si, idx) => {
                        const k = `${msg.id}-${idx}`;
                        return (
                          <div
                            key={k}
                            className="rounded-xl border border-slate-200 dark:border-slate-700 p-3 text-[11px] space-y-1"
                          >
                            <p className="font-semibold text-slate-900 dark:text-white">
                              {si.title}
                            </p>
                            <p className="text-slate-500">Bukti: {si.supportingData}</p>
                            <button
                              type="button"
                              disabled={adoptedKeys[k]}
                              onClick={() => handleAdopt(si, k)}
                              className="mt-1 inline-flex items-center gap-1 text-teal-600 dark:text-teal-400 font-medium hover:underline cursor-pointer"
                            >
                              <PlusCircle className="w-3 h-3" />
                              {adoptedKeys[k] ? 'Ditambahkan ke Action Planner' : 'Simpan sebagai Aksi'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ))
            )}
            {chatSending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-teal-500" />
                Menyusun analisis berbasis data...
              </div>
            )}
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
              placeholder="Tulis pertanyaan strategis Anda..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white"
            />
            <button
              type="submit"
              disabled={chatSending || !chatInput.trim()}
              className="p-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-40 text-white cursor-pointer"
              aria-label="Kirim pesan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>
    </div>
  );
};
