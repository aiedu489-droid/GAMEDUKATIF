import { Camera, CheckCircle2, Compass, RotateCcw, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildProgressiveDeck, getLevelForIndex } from '../../data/questionBank';
import { GameResult, TrueFalseQuestion } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { getFaceLandmarker } from '../../utils/mediapipe';
import { GameHud } from '../GameHud';

interface MiringKepalaGameProps {
  playerName: string;
  questions: TrueFalseQuestion[];
  seenIds: Set<string>;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const TOTAL_ROUNDS = 10;
const TILT_THRESHOLD_DEG = 15;
const HOLD_MS = 1000;

export function MiringKepalaGame({
  playerName,
  questions,
  seenIds,
  onQuestionsSeen,
  onFinish,
  onExit,
}: MiringKepalaGameProps) {
  const [deck] = useState<TrueFalseQuestion[]>(() =>
    buildProgressiveDeck(questions, seenIds, TOTAL_ROUNDS)
  );
  const [index, setIndex] = useState(0);
  const levelMeta = getLevelForIndex(index, deck.length);

  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(levelMeta.seconds);
  const [phase, setPhase] = useState<'ANSWERING' | 'FEEDBACK' | 'WAIT_UPRIGHT'>('ANSWERING');
  const [lastOutcome, setLastOutcome] = useState<{ correct: boolean; picked: boolean | null; pts: number } | null>(null);

  const [camStatus, setCamStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [camMessage, setCamMessage] = useState('Menyiapkan kamera dan pelacak wajah...');
  const [rawAngle, setRawAngle] = useState(0);
  const [baselineAngle, setBaselineAngle] = useState(0);
  const [holdDir, setHoldDir] = useState<'right' | 'left' | null>(null);
  const [holdProgress, setHoldProgress] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const indexRef = useRef(index);
  indexRef.current = index;
  const scoreRef = useRef(score);
  scoreRef.current = score;
  const correctRef = useRef(correctCount);
  correctRef.current = correctCount;
  const baselineRef = useRef(baselineAngle);
  baselineRef.current = baselineAngle;
  const rawAngleRef = useRef(rawAngle);
  rawAngleRef.current = rawAngle;

  const holdTargetRef = useRef<'right' | 'left' | null>(null);
  const holdStartRef = useRef<number>(0);

  const currentQuestion = deck[index];

  const advanceQuestion = useCallback(() => {
    const nextIdx = indexRef.current + 1;
    if (nextIdx >= deck.length) {
      soundFX.playWin();
      onFinish({
        score: scoreRef.current,
        correctCount: correctRef.current,
        totalCount: deck.length,
        questionTypeForRefresh: 'trueFalse',
        summaryNote: 'Mantap! Semua soal Miring Kepala selesai dengan level bertahap.',
      });
      return;
    }
    const nextLvl = getLevelForIndex(nextIdx, deck.length);
    setIndex(nextIdx);
    setTimeLeft(nextLvl.seconds);
    setLastOutcome(null);
    setHoldDir(null);
    setHoldProgress(0);
    holdTargetRef.current = null;
    setPhase('ANSWERING');
  }, [deck.length, onFinish]);

  const submitAnswer = useCallback(
    (picked: boolean | null) => {
      if (phaseRef.current !== 'ANSWERING') return;
      const q = deck[indexRef.current];
      const lvl = getLevelForIndex(indexRef.current, deck.length);
      onQuestionsSeen([q.id]);
      const isCorrect = picked !== null && picked === q.answer;
      const gained = isCorrect ? lvl.basePoints : 0;
      if (isCorrect) {
        soundFX.playCorrect();
        setScore((s) => s + gained);
        setCorrectCount((c) => c + 1);
      } else {
        soundFX.playWrong();
      }
      setLastOutcome({ correct: isCorrect, picked, pts: gained });
      setHoldDir(null);
      setHoldProgress(0);
      holdTargetRef.current = null;
      setPhase('FEEDBACK');
    },
    [deck, onQuestionsSeen]
  );

  useEffect(() => {
    if (phase !== 'ANSWERING') return;
    const iv = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(iv);
          submitAnswer(null);
          return 0;
        }
        if (prev <= 5) soundFX.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [phase, index, submitAnswer]);

  useEffect(() => {
    if (phase !== 'FEEDBACK') return;
    const t = window.setTimeout(() => {
      if (camStatus === 'ready') {
        setPhase('WAIT_UPRIGHT');
      } else {
        advanceQuestion();
      }
    }, 2000);
    return () => window.clearTimeout(t);
  }, [phase, camStatus, advanceQuestion]);

  useEffect(() => {
    let active = true;
    let rafId = 0;

    async function initFace() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamStatus('fallback');
        setCamMessage('Browser tidak mendukung kamera. Gunakan tombol BENAR / SALAH.');
        return;
      }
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

        const landmarker = await getFaceLandmarker();
        if (!active) return;

        setCamStatus('ready');
        setCamMessage('Kamera aktif. Miringkan kepala ke kanan (BENAR) atau kiri (SALAH).');

        let lastVideoTime = -1;
        const loop = () => {
          if (!active) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            try {
              const res = landmarker.detectForVideo(video, performance.now());
              const lm = res.faceLandmarks?.[0];
              if (lm && lm.length > 263) {
                const leftEye = lm[33];
                const rightEye = lm[263];
                const dx = rightEye.x - leftEye.x;
                const dy = rightEye.y - leftEye.y;
                const deg = -Math.atan2(dy, dx) * (180 / Math.PI);
                setRawAngle(deg);
                const adjusted = deg - baselineRef.current;

                if (phaseRef.current === 'WAIT_UPRIGHT') {
                  if (Math.abs(adjusted) < 7) {
                    advanceQuestion();
                  }
                } else if (phaseRef.current === 'ANSWERING') {
                  if (adjusted >= TILT_THRESHOLD_DEG || adjusted <= -TILT_THRESHOLD_DEG) {
                    const dir = adjusted >= TILT_THRESHOLD_DEG ? 'right' : 'left';
                    const now = performance.now();
                    if (holdTargetRef.current !== dir) {
                      holdTargetRef.current = dir;
                      holdStartRef.current = now;
                      setHoldDir(dir);
                      soundFX.playLock();
                    }
                    const pct = Math.min(1, (now - holdStartRef.current) / HOLD_MS);
                    setHoldProgress(pct);
                    if (pct >= 1) {
                      submitAnswer(dir === 'right');
                    }
                  } else {
                    if (holdTargetRef.current !== null) {
                      holdTargetRef.current = null;
                      setHoldDir(null);
                      setHoldProgress(0);
                    }
                  }
                }
              }
            } catch {
              // ignore transient errors
            }
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      } catch {
        if (!active) return;
        setCamStatus('fallback');
        setCamMessage('Kamera tidak tersedia. Gunakan tombol BENAR / SALAH di bawah.');
      }
    }

    initFace();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, [advanceQuestion, submitAnswer]);

  const relativeAngle = Math.round(rawAngle - baselineAngle);
  const clampedGauge = Math.max(-30, Math.min(30, relativeAngle));
  const gaugePercent = ((clampedGauge + 30) / 60) * 100;

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Benar / Salah Miring Kepala"
        playerName={playerName}
        progressLabel={`Soal ${index + 1}/${deck.length}`}
        score={score}
        timer={phase === 'ANSWERING' ? timeLeft : null}
        extraMetric={`Lv.${levelMeta.level} ${levelMeta.label}`}
        onExit={onExit}
      />

      <main className="w-full max-w-5xl mx-auto px-4 flex-1 flex flex-col justify-center gap-5 py-2">
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 text-center space-y-2">
          <div className="text-xs font-semibold text-slate-500">
            Pernyataan {index + 1} · {currentQuestion.subject} · {currentQuestion.grade} · Level {levelMeta.level} (+{levelMeta.basePoints} poin)
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-[#16233B] leading-snug max-w-3xl mx-auto">
            {currentQuestion.statement}
          </h2>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7 relative bg-[#16233B] rounded-2xl overflow-hidden border border-slate-300 aspect-[16/10] flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover scale-x-[-1] ${
                camStatus === 'fallback' ? 'hidden' : 'block'
              }`}
            />

            {camStatus === 'fallback' && (
              <div className="p-6 text-center text-slate-200 space-y-2 max-w-sm">
                <Camera className="w-10 h-10 mx-auto text-slate-400" />
                <p className="text-sm font-medium">{camMessage}</p>
              </div>
            )}

            {camStatus === 'ready' && (
              <div className="absolute bottom-3 left-3 right-3 bg-[#16233B]/85 rounded-xl p-3 text-white space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-red-300">← Kiri (SALAH -15°)</span>
                  <span className="font-mono-num">
                    Kemiringan: {relativeAngle > 0 ? `+${relativeAngle}` : relativeAngle}°
                  </span>
                  <span className="text-emerald-300">Kanan (BENAR +15°) →</span>
                </div>
                <div className="relative h-3 bg-slate-700 rounded-full overflow-hidden">
                  <div className="absolute inset-y-0 left-[25%] right-[25%] bg-slate-500/50" />
                  <div
                    className="absolute top-0 bottom-0 w-3 -ml-1.5 rounded-full bg-amber-400 transition-transform duration-75"
                    style={{ left: `${gaugePercent}%` }}
                  />
                </div>
              </div>
            )}

            {holdDir && phase === 'ANSWERING' && (
              <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-white/95 px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-[#16233B]">
                Tahan {holdDir === 'right' ? 'KANAN (BENAR)' : 'KIRI (SALAH)'} ·{' '}
                <span className="font-mono-num">{Math.round(holdProgress * 100)}%</span>
              </div>
            )}

            {phase === 'WAIT_UPRIGHT' && (
              <div className="absolute inset-0 bg-[#16233B]/75 flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl p-5 max-w-sm text-center space-y-3">
                  <p className="font-display font-bold text-lg text-[#16233B]">
                    Tegakkan kepala sejenak
                  </p>
                  <p className="text-sm text-slate-600">
                    Soal berikutnya otomatis terbuka saat posisi kepala kembali tegak.
                  </p>
                  <button
                    type="button"
                    onClick={advanceQuestion}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-600 text-white text-sm font-semibold cursor-pointer"
                  >
                    Lanjut Sekarang
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5 flex flex-col justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5">
            {phase === 'FEEDBACK' && lastOutcome ? (
              <div className="flex-1 flex flex-col justify-center space-y-3">
                <div className="flex items-center gap-2.5">
                  {lastOutcome.correct ? (
                    <CheckCircle2 className="w-7 h-7 text-emerald-600 shrink-0" />
                  ) : (
                    <XCircle className="w-7 h-7 text-red-600 shrink-0" />
                  )}
                  <h3
                    className={`font-display text-xl font-bold ${
                      lastOutcome.correct ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {lastOutcome.picked === null
                      ? 'Waktu Habis!'
                      : lastOutcome.correct
                      ? `Jawaban Benar! +${lastOutcome.pts}`
                      : 'Kurang Tepat'}
                  </h3>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  <strong>Kunci: {currentQuestion.answer ? 'BENAR' : 'SALAH'}.</strong>{' '}
                  {currentQuestion.explanation}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display font-bold text-base text-[#16233B]">
                    Kalibrasi & Kontrol
                  </h3>
                  <Compass className="w-5 h-5 text-blue-600" />
                </div>
                <p className="text-sm text-slate-600">
                  Miringkan kepala 15° ke kanan (layar cermin) untuk BENAR atau ke kiri untuk SALAH dan tahan 1 detik.
                </p>
                {camStatus === 'ready' && (
                  <button
                    type="button"
                    onClick={() => setBaselineAngle(rawAngleRef.current)}
                    className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#16233B] font-semibold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Kalibrasi Posisi Tegak</span>
                  </button>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={phase !== 'ANSWERING'}
                onClick={() => submitAnswer(false)}
                className="min-h-[64px] p-3 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white font-display font-bold text-base cursor-pointer"
              >
                ← Kiri · SALAH
              </button>
              <button
                type="button"
                disabled={phase !== 'ANSWERING'}
                onClick={() => submitAnswer(true)}
                className="min-h-[64px] p-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white font-display font-bold text-base cursor-pointer"
              >
                Kanan · BENAR →
              </button>
            </div>
            <p className="text-[11px] text-slate-500 text-center">
              Video diproses di perangkat Anda, tidak direkam atau diunggah.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
