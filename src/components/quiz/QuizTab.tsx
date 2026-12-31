import { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import type { Level, QuizData, QuizDeck, QuizQuestion, QuizStorageState } from '../../types/dsa';
import { CHAPTERS, LEVEL_LABELS } from '../../utils/practiceData';
import { QuizCard } from './QuizCard';
import { QuestionPalette } from './QuestionPalette';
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

const DECK_GROUPS: { id: NonNullable<QuizDeck['group']>; label: string }[] = [
  { id: 'quiz', label: 'Quiz của lớp' },
  { id: 'slide', label: 'Ôn tập từ slide' },
  { id: 'other', label: 'Bộ khác' },
];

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
  const [selectedChapter, setSelectedChapter] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<'all' | Level>('all');
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<'all' | 'theory' | 'code'>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('focus');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [importMessage, setImportMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [showOptions, setShowOptions] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const questionRef = useRef<HTMLDivElement>(null);

  // Câu thuộc nguồn và chương đang chọn; các tùy chọn khác lọc tiếp trên tập này
  const scope = useMemo(
    () =>
      quizData.questions.filter(
        (q) =>
          (selectedDeck === 'all' || q.deckId === selectedDeck) &&
          (selectedChapter === 'all' || String(q.chapter) === selectedChapter)
      ),
    [quizData.questions, selectedDeck, selectedChapter]
  );
  const topics = useMemo(() => Array.from(new Set(scope.map((q) => q.topic))), [scope]);

  const filteredQuestions = useMemo(() => {
    const base = scope.filter(
      (q) =>
        (selectedTopic === 'all' || q.topic === selectedTopic) &&
        (selectedLevel === 'all' || q.level === selectedLevel) &&
        (selectedType === 'all' || q.type === selectedType)
    );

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
  }, [scope, selectedTopic, selectedLevel, selectedType, shuffleSeed]);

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
    Number(selectedLevel !== 'all') + Number(selectedTopic !== 'all') + Number(selectedType !== 'all') + Number(shuffleSeed > 0) + Number(viewMode === 'list');

  const goTo = (index: number) => {
    setCurrentIndex(index);
    // Đang ở cuối câu dài thì đưa câu mới về đầu màn hình
    const top = questionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight) questionRef.current?.scrollIntoView({ block: 'start' });
  };

  const countIn = (deckId: string, chapter: string) =>
    quizData.questions.filter(
      (q) => (deckId === 'all' || q.deckId === deckId) && (chapter === 'all' || String(q.chapter) === chapter)
    ).length;

  const changeScope = (deck: string, chapter: string) => {
    setSelectedDeck(deck);
    // Bộ đề không có câu nào thuộc chương đang chọn thì bỏ lọc chương
    setSelectedChapter(countIn(deck, chapter) > 0 ? chapter : 'all');
    setSelectedTopic('all');
    setCurrentIndex(0);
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
      {/* Một hàng điều khiển: nguồn, chương, câu sai, tùy chọn */}
      <div className="flex flex-wrap items-center gap-3">
        {subTab === 'practice' ? (
          <>
            <select
              aria-label="Nguồn câu hỏi"
              value={selectedDeck}
              onChange={(e) => changeScope(e.target.value, selectedChapter)}
              className={`${FIELD} w-full min-w-0 sm:w-auto sm:flex-1 lg:max-w-sm`}
            >
              <option value="all">Mọi nguồn ({quizData.questions.length} câu)</option>
              {DECK_GROUPS.map((group) => {
                const decks = quizData.decks.filter((d) => (d.group ?? 'other') === group.id);
                return (
                  decks.length > 0 && (
                    <optgroup key={group.id} label={group.label}>
                      {decks.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title} ({countIn(d.id, 'all')} câu)
                        </option>
                      ))}
                    </optgroup>
                  )
                );
              })}
            </select>
            <select
              aria-label="Chương"
              value={selectedChapter}
              onChange={(e) => changeScope(selectedDeck, e.target.value)}
              className={`${FIELD} w-full min-w-0 sm:w-auto sm:flex-1 lg:max-w-xs`}
            >
              <option value="all">Mọi chương</option>
              {CHAPTERS.map((c) => {
                const count = countIn(selectedDeck, String(c.id));
                return (
                  <option key={c.id} value={c.id} disabled={count === 0}>
                    Ch.{c.id} {c.label} ({count} câu)
                  </option>
                );
              })}
            </select>
            <div className="flex w-full gap-3 lg:ml-auto lg:w-auto">
              <button type="button" onClick={() => setSubTab('wrong')} className={`${BUTTON} flex-1 whitespace-nowrap`}>
                Câu làm sai
                {wrongCount > 0 && <span className="tabular-nums text-rose-600 dark:text-rose-400">{wrongCount}</span>}
              </button>
              <button
                type="button"
                onClick={() => setShowOptions((v) => !v)}
                aria-expanded={showOptions}
                aria-controls="quiz-options"
                className={`${BUTTON} flex-1 whitespace-nowrap`}
              >
                <SlidersHorizontal className="h-4 w-4" />
                Tùy chọn{activeOptions > 0 && ` (${activeOptions})`}
              </button>
            </div>
          </>
        ) : (
          <button type="button" onClick={() => setSubTab('practice')} className={BUTTON}>
            <ChevronLeft className="h-4 w-4" /> Luyện từng câu
          </button>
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
            <label className="w-full text-sm font-medium sm:w-44">
              Mức độ
              <select
                value={selectedLevel}
                onChange={(e) => {
                  setSelectedLevel(e.target.value as 'all' | Level);
                  setCurrentIndex(0);
                }}
                className={`${FIELD} mt-1.5 block w-full font-normal`}
              >
                <option value="all">Mọi mức độ</option>
                {Object.entries(LEVEL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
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
              title="Nạp thêm bộ đề JSON theo cấu trúc trong src/data/SCHEMA.md"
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
          Không có câu hỏi nào khớp. Thử đổi nguồn, chương hoặc bớt tùy chọn.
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
                  key={currentQuestion.id}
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
                <QuestionPalette
                  currentIndex={safeIndex}
                  onSelect={goTo}
                  items={filteredQuestions.map((q, idx) => {
                    const ans = storage.answers[q.id];
                    return { id: q.id, number: idx + 1, status: !ans ? 'none' : ans === q.correctKey ? 'correct' : 'wrong' };
                  })}
                />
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
