import { AlertTriangle, Camera, Users } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { buildProgressiveDeck, getLevelForIndex } from '../../data/questionBank';
import { GameResult, TrueFalseQuestion } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { getPoseLandmarker } from '../../utils/mediapipe';
import { pickAutoPlayerNames } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface PindahZonaGameProps {
  playerName: string;
  students?: string[];
  questions: TrueFalseQuestion[];
  seenIds: Set<string>;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

interface TrackedBody {
  id: number;
  cx: number;
  topY: number;
}

const TOTAL_ROUNDS = 8;

export function PindahZonaGame({
  playerName,
  students = [],
  questions,
  seenIds,
  onQuestionsSeen,
  onFinish,
  onExit,
}: PindahZonaGameProps) {
  const [deck] = useState<TrueFalseQuestion[]>(() =>
    buildProgressiveDeck(questions, seenIds, TOTAL_ROUNDS)
  );
  const [playerCount, setPlayerCount] = useState(2);
  const [playerNames, setPlayerNames] = useState<string[]>(() =>
    pickAutoPlayerNames(students, 4, playerName, false)
  );
  const [scores, setScores] = useState<number[]>([0, 0, 0, 0]);
  const [corrects, setCorrects] = useState<number[]>([0, 0, 0, 0]);
  const [manualPicks, setManualPicks] = useState<(boolean | null)[]>([null, null, null, null]);

  const [index, setIndex] = useState(0);
  const levelMeta = getLevelForIndex(index, deck.length);
  const countdownForLevel = levelMeta.level === 1 ? 6 : levelMeta.level === 2 ? 5 : 4;

  const [timeLeft, setTimeLeft] = useState(countdownForLevel);
  const [phase, setPhase] = useState<'COUNTDOWN' | 'FEEDBACK'>('COUNTDOWN');
  const [camStatus, setCamStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [bodies, setBodies] = useState<TrackedBody[]>([]);
  const [warningText, setWarningText] = useState<string>('');
  const [roundReport, setRoundReport] = useState<string>('');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const bodiesRef = useRef<TrackedBody[]>([]);
  bodiesRef.current = bodies;
  const manualPicksRef = useRef(manualPicks);
  manualPicksRef.current = manualPicks;
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const indexRef = useRef(index);
  indexRef.current = index;
  const scoresRef = useRef(scores);
  scoresRef.current = scores;
  const correctsRef = useRef(corrects);
  correctsRef.current = corrects;
  const playerCountRef = useRef(playerCount);
  playerCountRef.current = playerCount;
  const namesRef = useRef(playerNames);
  namesRef.current = playerNames;

  const currentQ = deck[index];

  const evaluateRound = useCallback(() => {
    if (phaseRef.current !== 'COUNTDOWN') return;
    setPhase('FEEDBACK');
    const q = deck[indexRef.current];
    onQuestionsSeen([q.id]);
    const lvl = getLevelForIndex(indexRef.current, deck.length);
    const count = playerCountRef.current;
    const detected = bodiesRef.current;

    const nextScores = [...scoresRef.current];
    const nextCorrects = [...correctsRef.current];
    const summaryParts: string[] = [];

    for (let i = 0; i < count; i++) {
      let zoneChoice: boolean | null = manualPicksRef.current[i];
      if (zoneChoice === null && detected[i]) {
        zoneChoice = detected[i].cx >= 0.5;
      }
      const isOk = zoneChoice !== null && zoneChoice === q.answer;
      if (isOk) {
        nextScores[i] += lvl.basePoints;
        nextCorrects[i] += 1;
      }
      const label = namesRef.current[i].trim() || `P${i + 1}`;
      summaryParts.push(
        `${label}: ${zoneChoice === null ? 'Tidak terbaca' : isOk ? `Benar (+${lvl.basePoints})` : 'Salah'}`
      );
    }

    const anyCorrect = nextCorrects.some((val, i) => val > correctsRef.current[i]);
    if (anyCorrect) soundFX.playCorrect();
    else soundFX.playWrong();

    setScores(nextScores);
    setCorrects(nextCorrects);
    setRoundReport(summaryParts.join(' · '));
  }, [deck, onQuestionsSeen]);

  const nextRound = useCallback(() => {
    const nextIdx = indexRef.current + 1;
    if (nextIdx >= deck.length) {
      soundFX.playWin();
      const activeScores = scoresRef.current.slice(0, playerCountRef.current);
      const best = Math.max(...activeScores);
      const winnerIdx = activeScores.indexOf(best);
      const winnerName = namesRef.current[winnerIdx]?.trim() || `Pemain ${winnerIdx + 1}`;
      onFinish({
        score: best,
        correctCount: correctsRef.current[winnerIdx],
        totalCount: deck.length,
        questionTypeForRefresh: 'trueFalse',
        summaryNote: `Pemenang: ${winnerName} dengan ${best} poin! (${activeScores
          .map((s, i) => `${namesRef.current[i]?.trim() || `P${i + 1}`}: ${s}`)
          .join(', ')})`,
      });
      return;
    }
    const nextLvl = getLevelForIndex(nextIdx, deck.length);
    const nextSec = nextLvl.level === 1 ? 6 : nextLvl.level === 2 ? 5 : 4;
    setIndex(nextIdx);
    setTimeLeft(nextSec);
    setManualPicks([null, null, null, null]);
    setRoundReport('');
    setPhase('COUNTDOWN');
  }, [deck.length, onFinish]);

  useEffect(() => {
    if (phase !== 'COUNTDOWN') return;
    const iv = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(iv);
          evaluateRound();
          return 0;
        }
        soundFX.playTick();
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(iv);
  }, [phase, index, evaluateRound]);

  useEffect(() => {
    if (phase !== 'FEEDBACK') return;
    const t = window.setTimeout(nextRound, 2500);
    return () => window.clearTimeout(t);
  }, [phase, nextRound]);

  useEffect(() => {
    let active = true;
    let rafId = 0;

    async function initPose() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCamStatus('fallback');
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
        const pose = await getPoseLandmarker();
        if (!active) return;
        setCamStatus('ready');

        let lastTime = -1;
        const loop = () => {
          if (!active) return;
          const v = videoRef.current;
          if (v && v.readyState >= 2 && v.currentTime !== lastTime) {
            lastTime = v.currentTime;
            try {
              const res = pose.detectForVideo(v, performance.now());
              const poses = res.landmarks || [];
              const mapped: TrackedBody[] = poses
                .map((lm, rawIdx) => {
                  const leftShoulder = lm[11];
                  const rightShoulder = lm[12];
                  const leftHip = lm[23];
                  const rightHip = lm[24];
                  const nose = lm[0];
                  const avgX =
                    1 -
                    ((leftShoulder?.x ?? 0.5) +
                      (rightShoulder?.x ?? 0.5) +
                      (leftHip?.x ?? 0.5) +
                      (rightHip?.x ?? 0.5)) /
                      4;
                  const topY = Math.max(0.08, Math.min(0.85, (nose?.y ?? 0.25) - 0.08));
                  return { id: rawIdx, cx: avgX, topY };
                })
                .sort((a, b) => a.cx - b.cx)
                .map((b, sortedIdx) => ({ ...b, id: sortedIdx + 1 }));

              setBodies(mapped);

              let warn = '';
              if (mapped.some((b) => b.cx < 0.08 || b.cx > 0.92)) {
                warn = 'Ada pemain terlalu dekat tepi layar!';
              } else {
                for (let i = 0; i < mapped.length - 1; i++) {
                  if (Math.abs(mapped[i].cx - mapped[i + 1].cx) < 0.12) {
                    warn = 'Jaga jarak antar pemain agar tidak saling menutupi.';
                    break;
                  }
                }
              }
              setWarningText(warn);
            } catch {
              // ignore transient pose error
            }
          }
          rafId = requestAnimationFrame(loop);
        };
        rafId = requestAnimationFrame(loop);
      } catch {
        if (active) setCamStatus('fallback');
      }
    }

    initPose();
    return () => {
      active = false;
      cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const setManualChoice = (pIdx: number, val: boolean) => {
    setManualPicks((prev) => {
      const next = [...prev];
      next[pIdx] = val;
      return next;
    });
  };

  const handleRenamePlayer = (pIdx: number, value: string) => {
    setPlayerNames((prev) => {
      const next = [...prev];
      next[pIdx] = value;
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-5">
      <GameHud
        title="Benar / Salah Pindah Zona"
        playerName={`${playerCount} Pemain`}
        progressLabel={`Soal ${index + 1}/${deck.length}`}
        score={Math.max(...scores.slice(0, playerCount))}
        timer={phase === 'COUNTDOWN' ? timeLeft : null}
        extraMetric={`Lv.${levelMeta.level} ${levelMeta.label}`}
        onExit={onExit}
      />

      <main className="w-full max-w-6xl mx-auto px-4 flex-1 flex flex-col gap-3.5 py-1">
        <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
              <Users className="w-4 h-4 text-blue-600" />
              <span>Jumlah Pemain:</span>
              {[2, 3, 4].map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setPlayerCount(cnt)}
                  className={`px-2.5 py-1 rounded-lg font-mono-num text-xs font-bold cursor-pointer ${
                    playerCount === cnt
                      ? 'bg-[#16233B] text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {cnt}P
                </button>
              ))}
              {students.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPlayerNames(pickAutoPlayerNames(students, 4, undefined, true))}
                  className="ml-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  Acak Siswa
                </button>
              )}
            </div>
            <div className="text-xs font-semibold text-slate-500">
              {currentQ.subject} · {currentQ.grade} · Level {levelMeta.level} (+{levelMeta.basePoints} poin)
            </div>
          </div>
          <h2 className="font-display text-lg sm:text-2xl font-bold text-[#16233B] text-center">
            {currentQ.statement}
          </h2>
        </section>

        <section className="relative flex-1 min-h-[320px] sm:min-h-[370px] rounded-2xl overflow-hidden border border-slate-300 bg-[#16233B]">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover scale-x-[-1] ${
              camStatus === 'fallback' ? 'hidden' : 'block'
            }`}
          />

          <div className="absolute inset-0 grid grid-cols-2 pointer-events-none">
            <div className="border-r-2 border-dashed border-white/60 bg-red-600/15 p-3 sm:p-4 flex flex-col justify-between">
              <span className="self-start px-3 py-1.5 rounded-xl bg-red-600/90 text-white font-display font-bold text-sm sm:text-base">
                ← ZONA SALAH
              </span>
            </div>
            <div className="bg-emerald-600/15 p-3 sm:p-4 flex flex-col justify-between items-end">
              <span className="self-end px-3 py-1.5 rounded-xl bg-emerald-600/90 text-white font-display font-bold text-sm sm:text-base">
                ZONA BENAR →
              </span>
            </div>
          </div>

          {bodies.slice(0, playerCount).map((b, i) => (
            <div
              key={b.id}
              className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none px-2.5 py-1 rounded-xl bg-[#16233B]/90 border border-white text-white text-xs font-bold whitespace-nowrap"
              style={{ left: `${b.cx * 100}%`, top: `${b.topY * 100}%` }}
            >
              {playerNames[i]?.trim() || `P${i + 1}`} · {scores[i]} pts
            </div>
          ))}

          {warningText && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-2 rounded-xl bg-amber-400 text-[#16233B] text-xs font-bold inline-flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              <span>{warningText}</span>
            </div>
          )}

          {camStatus === 'fallback' && (
            <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-slate-200 pointer-events-none">
              <div className="space-y-2 max-w-sm">
                <Camera className="w-9 h-9 mx-auto text-slate-400" />
                <p className="text-sm font-medium">
                  Kamera tidak aktif. Gunakan tombol pilihan tiap pemain di bawah ini.
                </p>
              </div>
            </div>
          )}

          {phase === 'FEEDBACK' && (
            <div className="absolute inset-0 bg-[#16233B]/80 flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl p-5 max-w-lg w-full text-center space-y-2">
                <p className="font-display font-bold text-xl text-[#16233B]">
                  Kunci: {currentQ.answer ? 'BENAR' : 'SALAH'}
                </p>
                <p className="text-sm text-slate-600">{currentQ.explanation}</p>
                <p className="text-xs font-bold text-blue-600 pt-1">{roundReport}</p>
              </div>
            </div>
          )}
        </section>

        {/* Per-player editable names, score & manual backup controls */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {Array.from({ length: playerCount }).map((_, i) => (
            <div
              key={i}
              className="bg-white border border-slate-200 rounded-xl p-3 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  list="pz-student-roster"
                  value={playerNames[i]}
                  onChange={(e) => handleRenamePlayer(i, e.target.value)}
                  aria-label={`Nama Pemain ${i + 1}`}
                  placeholder={`Pemain ${i + 1}`}
                  className="min-w-0 flex-1 px-2 py-1 rounded-md bg-[#F4F7FB] border border-slate-200 text-xs font-bold text-[#16233B]"
                />
                <span className="font-mono-num text-xs font-bold text-blue-600 shrink-0">
                  {scores[i]}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={phase !== 'COUNTDOWN'}
                  onClick={() => setManualChoice(i, false)}
                  className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                    manualPicks[i] === false
                      ? 'bg-red-600 text-white'
                      : 'bg-red-50 text-red-700 hover:bg-red-100'
                  }`}
                >
                  SALAH
                </button>
                <button
                  type="button"
                  disabled={phase !== 'COUNTDOWN'}
                  onClick={() => setManualChoice(i, true)}
                  className={`min-h-[38px] rounded-lg text-xs font-bold cursor-pointer ${
                    manualPicks[i] === true
                      ? 'bg-emerald-600 text-white'
                      : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  }`}
                >
                  BENAR
                </button>
              </div>
            </div>
          ))}
        </section>
        {students.length > 0 && (
          <datalist id="pz-student-roster">
            {students.map((st, idx) => (
              <option key={`${st}-${idx}`} value={st} />
            ))}
          </datalist>
        )}
      </main>
    </div>
  );
}
