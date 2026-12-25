import { Lightbulb, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { buildProgressiveDeck, getLevelForIndex } from '../../data/questionBank';
import { GameResult, WordScrambleItem } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface SusunKataGameProps {
  playerName: string;
  items: WordScrambleItem[];
  seenIds: Set<string>;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

interface Tile {
  uid: string;
  char: string;
}

const TOTAL_ROUNDS = 10;

export function SusunKataGame({
  playerName,
  items,
  seenIds,
  onQuestionsSeen,
  onFinish,
  onExit,
}: SusunKataGameProps) {
  const [deck] = useState<WordScrambleItem[]>(() =>
    buildProgressiveDeck(items, seenIds, TOTAL_ROUNDS)
  );
  const [idx, setIdx] = useState(0);
  const levelMeta = getLevelForIndex(idx, deck.length);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [picked, setPicked] = useState<Tile[]>([]);
  const [status, setStatus] = useState<'playing' | 'correct' | 'wrong'>('playing');

  const current = deck[idx];

  const setupRound = useCallback((word: string) => {
    const chars = word.toUpperCase().split('');
    let scrambled = shuffleArray(chars);
    if (scrambled.join('') === word.toUpperCase() && chars.length > 2) {
      scrambled = [...chars.slice(1), chars[0]];
    }
    setTiles(scrambled.map((char, i) => ({ uid: `${i}-${char}-${Math.random()}`, char })));
    setPicked([]);
    setStatus('playing');
  }, []);

  useEffect(() => {
    setupRound(current.word);
  }, [current.word, setupRound]);

  const checkAttempt = useCallback(
    (nextPicked: Tile[]) => {
      if (nextPicked.length !== current.word.length) return;
      const attempt = nextPicked.map((t) => t.char).join('');
      if (attempt === current.word.toUpperCase()) {
        soundFX.playCorrect();
        onQuestionsSeen([current.id]);
        setStatus('correct');
        const nextScore = score + levelMeta.basePoints;
        const nextCorrect = correctCount + 1;
        setScore(nextScore);
        setCorrectCount(nextCorrect);

        setTimeout(() => {
          const nextIdx = idx + 1;
          if (nextIdx >= deck.length) {
            soundFX.playWin();
            onFinish({
              score: nextScore,
              correctCount: nextCorrect,
              totalCount: deck.length,
              summaryNote: 'Luar biasa! Semua kata berhasil disusun dengan benar.',
              questionTypeForRefresh: 'wordScramble',
            });
          } else {
            setIdx(nextIdx);
          }
        }, 900);
      } else {
        soundFX.playWrong();
        setStatus('wrong');
        setTimeout(() => {
          setStatus('playing');
        }, 700);
      }
    },
    [correctCount, current.id, current.word, deck.length, idx, levelMeta.basePoints, onFinish, onQuestionsSeen, score]
  );

  const handlePickTile = (tile: Tile) => {
    if (status === 'correct') return;
    if (picked.some((p) => p.uid === tile.uid)) return;
    soundFX.playFlip();
    const nextPicked = [...picked, tile];
    setPicked(nextPicked);
    checkAttempt(nextPicked);
  };

  const handleUnpick = (tile: Tile) => {
    if (status === 'correct') return;
    soundFX.playLock();
    setPicked((prev) => prev.filter((p) => p.uid !== tile.uid));
    setStatus('playing');
  };

  const handleHint = () => {
    if (status === 'correct') return;
    const pos = picked.length;
    if (pos >= current.word.length) return;
    const neededChar = current.word[pos].toUpperCase();
    const candidate = tiles.find(
      (t) => t.char === neededChar && !picked.some((p) => p.uid === t.uid)
    );
    if (candidate) {
      handlePickTile(candidate);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Susun Kata"
        playerName={playerName}
        progressLabel={`Kata ${idx + 1}/${deck.length}`}
        score={score}
        extraMetric={`Lv.${levelMeta.level} ${levelMeta.label}`}
        onExit={onExit}
      />

      <main className="w-full max-w-3xl mx-auto px-4 flex-1 flex flex-col justify-center gap-6 py-2">
        {/* Visual Clue Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-6 text-center space-y-3">
          <div className="text-6xl leading-none" role="img" aria-label={current.clue}>
            {current.emoji}
          </div>
          <p className="font-display text-xl sm:text-2xl font-bold text-[#16233B]">
            {current.clue}
          </p>
          <p className="text-xs font-medium text-slate-500">
            Susun {current.word.length} huruf · {current.subject}
          </p>
        </section>

        {/* Answer Slots */}
        <section className="flex flex-wrap items-center justify-center gap-2">
          {Array.from({ length: current.word.length }).map((_, slotIdx) => {
            const tile = picked[slotIdx];
            return (
              <button
                key={slotIdx}
                type="button"
                disabled={!tile || status === 'correct'}
                onClick={() => tile && handleUnpick(tile)}
                className={`w-12 h-14 sm:w-14 sm:h-16 rounded-xl border-2 font-display font-extrabold text-2xl inline-flex items-center justify-center transition-all ${
                  status === 'correct'
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : status === 'wrong'
                    ? 'bg-red-50 border-red-500 text-red-700'
                    : tile
                    ? 'bg-[#16233B] border-[#16233B] text-white cursor-pointer'
                    : 'bg-white border-dashed border-slate-300 text-slate-300'
                }`}
              >
                {tile ? tile.char : ''}
              </button>
            );
          })}
        </section>

        {/* Scrambled Letter Tiles */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {tiles.map((tile) => {
              const isUsed = picked.some((p) => p.uid === tile.uid);
              return (
                <button
                  key={tile.uid}
                  type="button"
                  disabled={isUsed || status === 'correct'}
                  onClick={() => handlePickTile(tile)}
                  className={`w-12 h-14 sm:w-14 sm:h-16 rounded-xl border font-display font-bold text-xl transition-all cursor-pointer ${
                    isUsed
                      ? 'bg-slate-100 border-slate-200 text-slate-300 cursor-default'
                      : 'bg-[#F4F7FB] border-slate-300 text-[#16233B] hover:border-blue-500 hover:bg-blue-50'
                  }`}
                >
                  {tile.char}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setPicked([]);
                setStatus('playing');
              }}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ulangi</span>
            </button>
            <button
              type="button"
              onClick={handleHint}
              className="px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <Lightbulb className="w-4 h-4" />
              <span>Bantu 1 Huruf</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
