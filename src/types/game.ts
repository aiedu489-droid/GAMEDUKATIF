export type GameId =
  | 'jempol'
  | 'miring-kepala'
  | 'pindah-zona'
  | 'multiplayer-room'
  | 'tangkap'
  | 'tulis-udara'
  | 'pilihan-ganda'
  | 'cocok-kartu'
  | 'kelompok'
  | 'susun-kata'
  | 'roda-putar'
  | 'ular-tangga';

export type SubjectFilter =
  | 'Semua Mapel'
  | 'Matematika'
  | 'IPA'
  | 'Bahasa Indonesia'
  | 'Bahasa Inggris'
  | 'IPS & Sejarah'
  | 'PPKn';

export type GradeFilter = 'Semua Jenjang' | 'SD' | 'SMP' | 'SMA';

export type DifficultyLevel = 'Mudah' | 'Sedang' | 'Sulit';

export type QuestionSource = 'default' | 'gemini' | 'upload' | 'manual';

export interface GameMeta {
  id: GameId;
  number: number;
  title: string;
  shortDesc: string;
  usesCamera: boolean;
  multiplayerLabel?: string;
  difficulty: DifficultyLevel;
  controlHint: string;
  instructions: string[];
}

export interface TrueFalseQuestion {
  id: string;
  statement: string;
  answer: boolean;
  explanation: string;
  subject: string;
  grade: string;
  difficulty?: DifficultyLevel;
  source?: QuestionSource;
}

export interface MultipleChoiceQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  subject: string;
  grade: string;
  difficulty?: DifficultyLevel;
  source?: QuestionSource;
}

export interface MatchPair {
  id: string;
  prompt: string;
  match: string;
  subject: string;
  grade?: string;
  difficulty?: DifficultyLevel;
  source?: QuestionSource;
}

export interface SortItem {
  id: string;
  label: string;
  emoji: string;
  categoryIndex: 0 | 1 | 2;
}

export interface SortDeck {
  id: string;
  title: string;
  subject: string;
  grade?: string;
  categories: [string, string, string];
  items: SortItem[];
  source?: QuestionSource;
}

export interface WordScrambleItem {
  id: string;
  word: string;
  clue: string;
  emoji: string;
  subject: string;
  grade?: string;
  difficulty?: DifficultyLevel;
  source?: QuestionSource;
}

export interface TraceItem {
  id: string;
  char: string;
  label: string;
  hint: string;
}

export interface QuestionBank {
  trueFalse: TrueFalseQuestion[];
  multipleChoice: MultipleChoiceQuestion[];
  matchPairs: MatchPair[];
  sortDecks: SortDeck[];
  wordScramble: WordScrambleItem[];
  traceItems: TraceItem[];
}

export interface CacheMetadata {
  lastUpdated: string | null;
  uploadedCount: number;
  geminiCount: number;
}

export interface ScoreRecord {
  id: string;
  date: string;
  playerName: string;
  className: string;
  gameId: GameId;
  gameName: string;
  subject?: string;
  grade?: string;
  score: number;
  correctCount: number;
  totalCount: number;
}

export interface GameResult {
  score: number;
  correctCount: number;
  totalCount: number;
  summaryNote?: string;
  questionTypeForRefresh?: 'trueFalse' | 'multipleChoice' | 'matchPairs' | 'wordScramble';
}
