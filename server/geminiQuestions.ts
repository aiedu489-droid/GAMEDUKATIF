import { GoogleGenAI } from '@google/genai';

export type DifficultyLevel = 'Mudah' | 'Sedang' | 'Sulit';

export interface GenerateQuestionsInput {
  questionType?: unknown;
  subject?: unknown;
  grade?: unknown;
  difficulty?: unknown;
  topic?: unknown;
  count?: unknown;
  sourceText?: unknown;
  excludeStatements?: unknown;
  fileData?: unknown;
}

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim());
}

export function extractGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('permission_denied') ||
    lower.includes('403') ||
    lower.includes('api key')
  ) {
    return {
      status: 403,
      message: 'Kunci API Gemini tidak valid atau belum aktif. Silakan periksa di panel Secrets / Environment Variables.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Kuota Gemini sedang penuh. Tunggu sebentar lalu coba lagi.',
    };
  }
  if (lower.includes('not_found') || lower.includes('404')) {
    return {
      status: 404,
      message: 'Model Gemini tidak ditemukan. Silakan coba beberapa saat lagi.',
    };
  }
  return {
    status: 500,
    message: `Gagal membuat soal dengan Gemini: ${msg.slice(0, 180)}`,
  };
}

function getSchemaForType(questionType: string) {
  if (questionType === 'trueFalse') {
    return {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          statement: {
            type: 'string',
            description: 'Pernyataan Benar/Salah yang jelas dalam Bahasa Indonesia.',
          },
          answer: { type: 'boolean', description: 'true jika benar, false jika salah.' },
          explanation: {
            type: 'string',
            description: 'Penjelasan singkat dan edukatif (1-2 kalimat).',
          },
          subject: { type: 'string', description: 'Mata pelajaran.' },
          grade: { type: 'string', description: 'Jenjang: SD, SMP, atau SMA.' },
          difficulty: { type: 'string', description: 'Salah satu dari: Mudah, Sedang, Sulit.' },
        },
        required: ['statement', 'answer', 'explanation', 'subject', 'grade', 'difficulty'],
      },
    };
  }
  if (questionType === 'matchPairs') {
    return {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          prompt: {
            type: 'string',
            description: 'Pertanyaan atau istilah singkat (maks 5 kata).',
          },
          match: {
            type: 'string',
            description: 'Jawaban atau pasangan singkat (maks 4 kata).',
          },
          subject: { type: 'string', description: 'Mata pelajaran.' },
          grade: { type: 'string', description: 'Jenjang: SD, SMP, atau SMA.' },
          difficulty: { type: 'string', description: 'Salah satu dari: Mudah, Sedang, Sulit.' },
        },
        required: ['prompt', 'match', 'subject', 'grade', 'difficulty'],
      },
    };
  }
  if (questionType === 'wordScramble') {
    return {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          word: {
            type: 'string',
            description: 'Satu kata tunggal huruf kapital tanpa spasi, panjang 5-11 huruf.',
          },
          clue: { type: 'string', description: 'Petunjuk singkat tentang kata tersebut.' },
          emoji: { type: 'string', description: 'Satu emoji yang relevan.' },
          subject: { type: 'string', description: 'Mata pelajaran.' },
          grade: { type: 'string', description: 'Jenjang: SD, SMP, atau SMA.' },
          difficulty: { type: 'string', description: 'Salah satu dari: Mudah, Sedang, Sulit.' },
        },
        required: ['word', 'clue', 'emoji', 'subject', 'grade', 'difficulty'],
      },
    };
  }
  return {
    type: 'array',
    items: {
      type: 'object',
      properties: {
        question: { type: 'string', description: 'Pertanyaan pilihan ganda yang jelas.' },
        options: {
          type: 'array',
          items: { type: 'string' },
          description: 'Tepat 4 pilihan jawaban berbeda (A, B, C, D).',
        },
        correctIndex: { type: 'integer', description: 'Indeks jawaban benar (0 sampai 3).' },
        explanation: {
          type: 'string',
          description: 'Penjelasan singkat mengapa jawaban tersebut benar.',
        },
        subject: { type: 'string', description: 'Mata pelajaran.' },
        grade: { type: 'string', description: 'Jenjang: SD, SMP, atau SMA.' },
        difficulty: { type: 'string', description: 'Salah satu dari: Mudah, Sedang, Sulit.' },
      },
      required: [
        'question',
        'options',
        'correctIndex',
        'explanation',
        'subject',
        'grade',
        'difficulty',
      ],
    },
  };
}

function normalizeDifficulty(val: unknown): DifficultyLevel {
  const s = String(val || '').toLowerCase();
  if (s.includes('sulit') || s.includes('hard')) return 'Sulit';
  if (s.includes('sedang') || s.includes('med')) return 'Sedang';
  return 'Mudah';
}

function sanitizeGeneratedItems(
  rawItems: unknown[],
  questionType: string,
  fallbackSubject: string,
  fallbackGrade: string
) {
  const stamp = Date.now();
  const safeGrade = fallbackGrade === 'Semua Jenjang' ? 'SD / SMP / SMA' : fallbackGrade;
  const safeSubject = fallbackSubject === 'Semua Mapel' ? 'IPA' : fallbackSubject;

  if (questionType === 'trueFalse') {
    return rawItems
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it, idx) => {
        const statement = String(it.statement || '').trim();
        if (!statement) return null;
        return {
          id: `gem-tf-${stamp}-${idx}`,
          statement,
          answer: Boolean(it.answer),
          explanation: String(it.explanation || 'Pembahasan tersedia.').trim(),
          subject: String(it.subject || safeSubject).trim(),
          grade: String(it.grade || safeGrade).trim(),
          difficulty: normalizeDifficulty(it.difficulty),
          source: 'gemini' as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }

  if (questionType === 'matchPairs') {
    return rawItems
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it, idx) => {
        const prompt = String(it.prompt || '').trim();
        const match = String(it.match || '').trim();
        if (!prompt || !match) return null;
        return {
          id: `gem-mp-${stamp}-${idx}`,
          prompt,
          match,
          subject: String(it.subject || safeSubject).trim(),
          grade: String(it.grade || safeGrade).trim(),
          difficulty: normalizeDifficulty(it.difficulty),
          source: 'gemini' as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }

  if (questionType === 'wordScramble') {
    return rawItems
      .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
      .map((it, idx) => {
        const word = String(it.word || '')
          .toUpperCase()
          .replace(/[^A-Z]/g, '')
          .trim();
        const clue = String(it.clue || '').trim();
        if (word.length < 3 || word.length > 14 || !clue) return null;
        return {
          id: `gem-ws-${stamp}-${idx}`,
          word,
          clue,
          emoji: String(it.emoji || '📘').trim().slice(0, 4),
          subject: String(it.subject || safeSubject).trim(),
          grade: String(it.grade || safeGrade).trim(),
          difficulty: normalizeDifficulty(it.difficulty),
          source: 'gemini' as const,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }

  return rawItems
    .filter((it): it is Record<string, unknown> => Boolean(it && typeof it === 'object'))
    .map((it, idx) => {
      const question = String(it.question || '').trim();
      const rawOpts = Array.isArray(it.options)
        ? it.options.map((o) => String(o || '').trim())
        : [];
      if (!question || rawOpts.length !== 4 || rawOpts.some((o) => !o)) return null;
      const correctIdxNum = Number(it.correctIndex);
      const correctIndex =
        Number.isInteger(correctIdxNum) && correctIdxNum >= 0 && correctIdxNum <= 3
          ? correctIdxNum
          : 0;
      return {
        id: `gem-mc-${stamp}-${idx}`,
        question,
        options: [rawOpts[0], rawOpts[1], rawOpts[2], rawOpts[3]] as [
          string,
          string,
          string,
          string,
        ],
        correctIndex,
        explanation: String(it.explanation || 'Pembahasan tersedia.').trim(),
        subject: String(it.subject || safeSubject).trim(),
        grade: String(it.grade || safeGrade).trim(),
        difficulty: normalizeDifficulty(it.difficulty),
        source: 'gemini' as const,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);
}

export async function generateQuestionsWithServerGemini(
  body: GenerateQuestionsInput
): Promise<
  | { ok: true; status: 200; data: { questionType: string; items: unknown[] } }
  | { ok: false; status: number; error: string }
> {
  if (!isGeminiConfigured()) {
    return {
      ok: false,
      status: 503,
      error:
        'GEMINI_API_KEY belum dikonfigurasi di server. Atur melalui panel Secrets / Environment Variables.',
    };
  }

  const allowedTypes = ['trueFalse', 'multipleChoice', 'matchPairs', 'wordScramble'];
  const questionType = allowedTypes.includes(String(body.questionType))
    ? String(body.questionType)
    : 'multipleChoice';

  const subject = String(body.subject || 'Semua Mapel').trim().slice(0, 60);
  const grade = String(body.grade || 'Semua Jenjang').trim().slice(0, 30);
  const difficulty = String(body.difficulty || 'Berjenjang').trim().slice(0, 20);
  const topic = String(body.topic || '').trim().slice(0, 120);
  const count = Math.max(2, Math.min(25, Number(body.count) || 10));
  const sourceText = String(body.sourceText || '').trim().slice(0, 12000);

  const excludeList = Array.isArray(body.excludeStatements)
    ? body.excludeStatements
        .map((s) => String(s || '').trim().slice(0, 140))
        .filter(Boolean)
        .slice(0, 60)
    : [];

  const typeDescMap: Record<string, string> = {
    trueFalse: 'soal Benar atau Salah (seimbang antara pernyataan benar dan salah)',
    multipleChoice: 'soal Pilihan Ganda A–D dengan tepat 4 opsi dan hanya 1 jawaban benar',
    matchPairs: 'pasangan kartu soal dan jawaban singkat untuk permainan memori',
    wordScramble:
      'kata istilah tunggal (5-11 huruf kapital tanpa spasi) beserta petunjuk dan emoji untuk permainan susun kata',
  };

  const difficultyInstruction =
    difficulty === 'Berjenjang'
      ? 'Urutkan tingkat kesulitan secara bertahap dan semakin menantang: sepertiga awal Mudah, sepertiga tengah Sedang, sepertiga akhir Sulit (HOTS / penalaran).'
      : difficulty === 'Ekstra Sulit'
      ? 'Semua soal harus tingkat HOTS / Ekstra Sulit (analisis mendalam, aplikasi konsep, atau pemecahan masalah multi-langkah), tetapi tandai field difficulty sebagai "Sulit".'
      : `Semua soal harus berada pada tingkat kesulitan ${difficulty}.`;

  const promptLines = [
    `Buatkan tepat ${count} ${typeDescMap[questionType]} berbahasa Indonesia.`,
    `Mata pelajaran: ${
      subject === 'Semua Mapel'
        ? 'campuran (IPA, Matematika, Bahasa Indonesia, Bahasa Inggris, IPS & Sejarah, PPKn)'
        : subject
    }.`,
    `Jenjang siswa: ${
      grade === 'Semua Jenjang' ? 'SD, SMP, atau SMA secara bervariasi' : grade
    }.`,
    difficultyInstruction,
    topic
      ? `Fokus materi/topik: ${topic}.`
      : 'Pilih materi penting sesuai kurikulum Indonesia.',
    sourceText
      ? `Gunakan materi sumber berikut sebagai dasar pembuatan soal:\n"""\n${sourceText}\n"""`
      : '',
    excludeList.length > 0
      ? `JANGAN ulangi atau memparafrase soal yang sudah pernah dikerjakan berikut ini:\n${excludeList
          .map((s, i) => `${i + 1}. ${s}`)
          .join('\n')}`
      : '',
    'Pastikan kunci jawaban 100% akurat secara ilmiah dan edukatif, dengan penjelasan singkat yang mudah dipahami siswa.',
  ]
    .filter(Boolean)
    .join('\n');

  const schema = getSchemaForType(questionType);

  const fileData =
    body.fileData && typeof body.fileData === 'object'
      ? (body.fileData as { mimeType?: string; base64?: string })
      : null;

  const allowedMimePrefixes = ['image/', 'application/pdf'];
  const hasValidFile =
    Boolean(fileData?.base64 && fileData?.mimeType) &&
    allowedMimePrefixes.some((p) => String(fileData!.mimeType).startsWith(p));

  const inputPayload = hasValidFile
    ? [
        {
          type: fileData!.mimeType!.startsWith('image/')
            ? ('image' as const)
            : ('document' as const),
          mime_type: String(fileData!.mimeType),
          data: String(fileData!.base64),
        },
        {
          type: 'text' as const,
          text: `${promptLines}\n\nPelajari file/gambar yang dilampirkan di atas untuk membuat soal yang relevan.`,
        },
      ]
    : promptLines;

  try {
    const geminiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const interaction = await geminiClient.interactions.create({
      model: 'gemini-helium',
      input: inputPayload,
      system_instruction:
        'Anda adalah guru ahli pembuat soal kurikulum Indonesia (SD/SMP/SMA). Selalu hasilkan JSON valid sesuai skema tanpa teks tambahan di luar JSON.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
      store: false,
    });

    const rawText = interaction.output_text?.trim() || '[]';
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const start = rawText.indexOf('[');
      const end = rawText.lastIndexOf(']');
      if (start >= 0 && end > start) {
        parsed = JSON.parse(rawText.slice(start, end + 1));
      } else {
        throw new Error('Respons Gemini tidak berformat JSON yang valid.');
      }
    }

    if (!Array.isArray(parsed)) {
      throw new Error('Respons Gemini harus berupa daftar soal (array).');
    }

    const items = sanitizeGeneratedItems(parsed, questionType, subject, grade);
    if (items.length === 0) {
      return {
        ok: false,
        status: 502,
        error: 'Gemini tidak menghasilkan soal yang lengkap. Coba ubah topik atau ulangi.',
      };
    }

    return { ok: true, status: 200, data: { questionType, items } };
  } catch (err) {
    const info = extractGeminiErrorMessage(err);
    return { ok: false, status: info.status, error: info.message };
  }
}
