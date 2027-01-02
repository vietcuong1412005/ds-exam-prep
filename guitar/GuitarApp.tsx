import { useEffect } from 'react';
import { Sidebar, type MenuCourse } from '../src/components/layout/Sidebar';
import { useTheme } from '../src/hooks/useTheme';
import { Header, type Section } from './components/Header';
import { NotesPage } from './components/notes/NotesPage';
import { Home } from './components/path/Home';
import { LessonPage } from './components/path/LessonPage';
import { StagePage } from './components/path/StagePage';
import { isRoom, PracticePage, ROOMS } from './components/practice/PracticePage';
import { QuizHome, QuizRunner } from './components/quiz/QuizPage';
import { SettingsPage } from './components/settings/SettingsPage';
import { lessonNumber, lessons, stages, topics } from './lib/course';
import { useSegments } from './lib/route';

/** Địa chỉ các môn khác, tính từ /guitar/ */
const COURSE_URL: Record<Exclude<MenuCourse, 'guitar'>, string> = { dsa: '../#/dsa', ml: '../#/ml', ielts: '../#/ielts', viva: '../#/q-a', piano: '../piano/' };
const PAGE_TITLE: Record<string, string> = { 'trac-nghiem': 'Trắc nghiệm', 'so-tay': 'Sổ tay', 'cai-dat': 'Cài đặt' };

export function GuitarApp() {
  const { theme, toggleTheme } = useTheme();
  const [page, item, step] = useSegments();
  const lesson = page === 'bai' ? lessons[Number(item) - 1] : undefined;
  const stage = page === 'chang' ? stages[Number(item) - 1] : undefined;
  const topic = page === 'trac-nghiem' ? topics[Number(item) - 1] : undefined;
  const section: Section = isRoom(page) ? 'phong-tap' : page === 'trac-nghiem' || page === 'so-tay' || page === 'cai-dat' ? page : 'lo-trinh';

  const title = lesson ? `Bài ${lessonNumber(lesson)}: ${lesson.title}` : isRoom(page) ? ROOMS[page] : (stage?.title ?? topic?.title ?? PAGE_TITLE[page]);
  useEffect(() => {
    document.title = title ? `${title} · Guitar` : 'Guitar · Study Hub';
  }, [title]);

  const width = lesson || isRoom(page) ? 'max-w-5xl' : section === 'lo-trinh' && !stage ? 'max-w-7xl' : stage || page === 'so-tay' ? 'max-w-4xl' : 'max-w-3xl';
  return (
    <div className="flex min-h-screen">
      <Sidebar
        root="../"
        activeCourse={section === 'cai-dat' ? null : 'guitar'}
        place={lesson ? { href: `guitar/#/bai/${lessonNumber(lesson)}`, title: lesson.title } : null}
        onCourseChange={(course) => {
          if (course === 'guitar') window.location.hash = '#/';
          else window.location.assign(COURSE_URL[course]);
        }}
      />
      <div className="min-w-0 flex-1">
        <Header section={section} still={Boolean(lesson)} />
        <main className={`mx-auto px-4 sm:px-6 ${width} ${lesson ? '' : 'pt-5 pb-12 sm:pt-6'}`}>
          {lesson ? (
            <LessonPage key={lesson.id} lesson={lesson} step={Number(step)} />
          ) : stage ? (
            <StagePage key={stage.id} stage={stage} />
          ) : isRoom(page) ? (
            <PracticePage room={page} item={item} />
          ) : topic ? (
            <QuizRunner key={topic.id} topic={topic} />
          ) : page === 'trac-nghiem' ? (
            <QuizHome />
          ) : page === 'so-tay' ? (
            <NotesPage item={item} />
          ) : page === 'cai-dat' ? (
            <SettingsPage theme={theme} onToggleTheme={toggleTheme} />
          ) : (
            <Home />
          )}
        </main>
      </div>
    </div>
  );
}
