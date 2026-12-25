import { RotateCw } from 'lucide-react';
import { useState } from 'react';
import { buildProgressiveDeck, getLevelForIndex } from '../../data/questionBank';
import { GameResult, MultipleChoiceQuestion } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { GameHud } from '../GameHud';

interface RodaPutarGameProps {
  playerName: string;
  students: string[];
  questions: MultipleChoiceQuestion[];
  seenIds: Set<string>;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const SLICE_COLORS = ['#2563EB', '#059669', '#D97706', '#0F766E', '#4F46E5', '#DC2626'];

export function RodaPutarGame({
  playerName,
  students,
  questions,
  seenIds,
  onQuestionsSeen,
  onFinish,
  onExit,
}: RodaPutarGameProps) {
  const [wheelMode, setWheelMode] = useState<'nomor' | 'siswa'>('nomor');
  const [remainingSlices, setRemainingSlices] = useState<string[]>(() =>
    Array.from({ length: 8 }, (_, i) => `Soal ${i + 1}`)
  );
  const [questionDeck] = useState<MultipleChoiceQuestion[]>(() =>
    buildProgressiveDeck(questions, seenIds, Math.max(10, questions.length))
  );
  const [qCursor, setQCursor] = useState(0);

  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [activeSlice, setActiveSlice] = useState<string | null>(null);
  const [pickedChoice, setPickedChoice] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [roundsDone, setRoundsDone] = useState(0);

  const totalPlanned = wheelMode === 'nomor' ? 8 : Math.min(8, students.length);
  const levelMeta = getLevelForIndex(roundsDone, totalPlanned);

  const switchMode = (mode: 'nomor' | 'siswa') => {
    if (spinning || activeSlice) return;
    setWheelMode(mode);
    if (mode === 'nomor') {
      setRemainingSlices(Array.from({ length: 8 }, (_, i) => `Soal ${i + 1}`));
    } else {
      setRemainingSlices(students.slice(0, 10));
    }
    setScore(0);
    setCorrectCount(0);
    setRoundsDone(0);
  };

  const handleSpin = () => {
    if (spinning || activeSlice || remainingSlices.length === 0) return;
    soundFX.playDice();
    setSpinning(true);

    const n = remainingSlices.length;
    const chosenIndex = Math.floor(Math.random() * n);
    const sliceAngle = 360 / n;
    // Pointer is at top (0 deg / 360 deg). To land chosenIndex under top pointer:
    const targetSliceCenter = chosenIndex * sliceAngle + sliceAngle / 2;
    const extraTurns = 360 * 5;
    const nextRotation = rotation + extraTurns + (360 - (rotation % 360)) + (360 - targetSliceCenter);

    setRotation(nextRotation);
    setTimeout(() => {
      setSpinning(false);
      setActiveSlice(remainingSlices[chosenIndex]);
      setPickedChoice(null);
      soundFX.playLock();
    }, 3100);
  };

  const currentQuestion = questionDeck[qCursor % questionDeck.length];

  const handleAnswer = (optIdx: number) => {
    if (pickedChoice !== null) return;
    setPickedChoice(optIdx);
    onQuestionsSeen([currentQuestion.id]);
    const isCorrect = optIdx === currentQuestion.correctIndex;
    if (isCorrect) {
      soundFX.playCorrect();
      setScore((s) => s + levelMeta.basePoints);
      setCorrectCount((c) => c + 1);
    } else {
      soundFX.playWrong();
    }
  };

  const handleContinueAfterQuestion = () => {
    const nextRemaining = remainingSlices.filter((s) => s !== activeSlice);
    const nextRounds = roundsDone + 1;
    setRemainingSlices(nextRemaining);
    setRoundsDone(nextRounds);
    setQCursor((c) => c + 1);
    setActiveSlice(null);
    setPickedChoice(null);

    if (nextRemaining.length === 0) {
      soundFX.playWin();
      onFinish({
        score,
        correctCount,
        totalCount: nextRounds,
        summaryNote: 'Semua potongan Roda Putar telah terpilih tanpa pengulangan!',
        questionTypeForRefresh: 'multipleChoice',
      });
    }
  };

  const n = Math.max(1, remainingSlices.length);
  const sliceDeg = 360 / n;

  const describeArc = (idx: number) => {
    if (n === 1) {
      return 'M 150 10 A 140 140 0 1 1 149.9 10 Z';
    }
    const startAngle = (idx * sliceDeg - 90) * (Math.PI / 180);
    const endAngle = ((idx + 1) * sliceDeg - 90) * (Math.PI / 180);
    const x1 = 150 + 140 * Math.cos(startAngle);
    const y1 = 150 + 140 * Math.sin(startAngle);
    const x2 = 150 + 140 * Math.cos(endAngle);
    const y2 = 150 + 140 * Math.sin(endAngle);
    const largeArc = sliceDeg > 180 ? 1 : 0;
    return `M 150 150 L ${x1} ${y1} A 140 140 0 ${largeArc} 1 ${x2} ${y2} Z`;
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Roda Putar"
        playerName={playerName}
        progressLabel={`Putaran ${roundsDone}/${totalPlanned}`}
        score={score}
        extraMetric={`Lv.${levelMeta.level} ${levelMeta.label}`}
        onExit={onExit}
      />

      <main className="w-full max-w-5xl mx-auto px-4 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center py-2">
        {/* Left: SVG Wheel */}
        <section className="lg:col-span-6 flex flex-col items-center gap-4">
          <div className="flex items-center gap-2 p-1 bg-white border border-slate-200 rounded-xl">
            <button
              type="button"
              onClick={() => switchMode('nomor')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                wheelMode === 'nomor' ? 'bg-[#16233B] text-white' : 'text-slate-600'
              }`}
            >
              Nomor Soal
            </button>
            <button
              type="button"
              onClick={() => switchMode('siswa')}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                wheelMode === 'siswa' ? 'bg-[#16233B] text-white' : 'text-slate-600'
              }`}
            >
              Nama Siswa ({students.length})
            </button>
          </div>

          <div className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center">
            {/* Pointer Triangle */}
            <div
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-20 w-0 h-0 border-l-[14px] border-r-[14px] border-t-[24px] border-l-transparent border-r-transparent border-t-[#16233B]"
              aria-hidden="true"
            />

            <svg
              viewBox="0 0 300 300"
              className="w-full h-full drop-shadow-sm"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3s cubic-bezier(0.12, 0.85, 0.2, 1)' : 'none',
              }}
            >
              {remainingSlices.map((label, idx) => {
                const midAngle = (idx + 0.5) * sliceDeg - 90;
                const rad = midAngle * (Math.PI / 180);
                const tx = 150 + 88 * Math.cos(rad);
                const ty = 150 + 88 * Math.sin(rad);
                return (
                  <g key={label}>
                    <path
                      d={describeArc(idx)}
                      fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill="#FFFFFF"
                      fontFamily="Outfit, sans-serif"
                      fontWeight="700"
                      fontSize={n > 7 ? '12' : '14'}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midAngle + 90}, ${tx}, ${ty})`}
                    >
                      {label.length > 10 ? label.slice(0, 9) + '…' : label}
                    </text>
                  </g>
                );
              })}
              <circle cx="150" cy="150" r="22" fill="#FFFFFF" stroke="#16233B" strokeWidth="4" />
            </svg>
          </div>

          <button
            type="button"
            disabled={spinning || Boolean(activeSlice) || remainingSlices.length === 0}
            onClick={handleSpin}
            className="min-h-[52px] px-7 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white font-display font-bold text-base inline-flex items-center gap-2.5 cursor-pointer"
          >
            <RotateCw className={`w-5 h-5 ${spinning ? 'animate-spin' : ''}`} />
            <span>{spinning ? 'Memutar...' : 'Putar Roda'}</span>
          </button>
        </section>

        {/* Right: Active Question Panel */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 min-h-[340px] flex flex-col justify-center">
          {!activeSlice ? (
            <div className="text-center space-y-2 py-8">
              <h2 className="font-display text-xl font-bold text-[#16233B]">
                Siap Memutar Roda?
              </h2>
              <p className="text-sm text-slate-600 max-w-sm mx-auto">
                Tekan tombol <strong>Putar Roda</strong>. Bagian yang terpilih akan memunculkan soal kuis dan langsung dihapus agar tidak berulang.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="text-xs font-bold text-blue-600">
                Terpilih: {activeSlice} · {currentQuestion.subject}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#16233B] leading-snug">
                {currentQuestion.question}
              </h2>

              <div className="space-y-2">
                {currentQuestion.options.map((opt, idx) => {
                  const isCorrect = idx === currentQuestion.correctIndex;
                  const isPicked = pickedChoice === idx;
                  let cls = 'bg-[#F4F7FB] border-slate-200 text-[#16233B] hover:border-blue-500';
                  if (pickedChoice !== null) {
                    if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                    else if (isPicked) cls = 'bg-red-50 border-red-500 text-red-900';
                    else cls = 'bg-white border-slate-100 text-slate-400';
                  }
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={pickedChoice !== null}
                      onClick={() => handleAnswer(idx)}
                      className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl border text-left text-sm font-semibold transition-colors cursor-pointer ${cls}`}
                    >
                      {['A', 'B', 'C', 'D'][idx]}. {opt}
                    </button>
                  );
                })}
              </div>

              {pickedChoice !== null && (
                <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100">
                  <p className="text-xs text-slate-600">{currentQuestion.explanation}</p>
                  <button
                    type="button"
                    onClick={handleContinueAfterQuestion}
                    className="min-h-[44px] px-5 py-2 rounded-xl bg-[#16233B] text-white text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {remainingSlices.length <= 1 ? 'Selesai' : 'Putar Berikutnya'}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
