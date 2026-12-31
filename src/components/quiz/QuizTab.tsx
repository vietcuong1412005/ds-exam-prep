import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookCheck,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  RotateCcw,
  Shuffle,
  Upload,
} from 'lucide-react';
import type { QuizData, QuizQuestion, QuizStorageState } from '../../types/dsa';
import { QuizCard } from './QuizCard';
import { WrongAnswersTab } from './WrongAnswersTab';

interface QuizTabProps {
  quizData: QuizData;
  storage: QuizStorageState;
  onAnswer: (question: QuizQuestion, chosenKey: string) => void;
  onClearAnswer: (questionId: string) => void;
  onResetAnswers: (questionIds: string[]) => void;
  onRemoveWrong: (questionId: string) => void;
  onClearAllWrong: () => void;
  onImportCustomQuiz: (data: QuizData) => string | null;
}

type QuizSubTab = 'practice' | 'wrong';
type ViewMode = 'focus' | 'list';

export function QuizTab({
  quizData,
  storage,
  onAnswer,
  onClearAnswer,
  onResetAnswers,
  onRemoveWrong,
  onClearAllWrong,
  onImportCustomQuiz,
}: QuizTabProps) {
  const [subTab, setSubTab] = useState<QuizSubTab>('practice');
  const [selectedDeck, setSelectedDeck] = useState<string>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | 'theory' | 'code'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('focus');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [importMessage, setImportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const topics = useMemo(() => {
    const set = new Set(quizData.questions.map((q) => q.topic));
    return Array.from(set);
  }, [quizData.questions]);

  const filteredQuestions = useMemo(() => {
    const base = quizData.questions.filter((q) => {
      if (selectedDeck !== 'all' && q.deckId !== selectedDeck) return false;
      if (selectedTopic !== 'all' && q.topic !== selectedTopic) return false;
      if (selectedType !== 'all' && q.type !== selectedType) return false;
      return true;
    });

    if (shuffleSeed === 0) return base;

    // Deterministic Fisher-Yates using shuffleSeed
    const copy = [...base];
    let s = shuffleSeed;
    for (let i = copy.length - 1; i > 0; i--) {
      s = (s * 1664525 + 1013904223) % 4294967296;
      const j = s % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }, [quizData.questions, selectedDeck, selectedTopic, selectedType, shuffleSeed]);

  const safeIndex = Math.min(currentIndex, Math.max(0, filteredQuestions.length - 1));
  const currentQuestion = filteredQuestions[safeIndex];

  // Live score for currently filtered questions
  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of filteredQuestions) {
      const ans = storage.answers[q.id];
      if (ans) {
        answered++;
        if (ans === q.correctKey) correct++;
      }
    }
    return {
      total: filteredQuestions.length,
      answered,
      correct,
      accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    };
  }, [filteredQuestions, storage.answers]);

  const wrongCount = Object.keys(storage.wrongAnswers).length;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as QuizData;
        const err = onImportCustomQuiz(parsed);
        if (err) {
          setImportMessage({ type: 'err', text: err });
        } else {
          setImportMessage({
            type: 'ok',
            text: `Đã nạp thành công ${parsed.questions.length} câu hỏi từ "${file.name}"!`,
          });
        }
      } catch {
        setImportMessage({ type: 'err', text: 'File JSON không hợp lệ. Kiểm tra lại cú pháp JSON.' });
      }
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Sub-tab Switcher & Quick Import */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setSubTab('practice')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              subTab === 'practice'
                ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <BookCheck className="h-4 w-4" />
            <span>Luyện đề ({quizData.questions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSubTab('wrong')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              subTab === 'wrong'
                ? 'bg-rose-600 text-white shadow-xs dark:bg-rose-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <AlertCircle className="h-4 w-4" />
            <span>Ôn lại các câu làm sai</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                subTab === 'wrong'
                  ? 'bg-white/20 text-white'
                  : 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
              }`}
            >
              {wrongCount}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Nạp thêm bộ đề JSON theo cấu trúc src/data/quiz.json"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Import JSON đề mới</span>
          </button>
        </div>
      </div>

      {importMessage && (
        <div
          className={`flex items-center justify-between rounded-xl border px-4 py-2.5 text-xs font-medium ${
            importMessage.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
              : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300'
          }`}
        >
          <span>{importMessage.text}</span>
          <button type="button" onClick={() => setImportMessage(null)} className="underline">
            Đóng
          </button>
        </div>
      )}

      {subTab === 'wrong' ? (
        <WrongAnswersTab
          questions={quizData.questions}
          wrongRecords={storage.wrongAnswers}
          onRetryAnswer={onAnswer}
          onRemoveWrong={onRemoveWrong}
          onClearAllWrong={onClearAllWrong}
        />
      ) : (
        <>
          {/* Filter & Score Bar */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Bộ đề (từ @docs & mở rộng)
                </label>
                <select
                  value={selectedDeck}
                  onChange={(e) => {
                    setSelectedDeck(e.target.value);
                    setCurrentIndex(0);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="all">Tất cả bộ đề ({quizData.questions.length} câu)</option>
                  {quizData.decks.map((d) => {
                    const count = quizData.questions.filter((q) => q.deckId === d.id).length;
                    return (
                      <option key={d.id} value={d.id}>
                        {d.title} ({count} câu)
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Chủ đề
                </label>
                <select
                  value={selectedTopic}
                  onChange={(e) => {
                    setSelectedTopic(e.target.value);
                    setCurrentIndex(0);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="all">Mọi chủ đề</option>
                  {topics.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Dạng câu hỏi
                </label>
                <div className="flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  {(
                    [
                      ['all', 'Tất cả'],
                      ['theory', 'Lý thuyết'],
                      ['code', 'Đọc code'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        setSelectedType(val);
                        setCurrentIndex(0);
                      }}
                      className={`flex-1 rounded-lg py-1.5 text-xs font-semibold transition ${
                        selectedType === val
                          ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-700 dark:text-indigo-300'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Score & Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  Đã làm:{' '}
                  <strong className="font-mono">
                    {stats.answered}/{stats.total}
                  </strong>
                </span>
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                  Đúng:{' '}
                  <strong className="font-mono">
                    {stats.correct} ({stats.accuracy}%)
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShuffleSeed((s) => (s === 0 ? Date.now() % 100000 : 0));
                    setCurrentIndex(0);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition ${
                    shuffleSeed > 0
                      ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  {shuffleSeed > 0 ? 'Đang xáo trộn' : 'Xáo trộn'}
                </button>

                <button
                  type="button"
                  onClick={() => onResetAnswers(filteredQuestions.map((q) => q.id))}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Làm lại bộ này
                </button>

                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => setViewMode('focus')}
                    className={`rounded-md p-1.5 transition ${
                      viewMode === 'focus'
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-500'
                    }`}
                    title="Chế độ từng câu"
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('list')}
                    className={`rounded-md p-1.5 transition ${
                      viewMode === 'list'
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-500'
                    }`}
                    title="Chế độ danh sách"
                  >
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              Không có câu hỏi nào khớp bộ lọc hiện tại.
            </div>
          ) : viewMode === 'focus' && currentQuestion ? (
            <div className="grid gap-6 lg:grid-cols-[1fr_250px]">
              {/* Main Question Area */}
              <div className="space-y-4">
                <QuizCard
                  question={currentQuestion}
                  indexLabel={`Câu ${safeIndex + 1}/${filteredQuestions.length}`}
                  selectedKey={storage.answers[currentQuestion.id]}
                  wrongCountBadge={storage.wrongAnswers[currentQuestion.id]?.wrongCount}
                  onSelect={(key) => onAnswer(currentQuestion, key)}
                  onRetry={() => onClearAnswer(currentQuestion.id)}
                />

                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    disabled={safeIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <ChevronLeft className="h-4 w-4" /> Câu trước
                  </button>
                  <button
                    type="button"
                    disabled={safeIndex >= filteredQuestions.length - 1}
                    onClick={() => setCurrentIndex((i) => Math.min(filteredQuestions.length - 1, i + 1))}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-40 dark:bg-indigo-500 dark:hover:bg-indigo-600"
                  >
                    Câu tiếp <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Question Palette Navigator */}
              <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
                  <span>Danh sách câu</span>
                  <span className="font-mono">{filteredQuestions.length} câu</span>
                </div>
                <div className="grid max-h-[360px] grid-cols-5 gap-1.5 overflow-y-auto pr-1">
                  {filteredQuestions.map((q, idx) => {
                    const ans = storage.answers[q.id];
                    const isCurrent = idx === safeIndex;
                    let cls =
                      'border-slate-200 bg-slate-50 text-slate-600 hover:border-indigo-400 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400';
                    if (ans) {
                      cls =
                        ans === q.correctKey
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-500/40 dark:bg-emerald-500/20 dark:text-emerald-300'
                          : 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/20 dark:text-rose-300';
                    }
                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => setCurrentIndex(idx)}
                        className={`h-8 rounded-lg border font-mono text-xs font-semibold transition ${cls} ${
                          isCurrent ? 'ring-2 ring-indigo-500 ring-offset-1 dark:ring-offset-slate-900' : ''
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </aside>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredQuestions.map((q, idx) => (
                <QuizCard
                  key={q.id}
                  question={q}
                  indexLabel={`Câu ${idx + 1}/${filteredQuestions.length}`}
                  selectedKey={storage.answers[q.id]}
                  wrongCountBadge={storage.wrongAnswers[q.id]?.wrongCount}
                  onSelect={(key) => onAnswer(q, key)}
                  onRetry={() => onClearAnswer(q.id)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
