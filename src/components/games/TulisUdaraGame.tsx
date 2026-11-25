import { Check, Eraser, Star } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameResult, TraceItem } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { getHandLandmarker } from '../../utils/mediapipe';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface TulisUdaraGameProps {
  playerName: string;
  items: TraceItem[];
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const TOTAL_ROUNDS = 6;
const ROUND_SECONDS = 25;

export function TulisUdaraGame({ playerName, items, onFinish, onExit }: TulisUdaraGameProps) {
  const [deck] = useState<TraceItem[]>(() => shuffleArray(items).slice(0, TOTAL_ROUNDS));
  const [idx, setIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [lastStars, setLastStars] = useState<number | null>(null);
  const [camActive, setCamActive] = useState(false);
  const [isPinching, setIsPinching] = useState(false);

  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const strokesRef = useRef<{ x: number; y: number }[][]>([]);
  const activeStrokeRef = useRef<{ x: number; y: number }[] | null>(null);
  const smoothPosRef = useRef<{ x: number; y: number } | null>(null);
  const pointerDownRef = useRef(false);
  const cursorRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.5, active: false });

  const currentItem = deck[idx];

  const clearCanvas = useCallback(() => {
    strokesRef.current = [];
    activeStrokeRef.current = null;
    smoothPosRef.current = null;
  }, []);

  const evaluateTrace = useCallback(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas || lastStars !== null) return;

    const w = 360;
    const h = 360;
    const guideCanvas = document.createElement('canvas');
    guideCanvas.width = w;
    guideCanvas.height = h;
    const gCtx = guideCanvas.getContext('2d')!;
    gCtx.fillStyle = '#000';
    gCtx.font = '800 240px Outfit, sans-serif';
    gCtx.textAlign = 'center';
    gCtx.textBaseline = 'middle';
    gCtx.lineWidth = 26;
    gCtx.strokeStyle = '#000';
    gCtx.strokeText(currentItem.char, w / 2, h / 2 + 8);
    gCtx.fillText(currentItem.char, w / 2, h / 2 + 8);

    const userCanvas = document.createElement('canvas');
    userCanvas.width = w;
    userCanvas.height = h;
    const uCtx = userCanvas.getContext('2d')!;
    uCtx.strokeStyle = '#000';
    uCtx.lineWidth = 24;
    uCtx.lineCap = 'round';
    uCtx.lineJoin = 'round';

    const allStrokes = [...strokesRef.current];
    if (activeStrokeRef.current) allStrokes.push(activeStrokeRef.current);

    for (const s of allStrokes) {
      if (s.length < 2) continue;
      uCtx.beginPath();
      uCtx.moveTo(s[0].x * w, s[0].y * h);
      for (let i = 1; i < s.length; i++) {
        uCtx.lineTo(s[i].x * w, s[i].y * h);
      }
      uCtx.stroke();
    }

    const gData = gCtx.getImageData(0, 0, w, h).data;
    const uData = uCtx.getImageData(0, 0, w, h).data;

    let guidePixels = 0;
    let covered = 0;
    let userPixels = 0;

    for (let i = 3; i < gData.length; i += 4) {
      const gOn = gData[i] > 50;
      const uOn = uData[i] > 50;
      if (gOn) {
        guidePixels++;
        if (uOn) covered++;
      }
      if (uOn) userPixels++;
    }

    const coverage = guidePixels > 0 ? covered / guidePixels : 0;
    const precision = userPixels > 0 ? covered / userPixels : 0;
    const combined = coverage * 0.65 + precision * 0.35;

    let stars = 1;
    if (userPixels < 150) {
      stars = 1;
    } else if (combined >= 0.42) {
      stars = 3;
    } else if (combined >= 0.24) {
      stars = 2;
    }

    if (stars >= 2) {
      soundFX.playCorrect();
      setCorrectCount((c) => c + 1);
    } else {
      soundFX.playLock();
    }

    const pts = stars * 5;
    setScore((s) => s + pts);
    setLastStars(stars);

    setTimeout(() => {
      const next = idx + 1;
      if (next >= deck.length) {
        soundFX.playWin();
        onFinish({
          score: score + pts,
          correctCount: correctCount + (stars >= 2 ? 1 : 0),
          totalCount: deck.length,
          summaryNote: 'Latihan menebalkan huruf & angka di udara selesai!',
        });
      } else {
        setIdx(next);
        setTimeLeft(ROUND_SECONDS);
        setLastStars(null);
        clearCanvas();
      }
    }, 1500);
  }, [clearCanvas, correctCount, currentItem.char, deck.length, idx, lastStars, onFinish, score]);

  useEffect(() => {
    if (lastStars !== null) return;
    const iv = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(iv);
          evaluateTrace();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [idx, lastStars, evaluateTrace]);

  // Camera + HandLandmarker pinch-to-draw
  useEffect(() => {
    let active = true;
    let rafId = 0;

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
        const hand = await getHandLandmarker();
        if (!active) return;
        setCamActive(true);

        let lastTime = -1;
        const detect = () => {
          if (!active) return;
          const v = videoRef.current;
          if (v && v.readyState >= 2 && v.currentTime !== lastTime) {
            lastTime = v.currentTime;
            try {
              const res = hand.detectForVideo(v, performance.now());
              const lm = res.landmarks?.[0];
              if (lm && lm.length > 8) {
                const thumb = lm[4];
                const indexTip = lm[8];
                const dist = Math.hypot(thumb.x - indexTip.x, thumb.y - indexTip.y);
                const rawX = 1 - indexTip.x;
                const rawY = indexTip.y;

                // Exponential smoothing to prevent jitter
                if (!smoothPosRef.current) {
                  smoothPosRef.current = { x: rawX, y: rawY };
                } else {
                  smoothPosRef.current.x = smoothPosRef.current.x * 0.65 + rawX * 0.35;
                  smoothPosRef.current.y = smoothPosRef.current.y * 0.65 + rawY * 0.35;
                }

                const sx = smoothPosRef.current.x;
                const sy = smoothPosRef.current.y;
                cursorRef.current = { x: sx, y: sy, active: true };

                const pinching = dist < 0.065;
                setIsPinching(pinching);
                if (pinching) {
                  if (!activeStrokeRef.current) {
                    activeStrokeRef.current = [{ x: sx, y: sy }];
                  } else {
                    activeStrokeRef.current.push({ x: sx, y: sy });
                  }
                } else if (activeStrokeRef.current) {
                  strokesRef.current.push(activeStrokeRef.current);
                  activeStrokeRef.current = null;
                }
              } else {
                cursorRef.current.active = false;
                setIsPinching(false);
                if (activeStrokeRef.current) {
                  strokesRef.current.push(activeStrokeRef.current);
                  activeStrokeRef.current = null;
                }
              }
            } catch {
              // ignore
            }
          }
          rafId = requestAnimationFrame(detect);
        };
        rafId = requestAnimationFrame(detect);
      } catch {
        setCamActive(false);
      }
    }

    initHand();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Render canvas at 60fps
  useEffect(() => {
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const render = () => {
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

      const v = videoRef.current;
      if (camActive && v && v.readyState >= 2) {
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(v, 0, 0, w, h);
        ctx.restore();
        ctx.fillStyle = 'rgba(244, 247, 251, 0.72)';
        ctx.fillRect(0, 0, w, h);
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
      }

      // Dotted guide character
      ctx.save();
      ctx.font = `800 ${Math.min(w, h) * 0.68}px Outfit, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#64748B';
      ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
      ctx.fillText(currentItem.char, w / 2, h / 2 + 6);
      ctx.strokeText(currentItem.char, w / 2, h / 2 + 6);
      ctx.restore();

      // User strokes
      const allStrokes = [...strokesRef.current];
      if (activeStrokeRef.current) allStrokes.push(activeStrokeRef.current);

      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const stroke of allStrokes) {
        if (stroke.length < 2) continue;
        ctx.beginPath();
        ctx.moveTo(stroke[0].x * w, stroke[0].y * h);
        for (let i = 1; i < stroke.length; i++) {
          ctx.lineTo(stroke[i].x * w, stroke[i].y * h);
        }
        ctx.stroke();
      }

      // Cursor indicator
      if (cursorRef.current.active) {
        ctx.beginPath();
        ctx.arc(cursorRef.current.x * w, cursorRef.current.y * h, isPinching ? 10 : 14, 0, Math.PI * 2);
        ctx.fillStyle = isPinching ? 'rgba(37, 99, 235, 0.45)' : 'rgba(245, 158, 11, 0.35)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = isPinching ? '#2563EB' : '#D97706';
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [camActive, currentItem.char, isPinching]);

  const toNorm = (clientX: number, clientY: number) => {
    const rect = drawCanvasRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (clientY - rect.top) / rect.height)),
    };
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-5">
      <GameHud
        title="Tulis di Udara"
        playerName={playerName}
        progressLabel={`Latihan ${idx + 1}/${deck.length}`}
        score={score}
        timer={lastStars === null ? timeLeft : null}
        extraMetric={currentItem.label}
        onExit={onExit}
      />

      <main className="w-full max-w-4xl mx-auto px-4 flex-1 flex flex-col gap-4 py-1">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[#16233B]">
              Tebalkan: {currentItem.label}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">{currentItem.hint}</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={clearCanvas}
              className="px-3.5 py-2 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eraser className="w-4 h-4" />
              <span>Hapus</span>
            </button>
            <button
              type="button"
              disabled={lastStars !== null}
              onClick={evaluateTrace}
              className="px-4 py-2 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Periksa</span>
            </button>
          </div>
        </div>

        <div className="relative flex-1 min-h-[360px] rounded-2xl overflow-hidden border border-slate-300 bg-white touch-none">
          <video ref={videoRef} autoPlay playsInline muted className="hidden" />
          <canvas
            ref={drawCanvasRef}
            onPointerDown={(e) => {
              pointerDownRef.current = true;
              const pt = toNorm(e.clientX, e.clientY);
              activeStrokeRef.current = [pt];
            }}
            onPointerMove={(e) => {
              if (!pointerDownRef.current || !activeStrokeRef.current) return;
              const pt = toNorm(e.clientX, e.clientY);
              activeStrokeRef.current.push(pt);
            }}
            onPointerUp={() => {
              pointerDownRef.current = false;
              if (activeStrokeRef.current) {
                strokesRef.current.push(activeStrokeRef.current);
                activeStrokeRef.current = null;
              }
            }}
            onPointerLeave={() => {
              pointerDownRef.current = false;
              if (activeStrokeRef.current) {
                strokesRef.current.push(activeStrokeRef.current);
                activeStrokeRef.current = null;
              }
            }}
            className="w-full h-full block cursor-crosshair"
          />

          <div className="absolute top-3 left-3 pointer-events-none">
            <span className="px-3 py-1.5 rounded-lg bg-[#16233B]/80 text-white text-xs font-medium">
              {camActive
                ? isPinching
                  ? 'Sedang menulis (Cubit aktif)'
                  : 'Cubit jempol & telunjuk untuk menulis'
                : 'Tebalkan langsung dengan sentuhan jari atau mouse'}
            </span>
          </div>

          {lastStars !== null && (
            <div className="absolute inset-0 bg-[#16233B]/65 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-6 text-center space-y-3">
                <div className="flex items-center justify-center gap-2">
                  {[1, 2, 3].map((s) => (
                    <Star
                      key={s}
                      className={`w-9 h-9 ${
                        s <= lastStars ? 'text-amber-400 fill-amber-400' : 'text-slate-200'
                      }`}
                    />
                  ))}
                </div>
                <p className="font-display font-bold text-xl text-[#16233B]">
                  Ketepatan {lastStars} Bintang! +{lastStars * 5} poin
                </p>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
