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
const ADVISOR_FALLBACK_MODEL = 'gemini-3.1-flash-lite';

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

function toFriendlyAdvisorError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.includes('503') || raw.includes('UNAVAILABLE') || raw.includes('high demand')) {
    return 'Layanan AI sedang sibuk sementara. Silakan coba lagi dalam beberapa detik.';
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return 'Permintaan ke AI sedang padat. Tunggu sebentar lalu coba kirim ulang.';
  }
  return 'AI Advisor sedang mengalami gangguan sementara. Silakan coba beberapa saat lagi.';
}

async function generateAdvisorContent(
  ai: GoogleGenAI,
  contents: string,
  config: Record<string, unknown>
) {
  try {
    return await ai.models.generateContent({
      model: ADVISOR_MODEL,
      contents,
      config,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err ?? '');
    if (msg.includes('503') || msg.includes('UNAVAILABLE') || msg.includes('429')) {
      return await ai.models.generateContent({
        model: ADVISOR_FALLBACK_MODEL,
        contents,
        config,
      });
    }
    throw err;
  }
}

const ADVISOR_SYSTEM_INSTRUCTION = `Kamu adalah Asisten Kehidupan Pribadi (AI Strategic Life Advisor) untuk aplikasi PERSONAL LIFE OS.

GAYA BAHASA & PRINSIP KOMUNIKASI:
- Gunakan Bahasa Indonesia sehari-hari yang hangat, jernih, tenang, mudah dipahami orang awam, dan terasa seperti penasihat pribadi yang peduli — hindari istilah teknis yang kaku atau terasa seperti laporan korporat (gunakan "Skor Kondisi Kehidupan", "Kelengkapan Data", "Keseimbangan Hidup", "Target Utama", "Rekap Bulanan").
- Jawaban harus langsung ke inti, praktis, dan realistis diterapkan dalam keseharian.

ATURAN MUTLAK YANG TIDAK BOLEH DILANGGAR:
1. DILARANG KERAS mengarang data pribadi, angka skor, saldo keuangan, atau riwayat yang tidak ada di data pengguna.
2. Jika suatu data masih kosong atau belum dicatat (NOT_ASSESSED), sampaikan dengan ramah bahwa datanya belum terisi — JANGAN pernah menganggapnya gagal atau bernilai nol.
3. Pisahkan dengan jelas antara fakta dari data pengguna, perkiraan/asumsi, dan saran tindakan.
4. DILARANG mendiagnosis kondisi medis atau psikologis.
5. DILARANG menjanjikan hasil keuangan atau imbal hasil pasti.
6. DILARANG mengubah catatan pengguna tanpa persetujuan. Semua saran bersifat pilihan sukarela.
7. Prinsip utama: keseimbangan hidup lebih penting daripada sekadar mengejar produktivitas; keberhasilan keuangan tidak boleh mengorbankan kesehatan, keluarga, atau ketenangan batin.
8. Jangan mengklaim sebab-akibat mutlak dari pola data; sampaikan sebagai pola yang perlu diperhatikan.
9. Setiap saran tindakan WAJIB menyertakan data pendukung nyata, alasan sederhana mengapa penting, asumsi yang digunakan, tingkat keyakinan ('high' | 'medium' | 'low'), dan langkah konkret yang bisa dilakukan pengguna.`;

const MODE_LABELS: Record<string, string> = {
  monthly_review:
    'Tinjauan Bulanan (Kondisi hidup bulan ini secara menyeluruh, hal yang sudah berjalan baik, hal yang perlu perhatian, ketidakseimbangan utama, progres target, risiko, dan 3 prioritas berikutnya)',
  life_balance:
    'Analisis Keseimbangan Hidup (Perbandingan hal yang dianggap penting vs kepuasan saat ini, pembagian waktu per minggu, serta area yang terlalu banyak atau terlalu sedikit mendapat perhatian)',
  goal_progress:
    'Evaluasi Progres Target (Perkembangan target utama tahunan, triwulanan, bulanan, target yang tertunda, serta membedakan faktor di luar kendali dan kebiasaan yang bisa diubah)',
  financial_scenario:
    'Simulasi & Kondisi Keuangan (Pemasukan vs pengeluaran, tabungan, dana darurat, kekayaan bersih, dan simulasi keuangan berdasarkan asumsi yang diatur pengguna beserta risikonya)',
  early_warning:
    'Tinjauan Peringatan Dini (Penjelasan jernih atas peringatan penting yang aktif saat ini dan langkah pencegahan ringan yang bisa dilakukan)',
  strategic_recommendations:
    'Rekomendasi Langkah Prioritas (3 sampai 5 langkah paling berdampak untuk menghubungkan kegiatan bulan ini dengan arah hidup jangka panjang)',
  ten_year_review:
    'Tinjauan Arah Hidup 10 Tahun (Apakah kebiasaan saat ini sudah sejalan dengan visi 1, 3, 5, dan 10 tahun serta nilai hidup yang tidak boleh dikorbankan)',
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
          'Layanan AI Advisor belum aktif pada server. Pastikan GEMINI_API_KEY sudah diatur.',
      });
      return;
    }

    const { mode, contextSnapshot, scenarioAssumptions } = req.body as {
      mode?: string;
      contextSnapshot?: Record<string, unknown>;
      scenarioAssumptions?: Record<string, unknown>;
    };

    if (!mode || !MODE_LABELS[mode] || !contextSnapshot) {
      res.status(400).json({ error: 'Pilihan analisis atau data konteks belum lengkap.' });
      return;
    }

    const prompt = `Lakukan analisis: ${MODE_LABELS[mode]}.

DATA AKTUAL PENGGUNA (Hanya gunakan data ini sebagai fakta, jangan mengarang angka):
${JSON.stringify(contextSnapshot, null, 2)}
${
  scenarioAssumptions
    ? `\nASUMSI SIMULASI YANG DIATUR PENGGUNA:\n${JSON.stringify(scenarioAssumptions, null, 2)}`
    : ''
}

Susun laporan JSON yang mudah dipahami orang awam dalam Bahasa Indonesia:
- summary: menjawab "Kondisi saat ini" secara ringkas dan hangat (2-3 kalimat).
- facts: 3-5 "Temuan penting" berdasarkan data nyata pengguna.
- risks: 2-4 "Risiko yang perlu diperhatikan" dengan bahasa tenang dan jelas.
- items: 3-5 "Rekomendasi tindakan" konkret; item pertama adalah "Prioritas berikutnya" yang paling penting. Setiap item WAJIB mencantumkan supportingData, reasoning, assumptions, confidenceLevel ('high' | 'medium' | 'low'), dan suggestedAction yang langsung bisa dikerjakan.
- reflectionQuestions: 2-3 pertanyaan refleksi singkat yang membantu pengguna mengambil keputusan sendiri.`;

    try {
      const response = await generateAdvisorContent(ai, prompt, {
        systemInstruction: ADVISOR_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: 'Judul laporan yang sederhana dan jelas dalam Bahasa Indonesia.' },
              summary: {
                type: Type.STRING,
                description: 'Ringkasan kondisi saat ini berbasis fakta data pengguna (2-3 kalimat, mudah dipahami).',
              },
              confidenceLevel: {
                type: Type.STRING,
                description: 'Tingkat keyakinan keseluruhan berdasarkan kelengkapan data: high, medium, atau low.',
              },
              facts: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 3-5 temuan penting yang benar-benar berasal dari data tercatat pengguna.',
              },
              assumptions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-4 asumsi atau bagian data yang masih kosong/terbatas.',
              },
              risks: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-4 risiko atau ketidakseimbangan yang perlu diperhatikan.',
              },
              reflectionQuestions: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Daftar 2-3 pertanyaan refleksi hangat untuk membantu pengguna menilai pilihannya.',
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
                description: '3 sampai 5 rekomendasi tindakan terprioritas berbasis bukti.',
              },
            },
            required: ['title', 'summary', 'confidenceLevel', 'facts', 'assumptions', 'risks', 'items'],
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json({ ok: true, result: parsed });
    } catch (error) {
      console.error('Gemini analyze error:', error);
      res.status(502).json({ error: toFriendlyAdvisorError(error) });
    }
  });

  app.post('/api/advisor/chat', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Layanan AI Advisor belum aktif pada server. Pastikan GEMINI_API_KEY sudah diatur.',
      });
      return;
    }

    const { message, history, contextSnapshot } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'assistant'; content: string }>;
      contextSnapshot?: Record<string, unknown>;
    };

    if (!message || !message.trim()) {
      res.status(400).json({ error: 'Pertanyaan tidak boleh kosong.' });
      return;
    }

    const transcript = (history || [])
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'Pengguna' : 'Advisor'}: ${m.content}`)
      .join('\n');

    const prompt = `DATA KEHIDUPAN AKTUAL PENGGUNA (Jangan mengarang angka di luar data ini):
${JSON.stringify(contextSnapshot || {}, null, 2)}

RIWAYAT PERCAKAPAN SINGKAT:
${transcript || '(Percakapan baru)'}

PERTANYAAN PENGGUNA SAAT INI:
${message.trim()}

WAJIB susun teks pada field "reply" dengan bahasa alami, hangat, dan mudah dipahami dalam tepat 5 bagian bernomor berikut (pisahkan setiap bagian dengan baris baru):
1. Kondisi saat ini
(Jelaskan gambaran utama secara jujur berdasarkan data tercatat; jika ada data belum diisi, sebutkan dengan lembut.)

2. Temuan penting
(Sebutkan 2-3 fakta penting dari data pengguna yang paling relevan dengan pertanyaan.)

3. Risiko yang perlu diperhatikan
(Jelaskan hal yang berpotensi mengganggu keseimbangan atau target bila dibiarkan, beserta asumsi/keterbatasan data bila ada.)

4. Rekomendasi tindakan
(Berikan 2-3 langkah realistis dan sederhana yang bisa dilakukan tanpa membebani.)

5. Prioritas berikutnya
(Tegaskan 1 langkah paling penting untuk dilakukan pertama kali minggu ini.)

Sertakan juga 1 sampai 3 usulan konkret pada array "structuredItems" agar pengguna dapat memasukkannya ke Daftar Tindakan secara sukarela bila setuju.`;

    try {
      const response = await generateAdvisorContent(ai, prompt, {
        systemInstruction: ADVISOR_SYSTEM_INSTRUCTION,
        responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description:
                  'Jawaban hangat, non-teknis, berbasis bukti dalam Bahasa Indonesia dengan struktur 5 bagian: 1. Kondisi saat ini, 2. Temuan penting, 3. Risiko yang perlu diperhatikan, 4. Rekomendasi tindakan, 5. Prioritas berikutnya.',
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
                description: '1 sampai 3 usulan tindakan konkret opsional yang merujuk data pengguna.',
              },
            },
            required: ['reply', 'structuredItems'],
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json({ ok: true, result: parsed });
    } catch (error) {
      console.error('Gemini chat error:', error);
      res.status(502).json({ error: toFriendlyAdvisorError(error) });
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
