import { useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import type { Level, QuizData, QuizDeck, QuizQuestion, QuizStorageState } from '../../types/dsa';
import { goUp, navigate, useRoute } from '../../hooks/useRoute';
import { CHAPTERS, LEVEL_LABELS } from '../../utils/practiceData';
import { splitIntoParts } from '../../utils/quizParts';
import { QuizCard } from './QuizCard';
import { QuizSetList } from './QuizSetList';
import { ReviewList } from './ReviewList';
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

type QuizSubTab = 'home' | 'practice' | 'wrong';
type GroupBy = 'chapter' | 'deck' | 'review';

const HOME = 'dsa/luyen-de';
const GROUP_PATH: Record<GroupBy, string> = { chapter: HOME, deck: `${HOME}/theo-de`, review: `${HOME}/on-tap` };
const WRONG_PATH = `${HOME}/cau-sai`;

// Câu nằm ngoài sáu chương, ví dụ Đồ thị
const OTHER_CHAPTER = 'other';
const chapterKey = (q: QuizQuestion) => (q.chapter ? String(q.chapter) : OTHER_CHAPTER);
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
  // Địa chỉ: dsa/luyen-de[/theo-de | /on-tap | /cau-sai | /chuong/<số> | /de/<id>]
  const { coursePath, from } = useRoute();
  const [, , kind, rawId] = coursePath.split('/');
  const inSet = (q: QuizQuestion) => (kind === 'de' ? q.deckId : chapterKey(q)) === rawId;
  const setId = (kind === 'chuong' || kind === 'de') && quizData.questions.some(inSet) ? rawId : null;
  const subTab: QuizSubTab = setId ? 'practice' : coursePath === WRONG_PATH ? 'wrong' : 'home';
  const groupBy: GroupBy = kind === 'theo-de' || kind === 'de' ? 'deck' : kind === 'on-tap' ? 'review' : 'chapter';
  const [loadedPath, setLoadedPath] = useState<string | null>(null);
  const [partIndex, setPartIndex] = useState(0);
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
          (selectedChapter === 'all' || chapterKey(q) === selectedChapter)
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

  const parts = useMemo(() => splitIntoParts(filteredQuestions), [filteredQuestions]);
  const safePart = Math.min(partIndex, parts.length - 1);
  const partQuestions = parts[safePart];
  const safeIndex = Math.min(currentIndex, Math.max(0, partQuestions.length - 1));
  const currentQuestion = partQuestions[safeIndex];

  // Live score for the current part
  const stats = useMemo(() => {
    let answered = 0;
    let correct = 0;
    for (const q of partQuestions) {
      const ans = storage.answers[q.id];
      if (ans) {
        answered++;
        if (ans === q.correctKey) correct++;
      }
    }
    return {
      total: partQuestions.length,
      answered,
      correct,
      accuracy: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    };
  }, [partQuestions, storage.answers]);

  const wrongCount = Object.keys(storage.wrongAnswers).length;
  const activeOptions =
    Number(groupBy === 'chapter' && selectedDeck !== 'all') +
    Number(selectedLevel !== 'all') + Number(selectedTopic !== 'all') + Number(selectedType !== 'all') + Number(shuffleSeed > 0) + Number(viewMode === 'list');

  const goTo = (index: number) => {
    setCurrentIndex(index);
    // Đang ở cuối câu dài thì đưa câu mới về đầu màn hình
    const top = questionRef.current?.getBoundingClientRect().top ?? 0;
    if (top < 0 || top > window.innerHeight) questionRef.current?.scrollIntoView({ block: 'start' });
  };

  const isAnswered = (q: QuizQuestion) => Boolean(storage.answers[q.id]);

  const toRow = (id: string, title: string, questions: QuizQuestion[]) => ({
    id,
    title,
    total: questions.length,
    answered: questions.filter(isAnswered).length,
  });

  const chapterTitle = (id: string) => {
    const chapter = CHAPTERS.find((c) => String(c.id) === id);
    return chapter ? `Ch.${chapter.id} ${chapter.label}` : 'Ngoài sáu chương';
  };

  const sections =
    groupBy === 'chapter'
      ? [
          {
            rows: [...CHAPTERS.map((c) => String(c.id)), OTHER_CHAPTER]
              .map((id) => toRow(id, chapterTitle(id), quizData.questions.filter((q) => chapterKey(q) === id)))
              .filter((row) => row.total > 0),
          },
        ]
      : DECK_GROUPS.map((group) => ({
          title: group.label,
          rows: quizData.decks
            .filter((d) => (d.group ?? 'other') === group.id)
            .map((d) => toRow(d.id, d.title, quizData.questions.filter((q) => q.deckId === d.id)))
            .filter((row) => row.total > 0),
        })).filter((section) => section.rows.length > 0);

  const setTitle =
    groupBy === 'chapter' ? chapterTitle(selectedChapter) : quizData.decks.find((d) => d.id === selectedDeck)?.title;

  const openPart = (index: number, questions: QuizQuestion[]) => {
    setPartIndex(index);
    // Mở đúng câu chưa làm đầu tiên
    setCurrentIndex(Math.max(0, questions.findIndex((q) => !isAnswered(q))));
  };

  if (!setId && loadedPath !== null) setLoadedPath(null);
  // Vừa vào một bộ (bấm trong trang, quay lại hay mở thẳng bằng địa chỉ) thì bỏ bộ lọc cũ
  if (setId && loadedPath !== coursePath) {
    setLoadedPath(coursePath);
    const questions = quizData.questions.filter(inSet);
    const setParts = splitIntoParts(questions);
    const firstOpen = Math.max(0, setParts.findIndex((part) => !part.every(isAnswered)));
    setSelectedDeck(groupBy === 'deck' ? setId : 'all');
    setSelectedChapter(groupBy === 'chapter' ? setId : 'all');
    setSelectedTopic('all');
    setSelectedLevel('all');
    setSelectedType('all');
    setShuffleSeed(0);
    setShowOptions(false);
    openPart(firstOpen, setParts[firstOpen]);
  }

  const openSet = (id: string) => navigate(`${HOME}/${groupBy === 'deck' ? 'de' : 'chuong'}/${id}`);

  const goHome = () => {
    const wasHome = Object.values(GROUP_PATH).find((path) => path === from);
    goUp(subTab === 'wrong' && wasHome ? wasHome : GROUP_PATH[groupBy]);
  };

  // Đổi bộ lọc thì quay về phần đầu
  const resetPosition = () => {
    setPartIndex(0);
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
      {/* Màn hình đầu: chọn cách chia và mở câu sai. Khi làm bài: quay lại, tên bộ, tùy chọn */}
      <div className="flex flex-wrap items-center gap-3">
        {subTab === 'home' ? (
          <>
            <Segmented
              label="Chia câu hỏi"
              value={groupBy}
              onChange={(value) => navigate(GROUP_PATH[value], { scrollTo: null })}
              options={[
                { value: 'chapter', label: 'Theo chương' },
                { value: 'deck', label: 'Theo đề' },
                { value: 'review', label: 'Ôn tập' },
              ]}
            />
            <button type="button" onClick={() => navigate(WRONG_PATH)} className={`${BUTTON} ml-auto whitespace-nowrap`}>
              Câu làm sai
              {wrongCount > 0 && <span className="tabular-nums text-rose-600 dark:text-rose-400">{wrongCount}</span>}
            </button>
          </>
        ) : (
          <button type="button" onClick={goHome} className={BUTTON}>
            <ChevronLeft className="h-4 w-4" /> Chọn bộ khác
          </button>
        )}
        {subTab === 'practice' && (
          <>
            <h2 className="order-last w-full text-lg font-bold sm:order-none sm:w-auto sm:min-w-0 sm:flex-1">{setTitle}</h2>
            <button
              type="button"
              onClick={() => setShowOptions((v) => !v)}
              aria-expanded={showOptions}
              aria-controls="quiz-options"
              className={`${BUTTON} ml-auto whitespace-nowrap`}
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
            {groupBy === 'chapter' && (
              <label className="w-full text-sm font-medium sm:w-72">
                Nguồn
                <select
                  value={selectedDeck}
                  onChange={(e) => {
                    setSelectedDeck(e.target.value);
                    setSelectedTopic('all');
                    resetPosition();
                  }}
                  className={`${FIELD} mt-1.5 block w-full font-normal`}
                >
                  <option value="all">Mọi nguồn</option>
                  {quizData.decks
                    .filter((d) => quizData.questions.some((q) => q.deckId === d.id && chapterKey(q) === selectedChapter))
                    .map((d) => (
                      <option key={d.id} value={d.id}>{d.title}</option>
                    ))}
                </select>
              </label>
            )}
            <label className="w-full text-sm font-medium sm:w-60">
              Chủ đề
              <select
                value={selectedTopic}
                onChange={(e) => {
                  setSelectedTopic(e.target.value);
                  resetPosition();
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
                  resetPosition();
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
                resetPosition();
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
                resetPosition();
              }}
              className={BUTTON}
            >
              <Shuffle className="h-4 w-4" />
              {shuffleSeed > 0 ? 'Bỏ xáo trộn' : 'Xáo trộn'}
            </button>
            <button type="button" onClick={() => {
              onResetAnswers(partQuestions.map((q) => q.id));
              setCurrentIndex(0);
            }} className={BUTTON}>
              <RotateCcw className="h-4 w-4" />
              {parts.length > 1 ? 'Làm lại phần này' : 'Làm lại bộ này'}
            </button>
          </div>
        </div>
      )}

      {subTab === 'home' ? (
        <>
          {groupBy === 'review' ? <ReviewList /> : <QuizSetList sections={sections} onOpen={openSet} />}
          {groupBy === 'deck' && (
            <div>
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
          )}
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
        </>
      ) : subTab === 'wrong' ? (
        <WrongAnswersTab
          questions={quizData.questions}
          wrongRecords={storage.wrongAnswers}
          onRetryAnswer={onAnswer}
          onRemoveWrong={onRemoveWrong}
          onClearAllWrong={onClearAllWrong}
        />
      ) : filteredQuestions.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-300 p-12 text-center text-slate-600 dark:border-slate-700 dark:text-slate-400">
          Không có câu hỏi nào khớp. Thử bớt tùy chọn.
        </p>
      ) : (
        <>
          {parts.length > 1 && (
            <div role="group" aria-label="Phần" className="flex flex-wrap gap-2">
              {parts.map((part, idx) => {
                const done = part.every(isAnswered);
                return (
                  <button
                    key={part[0].id}
                    type="button"
                    aria-pressed={idx === safePart}
                    onClick={() => openPart(idx, part)}
                    className={idx === safePart ? BUTTON_PRIMARY : BUTTON}
                  >
                    Phần {idx + 1}
                    {done && <Check aria-label="Đã làm xong" className="h-4 w-4" />}
                  </button>
                );
              })}
            </div>
          )}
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
                  indexLabel={`Câu ${safeIndex + 1}/${partQuestions.length}`}
                  selectedKey={storage.answers[currentQuestion.id]}
                  wrongCountBadge={storage.wrongAnswers[currentQuestion.id]?.wrongCount}
                  onSelect={(key) => onAnswer(currentQuestion, key)}
                  onRetry={() => onClearAnswer(currentQuestion.id)}
                />
                <div className="flex justify-between gap-3">
                  <button type="button" disabled={safeIndex === 0} onClick={() => goTo(safeIndex - 1)} className={BUTTON}>
                    <ChevronLeft className="h-4 w-4" /> Câu trước
                  </button>
                  {safeIndex < partQuestions.length - 1 ? (
                    <button type="button" onClick={() => goTo(safeIndex + 1)} className={BUTTON_PRIMARY}>
                      Câu tiếp <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : safePart < parts.length - 1 ? (
                    <button
                      type="button"
                      onClick={() => openPart(safePart + 1, parts[safePart + 1])}
                      className={BUTTON_PRIMARY}
                    >
                      Sang phần {safePart + 2} <ChevronRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button type="button" onClick={goHome} className={BUTTON_PRIMARY}>
                      Chọn bộ khác
                    </button>
                  )}
                </div>
              </div>

              <aside className="lg:sticky lg:top-20">
                <QuestionPalette
                  currentIndex={safeIndex}
                  onSelect={goTo}
                  items={partQuestions.map((q, idx) => {
                    const ans = storage.answers[q.id];
                    return { id: q.id, number: idx + 1, status: !ans ? 'none' : ans === q.correctKey ? 'correct' : 'wrong' };
                  })}
                />
              </aside>
            </div>
          ) : (
            <div className="space-y-4">
              {partQuestions.map((q, idx) => (
                <QuizCard
                  key={q.id}
                  question={q}
                  indexLabel={`Câu ${idx + 1}/${partQuestions.length}`}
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
