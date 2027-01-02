import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTheme } from '../src/hooks/useTheme';
import { Header, type Section } from './components/Header';
import { LessonList } from './components/course/LessonList';
import { LessonPage } from './components/course/LessonPage';
import { Overview } from './components/course/Overview';
import { StagePage } from './components/course/StagePage';
import { isRoom, PracticePage } from './components/practice/PracticePage';
import { QuizHome, QuizRunner } from './components/quiz/QuizPage';
import { SettingsPage } from './components/settings/SettingsPage';
import { findLesson, lessons, noteOfLesson, stages } from './lib/course';
import { reconnectMidi } from './lib/input';
import { href, useSegments } from './lib/route';
import { lastLessonStore } from './lib/storage';

const ROOM_TITLE = { 'thi-tau': 'Thị tấu', 'luyen-ngon': 'Luyện ngón', 'tiet-tau': 'Tiết tấu', dan: 'Đàn tự do' };

export function PianoApp() {
  const { theme, toggleTheme } = useTheme();
  const [page, item] = useSegments();
  const lesson = page === 'bai' ? findLesson(item) : undefined;
  const stage = page === 'chang' || page === 'trac-nghiem' ? stages[Number(item) - 1] : undefined;
  const section: Section = isRoom(page) ? 'phong-tap' : page === 'trac-nghiem' ? 'trac-nghiem' : page === 'cai-dat' ? 'cai-dat' : 'lo-trinh';

  useEffect(() => void reconnectMidi(), []);
  const title = lesson ? noteOfLesson(lesson).title : isRoom(page) ? ROOM_TITLE[page] : page === 'trac-nghiem' ? 'Trắc nghiệm' : page === 'cai-dat' ? 'Cài đặt' : stage?.title;
  useEffect(() => {
    document.title = title ? `${title} · Piano` : 'Piano · Study Hub';
  }, [title]);

  return (
    <>
      <Header section={section} />
      {section === 'lo-trinh' ? (
        <div className="lg:flex">
          <aside className="hidden w-80 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
            <div className="sticky top-[61px] flex h-[calc(100dvh-61px)] flex-col px-4 pt-5">
              <LessonList current={lesson?.lessonCode} stageId={lesson?.moduleId ?? stage?.id ?? findLesson(lastLessonStore.get())?.moduleId ?? lessons[0].moduleId} />
            </div>
          </aside>
          <main className="mx-auto w-full max-w-5xl min-w-0 px-4 py-6 sm:px-6 lg:px-8">
            {lesson || (page === 'chang' && stage) ? (
              <>
                <a
                  href={href('')}
                  className="-mt-2 -ml-2 mb-1 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium text-slate-600 lg:hidden dark:text-slate-400"
                >
                  <ArrowLeft className="h-5 w-5" aria-hidden />
                  Lộ trình
                </a>
                {lesson ? <LessonPage key={lesson.lessonCode} lesson={lesson} /> : <div className="mx-auto max-w-3xl"><StagePage key={stage!.id} stage={stage!} /></div>}
              </>
            ) : (
              <>
                <Overview />
                <section className="mt-10 lg:hidden">
                  <h2 className="mb-4 text-lg font-semibold">Danh sách bài</h2>
                  <LessonList stageId={findLesson(lastLessonStore.get())?.moduleId ?? lessons[0].moduleId} />
                </section>
              </>
            )}
          </main>
        </div>
      ) : (
        <main className={`mx-auto px-4 sm:px-6 ${isRoom(page) ? 'max-w-5xl pt-4 sm:pt-6' : 'max-w-3xl pt-6 pb-10'}`}>
          {isRoom(page) ? <PracticePage room={page} item={item} /> : page === 'cai-dat' ? <SettingsPage theme={theme} onToggleTheme={toggleTheme} /> : stage ? <QuizRunner key={stage.id} stage={stage} /> : <QuizHome />}
        </main>
      )}
    </>
  );
}
