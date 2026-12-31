import { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import type { QuizData, QuizQuestion, QuizStorageState } from '../../types/dsa';
import { QuizCard } from './QuizCard';
import { WrongAnswersTab } from './WrongAnswersTab';
import { BUTTON, BUTTON_PRIMARY, CARD, FIELD, Segmented } from '../layout/ui';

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
  const [showOptions, setShowOptions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);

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
  const activeOptions =
    Number(selectedTopic !== 'all') + Number(selectedType !== 'all') + Number(shuffleSeed > 0) + Number(viewMode === 'list');

  const goTo = (index: number) => {
    setCurrentIndex(index);
    // Đang ở cuối câu dài thì đưa câu mới về đầu màn hình
    const top = questionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight) questionRef.current?.scrollIntoView({ block: 'start' });
  };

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
    <div className="space-y-5">
      {/* Một hàng điều khiển: chế độ, bộ đề, tùy chọn */}
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Chế độ luyện tập"
          value={subTab}
          onChange={setSubTab}
          className="w-full sm:w-auto"
          options={[
            { value: 'practice', label: 'Làm đề' },
            { value: 'wrong', label: 'Câu làm sai', count: wrongCount },
          ]}
        />

        {subTab === 'practice' && (
          <>
            <select
              aria-label="Bộ đề"
              value={selectedDeck}
              onChange={(e) => {
                setSelectedDeck(e.target.value);
                setCurrentIndex(0);
              }}
              className={`${FIELD} min-w-0 flex-1 sm:max-w-md`}
            >
              <option value="all">Tất cả bộ đề ({quizData.questions.length} câu)</option>
              {quizData.decks.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.title} ({quizData.questions.filter((q) => q.deckId === d.id).length} câu)
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
              aria-controls="quiz-options"
              className={`${BUTTON} sm:ml-auto`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Tùy chọn{activeOptions > 0 && ` (${activeOptions})`}
            </button>
          </>
        )}
      </div>

      {subTab === 'practice' && showOptions && (
        <div id="quiz-options" className={`${CARD} space-y-4 p-4 sm:p-5`}>
          <div className="flex flex-wrap items-end gap-4">
            <label className="w-full text-sm font-medium sm:w-60">
              Chủ đề
              <select
                value={selectedTopic}
                onChange={(e) => {
                  setSelectedTopic(e.target.value);
                  setCurrentIndex(0);
                }}
                className={`${FIELD} mt-1.5 block w-full font-normal`}
              >
                <option value="all">Mọi chủ đề</option>
                {topics.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </label>
            <Segmented
              label="Dạng câu hỏi"
              value={selectedType}
              onChange={(value) => {
                setSelectedType(value);
                setCurrentIndex(0);
              }}
              options={[
                { value: 'all', label: 'Tất cả' },
                { value: 'theory', label: 'Lý thuyết' },
                { value: 'code', label: 'Đọc code' },
              ]}
            />
            <Segmented
              label="Cách hiển thị"
              value={viewMode}
              onChange={setViewMode}
              options={[
                { value: 'focus', label: 'Từng câu' },
                { value: 'list', label: 'Danh sách' },
              ]}
            />
          </div>
          <div className="flex flex-wrap gap-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <button
              type="button"
              aria-pressed={shuffleSeed > 0}
              onClick={() => {
                setShuffleSeed((s) => (s === 0 ? (Date.now() % 100000) + 1 : 0));
                setCurrentIndex(0);
              }}
              className={BUTTON}
            >
              <Shuffle className="h-4 w-4" />
              {shuffleSeed > 0 ? 'Bỏ xáo trộn' : 'Xáo trộn'}
            </button>
            <button type="button" onClick={() => onResetAnswers(filteredQuestions.map((q) => q.id))} className={BUTTON}>
              <RotateCcw className="h-4 w-4" />
              Làm lại bộ này
            </button>
            <input ref={fileInputRef} type="file" accept=".json,application/json" onChange={handleFileUpload} className="hidden" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Nạp thêm bộ đề JSON theo cấu trúc src/data/quiz.json"
              className={BUTTON}
            >
              <Upload className="h-4 w-4" />
              Nhập đề (.json)
            </button>
          </div>
          {importMessage && (
            <p
              role="status"
              className={`flex justify-between gap-3 text-sm ${
                importMessage.type === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {importMessage.text}
              <button type="button" onClick={() => setImportMessage(null)} className="underline">Đóng</button>
            </p>
          )}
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
      ) : filteredQuestions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-600 dark:border-slate-700 dark:text-slate-400">
          Không có câu hỏi nào khớp. Thử đổi bộ đề hoặc chủ đề.
        </p>
      ) : (
        <>
          <div className="flex items-center gap-4 text-sm">
            <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div className="h-full rounded-full bg-indigo-600" style={{ width: `${(stats.answered / stats.total) * 100}%` }} />
            </div>
            <p className="tabular-nums">
              Đã làm {stats.answered}/{stats.total}
              {stats.answered > 0 && `, đúng ${stats.accuracy}%`}
            </p>
          </div>

          {viewMode === 'focus' && currentQuestion ? (
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_260px]">
              <div ref={questionRef} className="min-w-0 scroll-mt-28 space-y-4 lg:scroll-mt-20">
                <QuizCard
                  question={currentQuestion}
                  indexLabel={`Câu ${safeIndex + 1}/${filteredQuestions.length}`}
                  selectedKey={storage.answers[currentQuestion.id]}
                  wrongCountBadge={storage.wrongAnswers[currentQuestion.id]?.wrongCount}
                  onSelect={(key) => onAnswer(currentQuestion, key)}
                  onRetry={() => onClearAnswer(currentQuestion.id)}
                />
                <div className="flex justify-between gap-3">
                  <button type="button" disabled={safeIndex === 0} onClick={() => goTo(safeIndex - 1)} className={BUTTON}>
                    <ChevronLeft className="h-4 w-4" /> Câu trước
                  </button>
                  <button
                    type="button"
                    disabled={safeIndex >= filteredQuestions.length - 1}
                    onClick={() => goTo(safeIndex + 1)}
                    className={BUTTON_PRIMARY}
                  >
                    Câu tiếp <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <aside className="lg:sticky lg:top-20">
                <h3 className="mb-2 text-sm font-semibold">Chọn câu</h3>
                <div className="grid max-h-80 grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-1.5 overflow-y-auto p-1 lg:max-h-[calc(100vh-12rem)]">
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
                        onClick={() => goTo(idx)}
                        aria-label={`Câu ${idx + 1}${ans ? (ans === q.correctKey ? ', đúng' : ', sai') : ''}`}
                        aria-current={isCurrent ? 'true' : undefined}
                        className={`h-9 rounded-lg border text-sm font-medium tabular-nums transition ${cls} ${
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
