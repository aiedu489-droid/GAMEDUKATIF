import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import {
  generateQuestionsWithServerGemini,
  isGeminiConfigured,
  type DifficultyLevel,
  type GenerateQuestionsInput,
} from './server/geminiQuestions.ts';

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

  // Allow cross-origin calls to /api/* when a static Netlify frontend points to this backend via VITE_API_BASE_URL
  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      runtime: 'express',
      activeRooms: rooms.size,
      geminiReady: isGeminiConfigured(),
    });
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
    const result = await generateQuestionsWithServerGemini((req.body || {}) as GenerateQuestionsInput);
    if (!result.ok) {
      res.status(result.status).json({ error: result.error });
      return;
    }
    res.json(result.data);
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
