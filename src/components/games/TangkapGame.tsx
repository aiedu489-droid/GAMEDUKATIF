import { Camera, Heart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { buildProgressiveDeck, getLevelForIndex } from '../../data/questionBank';
import { GameResult, MultipleChoiceQuestion } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { getHandLandmarker } from '../../utils/mediapipe';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface TangkapGameProps {
  playerName: string;
  questions: MultipleChoiceQuestion[];
  seenIds: Set<string>;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

interface FallingBubble {
  text: string;
  isCorrect: boolean;
  x: number;
  y: number;
  vy: number;
  radiusX: number;
  radiusY: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

const TOTAL_ROUNDS = 10;

export function TangkapGame({
  playerName,
  questions,
  seenIds,
  onQuestionsSeen,
  onFinish,
  onExit,
}: TangkapGameProps) {
  const [deck] = useState<MultipleChoiceQuestion[]>(() =>
    buildProgressiveDeck(questions, seenIds, TOTAL_ROUNDS)
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedbackBanner, setFeedbackBanner] = useState<string>('');
  const [camActive, setCamActive] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const catcherRef = useRef({ x: 0.5, y: 0.82 });
  const roundRef = useRef(0);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const correctRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    let active = true;
    let handLoopId = 0;

    async function initHand() {
      if (!navigator.mediaDevices?.getUserMedia) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        const handLandmarker = await getHandLandmarker();
        if (!active) return;
        setCamActive(true);

        let lastTime = -1;
        const detect = () => {
          if (!active) return;
          const v = videoRef.current;
          if (v && v.readyState >= 2 && v.currentTime !== lastTime) {
            lastTime = v.currentTime;
            try {
              const res = handLandmarker.detectForVideo(v, performance.now());
              const tip = res.landmarks?.[0]?.[8];
              if (tip) {
                catcherRef.current.x = Math.max(0.08, Math.min(0.92, 1 - tip.x));
                catcherRef.current.y = Math.max(0.25, Math.min(0.92, tip.y));
              }
            } catch {
              // ignore frame error
            }
          }
          handLoopId = requestAnimationFrame(detect);
        };
        handLoopId = requestAnimationFrame(detect);
      } catch {
        setCamActive(false);
      }
    }

    initHand();
    return () => {
      active = false;
      cancelAnimationFrame(handLoopId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particles: Particle[] = [];
    let bubbles: FallingBubble[] = [];
    let hitstopUntil = 0;
    let shakeMag = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const spawnRoundBubbles = (rIdx: number) => {
      const q = deck[rIdx];
      if (!q) return;
      const correctText = q.options[q.correctIndex];
      const distractors = shuffleArray(q.options.filter((_, idx) => idx !== q.correctIndex)).slice(0, 2);
      const chosen = shuffleArray([
        { text: correctText, isCorrect: true },
        { text: distractors[0], isCorrect: false },
        { text: distractors[1], isCorrect: false },
      ]);
      const baseSpeed = 95 + rIdx * 16;
      const lanes = [0.22, 0.5, 0.78];
      bubbles = chosen.map((item, idx) => ({
        text: item.text,
        isCorrect: item.isCorrect,
        x: lanes[idx],
        y: -0.08 - idx * 0.14,
        vy: baseSpeed + Math.random() * 20,
        radiusX: 78,
        radiusY: 28,
      }));
    };

    const emitBurst = (px: number, py: number, color: string) => {
      for (let i = 0; i < 16; i++) {
        const ang = (Math.PI * 2 * i) / 16;
        const spd = 90 + Math.random() * 140;
        particles.push({
          x: px,
          y: py,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45,
          color,
        });
      }
    };

    const endRun = () => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      soundFX.playWin();
      onFinish({
        score: scoreRef.current,
        correctCount: correctRef.current,
        totalCount: deck.length,
        questionTypeForRefresh: 'multipleChoice',
        summaryNote:
          livesRef.current <= 0
            ? 'Nyawa habis! Terus berlatih menangkap jawaban dengan tepat.'
            : 'Semua soal Tangkap Jawaban berhasil dilewati!',
      });
    };

    spawnRoundBubbles(0);

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(rawDt, 0.05);

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      const w = rect.width;
      const h = rect.height;

      ctx.save();
      ctx.scale(dpr, dpr);

      if (shakeMag > 0.2) {
        ctx.translate((Math.random() - 0.5) * shakeMag, (Math.random() - 0.5) * shakeMag);
        shakeMag *= 0.85;
      }

      const v = videoRef.current;
      if (camActive && v && v.readyState >= 2) {
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(v, 0, 0, w, h);
        ctx.restore();
        ctx.fillStyle = 'rgba(22, 35, 59, 0.42)';
        ctx.fillRect(0, 0, w, h);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, h);
        grad.addColorStop(0, '#16233B');
        grad.addColorStop(1, '#223659');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);
      }

      const cx = catcherRef.current.x * w;
      const cy = catcherRef.current.y * h;

      if (now >= hitstopUntil && !finishedRef.current) {
        let roundResolved = false;

        for (let i = bubbles.length - 1; i >= 0; i--) {
          const b = bubbles[i];
          b.y += (b.vy * dt) / h;

          const bx = b.x * w;
          const by = b.y * h;

          const dx = Math.abs(cx - bx);
          const dy = Math.abs(cy - by);
          if (dx < b.radiusX + 20 && dy < b.radiusY + 20) {
            const currentQ = deck[roundRef.current];
            const lvl = getLevelForIndex(roundRef.current, deck.length);
            if (b.isCorrect) {
              soundFX.playCorrect();
              onQuestionsSeen([currentQ.id]);
              scoreRef.current += lvl.basePoints;
              correctRef.current += 1;
              setScore(scoreRef.current);
              setCorrectCount(correctRef.current);
              setFeedbackBanner(`Tepat! "${b.text}" (+${lvl.basePoints} poin)`);
              emitBurst(bx, by, '#10B981');
              hitstopUntil = now + 50;
              roundResolved = true;
            } else {
              soundFX.playWrong();
              livesRef.current -= 1;
              setLives(livesRef.current);
              setFeedbackBanner(`Kurang tepat: "${b.text}" (-1 nyawa)`);
              emitBurst(bx, by, '#EF4444');
              shakeMag = 12;
              bubbles.splice(i, 1);
              if (livesRef.current <= 0) {
                endRun();
              }
            }
            break;
          }

          if (b.y > 1.08) {
            if (b.isCorrect) {
              b.y = -0.1;
            } else {
              bubbles.splice(i, 1);
            }
          }
        }

        if (roundResolved) {
          const next = roundRef.current + 1;
          if (next >= deck.length) {
            endRun();
          } else {
            roundRef.current = next;
            setRoundIdx(next);
            spawnRoundBubbles(next);
          }
        }
      }

      ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const b of bubbles) {
        const bx = b.x * w;
        const by = b.y * h;
        const bw = Math.min(180, Math.max(124, ctx.measureText(b.text).width + 36));
        b.radiusX = bw / 2;

        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#93C5FD';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(bx - bw / 2, by - 26, bw, 52, 14);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#16233B';
        const displayLabel = b.text.length > 22 ? b.text.slice(0, 20) + '…' : b.text;
        ctx.fillText(displayLabel, bx, by);
      }

      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#F59E0B';
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, p.life / 0.45);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [camActive, deck, onFinish, onQuestionsSeen]);

  const updatePointer = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    catcherRef.current.x = Math.max(0.06, Math.min(0.94, (clientX - rect.left) / rect.width));
    catcherRef.current.y = Math.max(0.15, Math.min(0.92, (clientY - rect.top) / rect.height));
  };

  const currentQuestion = deck[roundIdx];
  const levelMeta = getLevelForIndex(roundIdx, deck.length);

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-5">
      <GameHud
        title="Tangkap Jawaban"
        playerName={playerName}
        progressLabel={`Soal ${roundIdx + 1}/${deck.length}`}
        score={score}
        extraMetric={`Lv.${levelMeta.level} ${levelMeta.label} · Nyawa ${lives}/3`}
        onExit={onExit}
      />

      <main className="w-full max-w-5xl mx-auto px-4 flex-1 flex flex-col gap-4 py-1">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1 flex-1 min-w-[240px]">
            <div className="text-xs font-semibold text-slate-500">
              {currentQuestion?.subject} · {currentQuestion?.grade} · {camActive ? 'Kamera Telunjuk Aktif' : 'Geser Pointer / Sentuh Layar'}
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#16233B]">
              {currentQuestion?.question}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0" aria-label={`Nyawa tersisa ${lives}`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                className={`w-6 h-6 ${i < lives ? 'text-red-500 fill-red-500' : 'text-slate-300'}`}
              />
            ))}
          </div>
        </div>

        <div className="relative flex-1 min-h-[380px] sm:min-h-[440px] rounded-2xl overflow-hidden border border-slate-300 bg-[#16233B] touch-none">
          <video ref={videoRef} autoPlay playsInline muted className="hidden" />
          <canvas
            ref={canvasRef}
            onPointerMove={(e) => updatePointer(e.clientX, e.clientY)}
            onPointerDown={(e) => updatePointer(e.clientX, e.clientY)}
            className="w-full h-full block cursor-crosshair"
          />

          <div className="absolute top-3 left-3 right-3 flex items-center justify-between pointer-events-none">
            <span className="px-3 py-1 rounded-lg bg-[#16233B]/80 text-white text-xs font-medium inline-flex items-center gap-1.5">
              <Camera className="w-3.5 h-3.5 text-amber-300" />
              <span>
                {camActive
                  ? 'Arahkan ujung telunjuk ke jawaban yang benar'
                  : 'Gerakkan mouse atau sentuh untuk menangkap jawaban'}
              </span>
            </span>
            {feedbackBanner && (
              <span className="px-3 py-1 rounded-lg bg-white/95 text-[#16233B] text-xs font-bold">
                {feedbackBanner}
              </span>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
