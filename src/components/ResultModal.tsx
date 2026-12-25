import { Download, Home, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import { GameResult, ScoreRecord } from '../types/game';
import { downloadScoresCSV } from '../utils/storage';

interface ResultModalProps {
  gameTitle: string;
  playerName: string;
  classNameValue: string;
  result: GameResult;
  allScores: ScoreRecord[];
  isRefreshingQuestions?: boolean;
  refreshError?: string;
  autoRefreshNotice?: string;
  nextDifficultyLabel?: string;
  onRefreshWithGemini?: () => void;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

export function ResultModal({
  gameTitle,
  playerName,
  classNameValue,
  result,
  allScores,
  isRefreshingQuestions = false,
  refreshError = '',
  autoRefreshNotice = '',
  nextDifficultyLabel = 'Lebih Sulit',
  onRefreshWithGemini,
  onPlayAgain,
  onBackHome,
}: ResultModalProps) {
  const accuracy =
    result.totalCount > 0 ? Math.round((result.correctCount / result.totalCount) * 100) : 100;

  return (
    <div className="fixed inset-0 z-50 bg-[#16233B]/70 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-4">
          <img
            src="/src/assets/images/mascot_trophy_emblem_1795612530237.jpg"
            alt="Piala pencapaian permainan"
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-2xl object-cover border border-slate-200 shrink-0"
          />
          <div>
            <p className="text-xs font-medium text-slate-500">
              <span>{gameTitle}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{playerName || 'Siswa'}</span>
              {classNameValue ? (
                <>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>Kelas {classNameValue}</span>
                </>
              ) : null}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#16233B] mt-1">
              Permainan Selesai!
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 text-center">
          <div>
            <div className="text-xs font-medium text-slate-500">Skor Akhir</div>
            <div className="font-mono-num text-2xl font-bold text-blue-600 mt-1">
              {result.score}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Benar</div>
            <div className="font-mono-num text-2xl font-bold text-emerald-600 mt-1">
              {result.correctCount}/{result.totalCount}
            </div>
          </div>
          <div>
            <div className="text-xs font-medium text-slate-500">Ketepatan</div>
            <div className="font-mono-num text-2xl font-bold text-[#16233B] mt-1">
              {accuracy}%
            </div>
          </div>
        </div>

        {result.summaryNote && (
          <p className="text-sm text-slate-600 text-center">{result.summaryNote}</p>
        )}

        {autoRefreshNotice && !refreshError && (
          <p className="text-xs font-medium text-blue-800 bg-blue-50 border border-blue-200 rounded-xl p-3 text-center">
            {autoRefreshNotice}
          </p>
        )}

        {refreshError && (
          <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl p-3 text-center">
            {refreshError}
          </p>
        )}

        {onRefreshWithGemini && (
          <button
            type="button"
            disabled={isRefreshingQuestions}
            onClick={onRefreshWithGemini}
            className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#16233B] hover:bg-slate-800 disabled:opacity-60 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {isRefreshingQuestions ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Gemini sedang membuat soal lebih sulit...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-300" />
                <span>Buat Soal Baru ({nextDifficultyLabel}) dengan Gemini</span>
              </>
            )}
          </button>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            disabled={isRefreshingQuestions}
            onClick={onPlayAgain}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Main Lagi</span>
          </button>
          <button
            type="button"
            onClick={() => downloadScoresCSV(allScores)}
            className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-[#16233B] font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-4 h-4 text-emerald-600" />
            <span>Unduh CSV</span>
          </button>
          <button
            type="button"
            onClick={onBackHome}
            className="min-h-[48px] px-4 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Beranda</span>
          </button>
        </div>
      </div>
    </div>
  );
}
