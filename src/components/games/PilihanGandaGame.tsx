import { CheckCircle2, User, Users, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameResult, MultipleChoiceQuestion } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface PilihanGandaGameProps {
  playerName: string;
  questions: MultipleChoiceQuestion[];
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const TOTAL_ROUNDS = 10;
const QUESTION_SECONDS = 15;

export function PilihanGandaGame({
  playerName,
  questions,
  onFinish,
  onExit,
}: PilihanGandaGameProps) {
  const [mode, setMode] = useState<'solo' | 'duel'>('solo');
  const [deck] = useState<MultipleChoiceQuestion[]>(() =>
    shuffleArray(questions).slice(0, TOTAL_ROUNDS)
  );
  const [index, setIndex] = useState(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [correctCounts, setCorrectCounts] = useState<[number, number]>([0, 0]);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);
  const [resolved, setResolved] = useState(false);

  const activePlayer = mode === 'duel' ? index % 2 : 0;

  const scoresRef = useRef<[number, number]>([0, 0]);
  const correctsRef = useRef<[number, number]>([0, 0]);
  const timeRef = useRef(QUESTION_SECONDS);
  timeRef.current = timeLeft;

  const current = deck[index];

  const handleModeSwitch = (nextMode: 'solo' | 'duel') => {
    if (index > 0 || resolved) return;
    setMode(nextMode);
  };

  const handlePick = useCallback(
    (optIdx: number | null) => {
      if (resolved) return;
      setResolved(true);
      setPickedIndex(optIdx);

      const isCorrect = optIdx !== null && optIdx === current.correctIndex;
      if (isCorrect) {
        soundFX.playCorrect();
        const speedBonus = Math.ceil(timeRef.current / 3);
        const nextScores: [number, number] = [...scoresRef.current] as [number, number];
        const nextCorrects: [number, number] = [...correctsRef.current] as [number, number];
        nextScores[activePlayer] += 10 + speedBonus;
        nextCorrects[activePlayer] += 1;
        scoresRef.current = nextScores;
        correctsRef.current = nextCorrects;
        setScores(nextScores);
        setCorrectCounts(nextCorrects);
      } else {
        soundFX.playWrong();
      }
    },
    [activePlayer, current.correctIndex, resolved]
  );

  const handleNext = useCallback(() => {
    const nextIdx = index + 1;
    if (nextIdx >= deck.length) {
      soundFX.playWin();
      if (mode === 'duel') {
        const [s1, s2] = scoresRef.current;
        const winner =
          s1 === s2
            ? 'Hasil seri antara Pemain 1 dan Pemain 2!'
            : s1 > s2
            ? `${playerName || 'Pemain 1'} menang (${s1} vs ${s2})!`
            : `Pemain 2 menang (${s2} vs ${s1})!`;
        onFinish({
          score: Math.max(s1, s2),
          correctCount: correctsRef.current[0] + correctsRef.current[1],
          totalCount: deck.length,
          summaryNote: winner,
        });
      } else {
        onFinish({
          score: scoresRef.current[0],
          correctCount: correctsRef.current[0],
          totalCount: deck.length,
          summaryNote: 'Kuis Pilihan Ganda selesai dengan bonus kecepatan!',
        });
      }
      return;
    }
    setIndex(nextIdx);
    setTimeLeft(QUESTION_SECONDS);
    setPickedIndex(null);
    setResolved(false);
  }, [deck.length, index, mode, onFinish, playerName]);

  useEffect(() => {
    if (resolved) return;
    const iv = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(iv);
          handlePick(null);
          return 0;
        }
        if (prev <= 6) soundFX.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [resolved, index, handlePick]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (resolved) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleNext();
        }
        return;
      }
      const map: Record<string, number> = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
      const idxPicked = map[e.key.toLowerCase()];
      if (typeof idxPicked === 'number') {
        e.preventDefault();
        handlePick(idxPicked);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [resolved, handlePick, handleNext]);

  const activeName =
    mode === 'duel'
      ? activePlayer === 0
        ? playerName || 'Pemain 1'
        : 'Pemain 2'
      : playerName;

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title={mode === 'duel' ? 'Duel Pilihan Ganda (2P)' : 'Kuis Pilihan Ganda'}
        playerName={activeName}
        progressLabel={`Soal ${index + 1}/${deck.length}`}
        score={scores[activePlayer]}
        timer={!resolved ? timeLeft : null}
        extraMetric={current.subject}
        onExit={onExit}
      />

      <main className="w-full max-w-4xl mx-auto px-4 flex-1 flex flex-col justify-center gap-4 py-2">
        {/* Solo / Duel 2P Switcher (available at start) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 bg-white border border-slate-200 rounded-xl">
            <button
              type="button"
              disabled={index > 0 || resolved}
              onClick={() => handleModeSwitch('solo')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'solo' ? 'bg-[#16233B] text-white' : 'text-slate-600'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>1 Pemain</span>
            </button>
            <button
              type="button"
              disabled={index > 0 || resolved}
              onClick={() => handleModeSwitch('duel')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${
                mode === 'duel' ? 'bg-[#16233B] text-white' : 'text-slate-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Duel 2 Pemain</span>
            </button>
          </div>

          {mode === 'duel' && (
            <div className="flex items-center gap-4 text-xs sm:text-sm font-bold">
              <span className={activePlayer === 0 ? 'text-blue-600' : 'text-slate-500'}>
                {playerName || 'Pemain 1'}: {scores[0]} ({correctCounts[0]})
              </span>
              <span className={activePlayer === 1 ? 'text-blue-600' : 'text-slate-500'}>
                Pemain 2: {scores[1]} ({correctCounts[1]})
              </span>
            </div>
          )}
        </div>

        <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-2">
          <div className="text-xs font-semibold text-slate-500">
            {mode === 'duel' ? `Giliran ${activeName} · ` : ''}Soal {index + 1} · {current.subject} · {current.grade}
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16233B] leading-snug">
            {current.question}
          </h2>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {current.options.map((option, i) => {
            const letter = ['A', 'B', 'C', 'D'][i];
            const isCorrectOpt = i === current.correctIndex;
            const isPicked = pickedIndex === i;

            let cardStyle =
              'bg-white border-slate-200 text-[#16233B] hover:border-blue-500 hover:bg-blue-50/40';
            if (resolved) {
              if (isCorrectOpt) {
                cardStyle = 'bg-emerald-50 border-emerald-500 text-emerald-900';
              } else if (isPicked) {
                cardStyle = 'bg-red-50 border-red-500 text-red-900';
              } else {
                cardStyle = 'bg-white border-slate-200 text-slate-400';
              }
            }

            return (
              <button
                key={letter}
                type="button"
                disabled={resolved}
                onClick={() => handlePick(i)}
                className={`min-h-[68px] p-4 rounded-2xl border-2 text-left flex items-center gap-3.5 transition-all cursor-pointer ${cardStyle}`}
              >
                <span
                  className={`w-10 h-10 rounded-xl font-display font-bold text-base inline-flex items-center justify-center shrink-0 ${
                    resolved && isCorrectOpt
                      ? 'bg-emerald-600 text-white'
                      : resolved && isPicked
                      ? 'bg-red-600 text-white'
                      : 'bg-slate-100 text-[#16233B]'
                  }`}
                >
                  {letter}
                </span>
                <span className="font-semibold text-sm sm:text-base leading-snug">{option}</span>
              </button>
            );
          })}
        </section>

        {resolved && (
          <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              {pickedIndex === current.correctIndex ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-6 h-6 text-red-600 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <p className="font-display font-bold text-base text-[#16233B]">
                  {pickedIndex === null
                    ? 'Waktu Habis!'
                    : pickedIndex === current.correctIndex
                    ? 'Benar! Bonus kecepatan ditambahkan.'
                    : 'Jawaban kurang tepat.'}
                </p>
                <p className="text-sm text-slate-600">{current.explanation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer"
            >
              {index + 1 >= deck.length ? 'Lihat Hasil' : 'Soal Berikutnya'}
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
