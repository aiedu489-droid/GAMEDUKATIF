import {
  BookOpen,
  Camera,
  Lock,
  MousePointerClick,
  Play,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { GAME_CATALOG, GRADE_LIST, SUBJECT_LIST } from '../data/questionBank';
import { GameId, GameMeta, GradeFilter, SubjectFilter } from '../types/game';
import { soundFX } from '../utils/audio';

interface TitleScreenProps {
  selectedGameId: GameId;
  onSelectGame: (id: GameId) => void;
  selectedSubject: SubjectFilter;
  onSelectSubject: (subject: SubjectFilter) => void;
  selectedGrade: GradeFilter;
  onSelectGrade: (grade: GradeFilter) => void;
  unseenCount: number;
  seenCount: number;
  exactBucketCount: number;
  targetPerBucket: number;
  autoGeminiNote: string;
  nextDifficultyLabel: string;
  playerName: string;
  classNameValue: string;
  students: string[];
  onChangeProfile: (name: string, className: string) => void;
  onStartGame: () => void;
  onJoinByCode: (code: string) => void;
  onCreateInviteRoom: () => void;
  onOpenTeacherMenu: (initialTab?: 'gemini' | 'soal') => void;
}

export function TitleScreen({
  selectedGameId,
  onSelectGame,
  selectedSubject,
  onSelectSubject,
  selectedGrade,
  onSelectGrade,
  unseenCount,
  seenCount,
  exactBucketCount,
  targetPerBucket,
  autoGeminiNote,
  nextDifficultyLabel,
  playerName,
  classNameValue,
  students,
  onChangeProfile,
  onStartGame,
  onJoinByCode,
  onCreateInviteRoom,
  onOpenTeacherMenu,
}: TitleScreenProps) {
  const [muted, setMuted] = useState(soundFX.isMuted());
  const [inviteCode, setInviteCode] = useState('');
  const activeGame: GameMeta =
    GAME_CATALOG.find((g) => g.id === selectedGameId) ?? GAME_CATALOG[0];

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        if (e.key === 'Enter') {
          e.preventDefault();
          onStartGame();
        }
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStartGame]);

  const handleToggleSound = () => {
    setMuted(soundFX.toggleMute());
  };

  return (
    <div className="min-h-screen w-full relative overflow-hidden bg-[#E7F4FC] flex flex-col justify-between">
      {/* Illustrated Key-Art Backdrop with calm left negative space */}
      <div className="absolute inset-0 pointer-events-none select-none">
        <img
          src="/src/assets/images/arena_title_backdrop_1795612530784.jpg"
          alt="Ilustrasi ruang kelas belajar interaktif di Indonesia"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-right opacity-90"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(244,247,251,0.96) 0%, rgba(244,247,251,0.90) 48%, rgba(244,247,251,0.35) 100%)',
          }}
        />
      </div>

      {/* Minimal Top Action Strip inside Game Shell */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm font-medium text-slate-600">
          <span>Paket Game Edukatif SD · SMP · SMA · Solo & Multiplayer</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={muted ? 'Aktifkan suara' : 'Bisukan suara'}
            className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/95 border border-slate-200 text-slate-700 hover:bg-white transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-5 h-5 text-slate-400" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => onOpenTeacherMenu('gemini')}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[#16233B] hover:bg-slate-800 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Buat Soal (Gemini)</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenTeacherMenu('soal')}
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white/95 border border-slate-200 text-[#16233B] hover:bg-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>Menu Guru</span>
          </button>
        </div>
      </div>

      {/* Main Title Stage */}
      <main className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 py-4 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Bespoke SVG Lockup + Player Setup + Primary CTA */}
        <div className="lg:col-span-6 space-y-4">
          <div>
            <svg
              viewBox="0 0 420 76"
              className="w-full max-w-[370px] h-auto"
              role="img"
              aria-label="CerdasGerak"
            >
              <rect x="2" y="10" width="54" height="54" rx="14" fill="#2563EB" />
              <path
                d="M20 44V30c0-1.6 1-3 2.5-3.6l5.6-10.2c.8-1.4 2.8-1.3 3.4.2.5 1.3.3 3-.4 4.4L29.5 25h8.7c2 0 3.5 1.8 3.1 3.8l-2 11.4c-.3 1.6-1.7 2.8-3.4 2.8H22.5c-1.4 0-2.5-1.1-2.5-2.5Z"
                fill="#FFFFFF"
              />
              <circle cx="48" cy="18" r="7" fill="#F59E0B" />
              <text
                x="72"
                y="46"
                fill="#16233B"
                fontFamily="Outfit, sans-serif"
                fontWeight="800"
                fontSize="40"
                letterSpacing="-0.03em"
              >
                CerdasGerak
              </text>
              <text
                x="74"
                y="65"
                fill="#475569"
                fontFamily="Plus Jakarta Sans, sans-serif"
                fontWeight="600"
                fontSize="13.5"
              >
                Kuis Gerak Kamera, Multiplayer & Multi-Mapel
              </text>
            </svg>
          </div>

          {/* Active Selected Game Brief */}
          <div className="bg-white/95 border border-slate-200 rounded-2xl p-5 space-y-3.5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-slate-500">
                  <span>{activeGame.number === 0 ? 'Live Room' : `Game ${activeGame.number}`}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{activeGame.multiplayerLabel || '1 Pemain'}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{selectedGrade}</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#16233B] mt-1">
                  {activeGame.title}
                </h2>
              </div>
              <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-blue-50 text-blue-600 shrink-0">
                {activeGame.usesCamera ? (
                  <Camera className="w-5 h-5" />
                ) : activeGame.multiplayerLabel?.includes('Multiplayer') ||
                  activeGame.multiplayerLabel?.includes('Pemain') ? (
                  <Users className="w-5 h-5" />
                ) : (
                  <MousePointerClick className="w-5 h-5" />
                )}
              </span>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">{activeGame.shortDesc}</p>

            <ul className="space-y-1.5 text-sm text-slate-700 pt-1 border-t border-slate-100">
              {activeGame.instructions.map((step, i) => (
                <li key={i} className="flex items-start gap-2.5">
                  <span className="font-mono-num text-xs font-bold text-blue-600 mt-0.5 shrink-0">
                    0{i + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            <div className="text-xs text-slate-600 pt-2 border-t border-slate-100 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  <strong className="text-[#16233B]">{unseenCount}</strong> soal baru
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{seenCount} sudah dikerjakan</span>
                </span>
                <span className="font-semibold text-blue-600">
                  Target: {nextDifficultyLabel}
                </span>
              </div>

              {/* Locked ON Auto-Gemini + 100-question progress */}
              <div className="p-2.5 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 select-none cursor-not-allowed">
                    <input
                      type="checkbox"
                      checked={true}
                      disabled={true}
                      readOnly
                      className="w-4 h-4 accent-blue-600"
                    />
                    <span className="text-xs font-semibold text-[#16233B] inline-flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Otomatis dibuatkan Gemini</span>
                    </span>
                  </label>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 whitespace-nowrap">
                    <Lock className="w-3 h-3" />
                    <span>Terkunci · {Math.min(exactBucketCount, targetPerBucket)}/{targetPerBucket}</span>
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-white overflow-hidden">
                  <div
                    className="h-full bg-blue-600 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, Math.round((exactBucketCount / Math.max(1, targetPerBucket)) * 100))}%`,
                    }}
                  />
                </div>
                {autoGeminiNote && (
                  <p className="text-[11px] font-medium text-blue-800">{autoGeminiNote}</p>
                )}
              </div>
            </div>

            {/* Player Name & Class */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="sm:col-span-2">
                <label htmlFor="player-name" className="block text-xs font-semibold text-slate-600 mb-1">
                  Nama Siswa / Panggilan
                </label>
                <input
                  id="player-name"
                  type="text"
                  list="title-student-roster"
                  value={playerName}
                  onChange={(e) => onChangeProfile(e.target.value, classNameValue)}
                  placeholder="Contoh: Budi atau Absen 07"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[#16233B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-sm font-medium"
                />
                {students.length > 0 && (
                  <datalist id="title-student-roster">
                    {students.map((st, idx) => (
                      <option key={`${st}-${idx}`} value={st} />
                    ))}
                  </datalist>
                )}
              </div>
              <div>
                <label htmlFor="player-class" className="block text-xs font-semibold text-slate-600 mb-1">
                  Kelas
                </label>
                <input
                  id="player-class"
                  type="text"
                  value={classNameValue}
                  onChange={(e) => onChangeProfile(playerName, e.target.value)}
                  placeholder="Misal: 5A / 8B"
                  className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-50 border border-slate-200 text-[#16233B] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white text-sm font-medium"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={onStartGame}
                className="flex-1 min-h-[54px] px-5 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-display font-bold text-base sm:text-lg inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Mulai Bermain</span>
              </button>
              <button
                type="button"
                onClick={onCreateInviteRoom}
                className="min-h-[54px] px-4 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                <span>Undang Perangkat Lain</span>
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const clean = inviteCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
                if (clean.length >= 4) {
                  onJoinByCode(clean);
                }
              }}
              className="pt-2.5 border-t border-slate-100 space-y-1.5"
            >
              <label
                htmlFor="quick-join-code"
                className="block text-xs font-semibold text-slate-600"
              >
                Punya kode undangan dari perangkat lain?
              </label>
              <div className="flex gap-2">
                <input
                  id="quick-join-code"
                  type="text"
                  maxLength={6}
                  value={inviteCode}
                  onChange={(e) =>
                    setInviteCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                  }
                  placeholder="MASUKKAN KODE (CONTOH: KLS482)"
                  className="flex-1 min-w-0 min-h-[44px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200 font-mono-num text-sm font-bold tracking-widest uppercase text-[#16233B] placeholder:tracking-normal placeholder:font-sans placeholder:font-medium placeholder:text-xs"
                />
                <button
                  type="submit"
                  disabled={inviteCode.trim().length < 4}
                  className="min-h-[44px] px-4 rounded-xl bg-[#16233B] hover:bg-slate-800 disabled:opacity-45 text-white font-display font-bold text-sm inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Users className="w-4 h-4" />
                  <span>Gabung</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right: Jenjang + Mapel Selector + Mode Picker Grid */}
        <div className="lg:col-span-6 space-y-3.5">
          {/* Jenjang & Mata Pelajaran Selector */}
          <div className="bg-white/95 border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm text-[#16233B]">
                  Pilih Jenjang Pendidikan
                </span>
                <span className="text-xs text-slate-500">Filter tingkat soal</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {GRADE_LIST.map((grade) => {
                  const active = grade === selectedGrade;
                  return (
                    <button
                      key={grade}
                      type="button"
                      onClick={() => onSelectGrade(grade)}
                      className={`px-2 py-2 min-h-[38px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'bg-[#16233B] text-white'
                          : 'bg-[#F4F7FB] border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {grade === 'Semua Jenjang' ? 'Semua' : grade}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm text-[#16233B]">
                  Pilih Mata Pelajaran
                </span>
                <span className="text-xs text-slate-500">Filter bank soal</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SUBJECT_LIST.map((subj) => {
                  const active = subj === selectedSubject;
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => onSelectSubject(subj)}
                      className={`px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-blue-600 text-white'
                          : 'bg-[#F4F7FB] border border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {subj}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="bg-white/90 border border-slate-200 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="font-display font-bold text-base text-[#16233B]">
                Pilih Mode Permainan ({GAME_CATALOG.length} Mode)
              </h3>
              <span className="text-xs text-slate-500">Solo & Multiplayer</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
              {GAME_CATALOG.map((game) => {
                const isSelected = game.id === selectedGameId;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => onSelectGame(game.id)}
                    className={`text-left p-3.5 min-h-[72px] rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-[#16233B] border-[#16233B] text-white'
                        : 'bg-white border-slate-200 text-[#16233B] hover:border-blue-400 hover:bg-blue-50/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className={`font-mono-num text-xs font-bold ${
                          isSelected ? 'text-amber-300' : 'text-blue-600'
                        }`}
                      >
                        {game.number === 0 ? 'LIVE' : `#${game.number}`}
                      </span>
                      <span
                        className={`text-[11px] font-medium truncate ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {game.multiplayerLabel || (game.usesCamera ? 'Kamera' : 'Sentuh')}
                      </span>
                    </div>
                    <div className="font-display font-bold text-sm sm:text-base mt-1 leading-snug">
                      {game.title}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>

      {/* Single Flat Control-Hint Line */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-8 pb-4 text-center sm:text-left">
        <p className="text-xs sm:text-sm text-slate-600 font-medium">
          {activeGame.controlHint} · Tekan Enter untuk mulai
        </p>
      </footer>
    </div>
  );
}
