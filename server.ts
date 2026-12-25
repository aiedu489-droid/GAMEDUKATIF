import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { WebSocketServer, type WebSocket } from 'ws';

type DifficultyLevel = 'Mudah' | 'Sedang' | 'Sulit';

type RoomMode = 'multipleChoice' | 'trueFalse';

interface ServerQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subject: string;
  grade?: string;
  difficulty?: DifficultyLevel;
}

interface RoomPlayer {
  id: string;
  name: string;
  className: string;
  score: number;
  correctCount: number;
  answeredCurrent: boolean;
  lastPick: number | null;
  lastPoints: number;
  connected: boolean;
}

type RoomPhase = 'LOBBY' | 'QUESTION' | 'REVEAL' | 'FINISHED';

interface RoomState {
  code: string;
  hostId: string;
  mode: RoomMode;
  subject: string;
  grade: string;
  phase: RoomPhase;
  players: Map<string, RoomPlayer>;
  questions: ServerQuestion[];
  questionIndex: number;
  questionStartedAt: number;
  roundSeconds: number;
  levelNumber: number;
  levelLabel: DifficultyLevel;
  timerHandle: ReturnType<typeof setTimeout> | null;
  createdAt: number;
}

interface ClientSocketMeta {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const geminiClient = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const rooms = new Map<string, RoomState>();
const clients = new Map<WebSocket, ClientSocketMeta>();

function getLevelMeta(index: number, total: number): {
  levelNumber: number;
  levelLabel: DifficultyLevel;
  roundSeconds: number;
  basePoints: number;
} {
  const safeTotal = Math.max(1, total);
  const ratio = index / safeTotal;
  if (ratio < 0.34) {
    return { levelNumber: 1, levelLabel: 'Mudah', roundSeconds: 15, basePoints: 10 };
  }
  if (ratio < 0.72) {
    return { levelNumber: 2, levelLabel: 'Sedang', roundSeconds: 12, basePoints: 15 };
  }
  return { levelNumber: 3, levelLabel: 'Sulit', roundSeconds: 9, basePoints: 20 };
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function serializeRoomForClient(room: RoomState) {
  const q = room.questions[room.questionIndex] || null;
  const playersList = Array.from(room.players.values())
    .map((p) => ({
      id: p.id,
      name: p.name,
      className: p.className,
      score: p.score,
      correctCount: p.correctCount,
      answeredCurrent: p.answeredCurrent,
      lastPoints: p.lastPoints,
      lastPick: room.phase === 'REVEAL' || room.phase === 'FINISHED' ? p.lastPick : null,
      connected: p.connected,
    }))
    .sort((a, b) => b.score - a.score);

  const sanitizedQuestion = q
    ? {
        id: q.id,
        question: q.question,
        options: q.options,
        subject: q.subject,
        grade: q.grade,
        difficulty: q.difficulty || room.levelLabel,
        ...(room.phase === 'REVEAL' || room.phase === 'FINISHED'
          ? { correctIndex: q.correctIndex, explanation: q.explanation }
          : {}),
      }
    : null;

  return {
    code: room.code,
    hostId: room.hostId,
    mode: room.mode,
    subject: room.subject,
    grade: room.grade,
    phase: room.phase,
    questionIndex: room.questionIndex,
    totalQuestions: room.questions.length,
    roundSeconds: room.roundSeconds,
    levelNumber: room.levelNumber,
    levelLabel: room.levelLabel,
    questionStartedAt: room.questionStartedAt,
    serverNow: Date.now(),
    currentQuestion: sanitizedQuestion,
    players: playersList,
  };
}

function broadcastRoom(room: RoomState) {
  const payload = JSON.stringify({
    type: 'room:state',
    state: serializeRoomForClient(room),
  });
  for (const [ws, meta] of clients.entries()) {
    if (meta.roomCode === room.code && ws.readyState === 1) {
      ws.send(payload);
    }
  }
}

function sendError(ws: WebSocket, message: string) {
  if (ws.readyState === 1) {
    ws.send(JSON.stringify({ type: 'room:error', message }));
  }
}

function revealCurrentQuestion(room: RoomState) {
  if (room.phase !== 'QUESTION') return;
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
  room.phase = 'REVEAL';
  broadcastRoom(room);
}

function startQuestionAt(room: RoomState, index: number) {
  if (room.timerHandle) {
    clearTimeout(room.timerHandle);
    room.timerHandle = null;
  }
  if (index >= room.questions.length) {
    room.phase = 'FINISHED';
    broadcastRoom(room);
    return;
  }
  const lvl = getLevelMeta(index, room.questions.length);
  room.questionIndex = index;
  room.phase = 'QUESTION';
  room.levelNumber = lvl.levelNumber;
  room.levelLabel = lvl.levelLabel;
  room.roundSeconds = lvl.roundSeconds;
  room.questionStartedAt = Date.now();
  for (const player of room.players.values()) {
    player.answeredCurrent = false;
    player.lastPick = null;
    player.lastPoints = 0;
  }

  room.timerHandle = setTimeout(() => {
    revealCurrentQuestion(room);
  }, room.roundSeconds * 1000);

  broadcastRoom(room);
}

function extractGeminiErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  const lower = msg.toLowerCase();
  if (lower.includes('api_key_invalid') || lower.includes('permission_denied') || lower.includes('403') || lower.includes('api key')) {
    return {
      status: 403,
      message: 'Kunci API Gemini tidak valid atau belum aktif. Silakan periksa di panel Settings > Secrets.',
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
          statement: { type: 'string', description: 'Pernyataan Benar/Salah yang jelas dalam Bahasa Indonesia.' },
          answer: { type: 'boolean', description: 'true jika benar, false jika salah.' },
          explanation: { type: 'string', description: 'Penjelasan singkat dan edukatif (1-2 kalimat).' },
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
          prompt: { type: 'string', description: 'Pertanyaan atau istilah singkat (maks 5 kata).' },
          match: { type: 'string', description: 'Jawaban atau pasangan singkat (maks 4 kata).' },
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
          word: { type: 'string', description: 'Satu kata tunggal huruf kapital tanpa spasi, panjang 5-11 huruf.' },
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
  // default: multipleChoice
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
        explanation: { type: 'string', description: 'Penjelasan singkat mengapa jawaban tersebut benar.' },
        subject: { type: 'string', description: 'Mata pelajaran.' },
        grade: { type: 'string', description: 'Jenjang: SD, SMP, atau SMA.' },
        difficulty: { type: 'string', description: 'Salah satu dari: Mudah, Sedang, Sulit.' },
      },
      required: ['question', 'options', 'correctIndex', 'explanation', 'subject', 'grade', 'difficulty'],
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
      const rawOpts = Array.isArray(it.options) ? it.options.map((o) => String(o || '').trim()) : [];
      if (!question || rawOpts.length !== 4 || rawOpts.some((o) => !o)) return null;
      const correctIdxNum = Number(it.correctIndex);
      const correctIndex = Number.isInteger(correctIdxNum) && correctIdxNum >= 0 && correctIdxNum <= 3 ? correctIdxNum : 0;
      return {
        id: `gem-mc-${stamp}-${idx}`,
        question,
        options: [rawOpts[0], rawOpts[1], rawOpts[2], rawOpts[3]] as [string, string, string, string],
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

// Periodic cleanup of rooms older than 3 hours
setInterval(() => {
  const cutoff = Date.now() - 3 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.createdAt < cutoff) {
      if (room.timerHandle) clearTimeout(room.timerHandle);
      rooms.delete(code);
    }
  }
}, 15 * 60 * 1000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size, geminiReady: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = String(req.params.code || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ exists: false, error: `Room "${code}" tidak ditemukan.` });
      return;
    }
    res.json({
      exists: true,
      code: room.code,
      mode: room.mode,
      subject: room.subject,
      grade: room.grade,
      phase: room.phase,
      playerCount: room.players.size,
      totalQuestions: room.questions.length,
    });
  });

  app.post('/api/gemini/generate-questions', async (req, res) => {
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'GEMINI_API_KEY belum dikonfigurasi di server. Atur melalui panel Settings > Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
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
      wordScramble: 'kata istilah tunggal (5-11 huruf kapital tanpa spasi) beserta petunjuk dan emoji untuk permainan susun kata',
    };

    const difficultyInstruction =
      difficulty === 'Berjenjang'
        ? 'Urutkan tingkat kesulitan secara bertahap dan semakin menantang: sepertiga awal Mudah, sepertiga tengah Sedang, sepertiga akhir Sulit (HOTS / penalaran).'
        : difficulty === 'Ekstra Sulit'
        ? 'Semua soal harus tingkat HOTS / Ekstra Sulit (analisis mendalam, aplikasi konsep, atau pemecahan masalah multi-langkah), tetapi tandai field difficulty sebagai "Sulit".'
        : `Semua soal harus berada pada tingkat kesulitan ${difficulty}.`;

    const promptLines = [
      `Buatkan tepat ${count} ${typeDescMap[questionType]} berbahasa Indonesia.`,
      `Mata pelajaran: ${subject === 'Semua Mapel' ? 'campuran (IPA, Matematika, Bahasa Indonesia, Bahasa Inggris, IPS & Sejarah, PPKn)' : subject}.`,
      `Jenjang siswa: ${grade === 'Semua Jenjang' ? 'SD, SMP, atau SMA secara bervariasi' : grade}.`,
      difficultyInstruction,
      topic ? `Fokus materi/topik: ${topic}.` : 'Pilih materi penting sesuai kurikulum Indonesia.',
      sourceText ? `Gunakan materi sumber berikut sebagai dasar pembuatan soal:\n"""\n${sourceText}\n"""` : '',
      excludeList.length > 0
        ? `JANGAN ulangi atau memparafrase soal yang sudah pernah dikerjakan berikut ini:\n${excludeList.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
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
            type: fileData!.mimeType!.startsWith('image/') ? ('image' as const) : ('document' as const),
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
        res.status(502).json({ error: 'Gemini tidak menghasilkan soal yang lengkap. Coba ubah topik atau ulangi.' });
        return;
      }

      res.json({ questionType, items });
    } catch (err) {
      const info = extractGeminiErrorMessage(err);
      res.status(info.status).json({ error: info.message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    clients.set(ws, { ws, roomCode: null, playerId: null });

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = typeof msg.type === 'string' ? msg.type : '';
      const meta = clients.get(ws);
      if (!meta) return;

      if (type === 'room:create') {
        const playerId = String(msg.playerId || '').trim();
        const playerName = String(msg.playerName || 'Host').trim().slice(0, 40) || 'Host';
        const className = String(msg.className || '').trim().slice(0, 20);
        const subject = String(msg.subject || 'Semua Mapel').trim().slice(0, 40);
        const grade = String(msg.grade || 'Semua Jenjang').trim().slice(0, 25);
        const mode: RoomMode = msg.mode === 'trueFalse' ? 'trueFalse' : 'multipleChoice';
        const rawQuestions = Array.isArray(msg.questions) ? msg.questions : [];
        const questions: ServerQuestion[] = rawQuestions
          .filter(
            (q): q is ServerQuestion =>
              Boolean(q) &&
              typeof q === 'object' &&
              typeof (q as ServerQuestion).question === 'string' &&
              Array.isArray((q as ServerQuestion).options) &&
              ((q as ServerQuestion).options.length === 2 || (q as ServerQuestion).options.length === 4) &&
              typeof (q as ServerQuestion).correctIndex === 'number'
          )
          .slice(0, 20);

        if (!playerId || questions.length === 0) {
          sendError(ws, 'Gagal membuat room: soal tidak tersedia.');
          return;
        }

        const code = generateRoomCode();
        const room: RoomState = {
          code,
          hostId: playerId,
          mode,
          subject,
          grade,
          phase: 'LOBBY',
          players: new Map(),
          questions,
          questionIndex: 0,
          questionStartedAt: 0,
          roundSeconds: 15,
          levelNumber: 1,
          levelLabel: 'Mudah',
          timerHandle: null,
          createdAt: Date.now(),
        };
        room.players.set(playerId, {
          id: playerId,
          name: playerName,
          className,
          score: 0,
          correctCount: 0,
          answeredCurrent: false,
          lastPick: null,
          lastPoints: 0,
          connected: true,
        });
        rooms.set(code, room);
        meta.roomCode = code;
        meta.playerId = playerId;
        broadcastRoom(room);
        return;
      }

      if (type === 'room:leave') {
        if (meta.roomCode && meta.playerId) {
          const room = rooms.get(meta.roomCode);
          const player = room?.players.get(meta.playerId);
          if (room && player) {
            player.connected = false;
            broadcastRoom(room);
          }
          meta.roomCode = null;
          meta.playerId = null;
        }
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.roomCode || '')
          .trim()
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '');
        const playerId = String(msg.playerId || '').trim();
        const playerName = String(msg.playerName || 'Siswa').trim().slice(0, 40) || 'Siswa';
        const className = String(msg.className || '').trim().slice(0, 20);
        const room = rooms.get(code);

        if (!room) {
          sendError(ws, `Room "${code}" tidak ditemukan. Periksa kembali kode undangan dari host.`);
          return;
        }
        if (!playerId) {
          sendError(ws, 'ID pemain tidak valid.');
          return;
        }

        meta.roomCode = code;
        meta.playerId = playerId;

        const existing = room.players.get(playerId);
        if (existing) {
          existing.connected = true;
          existing.name = playerName || existing.name;
          existing.className = className || existing.className;
        } else {
          room.players.set(playerId, {
            id: playerId,
            name: playerName,
            className,
            score: 0,
            correctCount: 0,
            answeredCurrent: false,
            lastPick: null,
            lastPoints: 0,
            connected: true,
          });
        }
        broadcastRoom(room);
        return;
      }

      if (type === 'player:rename') {
        if (!meta.roomCode || !meta.playerId) return;
        const room = rooms.get(meta.roomCode);
        const player = room?.players.get(meta.playerId);
        if (!room || !player) return;
        const nextName = String(msg.playerName || '').trim().slice(0, 40);
        const nextClass = String(msg.className || '').trim().slice(0, 20);
        if (nextName) player.name = nextName;
        player.className = nextClass;
        broadcastRoom(room);
        return;
      }

      if (type === 'questions:replace') {
        if (!meta.roomCode || !meta.playerId) return;
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        const rawQuestions = Array.isArray(msg.questions) ? msg.questions : [];
        const valid: ServerQuestion[] = rawQuestions
          .filter(
            (q): q is ServerQuestion =>
              Boolean(q) &&
              typeof q === 'object' &&
              typeof (q as ServerQuestion).question === 'string' &&
              Array.isArray((q as ServerQuestion).options) &&
              ((q as ServerQuestion).options.length === 2 || (q as ServerQuestion).options.length === 4) &&
              typeof (q as ServerQuestion).correctIndex === 'number'
          )
          .slice(0, 20);
        if (valid.length === 0) return;
        room.questions = valid;
        for (const p of room.players.values()) {
          p.score = 0;
          p.correctCount = 0;
          p.answeredCurrent = false;
          p.lastPick = null;
          p.lastPoints = 0;
        }
        startQuestionAt(room, 0);
        return;
      }

      if (type === 'game:start') {
        if (!meta.roomCode || !meta.playerId) return;
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        startQuestionAt(room, 0);
        return;
      }

      if (type === 'game:restart') {
        if (!meta.roomCode || !meta.playerId) return;
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        for (const p of room.players.values()) {
          p.score = 0;
          p.correctCount = 0;
          p.answeredCurrent = false;
          p.lastPick = null;
          p.lastPoints = 0;
        }
        startQuestionAt(room, 0);
        return;
      }

      if (type === 'question:next') {
        if (!meta.roomCode || !meta.playerId) return;
        const room = rooms.get(meta.roomCode);
        if (!room || room.hostId !== meta.playerId) return;
        if (room.phase === 'QUESTION') {
          revealCurrentQuestion(room);
        } else if (room.phase === 'REVEAL') {
          startQuestionAt(room, room.questionIndex + 1);
        }
        return;
      }

      if (type === 'answer:submit') {
        if (!meta.roomCode || !meta.playerId) return;
        const room = rooms.get(meta.roomCode);
        if (!room || room.phase !== 'QUESTION') return;
        const player = room.players.get(meta.playerId);
        if (!player || player.answeredCurrent) return;

        const qIdx = Number(msg.questionIndex);
        const optIdx = Number(msg.optionIndex);
        const currentQ = room.questions[room.questionIndex];
        if (!currentQ || qIdx !== room.questionIndex || optIdx < 0 || optIdx >= currentQ.options.length) return;

        player.answeredCurrent = true;
        player.lastPick = optIdx;

        if (optIdx === currentQ.correctIndex) {
          const lvl = getLevelMeta(room.questionIndex, room.questions.length);
          const elapsedSec = Math.max(0, (Date.now() - room.questionStartedAt) / 1000);
          const remaining = Math.max(0, room.roundSeconds - elapsedSec);
          const speedBonus = Math.ceil(remaining / 3);
          const gained = lvl.basePoints + speedBonus;
          player.score += gained;
          player.correctCount += 1;
          player.lastPoints = gained;
        } else {
          player.lastPoints = 0;
        }

        const connectedPlayers = Array.from(room.players.values()).filter((p) => p.connected);
        const allAnswered =
          connectedPlayers.length > 0 && connectedPlayers.every((p) => p.answeredCurrent);

        if (allAnswered) {
          revealCurrentQuestion(room);
        } else {
          broadcastRoom(room);
        }
      }
    });

    ws.on('close', () => {
      const meta = clients.get(ws);
      if (meta && meta.roomCode && meta.playerId) {
        const room = rooms.get(meta.roomCode);
        const player = room?.players.get(meta.playerId);
        if (room && player) {
          // Only mark offline if no other active socket holds this same playerId in this room
          let stillConnected = false;
          for (const [otherWs, otherMeta] of clients.entries()) {
            if (
              otherWs !== ws &&
              otherWs.readyState === 1 &&
              otherMeta.roomCode === meta.roomCode &&
              otherMeta.playerId === meta.playerId
            ) {
              stillConnected = true;
              break;
            }
          }
          if (!stillConnected) {
            player.connected = false;
            broadcastRoom(room);
          }
        }
      }
      clients.delete(ws);
    });
  });

  // Heartbeat keepalive so mobile/remote devices behind Cloud Run proxies stay connected
  const heartbeatInterval = setInterval(() => {
    for (const ws of clients.keys()) {
      if (ws.readyState === 1) {
        try {
          ws.ping();
        } catch {
          // ignore
        }
      }
    }
  }, 25000);
  wss.on('close', () => clearInterval(heartbeatInterval));

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CerdasGerak server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
