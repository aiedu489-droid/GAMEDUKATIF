import { Dices, Users } from 'lucide-react';
import { useState } from 'react';
import { buildProgressiveDeck, getLevelForIndex } from '../../data/questionBank';
import { GameResult, TrueFalseQuestion } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { pickAutoPlayerNames } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface UlarTanggaGameProps {
  playerName: string;
  students?: string[];
  questions: TrueFalseQuestion[];
  seenIds: Set<string>;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const BOARD_SIZE = 30;
const LADDERS: Record<number, number> = { 3: 14, 8: 19, 17: 26 };
const SNAKES: Record<number, number> = { 16: 5, 23: 11, 28: 18 };
const PAWN_COLORS = ['#2563EB', '#DC2626', '#059669', '#D97706'];

function getTileCoords(tile: number): { col: number; rowFromBottom: number } {
  const zeroIdx = tile - 1;
  const rowFromBottom = Math.floor(zeroIdx / 6);
  const rawCol = zeroIdx % 6;
  const col = rowFromBottom % 2 === 0 ? rawCol : 5 - rawCol;
  return { col, rowFromBottom };
}

function getTileCenterPercent(tile: number) {
  const { col, rowFromBottom } = getTileCoords(tile);
  const rowFromTop = 4 - rowFromBottom;
  return {
    x: ((col + 0.5) / 6) * 100,
    y: ((rowFromTop + 0.5) / 5) * 100,
  };
}

export function UlarTanggaGame({
  playerName,
  students = [],
  questions,
  seenIds,
  onQuestionsSeen,
  onFinish,
  onExit,
}: UlarTanggaGameProps) {
  const [playerCount, setPlayerCount] = useState(2);
  const [customNames, setCustomNames] = useState<string[]>(() =>
    pickAutoPlayerNames(students, 4, playerName, false)
  );
  const [positions, setPositions] = useState<number[]>([1, 1, 1, 1]);
  const [turn, setTurn] = useState(0);
  const [phase, setPhase] = useState<'QUIZ' | 'CAN_ROLL' | 'TURN_FEEDBACK'>('QUIZ');
  const [diceVal, setDiceVal] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState('Jawab soal dengan benar untuk membuka dadu!');
  const [deck] = useState<TrueFalseQuestion[]>(() =>
    buildProgressiveDeck(questions, seenIds, Math.max(12, questions.length))
  );
  const [qIdx, setQIdx] = useState(0);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);

  const playerNames = customNames
    .slice(0, playerCount)
    .map((n, i) => n.trim() || `Pemain ${i + 1}`);

  const currentQ = deck[qIdx % deck.length];
  const lvl = getLevelForIndex(qIdx % deck.length, deck.length);

  const handlePlayerCountChange = (count: number) => {
    setPlayerCount(count);
    setPositions([1, 1, 1, 1]);
    setTurn(0);
    setPhase('QUIZ');
    setDiceVal(null);
    setStatusMsg('Jawab soal dengan benar untuk membuka dadu!');
  };

  const handleRenamePlayer = (idx: number, value: string) => {
    setCustomNames((prev) => {
      const next = [...prev];
      next[idx] = value;
      return next;
    });
  };

  const handleQuizAnswer = (picked: boolean) => {
    if (phase !== 'QUIZ') return;
    onQuestionsSeen([currentQ.id]);
    setTotalAnswered((a) => a + 1);
    if (picked === currentQ.answer) {
      soundFX.playCorrect();
      setTotalCorrect((c) => c + 1);
      setPhase('CAN_ROLL');
      setStatusMsg(`Benar! ${playerNames[turn]} boleh melempar dadu.`);
    } else {
      soundFX.playWrong();
      setPhase('TURN_FEEDBACK');
      setStatusMsg(`Belum tepat. ${currentQ.explanation} Giliran berpindah.`);
    }
  };

  const handleRollDice = () => {
    if (phase !== 'CAN_ROLL') return;
    soundFX.playDice();
    const roll = Math.floor(Math.random() * 6) + 1;
    setDiceVal(roll);

    const startPos = positions[turn];
    let target = Math.min(BOARD_SIZE, startPos + roll);
    let note = `${playerNames[turn]} mendapat dadu ${roll} → petak ${target}.`;

    if (LADDERS[target]) {
      const top = LADDERS[target];
      note = `${playerNames[turn]} dapat dadu ${roll}, naik tangga dari ${target} ke ${top}!`;
      target = top;
      soundFX.playCorrect();
    } else if (SNAKES[target]) {
      const tail = SNAKES[target];
      note = `${playerNames[turn]} dapat dadu ${roll}, turun ular dari ${target} ke ${tail}.`;
      target = tail;
      soundFX.playWrong();
    }

    const nextPositions = [...positions];
    nextPositions[turn] = target;
    setPositions(nextPositions);
    setStatusMsg(note);
    setPhase('TURN_FEEDBACK');

    if (target >= BOARD_SIZE) {
      soundFX.playWin();
      setTimeout(() => {
        onFinish({
          score: totalCorrect * 10 + 50,
          correctCount: totalCorrect,
          totalCount: Math.max(1, totalAnswered),
          questionTypeForRefresh: 'trueFalse',
          summaryNote: `${playerNames[turn]} mencapai petak 30 lebih dulu dan memenangkan permainan!`,
        });
      }, 900);
    }
  };

  const handleNextTurn = () => {
    setTurn((t) => (t + 1) % playerCount);
    setQIdx((q) => q + 1);
    setDiceVal(null);
    setPhase('QUIZ');
    setStatusMsg('Jawab soal dengan benar untuk membuka dadu!');
  };

  const boardTiles: number[] = [];
  for (let rowTop = 0; rowTop < 5; rowTop++) {
    const rowFromBottom = 4 - rowTop;
    for (let col = 0; col < 6; col++) {
      const numInRow = rowFromBottom % 2 === 0 ? col + 1 : 6 - col;
      boardTiles.push(rowFromBottom * 6 + numInRow);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Ular Tangga Kuis"
        playerName={playerNames[turn]}
        progressLabel={`Giliran: ${playerNames[turn]}`}
        score={totalCorrect * 10}
        extraMetric={`Petak ${positions[turn]}/30 · Lv.${lvl.level}`}
        onExit={onExit}
      />

      <main className="w-full max-w-6xl mx-auto px-4 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start py-2">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Jumlah Pemain:</span>
              {[2, 3, 4].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => handlePlayerCountChange(cnt)}
                  className={`px-2.5 py-1 rounded-lg font-mono-num text-xs font-bold cursor-pointer ${
                    playerCount === cnt
                      ? 'bg-[#16233B] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cnt}P
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              {playerNames.map((name, i) => (
                <span key={i} className="inline-flex items-center gap-1.5 text-slate-700">
                  <span
                    className="w-3 h-3 rounded-full inline-block"
                    style={{ backgroundColor: PAWN_COLORS[i] }}
                  />
                  <span>
                    {name}: {positions[i]}
                  </span>
                </span>
              ))}
            </div>
          </div>

          <div className="relative aspect-[6/5] w-full rounded-xl overflow-hidden border border-slate-300">
            <div className="grid grid-cols-6 grid-rows-5 w-full h-full">
              {boardTiles.map((tileNum) => {
                const isLadderStart = Boolean(LADDERS[tileNum]);
                const isSnakeHead = Boolean(SNAKES[tileNum]);
                const pawnsHere = playerNames
                  .map((_, i) => i)
                  .filter((i) => positions[i] === tileNum);

                return (
                  <div
                    key={tileNum}
                    className={`border border-slate-200/80 p-1 flex flex-col justify-between relative ${
                      tileNum === 30
                        ? 'bg-amber-100'
                        : isLadderStart
                        ? 'bg-emerald-50'
                        : isSnakeHead
                        ? 'bg-red-50'
                        : tileNum % 2 === 0
                        ? 'bg-white'
                        : 'bg-[#F4F7FB]'
                    }`}
                  >
                    <span className="font-mono-num text-[11px] sm:text-xs font-bold text-slate-600">
                      {tileNum}
                    </span>

                    <div className="flex flex-wrap gap-1 items-center justify-center z-10">
                      {pawnsHere.map((pIdx) => (
                        <span
                          key={pIdx}
                          title={playerNames[pIdx]}
                          className="w-4 h-4 sm:w-5 sm:h-5 rounded-full border-2 border-white shadow-sm inline-flex items-center justify-center text-[9px] font-bold text-white"
                          style={{ backgroundColor: PAWN_COLORS[pIdx] }}
                        >
                          {pIdx + 1}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
            >
              {Object.entries(LADDERS).map(([fromStr, to]) => {
                const a = getTileCenterPercent(Number(fromStr));
                const b = getTileCenterPercent(to);
                return (
                  <line
                    key={`lad-${fromStr}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="#059669"
                    strokeWidth="2.2"
                    strokeDasharray="2 1.5"
                    strokeOpacity="0.65"
                  />
                );
              })}
              {Object.entries(SNAKES).map(([fromStr, to]) => {
                const a = getTileCenterPercent(Number(fromStr));
                const b = getTileCenterPercent(to);
                const cx = (a.x + b.x) / 2 + 8;
                const cy = (a.y + b.y) / 2;
                return (
                  <path
                    key={`snk-${fromStr}`}
                    d={`M ${a.x} ${a.y} Q ${cx} ${cy} ${b.x} ${b.y}`}
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="2.2"
                    strokeOpacity="0.6"
                  />
                );
              })}
            </svg>
          </div>
          <p className="text-[11px] text-slate-500">
            Garis hijau putus = Tangga naik · Garis merah lengkung = Ular turun
          </p>
        </section>

        <section className="lg:col-span-5 space-y-4">
          {/* Editable player names */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-slate-500">Nama Pemain</div>
              {students.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCustomNames(pickAutoPlayerNames(students, 4, undefined, true))}
                  className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                >
                  Acak dari Daftar Siswa
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {Array.from({ length: playerCount }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-1.5">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: PAWN_COLORS[idx] }}
                  />
                  <input
                    type="text"
                    list="ut-student-roster"
                    value={customNames[idx]}
                    onChange={(e) => handleRenamePlayer(idx, e.target.value)}
                    placeholder={`Pemain ${idx + 1}`}
                    className="w-full min-h-[36px] px-2.5 rounded-lg bg-[#F4F7FB] border border-slate-200 text-xs font-semibold"
                  />
                </div>
              ))}
            </div>
            {students.length > 0 && (
              <datalist id="ut-student-roster">
                {students.map((st, idx) => (
                  <option key={`${st}-${idx}`} value={st} />
                ))}
              </datalist>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-display font-bold text-base text-[#16233B]">
                Giliran: {playerNames[turn]}
              </span>
              <span
                className="w-4 h-4 rounded-full"
                style={{ backgroundColor: PAWN_COLORS[turn] }}
              />
            </div>

            <p className="text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-xl p-3">
              {statusMsg}
            </p>

            {phase === 'QUIZ' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500">
                    {currentQ.subject} · {currentQ.grade} · Level {lvl.level} ({lvl.label})
                  </div>
                  <p className="font-display font-bold text-base sm:text-lg text-[#16233B]">
                    {currentQ.statement}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleQuizAnswer(true)}
                    className="min-h-[56px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-base cursor-pointer"
                  >
                    BENAR
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuizAnswer(false)}
                    className="min-h-[56px] rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-base cursor-pointer"
                  >
                    SALAH
                  </button>
                </div>
              </div>
            )}

            {phase === 'CAN_ROLL' && (
              <div className="py-4 text-center space-y-3">
                <button
                  type="button"
                  onClick={handleRollDice}
                  className="w-full min-h-[60px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-lg inline-flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <Dices className="w-6 h-6" />
                  <span>Lempar Dadu!</span>
                </button>
              </div>
            )}

            {phase === 'TURN_FEEDBACK' && positions[turn] < BOARD_SIZE && (
              <div className="space-y-4">
                {diceVal !== null && (
                  <div className="py-3 text-center bg-[#F4F7FB] rounded-xl border border-slate-200">
                    <span className="text-xs text-slate-500 block">Angka Dadu</span>
                    <span className="font-mono-num text-4xl font-extrabold text-[#16233B]">
                      {diceVal}
                    </span>
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleNextTurn}
                  className="w-full min-h-[52px] rounded-xl bg-[#16233B] hover:bg-slate-800 text-white font-display font-bold text-base cursor-pointer"
                >
                  Lanjut ke {playerNames[(turn + 1) % playerCount]}
                </button>
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
