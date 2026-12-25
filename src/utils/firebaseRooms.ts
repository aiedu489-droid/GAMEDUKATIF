import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export type RoomMode = 'multipleChoice' | 'trueFalse';
export type RoomPhase = 'LOBBY' | 'QUESTION' | 'REVEAL' | 'FINISHED';

export interface RoomQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  subject: string;
  grade?: string;
  difficulty?: string;
}

export interface FirestoreRoomDoc {
  code: string;
  hostId: string;
  mode: RoomMode;
  subject: string;
  grade: string;
  phase: RoomPhase;
  questionIndex: number;
  totalQuestions: number;
  roundSeconds: number;
  questionStartedAtMs: number;
  questions: RoomQuestion[];
}

export interface FirestorePlayerDoc {
  id: string;
  name: string;
  className: string;
  score: number;
  correctCount: number;
  lastQuestionIndex: number;
  lastPick: number;
  lastPoints: number;
  connected: boolean;
}

const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_CODE_REGEX = /^[A-Z0-9]{4,8}$/;
const ID_REGEX = /^[a-zA-Z0-9_-]{4,64}$/;

export function normalizeRoomCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

export function isValidRoomCodeClient(code: string): boolean {
  return ROOM_CODE_REGEX.test(code);
}

export function generateRoomCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
  }
  return code;
}

export function getLevelMeta(qIdx: number, total: number): { levelNumber: number; levelLabel: string } {
  const safeTotal = Math.max(1, total);
  const ratio = qIdx / safeTotal;
  if (ratio < 0.34) return { levelNumber: 1, levelLabel: 'Mudah' };
  if (ratio < 0.67) return { levelNumber: 2, levelLabel: 'Sedang' };
  if (ratio < 0.85) return { levelNumber: 3, levelLabel: 'Sulit' };
  return { levelNumber: 4, levelLabel: 'Ekstra Sulit' };
}

function clampStr(val: unknown, max: number, fallback = ''): string {
  const clean = typeof val === 'string' ? val.trim() : fallback;
  return clean.slice(0, max);
}

export function sanitizeQuestions(rawQuestions: Array<Partial<RoomQuestion>>): RoomQuestion[] {
  const sanitized = rawQuestions.slice(0, 20).map((q, idx) => {
    const rawOpts = Array.isArray(q.options) && q.options.length >= 2 ? q.options.slice(0, 4) : ['BENAR', 'SALAH'];
    const options = rawOpts.map((o, oIdx) => clampStr(o, 200, `Opsi ${oIdx + 1}`) || `Opsi ${oIdx + 1}`);
    const correctIndex =
      typeof q.correctIndex === 'number' && Number.isInteger(q.correctIndex)
        ? Math.max(0, Math.min(options.length - 1, q.correctIndex))
        : 0;
    const item: RoomQuestion = {
      id: clampStr(q.id, 100, `q-${Date.now()}-${idx}`) || `q-${Date.now()}-${idx}`,
      question: clampStr(q.question, 500, 'Pertanyaan kuis') || 'Pertanyaan kuis',
      options,
      correctIndex,
      explanation: clampStr(q.explanation, 600, ''),
      subject: clampStr(q.subject, 60, 'Umum') || 'Umum',
    };
    const grade = clampStr(q.grade, 40, '');
    if (grade) item.grade = grade;
    const difficulty = clampStr(q.difficulty, 40, '');
    if (difficulty) item.difficulty = difficulty;
    return item;
  });
  return sanitized.length > 0
    ? sanitized
    : [
        {
          id: 'fallback-1',
          question: 'Berapa hasil dari 2 + 2?',
          options: ['3', '4', '5', '6'],
          correctIndex: 1,
          explanation: '2 ditambah 2 sama dengan 4.',
          subject: 'Matematika',
          grade: 'SD',
          difficulty: 'Mudah',
        },
      ];
}

function sanitizePlayerName(name: string): string {
  const trimmed = clampStr(name, 60, 'Siswa');
  return trimmed || 'Siswa';
}

function sanitizeClassName(className: string): string {
  return clampStr(className, 40, '');
}

function sanitizePlayerId(playerId: string): string {
  const clean = playerId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
  if (ID_REGEX.test(clean)) return clean;
  return `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export async function createCloudRoom(params: {
  hostId: string;
  hostName: string;
  hostClassName: string;
  subject: string;
  grade: string;
  mode: RoomMode;
  questions: Array<Partial<RoomQuestion>>;
  roundSeconds?: number;
}): Promise<string> {
  const safeHostId = sanitizePlayerId(params.hostId);
  const safeQuestions = sanitizeQuestions(params.questions);
  const safeSubject = clampStr(params.subject, 60, 'Semua Mapel') || 'Semua Mapel';
  const safeGrade = clampStr(params.grade, 40, 'Semua Jenjang') || 'Semua Jenjang';
  const roundSeconds = Math.max(5, Math.min(60, Math.round(params.roundSeconds ?? 15)));

  let roomCode = generateRoomCode();
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const existingSnap = await getDoc(doc(db, 'rooms', roomCode));
      if (!existingSnap.exists()) break;
      roomCode = generateRoomCode();
    } catch {
      break;
    }
  }

  const roomPath = `rooms/${roomCode}`;
  const playerPath = `rooms/${roomCode}/players/${safeHostId}`;

  try {
    await setDoc(doc(db, 'rooms', roomCode), {
      code: roomCode,
      hostId: safeHostId,
      mode: params.mode,
      subject: safeSubject,
      grade: safeGrade,
      phase: 'LOBBY',
      questionIndex: 0,
      totalQuestions: safeQuestions.length,
      roundSeconds,
      questionStartedAtMs: 0,
      questions: safeQuestions,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, roomPath);
  }

  try {
    await setDoc(doc(db, 'rooms', roomCode, 'players', safeHostId), {
      id: safeHostId,
      name: sanitizePlayerName(params.hostName),
      className: sanitizeClassName(params.hostClassName),
      score: 0,
      correctCount: 0,
      lastQuestionIndex: -1,
      lastPick: -1,
      lastPoints: 0,
      connected: true,
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, playerPath);
  }

  return roomCode;
}

export async function joinCloudRoom(params: {
  roomCode: string;
  playerId: string;
  playerName: string;
  className: string;
}): Promise<{ ok: boolean; error?: string; roomCode?: string }> {
  const code = normalizeRoomCode(params.roomCode);
  if (!isValidRoomCodeClient(code)) {
    return { ok: false, error: 'Kode room tidak valid. Gunakan 4–8 huruf atau angka.' };
  }

  const safePlayerId = sanitizePlayerId(params.playerId);
  const roomPath = `rooms/${code}`;
  let roomSnap;
  try {
    roomSnap = await getDoc(doc(db, 'rooms', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, roomPath);
  }

  if (!roomSnap.exists()) {
    return {
      ok: false,
      error: `Room "${code}" tidak ditemukan. Periksa kembali kode undangan dari host.`,
    };
  }

  const playerRef = doc(db, 'rooms', code, 'players', safePlayerId);
  const playerPath = `rooms/${code}/players/${safePlayerId}`;
  try {
    const existingPlayer = await getDoc(playerRef);
    if (existingPlayer.exists()) {
      await updateDoc(playerRef, {
        name: sanitizePlayerName(params.playerName),
        className: sanitizeClassName(params.className),
        connected: true,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(playerRef, {
        id: safePlayerId,
        name: sanitizePlayerName(params.playerName),
        className: sanitizeClassName(params.className),
        score: 0,
        correctCount: 0,
        lastQuestionIndex: -1,
        lastPick: -1,
        lastPoints: 0,
        connected: true,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, playerPath);
  }

  return { ok: true, roomCode: code };
}

export function subscribeCloudRoom(
  roomCode: string,
  onRoom: (room: FirestoreRoomDoc | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}`;
  return onSnapshot(
    doc(db, 'rooms', code),
    (snap) => {
      if (!snap.exists()) {
        onRoom(null);
        return;
      }
      const d = snap.data();
      onRoom({
        code: String(d.code || code),
        hostId: String(d.hostId || ''),
        mode: d.mode === 'trueFalse' ? 'trueFalse' : 'multipleChoice',
        subject: String(d.subject || 'Semua Mapel'),
        grade: String(d.grade || 'Semua Jenjang'),
        phase:
          d.phase === 'QUESTION' || d.phase === 'REVEAL' || d.phase === 'FINISHED'
            ? d.phase
            : 'LOBBY',
        questionIndex: Number.isInteger(d.questionIndex) ? d.questionIndex : 0,
        totalQuestions: Number.isInteger(d.totalQuestions) ? d.totalQuestions : 1,
        roundSeconds: Number.isInteger(d.roundSeconds) ? d.roundSeconds : 15,
        questionStartedAtMs: Number(d.questionStartedAtMs) || 0,
        questions: Array.isArray(d.questions) ? (d.questions as RoomQuestion[]) : [],
      });
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeCloudPlayers(
  roomCode: string,
  onPlayers: (players: FirestorePlayerDoc[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}/players`;
  const q = query(collection(db, 'rooms', code, 'players'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      const list: FirestorePlayerDoc[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: String(d.id || docSnap.id),
          name: String(d.name || 'Siswa'),
          className: String(d.className || ''),
          score: Number(d.score) || 0,
          correctCount: Number(d.correctCount) || 0,
          lastQuestionIndex: typeof d.lastQuestionIndex === 'number' ? d.lastQuestionIndex : -1,
          lastPick: typeof d.lastPick === 'number' ? d.lastPick : -1,
          lastPoints: Number(d.lastPoints) || 0,
          connected: d.connected !== false,
        };
      });
      list.sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.correctCount !== a.correctCount) return b.correctCount - a.correctCount;
        return a.name.localeCompare(b.name);
      });
      onPlayers(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function renameCloudPlayer(
  roomCode: string,
  playerId: string,
  name: string,
  className: string
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}/players/${playerId}`;
  try {
    await updateDoc(doc(db, 'rooms', code, 'players', playerId), {
      name: sanitizePlayerName(name),
      className: sanitizeClassName(className),
      connected: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function leaveCloudRoom(roomCode: string, playerId: string, isHost: boolean): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}/players/${playerId}`;
  try {
    if (isHost) {
      await updateDoc(doc(db, 'rooms', code, 'players', playerId), {
        connected: false,
        updatedAt: serverTimestamp(),
      });
    } else {
      await deleteDoc(doc(db, 'rooms', code, 'players', playerId));
    }
  } catch {
    // ignore cleanup failures on exit
  }
}

export async function startCloudGame(roomCode: string): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}`;
  try {
    await updateDoc(doc(db, 'rooms', code), {
      phase: 'QUESTION',
      questionIndex: 0,
      questionStartedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function revealCloudQuestion(roomCode: string, questionIndex: number): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}`;
  try {
    await updateDoc(doc(db, 'rooms', code), {
      phase: 'REVEAL',
      questionIndex,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function nextCloudQuestion(
  roomCode: string,
  nextIndex: number,
  totalQuestions: number
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}`;
  try {
    if (nextIndex >= totalQuestions) {
      await updateDoc(doc(db, 'rooms', code), {
        phase: 'FINISHED',
        questionIndex: Math.max(0, totalQuestions - 1),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'rooms', code), {
        phase: 'QUESTION',
        questionIndex: nextIndex,
        questionStartedAtMs: Date.now(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function replaceCloudQuestions(
  roomCode: string,
  questions: Array<Partial<RoomQuestion>>,
  players: FirestorePlayerDoc[]
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const safeQuestions = sanitizeQuestions(questions);
  const path = `rooms/${code}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'rooms', code), {
      questions: safeQuestions,
      totalQuestions: safeQuestions.length,
      questionIndex: 0,
      phase: 'LOBBY',
      questionStartedAtMs: 0,
      updatedAt: serverTimestamp(),
    });
    for (const p of players) {
      batch.update(doc(db, 'rooms', code, 'players', p.id), {
        score: 0,
        correctCount: 0,
        lastQuestionIndex: -1,
        lastPick: -1,
        lastPoints: 0,
        connected: p.connected,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function restartCloudGame(
  roomCode: string,
  players: FirestorePlayerDoc[]
): Promise<void> {
  const code = normalizeRoomCode(roomCode);
  const path = `rooms/${code}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'rooms', code), {
      phase: 'QUESTION',
      questionIndex: 0,
      questionStartedAtMs: Date.now(),
      updatedAt: serverTimestamp(),
    });
    for (const p of players) {
      batch.update(doc(db, 'rooms', code, 'players', p.id), {
        score: 0,
        correctCount: 0,
        lastQuestionIndex: -1,
        lastPick: -1,
        lastPoints: 0,
        connected: p.connected,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitCloudAnswer(params: {
  room: FirestoreRoomDoc;
  player: FirestorePlayerDoc;
  optionIndex: number;
  timeLeftSeconds: number;
}): Promise<number> {
  const { room, player, optionIndex, timeLeftSeconds } = params;
  if (player.lastQuestionIndex === room.questionIndex) return player.lastPoints;

  const q = room.questions[room.questionIndex];
  const isCorrect = q && optionIndex === q.correctIndex;
  const { levelNumber } = getLevelMeta(room.questionIndex, room.totalQuestions);
  const speedBonus = Math.max(0, Math.round(timeLeftSeconds * 4));
  const earned = isCorrect ? Math.min(5000, 80 + levelNumber * 20 + speedBonus) : 0;

  const path = `rooms/${room.code}/players/${player.id}`;
  try {
    await updateDoc(doc(db, 'rooms', room.code, 'players', player.id), {
      score: Math.min(100000, player.score + earned),
      correctCount: Math.min(50, player.correctCount + (isCorrect ? 1 : 0)),
      lastQuestionIndex: room.questionIndex,
      lastPick: Math.max(-1, Math.min(3, optionIndex)),
      lastPoints: earned,
      connected: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }

  return earned;
}
