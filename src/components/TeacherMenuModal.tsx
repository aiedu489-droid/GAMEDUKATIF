import { Check, Copy, Download, Plus, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { SUBJECT_LIST } from '../data/questionBank';
import {
  MultipleChoiceQuestion,
  QuestionBank,
  ScoreRecord,
  TrueFalseQuestion,
} from '../types/game';
import {
  downloadJSON,
  downloadScoresCSV,
  generateJempolStandaloneHTML,
} from '../utils/storage';

interface TeacherMenuModalProps {
  bank: QuestionBank;
  scores: ScoreRecord[];
  students: string[];
  onUpdateBank: (next: QuestionBank) => void;
  onResetBank: () => void;
  onClearScores: () => void;
  onUpdateStudents: (next: string[]) => void;
  onClose: () => void;
}

type TabKey = 'soal' | 'skor' | 'siswa' | 'panduan';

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
  scores,
  students,
  onUpdateBank,
  onResetBank,
  onClearScores,
  onUpdateStudents,
  onClose,
}: TeacherMenuModalProps) {
  const [tab, setTab] = useState<TabKey>('soal');
  const [soalType, setSoalType] = useState<'tf' | 'mc'>('tf');

  // Form True/False
  const [tfStatement, setTfStatement] = useState('');
  const [tfAnswer, setTfAnswer] = useState<boolean>(true);
  const [tfExp, setTfExp] = useState('');
  const [tfSubject, setTfSubject] = useState('IPA');

  // Form Multiple Choice
  const [mcQ, setMcQ] = useState('');
  const [mcOpts, setMcOpts] = useState<[string, string, string, string]>(['', '', '', '']);
  const [mcCorrect, setMcCorrect] = useState(0);
  const [mcExp, setMcExp] = useState('');
  const [mcSubject, setMcSubject] = useState('Matematika');

  const [studentInput, setStudentInput] = useState(students.join(', '));
  const [importMsg, setImportMsg] = useState('');
  const [copiedScript, setCopiedScript] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAddTF = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tfStatement.trim()) return;
    const item: TrueFalseQuestion = {
      id: `tf-${Date.now()}`,
      statement: tfStatement.trim(),
      answer: tfAnswer,
      explanation: tfExp.trim() || (tfAnswer ? 'Pernyataan ini benar.' : 'Pernyataan ini salah.'),
      subject: tfSubject.trim() || 'Umum',
      grade: 'Kelas',
    };
    onUpdateBank({
      ...bank,
      trueFalse: [item, ...bank.trueFalse],
    });
    setTfStatement('');
    setTfExp('');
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
      subject: mcSubject.trim() || 'Umum',
      grade: 'Kelas',
    };
    onUpdateBank({
      ...bank,
      multipleChoice: [item, ...bank.multipleChoice],
    });
    setMcQ('');
    setMcOpts(['', '', '', '']);
    setMcExp('');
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
      onUpdateBank({
        trueFalse: Array.isArray(parsed.trueFalse) && parsed.trueFalse.length > 0 ? parsed.trueFalse : bank.trueFalse,
        multipleChoice:
          Array.isArray(parsed.multipleChoice) && parsed.multipleChoice.length > 0
            ? parsed.multipleChoice
            : bank.multipleChoice,
        matchPairs: Array.isArray(parsed.matchPairs) && parsed.matchPairs.length >= 6 ? parsed.matchPairs : bank.matchPairs,
        sortDecks: Array.isArray(parsed.sortDecks) && parsed.sortDecks.length > 0 ? parsed.sortDecks : bank.sortDecks,
        wordScramble:
          Array.isArray(parsed.wordScramble) && parsed.wordScramble.length > 0 ? parsed.wordScramble : bank.wordScramble,
        traceItems: Array.isArray(parsed.traceItems) && parsed.traceItems.length > 0 ? parsed.traceItems : bank.traceItems,
      });
      setImportMsg('Bank soal berhasil diimpor.');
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

  return (
    <div className="fixed inset-0 z-50 bg-[#16233B]/75 flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-4xl max-h-[92vh] bg-white border border-slate-200 rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#16233B]">
              Menu Guru & Pengelolaan Soal
            </h2>
            <p className="text-xs text-slate-500">
              Data tersimpan otomatis di browser (localStorage) · Ekspor JSON & CSV tersedia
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
              { id: 'soal', label: 'Bank Soal' },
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
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {importMsg && (
            <div className="px-4 py-2.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-sm font-medium">
              {importMsg}
            </div>
          )}

          {tab === 'soal' && (
            <div className="space-y-6">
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
                    <span>Impor JSON</span>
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
                      Tambah Soal Benar / Salah (Dipakai Game Jempol, Miring Kepala, Ular Tangga, Roda Putar)
                    </h3>
                    <textarea
                      value={tfStatement}
                      onChange={(e) => setTfStatement(e.target.value)}
                      placeholder="Tulis pernyataan soal di sini..."
                      rows={2}
                      required
                      className="w-full p-3 rounded-xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={tfAnswer ? 'true' : 'false'}
                        onChange={(e) => setTfAnswer(e.target.value === 'true')}
                        className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
                      >
                        <option value="true">Jawaban: BENAR</option>
                        <option value="false">Jawaban: SALAH</option>
                      </select>
                      <select
                        value={tfSubject}
                        onChange={(e) => setTfSubject(e.target.value)}
                        className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
                      >
                        {SUBJECT_LIST.filter((s) => s !== 'Semua Mapel').map((s) => (
                          <option key={s} value={s}>
                            Mapel: {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Soal</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={tfExp}
                      onChange={(e) => setTfExp(e.target.value)}
                      placeholder="Penjelasan singkat setelah menjawab (opsional)"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm"
                    />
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
                            <span className={q.answer ? 'text-emerald-700 font-bold' : 'text-red-700 font-bold'}>
                              {q.answer ? 'BENAR' : 'SALAH'}
                            </span>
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
                      Tambah Soal Pilihan Ganda A–D (Dipakai Kuis A–D & Tangkap Jawaban)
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
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <select
                        value={mcCorrect}
                        onChange={(e) => setMcCorrect(Number(e.target.value))}
                        className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
                      >
                        <option value={0}>Kunci Jawaban: A</option>
                        <option value={1}>Kunci Jawaban: B</option>
                        <option value={2}>Kunci Jawaban: C</option>
                        <option value={3}>Kunci Jawaban: D</option>
                      </select>
                      <select
                        value={mcSubject}
                        onChange={(e) => setMcSubject(e.target.value)}
                        className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-200 text-sm font-semibold"
                      >
                        {SUBJECT_LIST.filter((s) => s !== 'Semua Mapel').map((s) => (
                          <option key={s} value={s}>
                            Mapel: {s}
                          </option>
                        ))}
                      </select>
                      <button
                        type="submit"
                        className="min-h-[44px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Soal</span>
                      </button>
                    </div>
                    <input
                      type="text"
                      value={mcExp}
                      onChange={(e) => setMcExp(e.target.value)}
                      placeholder="Penjelasan singkat (opsional)"
                      className="w-full min-h-[42px] px-3 rounded-xl bg-white border border-slate-200 text-sm"
                    />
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
                            <span className="text-emerald-700 font-bold">
                              Kunci: {['A', 'B', 'C', 'D'][q.correctIndex]}
                            </span>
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
