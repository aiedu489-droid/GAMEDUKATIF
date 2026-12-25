import { DEFAULT_QUESTION_BANK, DEFAULT_STUDENTS } from '../data/questionBank';
import {
  CacheMetadata,
  GradeFilter,
  MatchPair,
  MultipleChoiceQuestion,
  QuestionBank,
  ScoreRecord,
  TrueFalseQuestion,
  WordScrambleItem,
} from '../types/game';

const BANK_KEY = 'cerdasgerak_question_bank_v2';
const CACHE_META_KEY = 'cerdasgerak_cache_meta_v1';
const SEEN_KEY = 'cerdasgerak_seen_questions_v1';
const SCORES_KEY = 'cerdasgerak_scores_v1';
const STUDENTS_KEY = 'cerdasgerak_students_v1';
const PROFILE_KEY = 'cerdasgerak_player_profile_v2';

export function loadQuestionBank(): QuestionBank {
  try {
    const raw = localStorage.getItem(BANK_KEY);
    if (!raw) return DEFAULT_QUESTION_BANK;
    const parsed = JSON.parse(raw) as Partial<QuestionBank>;
    return {
      trueFalse:
        Array.isArray(parsed.trueFalse) && parsed.trueFalse.length > 0
          ? parsed.trueFalse
          : DEFAULT_QUESTION_BANK.trueFalse,
      multipleChoice:
        Array.isArray(parsed.multipleChoice) && parsed.multipleChoice.length > 0
          ? parsed.multipleChoice
          : DEFAULT_QUESTION_BANK.multipleChoice,
      matchPairs:
        Array.isArray(parsed.matchPairs) && parsed.matchPairs.length >= 6
          ? parsed.matchPairs
          : DEFAULT_QUESTION_BANK.matchPairs,
      sortDecks:
        Array.isArray(parsed.sortDecks) && parsed.sortDecks.length > 0
          ? parsed.sortDecks
          : DEFAULT_QUESTION_BANK.sortDecks,
      wordScramble:
        Array.isArray(parsed.wordScramble) && parsed.wordScramble.length > 0
          ? parsed.wordScramble
          : DEFAULT_QUESTION_BANK.wordScramble,
      traceItems:
        Array.isArray(parsed.traceItems) && parsed.traceItems.length > 0
          ? parsed.traceItems
          : DEFAULT_QUESTION_BANK.traceItems,
    };
  } catch {
    return DEFAULT_QUESTION_BANK;
  }
}

export function saveQuestionBank(bank: QuestionBank): void {
  try {
    localStorage.setItem(BANK_KEY, JSON.stringify(bank));
    saveCacheMeta(computeCacheMeta(bank));
  } catch {
    // ignore quota errors
  }
}

export function resetQuestionBank(): QuestionBank {
  try {
    localStorage.removeItem(BANK_KEY);
    localStorage.removeItem(CACHE_META_KEY);
  } catch {
    // ignore
  }
  return DEFAULT_QUESTION_BANK;
}

export function computeCacheMeta(bank: QuestionBank): CacheMetadata {
  const allItems = [
    ...bank.trueFalse,
    ...bank.multipleChoice,
    ...bank.matchPairs,
    ...bank.wordScramble,
  ];
  const uploadedCount = allItems.filter((it) => it.source === 'upload').length;
  const geminiCount = allItems.filter((it) => it.source === 'gemini').length;
  return {
    lastUpdated: uploadedCount > 0 || geminiCount > 0 ? new Date().toISOString() : null,
    uploadedCount,
    geminiCount,
  };
}

export function loadCacheMeta(bank?: QuestionBank): CacheMetadata {
  try {
    const raw = localStorage.getItem(CACHE_META_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CacheMetadata;
      return {
        lastUpdated: parsed.lastUpdated || null,
        uploadedCount: Number(parsed.uploadedCount) || 0,
        geminiCount: Number(parsed.geminiCount) || 0,
      };
    }
  } catch {
    // ignore
  }
  return bank ? computeCacheMeta(bank) : { lastUpdated: null, uploadedCount: 0, geminiCount: 0 };
}

export function saveCacheMeta(meta: CacheMetadata): void {
  try {
    localStorage.setItem(CACHE_META_KEY, JSON.stringify(meta));
  } catch {
    // ignore
  }
}

export function clearCustomCachedQuestions(bank: QuestionBank): QuestionBank {
  const keepDefault = <T extends { source?: string }>(list: T[], fallback: T[]): T[] => {
    const filtered = list.filter((it) => it.source !== 'gemini' && it.source !== 'upload');
    return filtered.length > 0 ? filtered : fallback;
  };
  const next: QuestionBank = {
    trueFalse: keepDefault(bank.trueFalse, DEFAULT_QUESTION_BANK.trueFalse),
    multipleChoice: keepDefault(bank.multipleChoice, DEFAULT_QUESTION_BANK.multipleChoice),
    matchPairs: keepDefault(bank.matchPairs, DEFAULT_QUESTION_BANK.matchPairs),
    sortDecks: keepDefault(bank.sortDecks, DEFAULT_QUESTION_BANK.sortDecks),
    wordScramble: keepDefault(bank.wordScramble, DEFAULT_QUESTION_BANK.wordScramble),
    traceItems: bank.traceItems,
  };
  saveQuestionBank(next);
  return next;
}

export function loadSeenQuestionIds(): Set<string> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function markQuestionsSeen(ids: string[]): Set<string> {
  const current = loadSeenQuestionIds();
  ids.forEach((id) => {
    if (id) current.add(id);
  });
  const trimmed = Array.from(current).slice(-500);
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(trimmed));
  } catch {
    // ignore
  }
  return new Set(trimmed);
}

export function clearSeenQuestionIds(): Set<string> {
  try {
    localStorage.removeItem(SEEN_KEY);
  } catch {
    // ignore
  }
  return new Set();
}

export function mergeUploadedBank(
  current: QuestionBank,
  incoming: Partial<QuestionBank>,
  mode: 'merge' | 'replace' = 'merge'
): QuestionBank {
  const tagUpload = <T extends { source?: string; id?: string }>(arr: T[] | undefined, prefix: string): T[] => {
    if (!Array.isArray(arr)) return [];
    const stamp = Date.now();
    return arr.map((it, idx) => ({
      ...it,
      id: it.id || `up-${prefix}-${stamp}-${idx}`,
      source: 'upload' as const,
    }));
  };

  if (mode === 'replace') {
    const upTF = tagUpload(incoming.trueFalse, 'tf');
    const upMC = tagUpload(incoming.multipleChoice, 'mc');
    const upMP = tagUpload(incoming.matchPairs, 'mp');
    const upWS = tagUpload(incoming.wordScramble, 'ws');
    return {
      trueFalse: upTF.length > 0 ? upTF : current.trueFalse,
      multipleChoice: upMC.length > 0 ? upMC : current.multipleChoice,
      matchPairs: upMP.length >= 6 ? upMP : current.matchPairs,
      sortDecks: Array.isArray(incoming.sortDecks) && incoming.sortDecks.length > 0 ? incoming.sortDecks : current.sortDecks,
      wordScramble: upWS.length > 0 ? upWS : current.wordScramble,
      traceItems: Array.isArray(incoming.traceItems) && incoming.traceItems.length > 0 ? incoming.traceItems : current.traceItems,
    };
  }

  const dedupeByText = <T>(existing: T[], added: T[], getText: (item: T) => string): T[] => {
    const seen = new Set(existing.map((e) => getText(e).toLowerCase().trim()));
    const fresh = added.filter((a) => {
      const k = getText(a).toLowerCase().trim();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
    return [...fresh, ...existing];
  };

  return {
    trueFalse: dedupeByText(
      current.trueFalse,
      tagUpload(incoming.trueFalse, 'tf') as TrueFalseQuestion[],
      (q) => q.statement
    ),
    multipleChoice: dedupeByText(
      current.multipleChoice,
      tagUpload(incoming.multipleChoice, 'mc') as MultipleChoiceQuestion[],
      (q) => q.question
    ),
    matchPairs: dedupeByText(
      current.matchPairs,
      tagUpload(incoming.matchPairs, 'mp') as MatchPair[],
      (q) => `${q.prompt}|${q.match}`
    ),
    sortDecks:
      Array.isArray(incoming.sortDecks) && incoming.sortDecks.length > 0
        ? [...incoming.sortDecks, ...current.sortDecks]
        : current.sortDecks,
    wordScramble: dedupeByText(
      current.wordScramble,
      tagUpload(incoming.wordScramble, 'ws') as WordScrambleItem[],
      (q) => q.word
    ),
    traceItems: current.traceItems,
  };
}

export const TARGET_QUESTIONS_PER_SUBJECT_GAME = 100;

export function mergeGeneratedQuestions(
  current: QuestionBank,
  questionType: 'trueFalse' | 'multipleChoice' | 'matchPairs' | 'wordScramble',
  items: unknown[],
  replaceSeenIds?: Set<string>
): QuestionBank {
  const dedupePrepend = <T,>(base: T[], incoming: T[], getKey: (x: T) => string): T[] => {
    const existingKeys = new Set(base.map((x) => getKey(x).toLowerCase().trim()));
    const fresh: T[] = [];
    for (const item of incoming) {
      const k = getKey(item).toLowerCase().trim();
      if (!k || existingKeys.has(k)) continue;
      existingKeys.add(k);
      fresh.push(item);
    }
    return [...fresh, ...base];
  };

  if (questionType === 'trueFalse') {
    const base = replaceSeenIds
      ? current.trueFalse.filter((q) => !replaceSeenIds.has(q.id))
      : current.trueFalse;
    const incoming = items as TrueFalseQuestion[];
    return { ...current, trueFalse: dedupePrepend(base, incoming, (q) => q.statement) };
  }
  if (questionType === 'multipleChoice') {
    const base = replaceSeenIds
      ? current.multipleChoice.filter((q) => !replaceSeenIds.has(q.id))
      : current.multipleChoice;
    const incoming = items as MultipleChoiceQuestion[];
    return { ...current, multipleChoice: dedupePrepend(base, incoming, (q) => q.question) };
  }
  if (questionType === 'matchPairs') {
    const base = replaceSeenIds
      ? current.matchPairs.filter((q) => !replaceSeenIds.has(q.id))
      : current.matchPairs;
    const incoming = items as MatchPair[];
    return { ...current, matchPairs: dedupePrepend(base, incoming, (q) => `${q.prompt}|${q.match}`) };
  }
  const base = replaceSeenIds
    ? current.wordScramble.filter((q) => !replaceSeenIds.has(q.id))
    : current.wordScramble;
  const incoming = items as WordScrambleItem[];
  return { ...current, wordScramble: dedupePrepend(base, incoming, (q) => q.word) };
}

export function countBankBySubjectAndType(
  bank: QuestionBank,
  subject: string,
  questionType: 'trueFalse' | 'multipleChoice' | 'matchPairs' | 'wordScramble'
): number {
  const list = bank[questionType] as Array<{ subject: string }>;
  if (subject === 'Semua Mapel') return list.length;
  return list.filter((it) => it.subject.toLowerCase() === subject.toLowerCase()).length;
}

export interface GenerateGeminiPayload {
  questionType: 'trueFalse' | 'multipleChoice' | 'matchPairs' | 'wordScramble';
  subject: string;
  grade: string;
  difficulty: 'Mudah' | 'Sedang' | 'Sulit' | 'Ekstra Sulit' | 'Berjenjang';
  topic?: string;
  count: number;
  excludeStatements?: string[];
  sourceText?: string;
  fileData?: { mimeType: string; base64: string };
}

export function apiUrl(path: string): string {
  const rawBase =
    ((import.meta as { env?: Record<string, string | undefined> }).env?.VITE_API_BASE_URL || '')
      .trim()
      .replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return rawBase ? `${rawBase}${cleanPath}` : cleanPath;
}

export async function generateQuestionsWithGemini(
  payload: GenerateGeminiPayload
): Promise<{ questionType: GenerateGeminiPayload['questionType']; items: unknown[] }> {
  const res = await fetch(apiUrl('/api/gemini/generate-questions'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    throw new Error(
      'Backend Gemini belum aktif di host ini. Pastikan server berjalan atau fungsi Netlify + GEMINI_API_KEY sudah aktif.'
    );
  }
  const data = (await res.json().catch(() => ({}))) as {
    questionType?: GenerateGeminiPayload['questionType'];
    items?: unknown[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || `Gagal terhubung ke server Gemini (HTTP ${res.status}).`);
  }
  return {
    questionType: data.questionType || payload.questionType,
    items: Array.isArray(data.items) ? data.items : [],
  };
}

export function loadScores(): ScoreRecord[] {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveScoreRecord(record: Omit<ScoreRecord, 'id' | 'date'>): ScoreRecord[] {
  const existing = loadScores();
  const entry: ScoreRecord = {
    ...record,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
  };
  const next = [entry, ...existing].slice(0, 200);
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function clearScores(): void {
  try {
    localStorage.removeItem(SCORES_KEY);
  } catch {
    // ignore
  }
}

export function loadStudents(): string[] {
  try {
    const raw = localStorage.getItem(STUDENTS_KEY);
    if (!raw) return DEFAULT_STUDENTS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length >= 2 ? parsed : DEFAULT_STUDENTS;
  } catch {
    return DEFAULT_STUDENTS;
  }
}

export function saveStudents(names: string[]): void {
  try {
    localStorage.setItem(STUDENTS_KEY, JSON.stringify(names));
  } catch {
    // ignore
  }
}

export function loadPlayerProfile(): { name: string; className: string; grade: GradeFilter } {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) return { name: '', className: '', grade: 'Semua Jenjang' };
    const parsed = JSON.parse(raw);
    const gradeVal = parsed.grade;
    const validGrades: GradeFilter[] = ['Semua Jenjang', 'SD', 'SMP', 'SMA'];
    return {
      name: typeof parsed.name === 'string' ? parsed.name : '',
      className: typeof parsed.className === 'string' ? parsed.className : '',
      grade: validGrades.includes(gradeVal) ? gradeVal : 'Semua Jenjang',
    };
  } catch {
    return { name: '', className: '', grade: 'Semua Jenjang' };
  }
}

export function savePlayerProfile(name: string, className: string, grade: GradeFilter = 'Semua Jenjang'): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ name, className, grade }));
  } catch {
    // ignore
  }
}

export function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function downloadScoresCSV(records: ScoreRecord[], filename = 'rekap_skor_cerdasgerak.csv'): void {
  const escapeCSV = (val: string | number) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const header = ['Tanggal', 'Nama Siswa', 'Kelas', 'Jenjang', 'Mode Game', 'Skor', 'Jumlah Benar', 'Total Soal'];
  const rows = records.map((r) => [
    new Date(r.date).toLocaleString('id-ID'),
    r.playerName,
    r.className || '-',
    r.grade || '-',
    r.gameName,
    r.score,
    r.correctCount,
    r.totalCount,
  ]);
  const csv = [header, ...rows].map((row) => row.map(escapeCSV).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJSON(data: unknown, filename = 'bank_soal_cerdasgerak.json'): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateJempolStandaloneHTML(questions: TrueFalseQuestion[]): string {
  const safeQuestions = JSON.stringify(questions.slice(0, 20), null, 2);
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Game Benar/Salah Jempol — File Tunggal</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; background: #f4f7fb; color: #16233b; margin: 0; padding: 16px; }
  .wrap { max-width: 820px; margin: 0 auto; background: #fff; border: 1px solid #dce4ee; border-radius: 16px; padding: 24px; }
  h1 { margin: 0 0 8px; font-size: 24px; }
  .btn { font-size: 16px; font-weight: 700; padding: 12px 22px; border-radius: 12px; border: none; cursor: pointer; }
  .btn-primary { background: #2563eb; color: #fff; }
  .btn-true { background: #059669; color: #fff; flex: 1; }
  .btn-false { background: #dc2626; color: #fff; flex: 1; }
  .video-box { position: relative; background: #0f172a; border-radius: 14px; overflow: hidden; aspect-ratio: 16/9; margin: 16px 0; }
  video { width: 100%; height: 100%; object-fit: cover; transform: scaleX(-1); }
  .hud { display: flex; justify-content: space-between; font-weight: 700; margin-bottom: 12px; }
  .row { display: flex; gap: 12px; margin-top: 12px; }
  input { width: 100%; box-sizing: border-box; padding: 12px; font-size: 16px; border: 1px solid #cbd5e1; border-radius: 10px; margin-bottom: 12px; }
</style>
</head>
<body>
<div class="wrap">
  <h1>Benar / Salah Jempol (Versi HTML Tunggal)</h1>
  <p>Jempol ke atas = BENAR · Jempol ke bawah = SALAH (tahan 1,5 detik). Video hanya diproses di perangkat.</p>
  <div id="start">
    <input id="playerName" placeholder="Nama lengkap / panggilan siswa" />
    <button class="btn btn-primary" onclick="startGame()">Mulai Bermain</button>
  </div>
  <div id="play" style="display:none">
    <div class="hud"><span id="qIndex">Soal 1/10</span><span id="timer">15 dtk</span><span id="score">Skor: 0</span></div>
    <h2 id="questionText"></h2>
    <div class="video-box"><video id="cam" autoplay playsinline muted></video></div>
    <div id="status">Memuat kamera & MediaPipe...</div>
    <div class="row">
      <button class="btn btn-true" onclick="submitAnswer(true)">👍 BENAR</button>
      <button class="btn btn-false" onclick="submitAnswer(false)">👎 SALAH</button>
    </div>
    <p id="feedback"></p>
  </div>
  <div id="result" style="display:none">
    <h2 id="finalScore"></h2>
    <button class="btn btn-primary" onclick="downloadCSV()">Unduh CSV Skor</button>
    <button class="btn" onclick="location.reload()">Main Lagi</button>
  </div>
</div>
<script type="module">
import { FilesetResolver, GestureRecognizer } from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm/vision_bundle.mjs";
const BANK_SOAL = ${safeQuestions};
let deck = [], idx = 0, score = 0, timer = 15, iv = null, recognizer = null, locked = false, holdStart = 0, lastGest = '';
window.startGame = async () => {
  const name = document.getElementById('playerName').value.trim() || 'Siswa';
  window._player = name;
  deck = [...BANK_SOAL].sort(() => Math.random() - 0.5).slice(0, 10);
  document.getElementById('start').style.display = 'none';
  document.getElementById('play').style.display = 'block';
  showQ();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
    const v = document.getElementById('cam');
    v.srcObject = stream;
    const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm");
    recognizer = await GestureRecognizer.createFromOptions(vision, {
      baseOptions: { modelAssetPath: "https://storage.googleapis.com/mediapipe-models/gesture_recognizer/gesture_recognizer/float16/1/gesture_recognizer.task" },
      runningMode: "VIDEO", numHands: 1
    });
    document.getElementById('status').textContent = 'Kamera siap! Acungkan jempol.';
    loop();
  } catch (e) {
    document.getElementById('status').textContent = 'Kamera tidak aktif. Gunakan tombol BENAR / SALAH di bawah.';
  }
};
function loop() {
  const v = document.getElementById('cam');
  if (recognizer && v.readyState >= 2 && !locked) {
    const res = recognizer.recognizeForVideo(v, performance.now());
    const g = res.gestures?.[0]?.[0]?.categoryName || 'None';
    if (g === 'Thumb_Up' || g === 'Thumb_Down') {
      if (g !== lastGest) { lastGest = g; holdStart = performance.now(); }
      const pct = Math.min(100, Math.round(((performance.now() - holdStart) / 1500) * 100));
      document.getElementById('status').textContent = (g === 'Thumb_Up' ? '👍 BENAR' : '👎 SALAH') + ' (' + pct + '%)';
      if (performance.now() - holdStart >= 1500) submitAnswer(g === 'Thumb_Up');
    } else {
      lastGest = ''; holdStart = 0;
      document.getElementById('status').textContent = 'Gestur: ' + g;
    }
  }
  requestAnimationFrame(loop);
}
function showQ() {
  if (idx >= deck.length) return finish();
  locked = false; timer = 15;
  document.getElementById('qIndex').textContent = 'Soal ' + (idx + 1) + '/' + deck.length;
  document.getElementById('questionText').textContent = deck[idx].statement;
  document.getElementById('feedback').textContent = '';
  clearInterval(iv);
  iv = setInterval(() => {
    timer--; document.getElementById('timer').textContent = timer + ' dtk';
    if (timer <= 0) submitAnswer(null);
  }, 1000);
}
window.submitAnswer = (ans) => {
  if (locked) return;
  locked = true; clearInterval(iv);
  const ok = ans !== null && ans === deck[idx].answer;
  if (ok) score += 10;
  document.getElementById('score').textContent = 'Skor: ' + score;
  document.getElementById('feedback').textContent = (ok ? 'Benar! ' : 'Kurang tepat. ') + deck[idx].explanation;
  setTimeout(() => { idx++; showQ(); }, 2000);
};
function finish() {
  document.getElementById('play').style.display = 'none';
  document.getElementById('result').style.display = 'block';
  document.getElementById('finalScore').textContent = window._player + ' — Skor Akhir: ' + score;
  const saved = JSON.parse(localStorage.getItem('jempol_scores') || '[]');
  saved.push({ tanggal: new Date().toLocaleString('id-ID'), nama: window._player, skor: score });
  localStorage.setItem('jempol_scores', JSON.stringify(saved));
}
window.downloadCSV = () => {
  const saved = JSON.parse(localStorage.getItem('jempol_scores') || '[]');
  const csv = 'Tanggal,Nama,Skor\\n' + saved.map(r => \`"\${r.tanggal}","\${r.nama}",\${r.skor}\`).join('\\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'skor_jempol.csv'; a.click();
};
</script>
</body>
</html>`;
}

export function pickAutoPlayerNames(
  students: string[],
  count: number,
  preferredFirst?: string,
  randomize = false
): string[] {
  const cleanFirst = (preferredFirst || '').trim();
  const cleanRoster = students.map((s) => s.trim()).filter(Boolean);
  const pool = randomize ? shuffleArray(cleanRoster) : cleanRoster;
  const result: string[] = [];

  if (!randomize && cleanFirst && cleanFirst.toLowerCase() !== 'siswa') {
    result.push(cleanFirst);
  }

  for (const name of pool) {
    if (result.length >= count) break;
    if (!result.some((r) => r.toLowerCase() === name.toLowerCase())) {
      result.push(name);
    }
  }

  while (result.length < count) {
    result.push(`Pemain ${result.length + 1}`);
  }
  return result;
}

const AUTO_GEMINI_KEY = 'cerdasgerak_auto_gemini_v1';
const DIFFICULTY_TIER_KEY = 'cerdasgerak_difficulty_tier_v1';

export function loadAutoGeminiEnabled(): boolean {
  // Always locked ON so Gemini continuously generates questions across all subjects and games
  return true;
}

export function saveAutoGeminiEnabled(_enabled: boolean): void {
  try {
    localStorage.setItem(AUTO_GEMINI_KEY, '1');
  } catch {
    // ignore
  }
}

export function loadDifficultyTiers(): Record<string, number> {
  try {
    const raw = localStorage.getItem(DIFFICULTY_TIER_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function getNextGeminiDifficulty(
  subject: string,
  tiers: Record<string, number>
): 'Berjenjang' | 'Sedang' | 'Sulit' | 'Ekstra Sulit' {
  const tier = tiers[subject] || 0;
  if (tier <= 0) return 'Berjenjang';
  if (tier === 1) return 'Sedang';
  if (tier === 2) return 'Sulit';
  return 'Ekstra Sulit';
}

export function bumpDifficultyTier(subject: string): Record<string, number> {
  const tiers = loadDifficultyTiers();
  const next = { ...tiers, [subject]: (tiers[subject] || 0) + 1 };
  try {
    localStorage.setItem(DIFFICULTY_TIER_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}


