import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { GameResult, SortDeck, SortItem } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface SeretKelompokGameProps {
  playerName: string;
  decks: SortDeck[];
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

export function SeretKelompokGame({
  playerName,
  decks,
  onFinish,
  onExit,
}: SeretKelompokGameProps) {
  const [deck] = useState<SortDeck>(() => shuffleArray(decks)[0]);
  const [pool, setPool] = useState<SortItem[]>(() => shuffleArray(deck.items));
  const [placed, setPlaced] = useState<[SortItem[], SortItem[], SortItem[]]>([[], [], []]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<string>(
    'Seret kartu ke kotak kelompok, atau ketuk kartu lalu ketuk kelompoknya.'
  );

  const totalItems = deck.items.length;
  const placedCount = placed[0].length + placed[1].length + placed[2].length;

  const assignItemToCategory = (itemId: string, catIndex: 0 | 1 | 2) => {
    const item = pool.find((i) => i.id === itemId);
    if (!item) return;

    if (item.categoryIndex === catIndex) {
      soundFX.playCorrect();
      const nextPool = pool.filter((i) => i.id !== itemId);
      const nextPlaced: [SortItem[], SortItem[], SortItem[]] = [
        [...placed[0]],
        [...placed[1]],
        [...placed[2]],
      ];
      nextPlaced[catIndex].push(item);

      const nextScore = score + 10;
      const nextCorrect = correctCount + 1;
      setPool(nextPool);
      setPlaced(nextPlaced);
      setScore(nextScore);
      setCorrectCount(nextCorrect);
      setSelectedItemId(null);
      setDraggingId(null);
      setFeedback(`Benar! ${item.emoji} ${item.label} masuk ke ${deck.categories[catIndex]}.`);

      if (nextPool.length === 0) {
        soundFX.playWin();
        setTimeout(() => {
          onFinish({
            score: nextScore,
            correctCount: nextCorrect,
            totalCount: totalItems,
            summaryNote: `Semua item berhasil dikelompokkan dalam "${deck.title}".`,
          });
        }, 450);
      }
    } else {
      soundFX.playWrong();
      setScore((s) => Math.max(0, s - 2));
      setFeedback(
        `Belum tepat: ${item.emoji} ${item.label} bukan termasuk ${deck.categories[catIndex]}.`
      );
      setSelectedItemId(null);
      setDraggingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Seret & Kelompokkan"
        playerName={playerName}
        progressLabel={`Tersusun ${placedCount}/${totalItems}`}
        score={score}
        onExit={onExit}
      />

      <main className="w-full max-w-5xl mx-auto px-4 flex-1 flex flex-col justify-center gap-5 py-2">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 text-center space-y-1">
          <h2 className="font-display text-lg sm:text-xl font-bold text-[#16233B]">
            {deck.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">{feedback}</p>
        </div>

        {/* Item Pool */}
        <section className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 mb-3">
            Kartu untuk Dikelompokkan ({pool.length} tersisa)
          </div>
          <div className="flex flex-wrap gap-2.5 min-h-[64px]">
            {pool.map((item) => {
              const isSelected = selectedItemId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  draggable
                  onDragStart={() => setDraggingId(item.id)}
                  onDragEnd={() => setDraggingId(null)}
                  onClick={() => setSelectedItemId(isSelected ? null : item.id)}
                  className={`min-h-[48px] px-4 py-2.5 rounded-xl border-2 font-semibold text-sm inline-flex items-center gap-2 transition-all cursor-grab active:cursor-grabbing ${
                    isSelected
                      ? 'bg-blue-600 border-blue-600 text-white scale-[1.03]'
                      : 'bg-[#F4F7FB] border-slate-200 text-[#16233B] hover:border-blue-400'
                  }`}
                >
                  <span className="text-xl">{item.emoji}</span>
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 3 Drop / Tap Zones */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {([0, 1, 2] as const).map((catIdx) => (
            <div
              key={catIdx}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                if (draggingId) assignItemToCategory(draggingId, catIdx);
              }}
              onClick={() => {
                if (selectedItemId) assignItemToCategory(selectedItemId, catIdx);
              }}
              className={`min-h-[190px] rounded-2xl border-2 p-4 flex flex-col gap-3 transition-colors ${
                selectedItemId || draggingId
                  ? 'border-blue-400 bg-blue-50/40 cursor-pointer'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="pb-2 border-b border-slate-100 flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-[#16233B]">
                  {deck.categories[catIdx]}
                </h3>
                <span className="font-mono-num text-xs font-bold text-slate-500">
                  {placed[catIdx].length}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {placed[catIdx].map((p) => (
                  <span
                    key={p.id}
                    className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{p.emoji}</span>
                    <span>{p.label}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
