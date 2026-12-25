import {
  Check,
  Copy,
  Database,
  Download,
  FileUp,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { GRADE_LIST, SUBJECT_LIST } from '../data/questionBank';
import {
  CacheMetadata,
  DifficultyLevel,
  GradeFilter,
  MultipleChoiceQuestion,
  QuestionBank,
  ScoreRecord,
  SubjectFilter,
  TrueFalseQuestion,
} from '../types/game';
import {
  countBankBySubjectAndType,
  downloadJSON,
  downloadScoresCSV,
  generateJempolStandaloneHTML,
  generateQuestionsWithGemini,
  mergeGeneratedQuestions,
  mergeUploadedBank,
  TARGET_QUESTIONS_PER_SUBJECT_GAME,
} from '../utils/storage';

export type TeacherTabKey = 'gemini' | 'soal' | 'skor' | 'siswa' | 'panduan';

interface TeacherMenuModalProps {
  bank: QuestionBank;
  cacheMeta: CacheMetadata;
  seenIds: Set<string>;
  scores: ScoreRecord[];
  students: string[];
  initialTab?: TeacherTabKey;
  defaultSubject: SubjectFilter;
  defaultGrade: GradeFilter;
  onUpdateBank: (next: QuestionBank) => void;
  onResetBank: () => void;
  onClearCustomCache: () => void;
  onClearSeenHistory: () => void;
  onClearScores: () => void;
  onUpdateStudents: (next: string[]) => void;
  onClose: () => void;
}

const APPS_SCRIPT_SNIPPET = `function doPost(e) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: 'Sibuk' }))
      .setMimeType(ContentService.MimeType.JSON);
  }
  try {
    var data = JSON.parse(e.postData.contents);
    var nama = String(data.nama || '').trim().slice(0, 60);
    var kelas = String(data.kelas || '-').trim().slice(0, 20);
    var game = String(data.game || '').trim().slice(0, 50);
    var skor = Number(data.skor);
    var benar = Number(data.benar);
    if (!nama || isNaN(skor) || skor < 0 || skor > 10000) {
      throw new Error('Data tidak valid');
    }
    var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(['Tanggal', 'Nama Panggilan', 'Kelas', 'Nama Game', 'Skor', 'Jumlah Benar']);
    }
    sheet.appendRow([new Date(), nama, kelas, game, skor, benar]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok: false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  } finally {
    lock.releaseLock();
  }
}`;

export function TeacherMenuModal({
  bank,
  cacheMeta,
  seenIds,
  scores,
  students,
  initialTab = 'gemini',
  defaultSubject,
  defaultGrade,
  onUpdateBank,
  onResetBank,
  onClearCustomCache,
  onClearSeenHistory,
  onClearScores,
  onUpdateStudents,
  onClose,
}: TeacherMenuModalProps) {
  const [tab, setTab] = useState<TeacherTabKey>(initialTab);
  const [soalType, setSoalType] = useState<'tf' | 'mc'>('tf');

  // Gemini generator state
  const [gemType, setGemType] = useState<'multipleChoice' | 'trueFalse' | 'matchPairs' | 'wordScramble'>('multipleChoice');
  const [gemSubject, setGemSubject] = useState<SubjectFilter>(defaultSubject);
  const [gemGrade, setGemGrade] = useState<GradeFilter>(defaultGrade === 'Semua Jenjang' ? 'SMP' : defaultGrade);
  const [gemDifficulty, setGemDifficulty] = useState<'Berjenjang' | 'Ekstra Sulit' | DifficultyLevel>('Berjenjang');
  const [gemCount, setGemCount] = useState<number>(25);
  const [gemTopic, setGemTopic] = useState('');
  const [gemSourceText, setGemSourceText] = useState('');
  const [gemReplaceSeen, setGemReplaceSeen] = useState(true);
  const [gemFile, setGemFile] = useState<{ name: string; mimeType: string; base64: string } | null>(null);
  const [gemLoading, setGemLoading] = useState(false);
  const [bulkProgress, setBulkProgress] = useState('');
  const [gemError, setGemError] = useState('');
  const stopBulkRef = useRef(false);

  // Form True/False
  const [tfStatement, setTfStatement] = useState('');
  const [tfAnswer, setTfAnswer] = useState<boolean>(true);
  const [tfExp, setTfExp] = useState('');
  const [tfSubject, setTfSubject] = useState('IPA');
  const [tfGrade, setTfGrade] = useState<GradeFilter>('SD');
  const [tfDiff, setTfDiff] = useState<DifficultyLevel>('Mudah');

  // Form Multiple Choice
  const [mcQ, setMcQ] = useState('');
  const [mcOpts, setMcOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [mcCorrect, setMcCorrect] = useState(0);
  const [mcExp, setMcExp] = useState('');
  const [mcSubject, setMcSubject] = useState('Matematika');
  const [mcGrade, setMcGrade] = useState<GradeFilter>('SMP');
  const [mcDiff, setMcDiff] = useState<DifficultyLevel>('Sedang');

  const [studentInput, setStudentInput] = useState(students.join(', '));
  const [importMsg, setImportMsg] = useState('');
  const [uploadMode, setUploadMode] = useState<'merge' | 'replace'>('merge');
  const [copiedScript, setCopiedScript] = useState(false);

  const fileRef = useRef<HTMLInputElement | null>(null);
  const gemFileRef = useRef<HTMLInputElement | null>(null);

  const handleGeminiFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGemError('');

    if (file.size > 6 * 1024 * 1024) {
      setGemError('Ukuran file maksimal 6 MB.');
      e.target.value = '';
      return;
    }

    if (file.type === 'text/plain' || file.name.endsWith('.txt') || file.name.endsWith('.md')) {
      const text = await file.text();
      setGemSourceText(text.slice(0, 12000));
      setGemFile(null);
      setImportMsg(`Materi teks "${file.name}" dimuat. Klik Buat Soal dengan Gemini.`);
      e.target.value = '';
      return;
    }

    if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const commaIdx = result.indexOf(',');
        const base64 = commaIdx >= 0 ? result.slice(commaIdx + 1) : '';
        if (base64) {
          setGemFile({ name: file.name, mimeType: file.type, base64 });
        }
      };
      reader.readAsDataURL(file);
    } else {
      setGemError('Format file didukung: .txt, .md, .pdf, atau gambar (.png/.jpg).');
    }
    e.target.value = '';
  };

  const handleGenerateGemini = async (e: React.FormEvent) => {
    e.preventDefault();
    setGemError('');
    setImportMsg('');
    setGemLoading(true);
    try {
      const excludeStatements = [
        ...bank.trueFalse.filter((q) => seenIds.has(q.id)).map((q) => q.statement),
        ...bank.multipleChoice.filter((q) => seenIds.has(q.id)).map((q) => q.question),
        ...bank.wordScramble.filter((q) => seenIds.has(q.id)).map((q) => q.word),
      ].slice(0, 25);

      const { questionType, items } = await generateQuestionsWithGemini({
        questionType: gemType,
        subject: gemSubject,
        grade: gemGrade,
        difficulty: gemDifficulty,
        topic: gemTopic,
        count: gemCount,
        excludeStatements,
        sourceText: gemSourceText,
        fileData: gemFile ? { mimeType: gemFile.mimeType, base64: gemFile.base64 } : undefined,
      });

      const nextBank = mergeGeneratedQuestions(
        bank,
        questionType,
        items,
        gemReplaceSeen ? seenIds : undefined
      );
      onUpdateBank(nextBank);

      const labelMap: Record<typeof questionType, string> = {
        multipleChoice: 'Pilihan Ganda',
        trueFalse: 'Benar/Salah',
        matchPairs: 'Pasangan Kartu',
        wordScramble: 'Susun Kata',
      };
      setImportMsg(
        `Berhasil membuat ${items.length} soal ${labelMap[questionType]} baru dari Gemini dan tersimpan sementara di cache lokal.${
          gemReplaceSeen && seenIds.size > 0 ? ' Soal yang sudah dikerjakan telah diganti.' : ''
        }`
      );
      setGemFile(null);
      if (gemReplaceSeen) {
        onClearSeenHistory();
      }
    } catch (err) {
      setGemError(err instanceof Error ? err.message : 'Gagal membuat soal dengan Gemini.');
    } finally {
      setGemLoading(false);
    }
  };

  const handleExpandAllSubjects = async () => {
    setGemError('');
    setImportMsg('');
    setGemLoading(true);
    stopBulkRef.current = false;
    const allSubjects = SUBJECT_LIST.filter((s) => s !== 'Semua Mapel');
    const targetTypes: Array<'multipleChoice' | 'trueFalse' | 'matchPairs' | 'wordScramble'> = [
      'multipleChoice',
      'trueFalse',
      'matchPairs',
      'wordScramble',
    ];
    let workingBank = bank;
    let totalAdded = 0;

    try {
      for (const qType of targetTypes) {
        const typeLabel =
          qType === 'multipleChoice'
            ? 'PG'
            : qType === 'trueFalse'
            ? 'B/S'
            : qType === 'matchPairs'
            ? 'Kartu'
            : 'Kata';
        for (const subj of allSubjects) {
          if (stopBulkRef.current) {
            setImportMsg(`Dihentikan sementara. ${totalAdded} soal baru sudah tersimpan.`);
            return;
          }
          let curCount = countBankBySubjectAndType(workingBank, subj, qType);
          while (curCount < TARGET_QUESTIONS_PER_SUBJECT_GAME && !stopBulkRef.current) {
            const need = Math.min(25, TARGET_QUESTIONS_PER_SUBJECT_GAME - curCount);
            setBulkProgress(
              `${subj} · ${typeLabel} (${curCount}/${TARGET_QUESTIONS_PER_SUBJECT_GAME})`
            );
            const res = await generateQuestionsWithGemini({
              questionType: qType,
              subject: subj,
              grade: gemGrade,
              difficulty: 'Berjenjang',
              count: need,
            });
            if (res.items.length === 0) break;
            const before = curCount;
            workingBank = mergeGeneratedQuestions(workingBank, res.questionType, res.items);
            curCount = countBankBySubjectAndType(workingBank, subj, qType);
            const added = Math.max(0, curCount - before);
            totalAdded += added;
            onUpdateBank(workingBank);
            if (added === 0) break;
            await new Promise((r) => setTimeout(r, 800));
          }
        }
      }
      setImportMsg(
        `Selesai! Total ${totalAdded} soal baru berhasil dibuat Gemini menuju target ${TARGET_QUESTIONS_PER_SUBJECT_GAME} soal per mapel & game.`
      );
    } catch (err) {
      setGemError(
        err instanceof Error
          ? `Berhenti sementara: ${err.message} (${totalAdded} soal sudah tersimpan di cache lokal).`
          : 'Gagal memperbanyak soal ke 100.'
      );
    } finally {
      setBulkProgress('');
      setGemLoading(false);
    }
  };

  const handleAddTF = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tfStatement.trim()) return;
    const item: TrueFalseQuestion = {
      id: `tf-${Date.now()}`,
      statement: tfStatement.trim(),
      answer: tfAnswer,
      explanation: tfExp.trim() || (tfAnswer ? 'Pernyataan ini benar.' : 'Pernyataan ini salah.'),
      subject: tfSubject,
      grade: tfGrade === 'Semua Jenjang' ? 'SD / SMP / SMA' : tfGrade,
      difficulty: tfDiff,
      source: 'manual',
    };
    onUpdateBank({
      ...bank,
      trueFalse: [item, ...bank.trueFalse],
    });
    setTfStatement('');
    setTfExp('');
    setImportMsg('Soal Benar/Salah ditambahkan ke cache lokal.');
  };

  const handleAddMC = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mcQ.trim() || mcOpts.some((o) => !o.trim())) return;
    const item: MultipleChoiceQuestion = {
      id: `mc-${Date.now()}`,
      question: mcQ.trim(),
      options: [mcOpts[0].trim(), mcOpts[1].trim(), mcOpts[2].trim(), mcOpts[3].trim()],
      correctIndex: mcCorrect,
      explanation: mcExp.trim() || `Jawaban yang benar adalah ${mcOpts[mcCorrect].trim()}.`,
      subject: mcSubject,
      grade: mcGrade === 'Semua Jenjang' ? 'SD / SMP / SMA' : mcGrade,
      difficulty: mcDiff,
      source: 'manual',
    };
    onUpdateBank({
      ...bank,
      multipleChoice: [item, ...bank.multipleChoice],
    });
    setMcQ('');
    setMcOpts(['', '', '', '']);
    setMcExp('');
    setImportMsg('Soal Pilihan Ganda ditambahkan ke cache lokal.');
  };

  const handleDeleteTF = (id: string) => {
    if (bank.trueFalse.length <= 2) return;
    onUpdateBank({
      ...bank,
      trueFalse: bank.trueFalse.filter((q) => q.id !== id),
    });
  };

  const handleDeleteMC = (id: string) => {
    if (bank.multipleChoice.length <= 2) return;
    onUpdateBank({
      ...bank,
      multipleChoice: bank.multipleChoice.filter((q) => q.id !== id),
    });
  };

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<QuestionBank>;
      if (!parsed || typeof parsed !== 'object') {
        setImportMsg('Format JSON tidak dikenali.');
        return;
      }
      const next = mergeUploadedBank(bank, parsed, uploadMode);
      onUpdateBank(next);
      setImportMsg(
        `File "${file.name}" berhasil diunggah (${
          uploadMode === 'merge' ? 'digabung' : 'mengganti bank soal'
        }) dan tersimpan sementara di cache lokal browser.`
      );
    } catch {
      setImportMsg('Gagal membaca file JSON. Pastikan format valid.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveStudents = () => {
    const list = studentInput
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (list.length >= 2) {
      onUpdateStudents(list);
      setImportMsg(`Daftar siswa disimpan (${list.length} nama).`);
    }
  };

  const handleDownloadHTML = () => {
    const html = generateJempolStandaloneHTML(bank.trueFalse);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'game_jempol_cerdasgerak.html';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_SNIPPET);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2000);
    } catch {
      // ignore
    }
  };

  const totalBankCount =
    bank.trueFalse.length + bank.multipleChoice.length + bank.matchPairs.length + bank.wordScramble.length;

  return (
    <div className="fixed inset-0 z-50 bg-[#16233B]/75 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#16233B]">
              Menu Guru, Gemini & Bank Soal
            </h2>
            <p className="text-xs text-slate-500">
              <span>{totalBankCount} soal di cache lokal</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{cacheMeta.geminiCount} dari Gemini</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{cacheMeta.uploadedCount} unggahan</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{seenIds.size} sudah dikerjakan</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu guru"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 inline-flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 py-3 bg-[#F4F7FB] border-b border-slate-200 flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'gemini', label: 'Buat Soal (Gemini)' },
              { id: 'soal', label: 'Bank Soal & Upload' },
              { id: 'skor', label: `Rekap Skor (${scores.length})` },
              { id: 'siswa', label: `Daftar Siswa (${students.length})` },
              { id: 'panduan', label: 'Panduan & Ekspor HTML' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setImportMsg('');
                setGemError('');
              }}
              className={`px-3.5 py-2 min-h-[40px] rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === item.id
                  ? 'bg-[#16233B] text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {importMsg && (
            <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium">
              {importMsg}
            </div>
          )}
          {gemError && (
            <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm font-medium">
              {gemError}
            </div>
          )}

          {/* GEMINI GENERATOR TAB */}
          {tab === 'gemini' && (
            <form onSubmit={handleGenerateGemini} className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 font-display font-bold text-[#16233B]">
                    <Sparkles className="w-4 h-4 text-blue-600" />
                    <span>Generator Soal Otomatis Gemini</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Auto-Gemini <strong>terkunci aktif</strong>. Target penyimpanan lokal: <strong>{TARGET_QUESTIONS_PER_SUBJECT_GAME} soal</strong> per mapel &amp; per jenis game.
                  </p>
                </div>
                {seenIds.size > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onClearSeenHistory();
                      setImportMsg('Riwayat soal yang sudah dikerjakan telah direset.');
                    }}
                    className="px-3 py-2 min-h-[38px] rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reset Riwayat ({seenIds.size})</span>
                  </button>
                )}
              </div>

              {/* Progress Matrix: Target 100 per Mapel x Jenis Game */}
              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-[#F4F7FB] text-slate-600 border-b border-slate-200">
                      <th className="text-left px-3 py-2 font-semibold">Mata Pelajaran</th>
                      <th className="text-center px-2 py-2 font-semibold">PG</th>
                      <th className="text-center px-2 py-2 font-semibold">B/S</th>
                      <th className="text-center px-2 py-2 font-semibold">Kartu</th>
                      <th className="text-center px-2 py-2 font-semibold">Kata</th>
                    </tr>
                  </thead>
                  <tbody>
                    {SUBJECT_LIST.filter((s) => s !== 'Semua Mapel').map((subj) => (
                      <tr key={subj} className="border-b last:border-b-0 border-slate-100">
                        <td className="px-3 py-1.5 font-semibold text-[#16233B] whitespace-nowrap">
                          {subj}
                        </td>
                        {(['multipleChoice', 'trueFalse', 'matchPairs', 'wordScramble'] as const).map(
                          (qt) => {
                            const cnt = countBankBySubjectAndType(bank, subj, qt);
                            const done = cnt >= TARGET_QUESTIONS_PER_SUBJECT_GAME;
                            return (
                              <td
                                key={qt}
                                className={`text-center px-2 py-1.5 font-mono-num font-bold ${
                                  done ? 'text-emerald-700' : 'text-slate-600'
                                }`}
                              >
                                {cnt}/{TARGET_QUESTIONS_PER_SUBJECT_GAME}
                              </td>
                            );
                          }
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Jenis Soal</label>
                  <select
                    value={gemType}
                    onChange={(e) => setGemType(e.target.value as typeof gemType)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm font-semibold"
                  >
                    <option value="multipleChoice">Pilihan Ganda A–D</option>
                    <option value="trueFalse">Benar / Salah</option>
                    <option value="matchPairs">Pasangan Kartu</option>
                    <option value="wordScramble">Susun Kata</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Mata Pelajaran</label>
                  <select
                    value={gemSubject}
                    onChange={(e) => setGemSubject(e.target.value as SubjectFilter)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm font-semibold"
                  >
                    {SUBJECT_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Jenjang</label>
                  <select
                    value={gemGrade}
                    onChange={(e) => setGemGrade(e.target.value as GradeFilter)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm font-semibold"
                  >
                    {GRADE_LIST.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Tingkat Kesulitan</label>
                  <select
                    value={gemDifficulty}
                    onChange={(e) => setGemDifficulty(e.target.value as typeof gemDifficulty)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm font-semibold"
                  >
                    <option value="Berjenjang">Berjenjang (Mudah → Sulit)</option>
                    <option value="Mudah">Mudah</option>
                    <option value="Sedang">Sedang</option>
                    <option value="Sulit">Sulit</option>
                    <option value="Ekstra Sulit">Ekstra Sulit (HOTS)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Topik / Materi Spesifik (opsional)
                  </label>
                  <input
                    type="text"
                    value={gemTopic}
                    onChange={(e) => setGemTopic(e.target.value)}
                    placeholder="Contoh: Pecahan senilai, Sistem pencernaan, Teks eksplanasi..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Jumlah Soal</label>
                  <select
                    value={gemCount}
                    onChange={(e) => setGemCount(Number(e.target.value))}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm font-semibold"
                  >
                    <option value={10}>10 Soal</option>
                    <option value={15}>15 Soal</option>
                    <option value={20}>20 Soal</option>
                    <option value={25}>25 Soal</option>
                  </select>
                </div>
              </div>

              {/* Optional material upload or pasted notes */}
              <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Materi Sumber / Upload Catatan (opsional)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      ref={gemFileRef}
                      type="file"
                      accept=".txt,.md,.pdf,image/*"
                      onChange={handleGeminiFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => gemFileRef.current?.click()}
                      className="px-3 py-1.5 min-h-[36px] rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileUp className="w-3.5 h-3.5 text-blue-600" />
                      <span>Upload PDF / Gambar / TXT</span>
                    </button>
                  </div>
                </div>
                {gemFile && (
                  <div className="px-3 py-2 rounded-lg bg-white border border-blue-200 text-xs font-medium text-blue-800 flex items-center justify-between gap-2">
                    <span className="truncate">Lampiran: {gemFile.name}</span>
                    <button
                      type="button"
                      onClick={() => setGemFile(null)}
                      className="text-slate-400 hover:text-red-600 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <textarea
                  value={gemSourceText}
                  onChange={(e) => setGemSourceText(e.target.value)}
                  rows={3}
                  placeholder="Tempel ringkasan materi atau biarkan kosong agar Gemini membuat soal kurikulum otomatis..."
                  className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={gemReplaceSeen}
                  onChange={(e) => setGemReplaceSeen(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-blue-600"
                />
                <span>
                  Ganti soal yang sudah pernah dikerjakan ({seenIds.size} soal) dengan soal baru dari Gemini.
                </span>
              </label>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="submit"
                  disabled={gemLoading}
                  className="flex-1 min-h-[52px] px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-display font-bold text-sm sm:text-base inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  {gemLoading && !bulkProgress ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Gemini sedang menyusun soal...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5" />
                      <span>Buat {gemCount} Soal ({gemDifficulty})</span>
                    </>
                  )}
                </button>

                {bulkProgress ? (
                  <button
                    type="button"
                    onClick={() => {
                      stopBulkRef.current = true;
                    }}
                    className="min-h-[52px] px-4 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Hentikan · {bulkProgress}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={gemLoading}
                    onClick={handleExpandAllSubjects}
                    className="min-h-[52px] px-4 py-3 rounded-xl bg-[#16233B] hover:bg-slate-800 disabled:opacity-60 text-white font-display font-bold text-xs sm:text-sm inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Lengkapi Semua ke 100 Soal</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {/* BANK SOAL & UPLOAD CACHE TAB */}
          {tab === 'soal' && (
            <div className="space-y-5">
              {/* Local Cache Notice */}
              <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-slate-700">
                  <Database className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-[#16233B]">
                      Penyimpanan Cache Lokal Sementara (Browser ini)
                    </p>
                    <p className="text-slate-600">
                      Soal unggahan & Gemini disimpan di <strong>localStorage</strong>.
                      {cacheMeta.lastUpdated
                        ? ` Terakhir diperbarui: ${new Date(cacheMeta.lastUpdated).toLocaleString('id-ID')}.`
                        : ' Belum ada file tambahan diunggah.'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onClearCustomCache();
                      setImportMsg('Soal tambahan dari cache lokal (Gemini/upload) telah dihapus.');
                    }}
                    className="px-3 py-1.5 min-h-[36px] rounded-lg bg-white border border-slate-200 text-xs font-semibold text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    Bersihkan Cache Tambahan
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setSoalType('tf')}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                      soalType === 'tf' ? 'bg-white text-[#16233B]' : 'text-slate-600'
                    }`}
                  >
                    Benar / Salah ({bank.trueFalse.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSoalType('mc')}
                    className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer ${
                      soalType === 'mc' ? 'bg-white text-[#16233B]' : 'text-slate-600'
                    }`}
                  >
                    Pilihan Ganda ({bank.multipleChoice.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={uploadMode}
                    onChange={(e) => setUploadMode(e.target.value as 'merge' | 'replace')}
                    className="min-h-[40px] px-2.5 rounded-xl bg-[#F4F7FB] border border-slate-200 text-xs font-semibold"
                  >
                    <option value="merge">Mode Upload: Gabung</option>
                    <option value="replace">Mode Upload: Ganti</option>
                  </select>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".json,application/json"
                    onChange={handleImportJSON}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-blue-600" />
                    <span>Upload JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => downloadJSON(bank)}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-4 h-4 text-emerald-600" />
                    <span>Ekspor JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetBank();
                      setImportMsg('Bank soal dikembalikan ke bawaan.');
                    }}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 text-slate-600 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Reset Bawaan</span>
                  </button>
                </div>
              </div>

              {soalType === 'tf' ? (
                <div className="space-y-5">
                  <form
                    onSubmit={handleAddTF}
                    className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <h3 className="font-display font-bold text-sm text-[#16233B]">
                      Tambah Soal Benar / Salah Manual
                    </h3>
                    <textarea
                      value={tfStatement}
                      onChange={(e) => setTfStatement(e.target.value)}
                      placeholder="Tulis pernyataan soal di sini..."
                      rows={2}
                      required
                      className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <select
                        value={tfAnswer ? 'true' : 'false'}
                        onChange={(e) => setTfAnswer(e.target.value === 'true')}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        <option value="true">Kunci: BENAR</option>
                        <option value="false">Kunci: SALAH</option>
                      </select>
                      <select
                        value={tfSubject}
                        onChange={(e) => setTfSubject(e.target.value)}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        {SUBJECT_LIST.filter((s) => s !== 'Semua Mapel').map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <select
                        value={tfGrade}
                        onChange={(e) => setTfGrade(e.target.value as GradeFilter)}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        {GRADE_LIST.filter((g) => g !== 'Semua Jenjang').map((g) => (
                          <option key={g} value={g}>
                            Jenjang {g}
                          </option>
                        ))}
                      </select>
                      <select
                        value={tfDiff}
                        onChange={(e) => setTfDiff(e.target.value as DifficultyLevel)}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        <option value="Mudah">Mudah</option>
                        <option value="Sedang">Sedang</option>
                        <option value="Sulit">Sulit</option>
                      </select>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={tfExp}
                        onChange={(e) => setTfExp(e.target.value)}
                        placeholder="Penjelasan singkat setelah menjawab (opsional)"
                        className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                      <button
                        type="submit"
                        className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Soal</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {bank.trueFalse.map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500">
                            <span className="font-mono-num font-bold text-slate-700">#{idx + 1}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{q.subject}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{q.grade}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className={q.answer ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                              {q.answer ? 'BENAR' : 'SALAH'}
                            </span>
                            {q.source && q.source !== 'default' && (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="text-blue-600 font-semibold">
                                  {q.source === 'gemini' ? 'Gemini' : q.source === 'upload' ? 'Upload' : 'Manual'}
                                </span>
                              </>
                            )}
                            {seenIds.has(q.id) && (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="text-slate-400">Sudah dikerjakan</span>
                              </>
                            )}
                          </div>
                          <p className="text-sm font-medium text-[#16233B]">{q.statement}</p>
                          <p className="text-xs text-slate-500">{q.explanation}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteTF(q.id)}
                          aria-label="Hapus soal"
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-5">
                  <form
                    onSubmit={handleAddMC}
                    className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 space-y-3"
                  >
                    <h3 className="font-display font-bold text-sm text-[#16233B]">
                      Tambah Soal Pilihan Ganda A–D Manual
                    </h3>
                    <textarea
                      value={mcQ}
                      onChange={(e) => setMcQ(e.target.value)}
                      placeholder="Tulis pertanyaan di sini..."
                      rows={2}
                      required
                      className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(['A', 'B', 'C', 'D'] as const).map((letter, idx) => (
                        <input
                          key={letter}
                          type="text"
                          required
                          value={mcOpts[idx]}
                          onChange={(e) => {
                            const next: [string, string, string, string] = [...mcOpts] as [
                              string,
                              string,
                              string,
                              string,
                            ];
                            next[idx] = e.target.value;
                            setMcOpts(next);
                          }}
                          placeholder={`Pilihan ${letter}`}
                          className="min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm"
                        />
                      ))}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      <select
                        value={mcCorrect}
                        onChange={(e) => setMcCorrect(Number(e.target.value))}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        <option value={0}>Kunci: A</option>
                        <option value={1}>Kunci: B</option>
                        <option value={2}>Kunci: C</option>
                        <option value={3}>Kunci: D</option>
                      </select>
                      <select
                        value={mcSubject}
                        onChange={(e) => setMcSubject(e.target.value)}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        {SUBJECT_LIST.filter((s) => s !== 'Semua Mapel').map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <select
                        value={mcGrade}
                        onChange={(e) => setMcGrade(e.target.value as GradeFilter)}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        {GRADE_LIST.filter((g) => g !== 'Semua Jenjang').map((g) => (
                          <option key={g} value={g}>
                            Jenjang {g}
                          </option>
                        ))}
                      </select>
                      <select
                        value={mcDiff}
                        onChange={(e) => setMcDiff(e.target.value as DifficultyLevel)}
                        className="min-h-[42px] px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
                      >
                        <option value="Mudah">Mudah</option>
                        <option value="Sedang">Sedang</option>
                        <option value="Sulit">Sulit</option>
                      </select>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="text"
                        value={mcExp}
                        onChange={(e) => setMcExp(e.target.value)}
                        placeholder="Penjelasan singkat (opsional)"
                        className="flex-1 min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm"
                      />
                      <button
                        type="submit"
                        className="min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Soal</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2">
                    {bank.multipleChoice.map((q, idx) => (
                      <div
                        key={q.id}
                        className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="text-xs text-slate-500">
                            <span className="font-mono-num font-bold text-slate-700">#{idx + 1}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{q.subject}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{q.grade}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span className="text-emerald-700 font-bold">
                              Kunci: {['A', 'B', 'C', 'D'][q.correctIndex]}
                            </span>
                            {q.source && q.source !== 'default' && (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="text-blue-600 font-semibold">
                                  {q.source === 'gemini' ? 'Gemini' : q.source === 'upload' ? 'Upload' : 'Manual'}
                                </span>
                              </>
                            )}
                            {seenIds.has(q.id) && (
                              <>
                                <span className="mx-1.5" aria-hidden="true">·</span>
                                <span className="text-slate-400">Sudah dikerjakan</span>
                              </>
                            )}
                          </div>
                          <p className="text-sm font-medium text-[#16233B]">{q.question}</p>
                          <p className="text-xs text-slate-500">
                            {q.options.map((o, i) => `${['A', 'B', 'C', 'D'][i]}. ${o}`).join(' · ')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMC(q.id)}
                          aria-label="Hapus soal"
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'skor' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600">
                  Riwayat skor tersimpan lokal di perangkat ini.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={scores.length === 0}
                    onClick={() => downloadScoresCSV(scores)}
                    className="px-4 py-2 min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Unduh CSV Rekap</span>
                  </button>
                  <button
                    type="button"
                    disabled={scores.length === 0}
                    onClick={onClearScores}
                    className="px-3.5 py-2 min-h-[42px] rounded-xl bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 text-xs sm:text-sm font-semibold cursor-pointer"
                  >
                    Hapus Riwayat
                  </button>
                </div>
              </div>

              {scores.length === 0 ? (
                <div className="py-12 text-center border border-dashed border-slate-300 rounded-xl text-sm text-slate-500">
                  Belum ada skor tersimpan. Selesaikan minimal 1 permainan untuk melihat rekap nilai.
                </div>
              ) : (
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#F4F7FB] text-xs font-semibold text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-4">Waktu</th>
                        <th className="py-3 px-4">Nama Siswa</th>
                        <th className="py-3 px-4">Kelas</th>
                        <th className="py-3 px-4">Jenjang</th>
                        <th className="py-3 px-4">Game</th>
                        <th className="py-3 px-4 text-right">Benar</th>
                        <th className="py-3 px-4 text-right">Skor</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {scores.map((row) => (
                        <tr key={row.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 text-xs text-slate-500 font-mono-num whitespace-nowrap">
                            {new Date(row.date).toLocaleString('id-ID', {
                              day: '2-digit',
                              month: 'short',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-2.5 px-4 font-semibold text-[#16233B]">{row.playerName}</td>
                          <td className="py-2.5 px-4 text-slate-600">{row.className || '-'}</td>
                          <td className="py-2.5 px-4 text-slate-600">{row.grade || '-'}</td>
                          <td className="py-2.5 px-4 text-slate-700">{row.gameName}</td>
                          <td className="py-2.5 px-4 text-right font-mono-num text-slate-700">
                            {row.correctCount}/{row.totalCount}
                          </td>
                          <td className="py-2.5 px-4 text-right font-mono-num font-bold text-blue-600">
                            {row.score}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {tab === 'siswa' && (
            <div className="space-y-4">
              <p className="text-sm text-slate-600">
                Daftar nama siswa ini digunakan oleh mode <strong>Roda Putar</strong> agar guru dapat memutar nama peserta secara acak tanpa pengulangan. Pisahkan dengan koma atau baris baru.
              </p>
              <textarea
                value={studentInput}
                onChange={(e) => setStudentInput(e.target.value)}
                rows={5}
                className="w-full p-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="button"
                onClick={handleSaveStudents}
                className="px-5 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm cursor-pointer"
              >
                Simpan Daftar Siswa
              </button>
            </div>
          )}

          {tab === 'panduan' && (
            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <div className="p-4 rounded-xl bg-[#F4F7FB] border border-slate-200 space-y-3">
                <h3 className="font-display font-bold text-base text-[#16233B]">
                  Unduh File HTML Tunggal (Game 1: Benar/Salah Jempol)
                </h3>
                <p>
                  Butuh versi satu file HTML terpisah untuk dibagikan lewat Google Drive atau GitHub Pages? Unduh versi HTML mandiri yang sudah membawa soal Benar/Salah Anda saat ini.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadHTML}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh game_jempol_cerdasgerak.html</span>
                </button>
              </div>

              <div className="space-y-2">
                <h3 className="font-display font-bold text-base text-[#16233B]">
                  Cara Menjalankan & Mengetes Game Kamera
                </h3>
                <ul className="list-disc pl-5 space-y-1.5">
                  <li>
                    Pastikan situs dibuka lewat <strong>HTTPS</strong> atau <strong>localhost</strong> di Chrome/Safari terbaru dan izinkan akses kamera.
                  </li>
                  <li>
                    Gunakan pencahayaan ruangan yang cukup terang dengan latar belakang tidak terlalu ramai agar deteksi jempol, wajah, dan jari bekerja cepat.
                  </li>
                  <li>
                    Privasi siswa terjaga: seluruh pemrosesan video berjalan lokal di perangkat siswa melalui MediaPipe WebAssembly dan tidak pernah direkam atau diunggah.
                  </li>
                  <li>
                    Jika kamera tidak tersedia atau ditolak, setiap game kamera otomatis menyediakan tombol/kontrol sentuh cadangan.
                  </li>
                </ul>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[#16233B]">
                    Contoh Google Apps Script (Simpan Skor ke Google Sheets)
                  </h3>
                  <button
                    type="button"
                    onClick={handleCopyScript}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedScript ? 'Tersalin' : 'Salin Kode'}</span>
                  </button>
                </div>
                <pre className="p-3.5 rounded-xl bg-[#16233B] text-slate-100 text-xs font-mono-num overflow-x-auto leading-relaxed">
                  {APPS_SCRIPT_SNIPPET}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
