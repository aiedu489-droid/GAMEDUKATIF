import { useEffect, useMemo, useState } from 'react';
import { ResultModal } from './components/ResultModal';
import { TeacherMenuModal } from './components/TeacherMenuModal';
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
import { filterBySubject, GAME_CATALOG } from './data/questionBank';
import { GameId, GameResult, QuestionBank, ScoreRecord, SubjectFilter } from './types/game';
import {
  clearScores,
  loadPlayerProfile,
  loadQuestionBank,
  loadScores,
  loadStudents,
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
  const [runKey, setRunKey] = useState(1);

  const [playerName, setPlayerName] = useState(initialProfile.name);
  const [classNameValue, setClassNameValue] = useState(initialProfile.className);

  const [bank, setBank] = useState<QuestionBank>(() => loadQuestionBank());
  const [scores, setScores] = useState<ScoreRecord[]>(() => loadScores());
  const [students, setStudents] = useState<string[]>(() => loadStudents());

  const [lastResult, setLastResult] = useState<GameResult | null>(null);
  const [teacherOpen, setTeacherOpen] = useState(false);

  useEffect(() => {
    if (hasInviteRoom) {
      setSelectedGameId('multiplayer-room');
    }
  }, [hasInviteRoom]);

  const activeMeta = GAME_CATALOG.find((g) => g.id === selectedGameId) ?? GAME_CATALOG[0];

  const filteredTF = useMemo(
    () => filterBySubject(bank.trueFalse, selectedSubject, 6),
    [bank.trueFalse, selectedSubject]
  );
  const filteredMC = useMemo(
    () => filterBySubject(bank.multipleChoice, selectedSubject, 5),
    [bank.multipleChoice, selectedSubject]
  );
  const filteredMatch = useMemo(
    () => filterBySubject(bank.matchPairs, selectedSubject, 6),
    [bank.matchPairs, selectedSubject]
  );
  const filteredSort = useMemo(
    () => filterBySubject(bank.sortDecks, selectedSubject, 1),
    [bank.sortDecks, selectedSubject]
  );
  const filteredWords = useMemo(
    () => filterBySubject(bank.wordScramble, selectedSubject, 4),
    [bank.wordScramble, selectedSubject]
  );

  const handleProfileChange = (name: string, cls: string) => {
    setPlayerName(name);
    setClassNameValue(cls);
    savePlayerProfile(name, cls);
  };

  const handleStartGame = () => {
    setLastResult(null);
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
      score: result.score,
      correctCount: result.correctCount,
      totalCount: result.totalCount,
    });
    setScores(nextScores);
    setLastResult(result);
    setShellState('RESULT');
  };

  const handleUpdateBank = (next: QuestionBank) => {
    setBank(next);
    saveQuestionBank(next);
  };

  const handleResetBank = () => {
    const def = resetQuestionBank();
    setBank(def);
  };

  const handleClearScores = () => {
    clearScores();
    setScores([]);
  };

  const handleUpdateStudents = (next: string[]) => {
    setStudents(next);
    saveStudents(next);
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
            questions={filteredMC}
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'pindah-zona':
        return (
          <PindahZonaGame
            key={runKey}
            playerName={displayPlayer}
            questions={filteredTF}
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
            questions={filteredMC}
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
            onFinish={handleFinishGame}
            onExit={() => setShellState('TITLE')}
          />
        );
      case 'ular-tangga':
        return (
          <UlarTanggaGame
            key={runKey}
            playerName={displayPlayer}
            questions={filteredTF}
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
          playerName={playerName}
          classNameValue={classNameValue}
          onChangeProfile={handleProfileChange}
          onStartGame={handleStartGame}
          onOpenTeacherMenu={() => setTeacherOpen(true)}
        />
      )}

      {(shellState === 'PLAYING' || shellState === 'RESULT') && renderActiveGame()}

      {shellState === 'RESULT' && lastResult && (
        <ResultModal
          gameTitle={`${activeMeta.title} · ${selectedSubject}`}
          playerName={playerName.trim() || 'Siswa'}
          classNameValue={classNameValue.trim()}
          result={lastResult}
          allScores={scores}
          onPlayAgain={handleStartGame}
          onBackHome={() => setShellState('TITLE')}
        />
      )}

      {teacherOpen && (
        <TeacherMenuModal
          bank={bank}
          scores={scores}
          students={students}
          onUpdateBank={handleUpdateBank}
          onResetBank={handleResetBank}
          onClearScores={handleClearScores}
          onUpdateStudents={handleUpdateStudents}
          onClose={() => setTeacherOpen(false)}
        />
      )}
    </>
  );
}
