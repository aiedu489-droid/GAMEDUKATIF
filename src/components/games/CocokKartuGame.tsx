import { Check } from 'lucide-react';
import { useEffect, useState } from 'react';
import { buildProgressiveDeck } from '../../data/questionBank';
import { GameResult, MatchPair } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface CocokKartuGameProps {
  playerName: string;
  pairs: MatchPair[];
  seenIds: Set<string>;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

interface CardItem {
  uid: string;
  pairId: string;
  kind: 'soal' | 'jawaban';
  text: string;
}

export function CocokKartuGame({
  playerName,
  pairs,
  seenIds,
  onQuestionsSeen,
  onFinish,
  onExit,
}: CocokKartuGameProps) {
  const [cards] = useState<CardItem[]>(() => {
    const chosen = buildProgressiveDeck(pairs, seenIds, 8);
    const list: CardItem[] = [];
    chosen.forEach((p) => {
      list.push({ uid: `${p.id}-s`, pairId: p.id, kind: 'soal', text: p.prompt });
      list.push({ uid: `${p.id}-j`, pairId: p.id, kind: 'jawaban', text: p.match });
    });
    return shuffleArray(list);
  });

  const [flippedIds, setFlippedIds] = useState<string[]>([]);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const [score, setScore] = useState(0);
  const [locked, setLocked] = useState(false);

  const totalPairs = cards.length / 2;

  const handleCardClick = (card: CardItem) => {
    if (locked) return;
    if (matchedPairIds.includes(card.pairId)) return;
    if (flippedIds.includes(card.uid)) return;

    soundFX.playFlip();
    const nextFlipped = [...flippedIds, card.uid];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      setLocked(true);
      setMoves((m) => m + 1);
      const [firstUid, secondUid] = nextFlipped;
      const first = cards.find((c) => c.uid === firstUid)!;
      const second = cards.find((c) => c.uid === secondUid)!;

      if (first.pairId === second.pairId && first.kind !== second.kind) {
        setTimeout(() => {
          soundFX.playCorrect();
          onQuestionsSeen([first.pairId]);
          const nextMatched = [...matchedPairIds, first.pairId];
          const nextScore = score + 15;
          setMatchedPairIds(nextMatched);
          setScore(nextScore);
          setFlippedIds([]);
          setLocked(false);

          if (nextMatched.length >= totalPairs) {
            soundFX.playWin();
            onFinish({
              score: nextScore,
              correctCount: totalPairs,
              totalCount: totalPairs,
              summaryNote: `Semua ${totalPairs} pasang kartu cocok dalam ${moves + 1} langkah.`,
              questionTypeForRefresh: 'matchPairs',
            });
          }
        }, 320);
      } else {
        setTimeout(() => {
          soundFX.playWrong();
          setFlippedIds([]);
          setLocked(false);
        }, 800);
      }
    }
  };

  useEffect(() => {
    // Ensure clean state on mount
    setFlippedIds([]);
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Cocokkan Kartu"
        playerName={playerName}
        progressLabel={`Pasangan ${matchedPairIds.length}/${totalPairs}`}
        score={score}
        extraMetric={`${moves} langkah`}
        onExit={onExit}
      />

      <main className="w-full max-w-4xl mx-auto px-4 flex-1 flex flex-col justify-center gap-4 py-2">
        <p className="text-center text-sm text-slate-600">
          Balik dua kartu untuk memasangkan <strong>Soal (Biru)</strong> dengan{' '}
          <strong>Jawaban (Hijau)</strong>.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {cards.map((card, idx) => {
            const isMatched = matchedPairIds.includes(card.pairId);
            const isFaceUp = isMatched || flippedIds.includes(card.uid);

            return (
              <button
                key={card.uid}
                type="button"
                disabled={isFaceUp}
                onClick={() => handleCardClick(card)}
                className="perspective-1000 h-28 sm:h-32 w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-blue-600 rounded-2xl"
              >
                <div
                  className={`relative w-full h-full transition-transform duration-200 transform-style-3d ${
                    isFaceUp ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Card Back */}
                  <div
                    className={`absolute inset-0 backface-hidden rounded-2xl border-2 flex flex-col items-center justify-center p-3 ${
                      card.kind === 'soal'
                        ? 'bg-[#16233B] border-[#16233B] text-white'
                        : 'bg-blue-600 border-blue-600 text-white'
                    }`}
                  >
                    <span className="font-mono-num text-xs opacity-75">#{idx + 1}</span>
                    <span className="font-display font-bold text-sm mt-1">
                      {card.kind === 'soal' ? 'SOAL' : 'JAWABAN'}
                    </span>
                  </div>

                  {/* Card Front */}
                  <div
                    className={`absolute inset-0 backface-hidden rotate-y-180 rounded-2xl border-2 p-3 flex flex-col items-center justify-center text-center ${
                      isMatched
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                        : card.kind === 'soal'
                        ? 'bg-white border-slate-300 text-[#16233B]'
                        : 'bg-blue-50 border-blue-300 text-blue-950'
                    }`}
                  >
                    {isMatched && (
                      <Check className="w-4 h-4 text-emerald-600 mb-1 shrink-0" />
                    )}
                    <span className="text-xs sm:text-sm font-bold leading-snug">
                      {card.text}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
}
