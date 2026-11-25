import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { soundFX } from '../utils/audio';

interface GameHudProps {
  title: string;
  playerName: string;
  progressLabel: string;
  score: number;
  timer?: number | null;
  extraMetric?: string;
  onExit: () => void;
}

export function GameHud({
  title,
  playerName,
  progressLabel,
  score,
  timer,
  extraMetric,
  onExit,
}: GameHudProps) {
  const [muted, setMuted] = useState(soundFX.isMuted());

  const handleMute = () => {
    setMuted(soundFX.toggleMute());
  };

  return (
    <header className="w-full max-w-6xl mx-auto px-4 pt-4 pb-2 flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onExit}
          className="inline-flex items-center gap-2 px-3.5 py-2.5 min-h-[44px] rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 hover:text-slate-900 font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Keluar</span>
        </button>
        <div className="min-w-0">
          <h1 className="font-display font-bold text-lg sm:text-xl text-[#16233B] truncate">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 truncate">
            <span>{playerName || 'Siswa'}</span>
            <span className="mx-1.5" aria-hidden="true">·</span>
            <span>{progressLabel}</span>
            {extraMetric ? (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span>{extraMetric}</span>
              </>
            ) : null}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        {typeof timer === 'number' && (
          <div className="text-right">
            <div className="text-[11px] font-medium text-slate-500">Waktu</div>
            <div
              className={`font-mono-num text-xl font-bold leading-tight ${
                timer <= 5 ? 'text-red-600' : 'text-[#16233B]'
              }`}
            >
              {timer}s
            </div>
          </div>
        )}

        <div className="h-8 w-px bg-slate-200" aria-hidden="true" />

        <div className="text-right">
          <div className="text-[11px] font-medium text-slate-500">Skor</div>
          <div className="font-mono-num text-xl font-bold text-blue-600 leading-tight">
            {score}
          </div>
        </div>

        <button
          type="button"
          onClick={handleMute}
          aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
          title={muted ? 'Aktifkan suara' : 'Bisukan suara'}
          className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>
    </header>
  );
}
