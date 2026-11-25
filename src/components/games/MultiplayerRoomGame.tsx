import { Check, Copy, Crown, Play, Users, Wifi, WifiOff } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GameResult, MultipleChoiceQuestion, SubjectFilter } from '../../types/game';
import { soundFX } from '../../utils/audio';
import { shuffleArray } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface MultiplayerRoomGameProps {
  playerName: string;
  classNameValue: string;
  selectedSubject: SubjectFilter;
  questions: MultipleChoiceQuestion[];
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

interface RoomPlayerView {
  id: string;
  name: string;
  className: string;
  score: number;
  correctCount: number;
  answeredCurrent: boolean;
  lastPoints: number;
  lastPick: number | null;
  connected: boolean;
}

interface RoomStateView {
  code: string;
  hostId: string;
  subject: string;
  phase: 'LOBBY' | 'QUESTION' | 'REVEAL' | 'FINISHED';
  questionIndex: number;
  totalQuestions: number;
  roundSeconds: number;
  questionStartedAt: number;
  serverNow: number;
  currentQuestion: {
    id: string;
    question: string;
    options: [string, string, string, string];
    subject: string;
    correctIndex?: number;
    explanation?: string;
  } | null;
  players: RoomPlayerView[];
}

function getOrCreatePlayerId(): string {
  try {
    const existing = sessionStorage.getItem('cerdasgerak_ws_pid');
    if (existing) return existing;
    const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem('cerdasgerak_ws_pid', id);
    return id;
  } catch {
    return `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function MultiplayerRoomGame({
  playerName,
  classNameValue,
  selectedSubject,
  questions,
  onFinish,
  onExit,
}: MultiplayerRoomGameProps) {
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const urlRoom = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('room')?.toUpperCase() || '';
    } catch {
      return '';
    }
  }, []);

  const [joinCode, setJoinCode] = useState(urlRoom);
  const [wsConnected, setWsConnected] = useState(false);
  const [room, setRoom] = useState<RoomStateView | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [localPick, setLocalPick] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(15);
  const [questionCount, setQuestionCount] = useState<5 | 10>(10);

  const wsRef = useRef<WebSocket | null>(null);
  const roomRef = useRef<RoomStateView | null>(null);
  roomRef.current = room;
  const lastPhaseRef = useRef<string>('');
  const lastQIdxRef = useRef<number>(-1);

  const sendPayload = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  useEffect(() => {
    let closedByUser = false;
    let reconnectTimer: number | null = null;

    function connect() {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        setErrorMsg('');
        // Re-sync if already inside a room
        if (roomRef.current?.code) {
          ws.send(
            JSON.stringify({
              type: 'room:join',
              roomCode: roomRef.current.code,
              playerId,
              playerName: playerName || 'Siswa',
              className: classNameValue,
            })
          );
        }
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(String(event.data));
          if (msg.type === 'room:error') {
            setErrorMsg(msg.message || 'Terjadi kesalahan room.');
          } else if (msg.type === 'room:state') {
            const nextState = msg.state as RoomStateView;
            setRoom(nextState);
            setErrorMsg('');

            if (
              nextState.phase === 'QUESTION' &&
              (lastPhaseRef.current !== 'QUESTION' || lastQIdxRef.current !== nextState.questionIndex)
            ) {
              setLocalPick(null);
            }
            if (nextState.phase === 'REVEAL' && lastPhaseRef.current !== 'REVEAL') {
              const me = nextState.players.find((p) => p.id === playerId);
              if (me && me.lastPoints > 0) soundFX.playCorrect();
              else soundFX.playWrong();
            }
            if (nextState.phase === 'FINISHED' && lastPhaseRef.current !== 'FINISHED') {
              soundFX.playWin();
            }
            lastPhaseRef.current = nextState.phase;
            lastQIdxRef.current = nextState.questionIndex;
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByUser) {
          reconnectTimer = window.setTimeout(connect, 1500);
        }
      };
    }

    connect();

    return () => {
      closedByUser = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, [classNameValue, playerId, playerName]);

  // Countdown ticker aligned with server timestamps
  useEffect(() => {
    if (!room || room.phase !== 'QUESTION') return;
    const offset = Date.now() - room.serverNow;
    const update = () => {
      const approxServerNow = Date.now() - offset;
      const elapsed = Math.max(0, (approxServerNow - room.questionStartedAt) / 1000);
      const rem = Math.max(0, Math.ceil(room.roundSeconds - elapsed));
      setTimeLeft(rem);
    };
    update();
    const iv = window.setInterval(update, 250);
    return () => window.clearInterval(iv);
  }, [room]);

  const handleCreateRoom = () => {
    const deck = shuffleArray(questions).slice(0, questionCount);
    sendPayload({
      type: 'room:create',
      playerId,
      playerName: playerName || 'Host',
      className: classNameValue,
      subject: selectedSubject,
      questions: deck,
    });
  };

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = joinCode.trim().toUpperCase();
    if (!clean) return;
    sendPayload({
      type: 'room:join',
      roomCode: clean,
      playerId,
      playerName: playerName || 'Siswa',
      className: classNameValue,
    });
  };

  const handleSubmitPick = (optIdx: number) => {
    if (!room || room.phase !== 'QUESTION' || localPick !== null) return;
    setLocalPick(optIdx);
    soundFX.playLock();
    sendPayload({
      type: 'answer:submit',
      questionIndex: room.questionIndex,
      optionIndex: optIdx,
    });
  };

  const handleCopyInvite = async () => {
    if (!room) return;
    const link = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const me = room?.players.find((p) => p.id === playerId);
  const isHost = room ? room.hostId === playerId : false;

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Arena Kuis Live (Multiplayer)"
        playerName={playerName || 'Pemain'}
        progressLabel={
          room
            ? room.phase === 'LOBBY'
              ? `Room ${room.code}`
              : `Soal ${room.questionIndex + 1}/${room.totalQuestions}`
            : selectedSubject
        }
        score={me?.score ?? 0}
        timer={room?.phase === 'QUESTION' ? timeLeft : null}
        extraMetric={wsConnected ? 'Terhubung' : 'Menyambung...'}
        onExit={onExit}
      />

      <main className="w-full max-w-5xl mx-auto px-4 flex-1 flex flex-col justify-center gap-5 py-2">
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {/* Entry: Create or Join Room */}
        {!room && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-bold text-[#16233B]">
                    Buat Room Baru (Host)
                  </h2>
                  {wsConnected ? (
                    <Wifi className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <WifiOff className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <p className="text-sm text-slate-600">
                  Buat ruang kuis langsung untuk mata pelajaran <strong>{selectedSubject}</strong> dan bagikan kodenya ke siswa.
                </p>

                <div className="pt-2">
                  <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                    Jumlah Soal Pertandingan
                  </label>
                  <div className="flex gap-2">
                    {([5, 10] as const).map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setQuestionCount(cnt)}
                        className={`flex-1 min-h-[42px] rounded-xl border text-sm font-bold cursor-pointer ${
                          questionCount === cnt
                            ? 'bg-[#16233B] border-[#16233B] text-white'
                            : 'bg-[#F4F7FB] border-slate-200 text-slate-700'
                        }`}
                      >
                        {cnt} Soal
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <button
                type="button"
                disabled={!wsConnected}
                onClick={handleCreateRoom}
                className="w-full min-h-[52px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-display font-bold text-base cursor-pointer"
              >
                Buat Kode Room
              </button>
            </section>

            <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <h2 className="font-display text-xl font-bold text-[#16233B]">
                  Gabung ke Room (Peserta)
                </h2>
                <p className="text-sm text-slate-600">
                  Masukkan 6 karakter kode room dari guru atau teman Anda untuk ikut bermain bersama secara langsung.
                </p>
              </div>

              <form onSubmit={handleJoinRoom} className="space-y-3">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="KODE ROOM (CONTOH: KLS482)"
                  className="w-full min-h-[52px] px-4 rounded-xl bg-[#F4F7FB] border border-slate-300 font-mono-num text-center text-xl font-bold tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
                <button
                  type="submit"
                  disabled={!wsConnected || joinCode.trim().length < 4}
                  className="w-full min-h-[52px] rounded-xl bg-[#16233B] hover:bg-slate-800 disabled:opacity-50 text-white font-display font-bold text-base cursor-pointer"
                >
                  Masuk Room
                </button>
              </form>
            </section>
          </div>
        )}

        {/* Lobby */}
        {room && room.phase === 'LOBBY' && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <p className="text-xs font-semibold text-slate-500">
                  Mapel: {room.subject} · {room.totalQuestions} Soal
                </p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="font-mono-num text-3xl sm:text-4xl font-extrabold tracking-widest text-blue-600">
                    {room.code}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="px-3 py-2 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCode ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                    <span>{copiedCode ? 'Link Tersalin' : 'Salin Link Gabung'}</span>
                  </button>
                </div>
              </div>

              {isHost ? (
                <button
                  type="button"
                  onClick={() => sendPayload({ type: 'game:start' })}
                  className="min-h-[52px] px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-base inline-flex items-center gap-2 cursor-pointer"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>Mulai Pertandingan</span>
                </button>
              ) : (
                <p className="text-sm font-semibold text-slate-600">
                  Menunggu Host memulai pertandingan...
                </p>
              )}
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#16233B]">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Peserta di Lobby ({room.players.length})</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {room.players.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#F4F7FB] border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-[#16233B] truncate">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {p.className || 'Peserta'}
                      </div>
                    </div>
                    {p.id === room.hostId && (
                      <Crown className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Active Question / Reveal */}
        {room && (room.phase === 'QUESTION' || room.phase === 'REVEAL') && room.currentQuestion && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-4">
              <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  Soal {room.questionIndex + 1}/{room.totalQuestions} · {room.currentQuestion.subject}
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16233B]">
                  {room.currentQuestion.question}
                </h2>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {room.currentQuestion.options.map((opt, idx) => {
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  const isReveal = room.phase === 'REVEAL';
                  const isCorrect = isReveal && idx === room.currentQuestion?.correctIndex;
                  const isPicked = localPick === idx || me?.lastPick === idx;

                  let cls =
                    'bg-white border-slate-200 text-[#16233B] hover:border-blue-500 hover:bg-blue-50/40';
                  if (!isReveal && isPicked) {
                    cls = 'bg-blue-600 border-blue-600 text-white';
                  } else if (isReveal) {
                    if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                    else if (isPicked) cls = 'bg-red-50 border-red-500 text-red-900';
                    else cls = 'bg-white border-slate-200 text-slate-400';
                  }

                  return (
                    <button
                      key={letter}
                      type="button"
                      disabled={room.phase !== 'QUESTION' || localPick !== null}
                      onClick={() => handleSubmitPick(idx)}
                      className={`min-h-[68px] p-4 rounded-2xl border-2 text-left flex items-center gap-3 transition-colors cursor-pointer ${cls}`}
                    >
                      <span className="w-9 h-9 rounded-xl bg-slate-100 text-[#16233B] font-display font-bold text-sm inline-flex items-center justify-center shrink-0">
                        {letter}
                      </span>
                      <span className="font-semibold text-sm sm:text-base">{opt}</span>
                    </button>
                  );
                })}
              </section>

              {room.phase === 'REVEAL' && (
                <section className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-display font-bold text-base text-[#16233B]">
                      {me && me.lastPoints > 0
                        ? `Benar! +${me.lastPoints} poin`
                        : 'Pembahasan Soal'}
                    </p>
                    <p className="text-sm text-slate-600">
                      {room.currentQuestion.explanation}
                    </p>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() => sendPayload({ type: 'question:next' })}
                      className="min-h-[48px] px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {room.questionIndex + 1 >= room.totalQuestions
                        ? 'Lihat Podium Akhir'
                        : 'Soal Berikutnya'}
                    </button>
                  )}
                </section>
              )}

              {room.phase === 'QUESTION' && isHost && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => sendPayload({ type: 'question:next' })}
                    className="px-4 py-2 min-h-[42px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Tutup Soal Sekarang
                  </button>
                </div>
              )}
            </div>

            {/* Live Leaderboard */}
            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-display font-bold text-sm text-[#16233B]">
                  Klasemen Langsung
                </h3>
                <span className="font-mono-num text-xs text-slate-500">
                  {room.players.filter((p) => p.answeredCurrent).length}/{room.players.length} jawab
                </span>
              </div>
              <div className="space-y-2 max-h-[340px] overflow-y-auto">
                {room.players.map((p, rank) => (
                  <div
                    key={p.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                      p.id === playerId
                        ? 'bg-blue-50 border-blue-200'
                        : 'bg-[#F4F7FB] border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono-num text-xs font-bold text-slate-500 w-5">
                        #{rank + 1}
                      </span>
                      <span className="text-sm font-semibold text-[#16233B] truncate">
                        {p.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {room.phase === 'QUESTION' && p.answeredCurrent && (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      )}
                      <span className="font-mono-num text-sm font-bold text-blue-600">
                        {p.score}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        )}

        {/* Finished Podium */}
        {room && room.phase === 'FINISHED' && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 max-w-2xl mx-auto w-full">
            <div className="text-center space-y-1">
              <p className="text-xs font-semibold text-slate-500">
                Room {room.code} · {room.subject}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#16233B]">
                Podium Akhir Multiplayer
              </h2>
            </div>

            <div className="space-y-2.5">
              {room.players.map((p, idx) => (
                <div
                  key={p.id}
                  className={`p-4 rounded-xl border flex items-center justify-between ${
                    idx === 0
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-[#F4F7FB] border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono-num text-lg font-extrabold text-[#16233B] w-7">
                      #{idx + 1}
                    </span>
                    <div>
                      <div className="font-display font-bold text-base text-[#16233B]">
                        {p.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        Benar {p.correctCount}/{room.totalQuestions} soal
                      </div>
                    </div>
                  </div>
                  <div className="font-mono-num text-2xl font-extrabold text-blue-600">
                    {p.score}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              {isHost && (
                <button
                  type="button"
                  onClick={() => sendPayload({ type: 'game:restart' })}
                  className="flex-1 min-h-[48px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-sm cursor-pointer"
                >
                  Main Lagi (Room Sama)
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onFinish({
                    score: me?.score ?? 0,
                    correctCount: me?.correctCount ?? 0,
                    totalCount: room.totalQuestions,
                    summaryNote: `Peringkat #${
                      room.players.findIndex((p) => p.id === playerId) + 1
                    } dari ${room.players.length} peserta di Room ${room.code}.`,
                  })
                }
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#16233B] hover:bg-slate-800 text-white font-display font-bold text-sm cursor-pointer"
              >
                Simpan Skor Saya
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
