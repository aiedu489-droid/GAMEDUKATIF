import {
  Check,
  Copy,
  Crown,
  Loader2,
  MessageSquare,
  Play,
  QrCode,
  Share2,
  Sparkles,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import QRCode from 'qrcode';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildProgressiveDeck } from '../../data/questionBank';
import {
  GameResult,
  GradeFilter,
  MultipleChoiceQuestion,
  SubjectFilter,
  TrueFalseQuestion,
} from '../../types/game';
import { soundFX } from '../../utils/audio';
import { testConnection } from '../../utils/firebase';
import {
  createCloudRoom,
  FirestorePlayerDoc,
  FirestoreRoomDoc,
  getLevelMeta,
  joinCloudRoom,
  leaveCloudRoom,
  nextCloudQuestion,
  normalizeRoomCode,
  renameCloudPlayer,
  replaceCloudQuestions,
  restartCloudGame,
  revealCloudQuestion,
  RoomMode,
  startCloudGame,
  submitCloudAnswer,
  subscribeCloudPlayers,
  subscribeCloudRoom,
} from '../../utils/firebaseRooms';
import { generateQuestionsWithGemini, pickAutoPlayerNames } from '../../utils/storage';
import { GameHud } from '../GameHud';

interface MultiplayerRoomGameProps {
  playerName: string;
  classNameValue: string;
  selectedSubject: SubjectFilter;
  selectedGrade: GradeFilter;
  questions: MultipleChoiceQuestion[];
  trueFalseQuestions?: TrueFalseQuestion[];
  students?: string[];
  seenIds: Set<string>;
  initialJoinCode?: string;
  autoCreateOnConnect?: boolean;
  onChangeProfile: (name: string, className: string) => void;
  onQuestionsSeen: (ids: string[]) => void;
  onFinish: (result: GameResult) => void;
  onExit: () => void;
}

function getOrCreatePlayerId(): string {
  try {
    const existing = sessionStorage.getItem('cerdasgerak_cloud_pid');
    if (existing && /^[a-zA-Z0-9_-]{4,64}$/.test(existing)) return existing;
    const id = `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    sessionStorage.setItem('cerdasgerak_cloud_pid', id);
    return id;
  } catch {
    return `p-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}

export function MultiplayerRoomGame({
  playerName,
  classNameValue,
  selectedSubject,
  selectedGrade,
  questions,
  trueFalseQuestions = [],
  students = [],
  seenIds,
  initialJoinCode = '',
  autoCreateOnConnect = false,
  onChangeProfile,
  onQuestionsSeen,
  onFinish,
  onExit,
}: MultiplayerRoomGameProps) {
  const playerId = useMemo(() => getOrCreatePlayerId(), []);
  const urlRoom = useMemo(() => {
    const cleanProp = normalizeRoomCode(initialJoinCode);
    if (cleanProp) return cleanProp;
    try {
      return normalizeRoomCode(new URLSearchParams(window.location.search).get('room') || '');
    } catch {
      return '';
    }
  }, [initialJoinCode]);

  const [localName, setLocalName] = useState(() => {
    const trimmed = playerName.trim();
    if (trimmed && trimmed.toLowerCase() !== 'siswa') return trimmed;
    return students[0]?.trim() || playerName;
  });
  const [localClass, setLocalClass] = useState(classNameValue);
  const [joinCode, setJoinCode] = useState(urlRoom);
  const [roomMode, setRoomMode] = useState<RoomMode>('multipleChoice');
  const [cloudReady, setCloudReady] = useState(false);
  const [activeRoomCode, setActiveRoomCode] = useState('');
  const [room, setRoom] = useState<FirestoreRoomDoc | null>(null);
  const [players, setPlayers] = useState<FirestorePlayerDoc[]>([]);
  const [errorMsg, setErrorMsg] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedInviteMsg, setCopiedInviteMsg] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showQr, setShowQr] = useState(true);
  const [localPick, setLocalPick] = useState<number | null>(null);
  const [submittingPick, setSubmittingPick] = useState(false);
  const [timeLeft, setTimeLeft] = useState(15);
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15>(10);
  const [generatingHarder, setGeneratingHarder] = useState(false);
  const [renameSaved, setRenameSaved] = useState(false);

  const localNameRef = useRef(localName);
  localNameRef.current = localName;
  const localClassRef = useRef(localClass);
  localClassRef.current = localClass;
  const onQuestionsSeenRef = useRef(onQuestionsSeen);
  onQuestionsSeenRef.current = onQuestionsSeen;
  const playersRef = useRef<FirestorePlayerDoc[]>(players);
  playersRef.current = players;
  const autoJoinedRef = useRef(false);
  const autoCreatedRef = useRef(false);
  const lastPhaseRef = useRef('');
  const lastQIdxRef = useRef(-1);
  const autoRevealedIdxRef = useRef(-1);

  const effectiveName = localName.trim() || 'Siswa';
  const me = players.find((p) => p.id === playerId) ?? null;
  const isHost = room ? room.hostId === playerId : false;
  const currentQuestion = room ? room.questions[room.questionIndex] ?? null : null;
  const levelMeta = room ? getLevelMeta(room.questionIndex, room.totalQuestions) : { levelNumber: 1, levelLabel: 'Mudah' };

  // Test Firestore connectivity once on mount
  useEffect(() => {
    let active = true;
    testConnection().then((ok) => {
      if (active) setCloudReady(ok);
    });
    return () => {
      active = false;
    };
  }, []);

  // Subscribe to live room document and players subcollection via Firestore onSnapshot
  useEffect(() => {
    if (!activeRoomCode) {
      setRoom(null);
      setPlayers([]);
      return;
    }

    const unsubRoom = subscribeCloudRoom(
      activeRoomCode,
      (nextRoom) => {
        if (!nextRoom) {
          setErrorMsg(`Room "${activeRoomCode}" sudah tidak tersedia.`);
          setActiveRoomCode('');
          setRoom(null);
          return;
        }
        setRoom(nextRoom);
        setErrorMsg('');

        if (
          nextRoom.phase === 'QUESTION' &&
          (lastPhaseRef.current !== 'QUESTION' || lastQIdxRef.current !== nextRoom.questionIndex)
        ) {
          setLocalPick(null);
          setSubmittingPick(false);
          autoRevealedIdxRef.current = -1;
        }
        if (nextRoom.phase === 'REVEAL' && lastPhaseRef.current !== 'REVEAL') {
          const q = nextRoom.questions[nextRoom.questionIndex];
          if (q?.id) onQuestionsSeenRef.current([q.id]);
          const myDoc = playersRef.current.find((p) => p.id === playerId);
          if (myDoc && myDoc.lastQuestionIndex === nextRoom.questionIndex && myDoc.lastPoints > 0) {
            soundFX.playCorrect();
          } else {
            soundFX.playWrong();
          }
        }
        if (nextRoom.phase === 'FINISHED' && lastPhaseRef.current !== 'FINISHED') {
          soundFX.playWin();
        }
        lastPhaseRef.current = nextRoom.phase;
        lastQIdxRef.current = nextRoom.questionIndex;
      },
      (err) => {
        setErrorMsg('Koneksi room terganggu. Silakan periksa jaringan Anda.');
        console.error(err);
      }
    );

    const unsubPlayers = subscribeCloudPlayers(
      activeRoomCode,
      (list) => {
        setPlayers(list);
      },
      (err) => {
        console.error(err);
      }
    );

    return () => {
      unsubRoom();
      unsubPlayers();
    };
  }, [activeRoomCode, playerId]);

  // Auto-join room from ?room=CODE URL (works on Netlify SPA redirect!)
  useEffect(() => {
    if (!cloudReady || !urlRoom || activeRoomCode || autoJoinedRef.current) return;
    autoJoinedRef.current = true;
    setJoining(true);
    setErrorMsg('');
    joinCloudRoom({
      roomCode: urlRoom,
      playerId,
      playerName: localNameRef.current.trim() || 'Siswa',
      className: localClassRef.current.trim(),
    })
      .then((res) => {
        if (!res.ok || !res.roomCode) {
          setErrorMsg(res.error || `Room "${urlRoom}" tidak ditemukan.`);
          return;
        }
        setActiveRoomCode(res.roomCode);
      })
      .catch(() => {
        setErrorMsg('Gagal terhubung ke room. Coba lagi dalam beberapa detik.');
      })
      .finally(() => {
        setJoining(false);
      });
  }, [activeRoomCode, cloudReady, playerId, urlRoom]);

  const buildRoomDeck = useCallback(
    (modeToUse: RoomMode) => {
      const canTF = modeToUse === 'trueFalse' && trueFalseQuestions.length > 0;
      return canTF
        ? buildProgressiveDeck(trueFalseQuestions, seenIds, questionCount).map((q) => ({
            id: q.id,
            question: q.statement,
            options: ['BENAR', 'SALAH'],
            correctIndex: q.answer ? 0 : 1,
            explanation: q.explanation,
            subject: q.subject,
            grade: q.grade,
            difficulty: q.difficulty,
          }))
        : buildProgressiveDeck(questions, seenIds, questionCount);
    },
    [questionCount, questions, seenIds, trueFalseQuestions]
  );

  // Auto-create room when opened via "Undang Perangkat Lain" button on TitleScreen
  useEffect(() => {
    if (!autoCreateOnConnect || !cloudReady || activeRoomCode || urlRoom || autoCreatedRef.current) {
      return;
    }
    autoCreatedRef.current = true;
    setCreating(true);
    setErrorMsg('');
    const deck = buildRoomDeck('multipleChoice');
    createCloudRoom({
      hostId: playerId,
      hostName: localNameRef.current.trim() || 'Host',
      hostClassName: localClassRef.current.trim(),
      subject: selectedSubject,
      grade: selectedGrade,
      mode: 'multipleChoice',
      questions: deck,
    })
      .then((code) => {
        setActiveRoomCode(code);
      })
      .catch(() => {
        setErrorMsg('Gagal membuat room undangan. Periksa koneksi internet Anda.');
      })
      .finally(() => {
        setCreating(false);
      });
  }, [
    activeRoomCode,
    autoCreateOnConnect,
    buildRoomDeck,
    cloudReady,
    playerId,
    selectedGrade,
    selectedSubject,
    urlRoom,
  ]);

  // Countdown timer & Host auto-reveal when time runs out or everyone answered
  useEffect(() => {
    if (!room || room.phase !== 'QUESTION') return;

    const updateTimer = () => {
      const elapsed = Math.max(0, (Date.now() - room.questionStartedAtMs) / 1000);
      const rem = Math.max(0, Math.ceil(room.roundSeconds - elapsed));
      setTimeLeft(rem);

      if (
        isHost &&
        rem <= 0 &&
        autoRevealedIdxRef.current !== room.questionIndex
      ) {
        autoRevealedIdxRef.current = room.questionIndex;
        revealCloudQuestion(room.code, room.questionIndex).catch(() => {});
      }
    };

    updateTimer();
    const iv = window.setInterval(updateTimer, 250);
    return () => window.clearInterval(iv);
  }, [isHost, room]);

  // Host auto-reveal when all connected players have answered the current question
  useEffect(() => {
    if (!room || !isHost || room.phase !== 'QUESTION') return;
    const connectedPlayers = players.filter((p) => p.connected);
    if (connectedPlayers.length === 0) return;
    const allAnswered = connectedPlayers.every(
      (p) => p.lastQuestionIndex === room.questionIndex
    );
    if (allAnswered && autoRevealedIdxRef.current !== room.questionIndex) {
      autoRevealedIdxRef.current = room.questionIndex;
      revealCloudQuestion(room.code, room.questionIndex).catch(() => {});
    }
  }, [isHost, players, room]);

  // Generate QR code whenever room code is ready
  useEffect(() => {
    if (!room?.code) {
      setQrDataUrl('');
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}?room=${room.code}`;
    let active = true;
    QRCode.toDataURL(url, {
      width: 220,
      margin: 1,
      color: { dark: '#16233B', light: '#FFFFFF' },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [room?.code]);

  const handleSaveNameChange = (nextName: string, nextClass: string) => {
    setLocalName(nextName);
    setLocalClass(nextClass);
    onChangeProfile(nextName, nextClass);
  };

  const handleRenameInLobby = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!localName.trim() || !room) return;
    onChangeProfile(localName.trim(), localClass.trim());
    try {
      await renameCloudPlayer(room.code, playerId, localName.trim(), localClass.trim());
      setRenameSaved(true);
      setTimeout(() => setRenameSaved(false), 1800);
    } catch {
      setErrorMsg('Gagal menyimpan perubahan nama.');
    }
  };

  const handleCreateRoom = async () => {
    if (creating) return;
    setCreating(true);
    setErrorMsg('');
    onChangeProfile(localName.trim(), localClass.trim());
    const canTF = roomMode === 'trueFalse' && trueFalseQuestions.length > 0;
    const deck = buildRoomDeck(canTF ? 'trueFalse' : 'multipleChoice');

    try {
      const code = await createCloudRoom({
        hostId: playerId,
        hostName: effectiveName,
        hostClassName: localClass.trim(),
        subject: selectedSubject,
        grade: selectedGrade,
        mode: canTF ? 'trueFalse' : 'multipleChoice',
        questions: deck,
      });
      setActiveRoomCode(code);
    } catch {
      setErrorMsg('Gagal membuat room. Pastikan perangkat terhubung ke internet.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = normalizeRoomCode(joinCode);
    if (clean.length < 4 || joining) return;
    setJoining(true);
    setErrorMsg('');
    onChangeProfile(localName.trim(), localClass.trim());

    try {
      const res = await joinCloudRoom({
        roomCode: clean,
        playerId,
        playerName: effectiveName,
        className: localClass.trim(),
      });
      if (!res.ok || !res.roomCode) {
        setErrorMsg(
          res.error || `Room "${clean}" tidak ditemukan. Periksa kembali kode undangan dari host.`
        );
        return;
      }
      setActiveRoomCode(res.roomCode);
    } catch {
      setErrorMsg('Gagal masuk ke room. Periksa koneksi internet Anda.');
    } finally {
      setJoining(false);
    }
  };

  const handleSubmitPick = async (optIdx: number) => {
    if (!room || !me || room.phase !== 'QUESTION' || localPick !== null || submittingPick) return;
    setLocalPick(optIdx);
    setSubmittingPick(true);
    soundFX.playLock();
    try {
      await submitCloudAnswer({
        room,
        player: me,
        optionIndex: optIdx,
        timeLeftSeconds: timeLeft,
      });
    } catch {
      setLocalPick(null);
      setErrorMsg('Gagal mengirim jawaban. Coba ketuk ulang.');
    } finally {
      setSubmittingPick(false);
    }
  };

  const getInviteUrl = () => {
    if (!room) return '';
    return `${window.location.origin}${window.location.pathname}?room=${room.code}`;
  };

  const handleCopyCodeOnly = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyInviteLink = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(getInviteUrl());
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyInviteMessage = async () => {
    if (!room) return;
    const text = [
      `Ayo gabung kuis ${room.subject} (${room.grade}) di CerdasGerak!`,
      `Mode: ${room.mode === 'trueFalse' ? 'Benar / Salah' : 'Pilihan Ganda A–D'} (${room.totalQuestions} soal)`,
      `Kode Undangan: ${room.code}`,
      `Link Gabung: ${getInviteUrl()}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(text);
      setCopiedInviteMsg(true);
      setTimeout(() => setCopiedInviteMsg(false), 2200);
    } catch {
      // ignore
    }
  };

  const handleShareInvite = async () => {
    if (!room) return;
    const url = getInviteUrl();
    const shareData = {
      title: `Gabung Room Kuis ${room.code}`,
      text: `Ayo main kuis ${room.subject} (${room.grade}) di CerdasGerak! Masukkan kode undangan: ${room.code}`,
      url,
    };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share(shareData);
        return;
      } catch {
        // user canceled or unsupported, fall back to copy
      }
    }
    handleCopyInviteLink();
  };

  const handleHostGenerateHarder = async () => {
    if (!room || !isHost || generatingHarder) return;
    setGeneratingHarder(true);
    setErrorMsg('');
    try {
      const qType = room.mode === 'trueFalse' ? 'trueFalse' : 'multipleChoice';
      const { items } = await generateQuestionsWithGemini({
        questionType: qType,
        subject: room.subject,
        grade: room.grade,
        difficulty: 'Ekstra Sulit',
        count: Math.max(8, questionCount),
      });
      if (!items.length) throw new Error('Gemini belum mengembalikan soal baru.');
      const mapped =
        qType === 'trueFalse'
          ? (items as TrueFalseQuestion[]).map((q) => ({
              id: q.id,
              question: q.statement,
              options: ['BENAR', 'SALAH'],
              correctIndex: q.answer ? 0 : 1,
              explanation: q.explanation,
              subject: q.subject,
              grade: q.grade,
              difficulty: q.difficulty,
            }))
          : (items as MultipleChoiceQuestion[]);
      await replaceCloudQuestions(room.code, mapped, players);
    } catch {
      // On static Netlify deployments without /api/gemini, allow swapping in a fresh shuffled local deck instead?
      // Never fake Gemini output; show honest guidance.
      setErrorMsg(
        'Pembuatan soal baru Gemini memerlukan server backend aktif. Di Netlify statis, Anda tetap bisa langsung bermain atau memakai tombol Main Lagi.'
      );
    } finally {
      setGeneratingHarder(false);
    }
  };

  const handleLeaveAndExit = () => {
    if (room?.code) {
      void leaveCloudRoom(room.code, playerId, isHost);
    }
    onExit();
  };

  const answeredCount = room
    ? players.filter((p) => p.lastQuestionIndex === room.questionIndex).length
    : 0;

  return (
    <div className="min-h-screen bg-[#F4F7FB] flex flex-col justify-between pb-6">
      <GameHud
        title="Arena Kuis Live (Multiplayer)"
        playerName={me?.name || effectiveName}
        progressLabel={
          room
            ? room.phase === 'LOBBY'
              ? `Room ${room.code}`
              : `Soal ${room.questionIndex + 1}/${room.totalQuestions}`
            : `${selectedSubject} · ${selectedGrade}`
        }
        score={me?.score ?? 0}
        timer={room?.phase === 'QUESTION' ? timeLeft : null}
        extraMetric={
          room && (room.phase === 'QUESTION' || room.phase === 'REVEAL')
            ? `Lv.${levelMeta.levelNumber} ${levelMeta.levelLabel}`
            : cloudReady
            ? 'Terhubung'
            : 'Menyambung...'
        }
        onExit={handleLeaveAndExit}
      />

      <main className="w-full max-w-5xl mx-auto px-4 flex-1 flex flex-col justify-center gap-4 py-2">
        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold text-center">
            {errorMsg}
          </div>
        )}

        {/* Entry: Name Setup + Create or Join Room */}
        {!room && (
          <div className="space-y-4">
            <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div className="sm:col-span-2">
                  <label htmlFor="mp-name" className="block text-xs font-semibold text-slate-600 mb-1">
                    Nama Anda di Papan Skor Multiplayer
                  </label>
                  <input
                    id="mp-name"
                    type="text"
                    list="mp-student-roster"
                    value={localName}
                    onChange={(e) => handleSaveNameChange(e.target.value, localClass)}
                    placeholder="Masukkan atau pilih nama siswa..."
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                  {students.length > 0 && (
                    <datalist id="mp-student-roster">
                      {students.map((st, idx) => (
                        <option key={`${st}-${idx}`} value={st} />
                      ))}
                    </datalist>
                  )}
                </div>
                <div>
                  <label htmlFor="mp-class" className="block text-xs font-semibold text-slate-600 mb-1">
                    Kelas (opsional)
                  </label>
                  <input
                    id="mp-class"
                    type="text"
                    value={localClass}
                    onChange={(e) => handleSaveNameChange(localName, e.target.value)}
                    placeholder="Contoh: 7A"
                    className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white"
                  />
                </div>
              </div>

              {students.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  <select
                    aria-label="Pilih otomatis dari daftar siswa"
                    value={students.includes(localName) ? localName : ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        handleSaveNameChange(e.target.value, localClass);
                      }
                    }}
                    className="flex-1 min-w-[200px] min-h-[38px] px-3 rounded-lg bg-[#F4F7FB] border border-slate-200 text-xs font-semibold text-[#16233B] cursor-pointer"
                  >
                    <option value="">Isi otomatis dari daftar siswa ({students.length})...</option>
                    {students.map((st, idx) => (
                      <option key={`${st}-${idx}`} value={st}>
                        {idx + 1}. {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const [picked] = pickAutoPlayerNames(students, 1, undefined, true);
                      handleSaveNameChange(picked, localClass);
                    }}
                    className="min-h-[38px] px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#16233B] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Acak Nama
                  </button>
                </div>
              )}
            </section>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-xl font-bold text-[#16233B]">
                      Buat Room Baru (Host)
                    </h2>
                    {cloudReady ? (
                      <Wifi className="w-5 h-5 text-emerald-600" />
                    ) : (
                      <WifiOff className="w-5 h-5 text-slate-400" />
                    )}
                  </div>
                  <p className="text-sm text-slate-600">
                    Ruang kuis untuk <strong>{selectedSubject}</strong> ({selectedGrade}). Bisa dimainkan lintas perangkat bahkan saat dibuka di Netlify.
                  </p>

                  <div className="pt-2 space-y-3">
                    {trueFalseQuestions.length > 0 && (
                      <div>
                        <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                          Jenis Permainan
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setRoomMode('multipleChoice')}
                            className={`min-h-[40px] px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                              roomMode === 'multipleChoice'
                                ? 'bg-blue-600 border-blue-600 text-white'
                                : 'bg-[#F4F7FB] border-slate-200 text-slate-700'
                            }`}
                          >
                            Pilihan Ganda (A–D)
                          </button>
                          <button
                            type="button"
                            onClick={() => setRoomMode('trueFalse')}
                            className={`min-h-[40px] px-2 rounded-xl border text-xs font-bold cursor-pointer ${
                              roomMode === 'trueFalse'
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-[#F4F7FB] border-slate-200 text-slate-700'
                            }`}
                          >
                            Benar / Salah
                          </button>
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-500 mb-1.5">
                        Jumlah Soal Pertandingan
                      </label>
                      <div className="flex gap-2">
                        {([5, 10, 15] as const).map((cnt) => (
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
                </div>

                <button
                  type="button"
                  disabled={!cloudReady || creating}
                  onClick={handleCreateRoom}
                  className="w-full min-h-[52px] rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{creating ? 'Membuat Room...' : 'Buat Kode Room'}</span>
                </button>
              </section>

              <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4 flex flex-col justify-between">
                <div className="space-y-2">
                  <h2 className="font-display text-xl font-bold text-[#16233B]">
                    Gabung ke Room (Peserta)
                  </h2>
                  <p className="text-sm text-slate-600">
                    Masukkan 6 karakter kode undangan dari HP/laptop host untuk langsung terhubung ke permainan yang sama.
                  </p>
                </div>

                <form onSubmit={handleJoinRoom} className="space-y-3">
                  <input
                    type="text"
                    maxLength={8}
                    value={joinCode}
                    onChange={(e) => setJoinCode(normalizeRoomCode(e.target.value))}
                    placeholder="KODE ROOM (CONTOH: KLS482)"
                    className="w-full min-h-[52px] px-4 rounded-xl bg-[#F4F7FB] border border-slate-300 font-mono-num text-center text-xl font-bold tracking-widest uppercase focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    disabled={!cloudReady || joining || joinCode.trim().length < 4}
                    className="w-full min-h-[52px] rounded-xl bg-[#16233B] hover:bg-slate-800 disabled:opacity-50 text-white font-display font-bold text-base cursor-pointer"
                  >
                    {joining ? 'Menghubungkan ke Room...' : `Masuk Room sebagai ${effectiveName}`}
                  </button>
                </form>
              </section>
            </div>
          </div>
        )}

        {/* Lobby */}
        {room && room.phase === 'LOBBY' && (
          <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 pb-5 border-b border-slate-100">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {showQr && qrDataUrl && (
                  <div className="bg-white p-2 rounded-xl border border-slate-200 shrink-0 text-center">
                    <img
                      src={qrDataUrl}
                      alt={`QR Code undangan room ${room.code}`}
                      className="w-28 h-28 sm:w-32 sm:h-32 block"
                    />
                    <span className="text-[10px] font-semibold text-slate-500 mt-1 block">
                      Scan dari HP lain
                    </span>
                  </div>
                )}

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-500">
                    {room.mode === 'trueFalse' ? 'Benar / Salah' : 'Pilihan Ganda A–D'} · {room.subject} · {room.grade} · {room.totalQuestions} Soal Berjenjang
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-3xl sm:text-4xl font-extrabold tracking-widest text-blue-600 bg-blue-50 border border-blue-200 px-4 py-1.5 rounded-xl">
                      {room.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowQr((s) => !s)}
                      className="px-2.5 py-2 min-h-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>{showQr ? 'Tutup QR' : 'QR Code'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleCopyCodeOnly}
                      className="px-3 py-2 min-h-[38px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedCode ? 'Kode Tersalin' : 'Salin Kode'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyInviteLink}
                      className="px-3 py-2 min-h-[38px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedLink ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedLink ? 'Link Tersalin' : 'Salin Link'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleCopyInviteMessage}
                      className="px-3 py-2 min-h-[38px] rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      {copiedInviteMsg ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <MessageSquare className="w-3.5 h-3.5" />
                      )}
                      <span>{copiedInviteMsg ? 'Pesan Tersalin' : 'Salin Pesan Undangan'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleShareInvite}
                      className="px-3 py-2 min-h-[38px] rounded-xl bg-[#16233B] hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Bagikan</span>
                    </button>
                  </div>

                  <p className="text-xs text-slate-600">
                    Pemain lain bisa <strong>scan QR</strong>, membuka link undangan, atau mengetik kode <strong>{room.code}</strong> di halaman utama.
                  </p>
                </div>
              </div>

              {isHost ? (
                <div className="flex flex-col gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startCloudGame(room.code).catch(() => setErrorMsg('Gagal memulai room.'))}
                    className="min-h-[52px] px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-base inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>Mulai Pertandingan</span>
                  </button>
                  <button
                    type="button"
                    disabled={generatingHarder}
                    onClick={handleHostGenerateHarder}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-[#16233B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {generatingHarder ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    )}
                    <span>{generatingHarder ? 'Membuat Soal...' : 'Ganti Soal Baru (Gemini)'}</span>
                  </button>
                </div>
              ) : (
                <p className="text-sm font-semibold text-slate-600">
                  Menunggu Host memulai pertandingan...
                </p>
              )}
            </div>

            {/* Quick Rename inside Lobby */}
            <form
              onSubmit={handleRenameInLobby}
              className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-[#F4F7FB] border border-slate-200"
            >
              <input
                type="text"
                value={localName}
                onChange={(e) => setLocalName(e.target.value)}
                placeholder="Ganti nama Anda..."
                className="flex-1 min-w-[160px] min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-sm font-semibold"
              />
              <input
                type="text"
                value={localClass}
                onChange={(e) => setLocalClass(e.target.value)}
                placeholder="Kelas"
                className="w-24 min-h-[40px] px-3 rounded-lg bg-white border border-slate-200 text-sm"
              />
              <button
                type="submit"
                className="min-h-[40px] px-4 rounded-lg bg-[#16233B] text-white text-xs font-semibold cursor-pointer"
              >
                {renameSaved ? 'Tersimpan' : 'Ubah Nama'}
              </button>
            </form>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#16233B]">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Peserta di Lobby ({players.length})</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {players.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl bg-[#F4F7FB] border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          p.connected ? 'bg-emerald-500' : 'bg-slate-300'
                        }`}
                        title={p.connected ? 'Terhubung' : 'Terputus'}
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-[#16233B] truncate">
                          {p.name}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {p.className || (p.id === room.hostId ? 'Host' : 'Peserta')}
                        </div>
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
        {room && (room.phase === 'QUESTION' || room.phase === 'REVEAL') && currentQuestion && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-4">
              <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2">
                <div className="text-xs font-semibold text-slate-500">
                  Soal {room.questionIndex + 1}/{room.totalQuestions} · {currentQuestion.subject} · Level {levelMeta.levelNumber} ({levelMeta.levelLabel})
                </div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#16233B]">
                  {currentQuestion.question}
                </h2>
              </section>

              <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {currentQuestion.options.map((opt, idx) => {
                  const isTwoOpt = currentQuestion.options.length === 2;
                  const letter = isTwoOpt ? (idx === 0 ? 'B' : 'S') : ['A', 'B', 'C', 'D'][idx];
                  const isReveal = room.phase === 'REVEAL';
                  const isCorrect = isReveal && idx === currentQuestion.correctIndex;
                  const myAnsweredThis = me && me.lastQuestionIndex === room.questionIndex;
                  const isPicked =
                    localPick === idx || (myAnsweredThis && me.lastPick === idx);

                  let cls =
                    isTwoOpt && idx === 0
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-900 hover:bg-emerald-100'
                      : isTwoOpt && idx === 1
                      ? 'bg-red-50 border-red-300 text-red-900 hover:bg-red-100'
                      : 'bg-white border-slate-200 text-[#16233B] hover:border-blue-500 hover:bg-blue-50/40';
                  if (!isReveal && isPicked) {
                    cls = 'bg-blue-600 border-blue-600 text-white';
                  } else if (isReveal) {
                    if (isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-900';
                    else if (isPicked) cls = 'bg-red-50 border-red-500 text-red-900';
                    else cls = 'bg-white border-slate-200 text-slate-400';
                  }

                  return (
                    <button
                      key={`${letter}-${idx}`}
                      type="button"
                      disabled={room.phase !== 'QUESTION' || localPick !== null || Boolean(myAnsweredThis)}
                      onClick={() => handleSubmitPick(idx)}
                      className={`min-h-[76px] p-4 rounded-2xl border-2 text-left flex items-center gap-3 transition-colors cursor-pointer ${cls}`}
                    >
                      <span className="w-9 h-9 rounded-xl bg-white/90 text-[#16233B] font-display font-bold text-sm inline-flex items-center justify-center shrink-0 border border-slate-200/70">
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
                      {me && me.lastQuestionIndex === room.questionIndex && me.lastPoints > 0
                        ? `Benar! +${me.lastPoints} poin (Level ${levelMeta.levelNumber})`
                        : 'Pembahasan Soal'}
                    </p>
                    <p className="text-sm text-slate-600">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                  {isHost && (
                    <button
                      type="button"
                      onClick={() =>
                        nextCloudQuestion(
                          room.code,
                          room.questionIndex + 1,
                          room.totalQuestions
                        ).catch(() => setErrorMsg('Gagal lanjut ke soal berikutnya.'))
                      }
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
                    onClick={() =>
                      revealCloudQuestion(room.code, room.questionIndex).catch(() =>
                        setErrorMsg('Gagal menutup soal.')
                      )
                    }
                    className="px-4 py-2 min-h-[42px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    Tutup Soal Sekarang
                  </button>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <h3 className="font-display font-bold text-sm text-[#16233B]">
                  Klasemen Langsung
                </h3>
                <span className="font-mono-num text-xs text-slate-500">
                  {answeredCount}/{players.length} jawab
                </span>
              </div>
              <div className="space-y-2 max-h-[340px] overflow-y-auto">
                {players.map((p, rank) => (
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
                      {room.phase === 'QUESTION' && p.lastQuestionIndex === room.questionIndex && (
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
                Room {room.code} · {room.subject} · {room.grade}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[#16233B]">
                Podium Akhir Multiplayer
              </h2>
            </div>

            <div className="space-y-2.5">
              {players.map((p, idx) => (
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
                <>
                  <button
                    type="button"
                    disabled={generatingHarder}
                    onClick={handleHostGenerateHarder}
                    className="flex-1 min-h-[48px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-display font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {generatingHarder ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>{generatingHarder ? 'Membuat Soal...' : 'Ronde Lebih Sulit (Gemini)'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      restartCloudGame(room.code, players).catch(() =>
                        setErrorMsg('Gagal memulai ulang room.')
                      )
                    }
                    className="flex-1 min-h-[48px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display font-bold text-sm cursor-pointer"
                  >
                    Main Lagi (Room Sama)
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={() =>
                  onFinish({
                    score: me?.score ?? 0,
                    correctCount: me?.correctCount ?? 0,
                    totalCount: room.totalQuestions,
                    questionTypeForRefresh: room.mode === 'trueFalse' ? 'trueFalse' : 'multipleChoice',
                    summaryNote: `Peringkat #${
                      Math.max(1, players.findIndex((p) => p.id === playerId) + 1)
                    } dari ${players.length} peserta di Room ${room.code}.`,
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
