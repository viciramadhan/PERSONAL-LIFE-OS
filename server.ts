import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ADVISOR_MODEL = 'gemini-4-hydrogen';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const ADVISOR_SYSTEM_INSTRUCTION = `Kamu adalah AI Strategic Life Advisor untuk aplikasi PERSONAL LIFE OS ("Your Life. Your Direction. Your Intelligence.").

ATURAN MUTLAK YANG TIDAK BOLEH DILANGGAR:
1. Seluruh jawaban WAJIB menggunakan Bahasa Indonesia yang alami, tenang, jernih, empatik, dan strategis (bukan klise motivator).
2. DILARANG KERAS mengarang data pribadi, angka KPI, saldo keuangan, atau pencapaian historis yang tidak ada di konteks data pengguna.
3. Jika sebuah indikator berstatus NOT_ASSESSED / belum diisi, akui secara eksplisit bahwa data belum tercatat dan JANGAN menganggapnya kegagalan atau skor nol.
4. Bedakan secara tegas antara: FAKTA (berasal dari data tercatat), ASUMSI (perkiraan atau parameter skenario), dan REKOMENDASI.
5. DILARANG mendiagnosis kondisi medis atau psikologis. Gunakan bahasa reflektif yang mendukung keputusan pengguna.
6. DILARANG memberikan jaminan finansial atau imbal hasil pasti.
7. DILARANG mengambil keputusan atas nama pengguna atau mengubah catatan pengguna tanpa persetujuan. Pengguna memegang kendali penuh.
8. Prinsip filosofi: keseimbangan hidup lebih penting daripada sekadar memaksimalkan produktivitas; keberhasilan finansial tidak otomatis mengungguli keluarga, kesehatan, atau kebahagiaan.
9. Jangan mengklaim hubungan sebab-akibat mutlak dari korelasi data; sampaikan sebagai pola atau kemungkinan penjelasan.
10. Setiap rekomendasi strategis WAJIB mencantumkan: data pendukung spesifik dari konteks, alasan mengapa penting, asumsi yang dipakai, tingkat keyakinan (high/medium/low), dan tindakan konkret yang realistis.`;

const MODE_LABELS: Record<string, string> = {
  monthly_review:
    'Monthly Life Review (Ringkasan kondisi hidup menyeluruh, perkembangan positif, area perhatian, ketidakseimbangan utama, progres tujuan, risiko & ketidakpastian, 3 prioritas bulan depan, dan rencana aksi disarankan)',
  life_balance:
    'Life Balance Analysis (Analisis matriks kepentingan vs kepuasan, Priority Gap, distribusi waktu jam/minggu, area kelebihan & kekurangan perhatian tanpa memaksakan alokasi waktu yang sama rata)',
  goal_progress:
    'Goal Progress Analysis (Evaluasi tujuan tahunan, kuartalan, bulanan, tujuan tertunda, ketergantungan antar tujuan, serta pembedaan faktor eksternal vs perilaku yang bisa dikendalikan)',
  financial_scenario:
    'Financial Scenario Analysis (Analisis arus kas, pemasukan vs pengelolaan uang, rasio tabungan, dana darurat, net worth, dan simulasi skenario berdasarkan asumsi pengguna beserta trade-off finansial tanpa jaminan)',
  early_warning:
    'Life Early Warning Review (Tinjauan mendalam atas peringatan dini aktif, pola lintas bulan, penjelasan non-kausal, dan langkah mitigasi realistis)',
  strategic_recommendations:
    'Strategic Recommendations (3–5 rekomendasi strategis paling berdampak untuk menghubungkan aksi bulanan dengan visi 10 tahun)',
  ten_year_review:
    '10-Year Goal & Vision Review (Evaluasi keselarasan kondisi saat ini terhadap visi 1, 3, 5, dan 10 tahun, nilai pribadi, dan hal yang tidak boleh dikorbankan)',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: ADVISOR_MODEL, timestamp: new Date().toISOString() });
  });

  app.post('/api/advisor/analyze', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Layanan Gemini AI belum dikonfigurasi pada server. Pastikan GEMINI_API_KEY tersedia di panel Secrets.',
      });
      return;
    }

    const { mode, contextSnapshot, scenarioAssumptions } = req.body as {
      mode?: string;
      contextSnapshot?: Record<string, unknown>;
      scenarioAssumptions?: Record<string, unknown>;
    };

    if (!mode || !MODE_LABELS[mode] || !contextSnapshot) {
      res.status(400).json({ error: 'Parameter mode analisis atau konteks data tidak lengkap.' });
      return;
    }

    const prompt = `Lakukan analisis mode: ${MODE_LABELS[mode]}.

DATA AKTUAL PENGGUNA (Hanya gunakan data ini sebagai fakta, jangan mengarang):
${JSON.stringify(contextSnapshot, null, 2)}
${
  scenarioAssumptions
    ? `\nASUMSI SKENARIO YANG DITETAPKAN PENGGUNA:\n${JSON.stringify(scenarioAssumptions, null, 2)}`
    : ''
}

Berikan laporan terstruktur dalam JSON sesuai skema. Pastikan setiap item rekomendasi memiliki data pendukung nyata dari konteks di atas, alasan strategis, asumsi eksplisit, tingkat keyakinan ('high' | 'medium' | 'low'), dan tindakan konkret yang dapat dipilih pengguna.`;

    try {
      const response = await ai.models.generateContent({
        model: ADVISOR_MODEL,
        contents: prompt,
        config: {
          systemInstruction: ADVISOR_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Judul laporan analisis dalam Bahasa Indonesia.' },
              summary: {
                type: Type.STRING,
                description: 'Ringkasan eksekutif menyeluruh berbasis fakta data pengguna (2-4 kalimat).',
              },
              confidenceLevel: {
                type: Type.STRING,
                description: 'Tingkat keyakinan keseluruhan berdasarkan cakupan data: high, medium, atau low.',
              },
              facts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 3-5 fakta objektif dari data tercatat pengguna.',
              },
              assumptions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-4 asumsi atau keterbatasan data yang digunakan dalam analisis.',
              },
              risks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-4 risiko, ketidakpastian, atau ketidakseimbangan yang perlu diwaspadai.',
              },
              reflectionQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-3 pertanyaan refleksi mendalam untuk membantu pengguna menilai keputusan sendiri.',
              },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    divisionId: { type: Type.STRING },
                    supportingData: { type: Type.STRING },
                    reasoning: { type: Type.STRING },
                    assumptions: { type: Type.STRING },
                    confidenceLevel: { type: Type.STRING },
                    suggestedAction: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'supportingData',
                    'reasoning',
                    'assumptions',
                    'confidenceLevel',
                    'suggestedAction',
                  ],
                },
                description: '3 sampai 5 rekomendasi strategis terprioritas berbasis bukti.',
              },
            },
            required: ['title', 'summary', 'confidenceLevel', 'facts', 'assumptions', 'items'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json({ ok: true, result: parsed });
    } catch (error) {
      console.error('Gemini analyze error:', error);
      const message =
        error instanceof Error ? error.message : 'Gagal menghasilkan analisis Gemini AI.';
      res.status(502).json({ error: message });
    }
  });

  app.post('/api/advisor/chat', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Layanan Gemini AI belum dikonfigurasi pada server. Pastikan GEMINI_API_KEY tersedia di panel Secrets.',
      });
      return;
    }

    const { message, history, contextSnapshot } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      contextSnapshot?: Record<string, unknown>;
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Pesan tidak boleh kosong.' });
      return;
    }

    const transcript = (history || [])
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Pengguna' : 'Advisor'}: ${m.content}`)
      .join('\n');

    const prompt = `DATA KEHIDUPAN AKTUAL PENGGUNA:
${JSON.stringify(contextSnapshot || {}, null, 2)}

RIWAYAT PERCAKAPAN SINGKAT:
${transcript || '(Percakapan baru)'}

PERTANYAAN PENGGUNA SAAT INI:
${message.trim()}

Jawab secara terstruktur dalam Bahasa Indonesia. Sertakan bagian singkat yang jelas:
1. Analisis Berbasis Fakta Data
2. Asumsi / Hal yang Perlu Klarifikasi (jika ada data kosong)
3. Rekomendasi & Pertanyaan Refleksi (bila relevan)
Jika ada tindakan konkret yang disarankan, sertakan juga dalam array structuredItems agar pengguna bisa memilih menyimpannya ke Action Planner secara sukarela.`;

    try {
      const response = await ai.models.generateContent({
        model: ADVISOR_MODEL,
        contents: prompt,
        config: {
          systemInstruction: ADVISOR_SYSTEM_INSTRUCTION,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Jawaban percakapan yang hangat, jernih, berbasis bukti dalam Bahasa Indonesia.',
              },
              structuredItems: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    divisionId: { type: Type.STRING },
                    supportingData: { type: Type.STRING },
                    reasoning: { type: Type.STRING },
                    assumptions: { type: Type.STRING },
                    confidenceLevel: { type: Type.STRING },
                    suggestedAction: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'supportingData',
                    'reasoning',
                    'assumptions',
                    'confidenceLevel',
                    'suggestedAction',
                  ],
                },
                description: '0 sampai 3 usulan tindakan konkret opsional yang merujuk data pengguna.',
              },
            },
            required: ['reply', 'structuredItems'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json({ ok: true, result: parsed });
    } catch (error) {
      console.error('Gemini chat error:', error);
      const errMsg = error instanceof Error ? error.message : 'Gagal menghubungi Gemini AI.';
      res.status(502).json({ error: errMsg });
    }
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { server: httpServer },
        watch: process.env.DISABLE_HMR === 'true' ? null : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`PERSONAL LIFE OS server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
