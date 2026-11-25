import { Camera, CheckCircle2, ThumbsDown, ThumbsUp, XCircle } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { GameResult, TrueFalseQuestion } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { getGestureRecognizer } from '../../utils/mediapipe';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface JempolGameProps {
  playerName: string;
  questions: TrueFalseQuestion[];
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

const TOTAL_ROUNDS = 10;
const QUESTION_SECONDS = 15;
const HOLD_MS = 1500;

export function JempolGame({ playerName, questions, onFinish, onExit }: JempolGameProps) {
  const [deck] = useState<TrueFalseQuestion[]>(() => shuffleArray(questions).slice(0, TOTAL_ROUNDS));
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(QUESTION_SECONDS);
  const [phase, setPhase] = useState<'ANSWERING' | 'FEEDBACK' | 'WAIT_LOWER_HAND'>('ANSWERING');
  const [lastOutcome, setLastOutcome] = useState<{ correct: boolean; picked: boolean | null } | null>(null);

  // Camera & MediaPipe state
  const [camStatus, setCamStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [camMessage, setCamMessage] = useState('Menyiapkan kamera dan pengenal gestur...');
  const [detectedGesture, setDetectedGesture] = useState<string>('Menunggu tangan...');
  const [holdGesture, setHoldGesture] = useState<'Thumb_Up' | 'Thumb_Down' | null>(null);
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
  const holdTargetRef = useRef<'Thumb_Up' | 'Thumb_Down' | null>(null);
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
        summaryNote: 'Hebat! Semua pernyataan Benar/Salah telah diselesaikan.',
      });
      return;
    }
    setIndex(nextIdx);
    setTimeLeft(QUESTION_SECONDS);
    setLastOutcome(null);
    setHoldGesture(null);
    setHoldProgress(0);
    holdTargetRef.current = null;
    setPhase('ANSWERING');
  }, [deck.length, onFinish]);

  const submitAnswer = useCallback(
    (picked: boolean | null) => {
      if (phaseRef.current !== 'ANSWERING') return;
      const q = deck[indexRef.current];
      const isCorrect = picked !== null && picked === q.answer;
      if (isCorrect) {
        soundFX.playCorrect();
        setScore((s) => s + 10);
        setCorrectCount((c) => c + 1);
      } else {
        soundFX.playWrong();
      }
      setLastOutcome({ correct: isCorrect, picked });
      setHoldGesture(null);
      setHoldProgress(0);
      holdTargetRef.current = null;
      setPhase('FEEDBACK');
    },
    [deck]
  );

  // Keyboard fallback (B = Benar, S = Salah, Arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phaseRef.current !== 'ANSWERING') return;
      const k = e.key.toLowerCase();
      if (k === 'b' || e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        submitAnswer(true);
      } else if (k === 's' || e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        submitAnswer(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [submitAnswer]);

  // Question countdown timer (15s)
  useEffect(() => {
    if (phase !== 'ANSWERING') return;
    const iv = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(iv);
          submitAnswer(null);
          return 0;
        }
        if (prev <= 6) soundFX.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [phase, index, submitAnswer]);

  // Feedback -> Wait for hand lowered (or auto-next in fallback)
  useEffect(() => {
    if (phase !== 'FEEDBACK') return;
    const t = window.setTimeout(() => {
      if (camStatus === 'ready') {
        setPhase('WAIT_LOWER_HAND');
      } else {
        advanceQuestion();
      }
    }, 2000);
    return () => window.clearTimeout(t);
  }, [phase, camStatus, advanceQuestion]);

  // Camera + MediaPipe GestureRecognizer loop
  useEffect(() => {
    let active = true;
    let rafId = 0;

    async function initCameraAndModel() {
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

        const recognizer = await getGestureRecognizer();
        if (!active) return;

        setCamStatus('ready');
        setCamMessage('Kamera aktif. Acungkan jempol ke atas atau ke bawah.');

        let lastVideoTime = -1;
        let lastDetected = 'None';

        const loop = () => {
          if (!active) return;
          const video = videoRef.current;
          if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
            lastVideoTime = video.currentTime;
            try {
              const res = recognizer.recognizeForVideo(video, performance.now());
              const rawName = res.gestures?.[0]?.[0]?.categoryName ?? 'None';
              lastDetected = rawName;

              const labelMap: Record<string, string> = {
                Thumb_Up: 'Jempol Atas (BENAR)',
                Thumb_Down: 'Jempol Bawah (SALAH)',
                None: 'Tidak ada gestur khusus',
                Open_Palm: 'Telapak Terbuka',
                Closed_Fist: 'Kepalan Tangan',
                Victory: 'Dua Jari',
                Pointing_Up: 'Menunjuk Atas',
              };
              setDetectedGesture(labelMap[rawName] || rawName);

              if (phaseRef.current === 'WAIT_LOWER_HAND') {
                if (rawName !== 'Thumb_Up' && rawName !== 'Thumb_Down') {
                  advanceQuestion();
                }
              } else if (phaseRef.current === 'ANSWERING') {
                if (rawName === 'Thumb_Up' || rawName === 'Thumb_Down') {
                  const now = performance.now();
                  if (holdTargetRef.current !== rawName) {
                    holdTargetRef.current = rawName;
                    holdStartRef.current = now;
                    setHoldGesture(rawName);
                    soundFX.playLock();
                  }
                  const elapsed = now - holdStartRef.current;
                  const pct = Math.min(1, elapsed / HOLD_MS);
                  setHoldProgress(pct);
                  if (pct >= 1) {
                    submitAnswer(rawName === 'Thumb_Up');
                  }
                } else {
                  if (holdTargetRef.current !== null) {
                    holdTargetRef.current = null;
                    setHoldGesture(null);
                    setHoldProgress(0);
                  }
                }
              }
            } catch {
              // ignore transient frame errors
            }
          } else if (phaseRef.current === 'WAIT_LOWER_HAND' && lastDetected === 'None') {
            advanceQuestion();
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      } catch {
        if (!active) return;
        setCamStatus('fallback');
        setCamMessage('Kamera tidak diizinkan atau tidak ditemukan. Gunakan tombol BENAR / SALAH di bawah.');
      }
    }

    initCameraAndModel();

    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, [advanceQuestion, submitAnswer]);

  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - holdProgress);

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Benar / Salah Jempol"
        playerName={playerName}
        progressLabel={`Soal ${index + 1}/${deck.length}`}
        score={score}
        timer={phase === 'ANSWERING' ? timeLeft : null}
        extraMetric={currentQuestion?.subject}
        onExit={onExit}
      />

      <main className="w-full max-w-5xl mx-auto px-4 flex-1 flex flex-col justify-center gap-5 py-2">
        {/* Question Card */}
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-7 text-center space-y-2">
          <div className="text-xs font-semibold text-slate-500">
            Pernyataan {index + 1} · {currentQuestion.subject} · {currentQuestion.grade}
          </div>
          <h2 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-[#16233B] leading-snug max-w-3xl mx-auto">
            {currentQuestion.statement}
          </h2>
        </section>

        {/* Camera + Progress Ring Stage */}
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

            {/* Top-left gesture label inside dark scrim */}
            <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
              <span className="px-3 py-1.5 rounded-lg bg-[#16233B]/80 text-white text-xs font-semibold">
                {camStatus === 'ready' ? detectedGesture : camMessage}
              </span>
            </div>

            {/* Hold Progress Ring Overlay */}
            {holdGesture && phase === 'ANSWERING' && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none bg-[#16233B]/25">
                <div className="bg-white/95 rounded-2xl p-4 flex flex-col items-center gap-2 border border-slate-200">
                  <div className="relative w-24 h-24 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke="#E2E8F0"
                        strokeWidth="8"
                        fill="none"
                      />
                      <circle
                        cx="48"
                        cy="48"
                        r={radius}
                        stroke={holdGesture === 'Thumb_Up' ? '#059669' : '#DC2626'}
                        strokeWidth="8"
                        strokeLinecap="round"
                        fill="none"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                      />
                    </svg>
                    <span className="absolute font-mono-num text-base font-bold text-[#16233B]">
                      {Math.round(holdProgress * 100)}%
                    </span>
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      holdGesture === 'Thumb_Up' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    Tahan: {holdGesture === 'Thumb_Up' ? 'BENAR' : 'SALAH'}
                  </span>
                </div>
              </div>
            )}

            {/* Lower-hand prompt */}
            {phase === 'WAIT_LOWER_HAND' && (
              <div className="absolute inset-0 flex items-center justify-center bg-[#16233B]/75 p-4 text-center">
                <div className="bg-white rounded-2xl p-5 max-w-sm space-y-3">
                  <p className="font-display font-bold text-lg text-[#16233B]">
                    Turunkan tangan sejenak
                  </p>
                  <p className="text-sm text-slate-600">
                    Soal berikutnya otomatis terbuka saat gestur jempol dilepaskan.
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

          {/* Right Panel: Feedback or Backup Touch/Click Controls */}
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
                      ? 'Jawaban Benar! +10'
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
                <h3 className="font-display font-bold text-base text-[#16233B]">
                  Cara Menjawab
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Tahan jempol di depan kamera selama <strong>1,5 detik</strong>, atau tekan langsung tombol besar di bawah ini.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                disabled={phase !== 'ANSWERING'}
                onClick={() => submitAnswer(true)}
                className="min-h-[68px] p-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 text-white font-display font-bold text-lg inline-flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <ThumbsUp className="w-6 h-6" />
                <span>BENAR</span>
              </button>
              <button
                type="button"
                disabled={phase !== 'ANSWERING'}
                onClick={() => submitAnswer(false)}
                className="min-h-[68px] p-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-45 text-white font-display font-bold text-lg inline-flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
              >
                <ThumbsDown className="w-6 h-6" />
                <span>SALAH</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              Video hanya diproses di perangkat Anda, tidak direkam atau diunggah.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
