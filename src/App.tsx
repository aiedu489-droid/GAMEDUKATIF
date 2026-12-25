import { useCallback, useEffect, useMemo, useState } from 'react';
import { ResultModal } from './components/ResultModal';
import { TeacherMenuModal, TeacherTabKey } from './components/TeacherMenuModal';
import { TitleScreen } from './components/TitleScreen';
import { CocokKartuGame } from './components/games/CocokKartuGame';
import { JempolGame } from './components/games/JempolGame';
import { MiringKepalaGame } from './components/games/MiringKepalaGame';
import { MultiplayerRoomGame } from './components/games/MultiplayerRoomGame';
import { PilihanGandaGame } from './components/games/PilihanGandaGame';
import { PindahZonaGame } from './components/games/PindahZonaGame';
import { RodaPutarGame } from './components/games/RodaPutarGame';
import { SeretKelompokGame } from './components/games/SeretKelompokGame';
import { SusunKataGame } from './components/games/SusunKataGame';
import { TangkapGame } from './components/games/TangkapGame';
import { TulisUdaraGame } from './components/games/TulisUdaraGame';
import { UlarTanggaGame } from './components/games/UlarTanggaGame';
import { filterBySubjectAndGrade, GAME_CATALOG } from './data/questionBank';
import {
  CacheMetadata,
  GameId,
  GameResult,
  GradeFilter,
  QuestionBank,
  ScoreRecord,
  SubjectFilter,
} from './types/game';
import {
  clearCustomCachedQuestions,
  clearScores,
  clearSeenQuestionIds,
  computeCacheMeta,
  generateQuestionsWithGemini,
  loadCacheMeta,
  loadPlayerProfile,
  loadQuestionBank,
  loadScores,
  loadSeenQuestionIds,
  loadStudents,
  markQuestionsSeen,
  mergeGeneratedQuestions,
  resetQuestionBank,
  savePlayerProfile,
  saveQuestionBank,
  saveScoreRecord,
  saveStudents,
} from './utils/storage';

type ShellState = 'TITLE' | 'PLAYING' | 'RESULT';

export default function App() {
  const initialProfile = loadPlayerProfile();
  const hasInviteRoom = useMemo(() => {
    try {
      return Boolean(new URLSearchParams(window.location.search).get('room'));
    } catch {
      return false;
    }
  }, []);

  const [shellState, setShellState] = useState<ShellState>(hasInviteRoom ? 'PLAYING' : 'TITLE');
  const [selectedGameId, setSelectedGameId] = useState<GameId>(
    hasInviteRoom ? 'multiplayer-room' : 'jempol'
  );
  const [selectedSubject, setSelectedSubject] = useState<SubjectFilter>('Semua Mapel');
  const [selectedGrade, setSelectedGrade] = useState<GradeFilter>(
    initialProfile.grade || 'Semua Jenjang'
  );
  const [runKey, setRunKey] = useState(1);

  const [playerName, setPlayerName] = useState(initialProfile.name);
  const [classNameValue, setClassNameValue] = useState(initialProfile.className);

  const [bank, setBank] = useState<QuestionBank>(() => loadQuestionBank());
  const [cacheMeta, setCacheMeta] = useState<CacheMetadata>(() =>
    loadCacheMeta(loadQuestionBank())
  );
  const [seenIds, setSeenIds] = useState<Set<string>>(() => loadSeenQuestionIds());
  const [scores, setScores] = useState<ScoreRecord[]>(() => loadScores());
  const [students, setStudents] = useState<string[]>(() => loadStudents());

  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [isRefreshingQuestions, setIsRefreshingQuestions] = useState(false);
  const [refreshError, setRefreshError] = useState('');
  const [teacherOpen, setTeacherOpen] = useState(false);
  const [teacherTab, setTeacherTab] = useState<TeacherTabKey>('gemini');

  useEffect(() => {
    if (hasInviteRoom) {
      setSelectedGameId('multiplayer-room');
    }
  }, [hasInviteRoom]);

  const activeMeta = GAME_CATALOG.find((g) => g.id === selectedGameId) ?? GAME_CATALOG[0];

  const filteredTF = useMemo(
    () => filterBySubjectAndGrade(bank.trueFalse, selectedSubject, selectedGrade, 6),
    [bank.trueFalse, selectedSubject, selectedGrade]
  );
  const filteredMC = useMemo(
    () => filterBySubjectAndGrade(bank.multipleChoice, selectedSubject, selectedGrade, 5),
    [bank.multipleChoice, selectedSubject, selectedGrade]
  );
  const filteredMatch = useMemo(
    () => filterBySubjectAndGrade(bank.matchPairs, selectedSubject, selectedGrade, 6),
    [bank.matchPairs, selectedSubject, selectedGrade]
  );
  const filteredSort = useMemo(
    () => filterBySubjectAndGrade(bank.sortDecks, selectedSubject, selectedGrade, 1),
    [bank.sortDecks, selectedSubject, selectedGrade]
  );
  const filteredWords = useMemo(
    () => filterBySubjectAndGrade(bank.wordScramble, selectedSubject, selectedGrade, 4),
    [bank.wordScramble, selectedSubject, selectedGrade]
  );

  const activePoolIds = useMemo(() => {
    switch (selectedGameId) {
      case 'jempol':
      case 'miring-kepala':
      case 'pindah-zona':
      case 'ular-tangga':
        return filteredTF.map((q) => q.id);
      case 'cocok-kartu':
        return filteredMatch.map((q) => q.id);
      case 'susun-kata':
        return filteredWords.map((q) => q.id);
      case 'kelompok':
        return filteredSort.map((q) => q.id);
      case 'tulis-udara':
        return bank.traceItems.map((q) => q.id);
      case 'multiplayer-room':
      case 'tangkap':
      case 'pilihan-ganda':
      case 'roda-putar':
      default:
        return filteredMC.map((q) => q.id);
    }
  }, [
    selectedGameId,
    filteredTF,
    filteredMC,
    filteredMatch,
    filteredWords,
    filteredSort,
    bank.traceItems,
  ]);

  const seenCount = useMemo(
    () => activePoolIds.filter((id) => seenIds.has(id)).length,
    [activePoolIds, seenIds]
  );
  const unseenCount = Math.max(0, activePoolIds.length - seenCount);

  const handleProfileChange = (name: string, cls: string) => {
    setPlayerName(name);
    setClassNameValue(cls);
    savePlayerProfile(name, cls, selectedGrade);
  };

  const handleGradeChange = (grade: GradeFilter) => {
    setSelectedGrade(grade);
    savePlayerProfile(playerName, classNameValue, grade);
  };

  const handleQuestionsSeen = useCallback((ids: string[]) => {
    if (!ids.length) return;
    const next = markQuestionsSeen(ids);
    setSeenIds(next);
  }, []);

  const handleClearSeenHistory = useCallback(() => {
    const empty = clearSeenQuestionIds();
    setSeenIds(empty);
  }, []);

  const handleStartGame = () => {
    setLastResult(null);
    setRefreshError('');
    setRunKey((k) => k + 1);
    setShellState('PLAYING');
  };

  const handleFinishGame = (result: GameResult) => {
    const cleanName = playerName.trim() || 'Siswa';
    const nextScores = saveScoreRecord({
      playerName: cleanName,
      className: classNameValue.trim(),
      gameId: activeMeta.id,
      gameName: `${activeMeta.title} (${selectedSubject})`,
      subject: selectedSubject,
      grade: selectedGrade,
      score: result.score,
      correctCount: result.correctCount,
      totalCount: result.totalCount,
    });
    setScores(nextScores);
    setLastResult(result);
    setRefreshError('');
    setShellState('RESULT');
  };

  const handleUpdateBank = (next: QuestionBank) => {
    setBank(next);
    saveQuestionBank(next);
    setCacheMeta(computeCacheMeta(next));
  };

  const handleResetBank = () => {
    const def = resetQuestionBank();
    setBank(def);
    setCacheMeta(computeCacheMeta(def));
  };

  const handleClearCustomCache = () => {
    const cleaned = clearCustomCachedQuestions(bank);
    setBank(cleaned);
    setCacheMeta(computeCacheMeta(cleaned));
  };

  const handleClearScores = () => {
    clearScores();
    setScores([]);
  };

  const handleUpdateStudents = (next: string[]) => {
    setStudents(next);
    saveStudents(next);
  };

  const handleOpenTeacherMenu = (initialTab: TeacherTabKey = 'gemini') => {
    setTeacherTab(initialTab);
    setTeacherOpen(true);
  };

  const handleRefreshWithGemini = async () => {
    const qType = lastResult?.questionTypeForRefresh || 'multipleChoice';
    setIsRefreshingQuestions(true);
    setRefreshError('');

    try {
      const excludeStatements = (() => {
        if (qType === 'trueFalse') {
          return bank.trueFalse
            .filter((q) => seenIds.has(q.id))
            .map((q) => q.statement)
            .slice(0, 20);
        }
        if (qType === 'multipleChoice') {
          return bank.multipleChoice
            .filter((q) => seenIds.has(q.id))
            .map((q) => q.question)
            .slice(0, 20);
        }
        if (qType === 'matchPairs') {
          return bank.matchPairs
            .filter((q) => seenIds.has(q.id))
            .map((q) => `${q.prompt} - ${q.match}`)
            .slice(0, 20);
        }
        return bank.wordScramble
          .filter((q) => seenIds.has(q.id))
          .map((q) => q.word)
          .slice(0, 20);
      })();

      const res = await generateQuestionsWithGemini({
        questionType: qType,
        subject: selectedSubject,
        grade: selectedGrade,
        difficulty: 'Berjenjang',
        count: 8,
        excludeStatements,
      });

      if (!res.items.length) {
        throw new Error('Gemini belum mengembalikan soal baru. Silakan coba lagi.');
      }

      const nextBank = mergeGeneratedQuestions(bank, res.questionType, res.items, seenIds);
      handleUpdateBank(nextBank);
      handleClearSeenHistory();
      setLastResult(null);
      setRunKey((k) => k + 1);
      setShellState('PLAYING');
    } catch (err) {
      setRefreshError(
        err instanceof Error ? err.message : 'Gagal membuat soal baru dengan Gemini.'
      );
    } finally {
      setIsRefreshingQuestions(false);
    }
  };

  const renderActiveGame = () => {
    const displayPlayer = playerName.trim() || 'Siswa';
    switch (selectedGameId) {
      case 'jempol':
        return (
          <JempolGame
            key={runKey}
            playerName={displayPlayer}
            questions={filteredTF}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'multiplayer-room':
        return (
          <MultiplayerRoomGame
            key={runKey}
            playerName={displayPlayer}
            classNameValue={classNameValue}
            selectedSubject={selectedSubject}
            selectedGrade={selectedGrade}
            questions={filteredMC}
            students={students}
            seenIds={seenIds}
            onChangeProfile={handleProfileChange}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'pindah-zona':
        return (
          <PindahZonaGame
            key={runKey}
            playerName={displayPlayer}
            students={students}
            questions={filteredTF}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'miring-kepala':
        return (
          <MiringKepalaGame
            key={runKey}
            playerName={displayPlayer}
            questions={filteredTF}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'tangkap':
        return (
          <TangkapGame
            key={runKey}
            playerName={displayPlayer}
            questions={filteredMC}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'tulis-udara':
        return (
          <TulisUdaraGame
            key={runKey}
            playerName={displayPlayer}
            items={bank.traceItems}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'pilihan-ganda':
        return (
          <PilihanGandaGame
            key={runKey}
            playerName={displayPlayer}
            students={students}
            questions={filteredMC}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'cocok-kartu':
        return (
          <CocokKartuGame
            key={runKey}
            playerName={displayPlayer}
            pairs={filteredMatch}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'kelompok':
        return (
          <SeretKelompokGame
            key={runKey}
            playerName={displayPlayer}
            decks={filteredSort}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'susun-kata':
        return (
          <SusunKataGame
            key={runKey}
            playerName={displayPlayer}
            items={filteredWords}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'roda-putar':
        return (
          <RodaPutarGame
            key={runKey}
            playerName={displayPlayer}
            students={students}
            questions={filteredMC}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'ular-tangga':
        return (
          <UlarTanggaGame
            key={runKey}
            playerName={displayPlayer}
            students={students}
            questions={filteredTF}
            seenIds={seenIds}
            onQuestionsSeen={handleQuestionsSeen}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      default:
        return null;
    }
  };

  return (
    <>
      {shellState === 'TITLE' && (
        <TitleScreen
          selectedGameId={selectedGameId}
          onSelectGame={setSelectedGameId}
          selectedSubject={selectedSubject}
          onSelectSubject={setSelectedSubject}
          selectedGrade={selectedGrade}
          onSelectGrade={handleGradeChange}
          unseenCount={unseenCount}
          seenCount={seenCount}
          playerName={playerName}
          classNameValue={classNameValue}
          students={students}
          onChangeProfile={handleProfileChange}
          onStartGame={handleStartGame}
          onOpenTeacherMenu={(tab) => handleOpenTeacherMenu(tab ?? 'gemini')}
        />
      )}

      {(shellState === 'PLAYING' || shellState === 'RESULT') && renderActiveGame()}

      {shellState === 'RESULT' && lastResult && (
        <ResultModal
          gameTitle={`${activeMeta.title} · ${selectedSubject} (${selectedGrade})`}
          playerName={playerName.trim() || 'Siswa'}
          classNameValue={classNameValue.trim()}
          result={lastResult}
          allScores={scores}
          isRefreshingQuestions={isRefreshingQuestions}
          refreshError={refreshError}
          onRefreshWithGemini={
            lastResult.questionTypeForRefresh ? handleRefreshWithGemini : undefined
          }
          onPlayAgain={handleStartGame}
          onBackHome={() => setShellState('TITLE')}
        />
      )}

      {teacherOpen && (
        <TeacherMenuModal
          bank={bank}
          cacheMeta={cacheMeta}
          seenIds={seenIds}
          scores={scores}
          students={students}
          initialTab={teacherTab}
          defaultSubject={selectedSubject}
          defaultGrade={selectedGrade}
          onUpdateBank={handleUpdateBank}
          onResetBank={handleResetBank}
          onClearCustomCache={handleClearCustomCache}
          onClearSeenHistory={handleClearSeenHistory}
          onClearScores={handleClearScores}
          onUpdateStudents={handleUpdateStudents}
          onClose={() => setTeacherOpen(false)}
        />
      )}
    </>
  );
}
