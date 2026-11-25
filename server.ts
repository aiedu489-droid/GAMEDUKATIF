import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';

interface ServerQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  subject: string;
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
  subject: string;
  phase: RoomPhase;
  players: Map<string, RoomPlayer>;
  questions: ServerQuestion[];
  questionIndex: number;
  questionStartedAt: number;
  roundSeconds: number;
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
        ...(room.phase === 'REVEAL' || room.phase === 'FINISHED'
          ? { correctIndex: q.correctIndex, explanation: q.explanation }
          : {}),
      }
    : null;

  return {
    code: room.code,
    hostId: room.hostId,
    subject: room.subject,
    phase: room.phase,
    questionIndex: room.questionIndex,
    totalQuestions: room.questions.length,
    roundSeconds: room.roundSeconds,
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
  room.questionIndex = index;
  room.phase = 'QUESTION';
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
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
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
        const rawQuestions = Array.isArray(msg.questions) ? msg.questions : [];
        const questions: ServerQuestion[] = rawQuestions
          .filter(
            (q): q is ServerQuestion =>
              Boolean(q) &&
              typeof q === 'object' &&
              typeof (q as ServerQuestion).question === 'string' &&
              Array.isArray((q as ServerQuestion).options) &&
              (q as ServerQuestion).options.length === 4 &&
              typeof (q as ServerQuestion).correctIndex === 'number'
          )
          .slice(0, 15);

        if (!playerId || questions.length === 0) {
          sendError(ws, 'Gagal membuat room: soal tidak tersedia.');
          return;
        }

        const code = generateRoomCode();
        const room: RoomState = {
          code,
          hostId: playerId,
          subject,
          phase: 'LOBBY',
          players: new Map(),
          questions,
          questionIndex: 0,
          questionStartedAt: 0,
          roundSeconds: 15,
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

      if (type === 'room:join') {
        const code = String(msg.roomCode || '').trim().toUpperCase();
        const playerId = String(msg.playerId || '').trim();
        const playerName = String(msg.playerName || 'Siswa').trim().slice(0, 40) || 'Siswa';
        const className = String(msg.className || '').trim().slice(0, 20);
        const room = rooms.get(code);

        if (!room) {
          sendError(ws, `Room "${code}" tidak ditemukan. Periksa kembali kode room.`);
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
        if (qIdx !== room.questionIndex || optIdx < 0 || optIdx > 3) return;

        const currentQ = room.questions[room.questionIndex];
        player.answeredCurrent = true;
        player.lastPick = optIdx;

        if (optIdx === currentQ.correctIndex) {
          const elapsedSec = Math.max(0, (Date.now() - room.questionStartedAt) / 1000);
          const remaining = Math.max(0, room.roundSeconds - elapsedSec);
          const speedBonus = Math.ceil(remaining / 3);
          const gained = 10 + speedBonus;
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
          player.connected = false;
          broadcastRoom(room);
        }
      }
      clients.delete(ws);
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`CerdasGerak server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
