import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Sidebar, type MenuCourse } from '../src/components/layout/Sidebar';
import { useTheme } from '../src/hooks/useTheme';
import { Header, type Section } from './components/Header';
import { StagePage } from './components/course/StagePage';
import { Home } from './components/path/Home';
import { LessonPage } from './components/path/LessonPage';
import { VideoPage } from './components/path/VideoPage';
import { isRoom, PracticePage } from './components/practice/PracticePage';
import { QuizHome, QuizRunner } from './components/quiz/QuizPage';
import { SettingsPage } from './components/settings/SettingsPage';
import { lessonNumber, lessons, stages } from './lib/course';
import { reconnectMidi } from './lib/input';
import { href, useSegments } from './lib/route';

const HUB_PATH: Record<Exclude<MenuCourse, 'piano' | 'guitar'>, string> = { dsa: 'dsa', ml: 'ml', ielts: 'ielts', viva: 'q-a' };
const ROOM_TITLE = { 'thi-tau': 'Đọc nốt', 'luyen-ngon': 'Luyện ngón', 'tiet-tau': 'Tiết tấu', dan: 'Đàn tự do' };
const PAGE_TITLE: Record<string, string> = { 'trac-nghiem': 'Trắc nghiệm', 'cai-dat': 'Cài đặt', video: 'Video' };

export function PianoApp() {
  const { theme, toggleTheme } = useTheme();
  const [page, item, step] = useSegments();
  const lesson = page === 'bai' ? lessons[Number(item) - 1] : undefined;
  const stage = page === 'chang' || page === 'trac-nghiem' ? stages[Number(item) - 1] : undefined;
  const section: Section = isRoom(page) ? 'phong-tap' : page === 'trac-nghiem' || page === 'cai-dat' || page === 'video' ? page : 'lo-trinh';

  useEffect(() => void reconnectMidi(), []);
  const title = lesson ? `Bài ${lessonNumber(lesson)}: ${lesson.title}` : isRoom(page) ? ROOM_TITLE[page] : (PAGE_TITLE[page] ?? stage?.title);
  useEffect(() => {
    document.title = title ? `${title} · Piano` : 'Piano · Study Hub';
  }, [title]);

  const wide = Boolean(lesson) || isRoom(page);
  return (
    <div className="flex min-h-screen">
      <Sidebar
        root="../"
        activeCourse={section === 'cai-dat' ? null : 'piano'}
        place={lesson ? { href: `piano/#/bai/${lessonNumber(lesson)}`, title: lesson.title } : null}
        onCourseChange={(course) => {
          if (course === 'piano') window.location.hash = '#/';
          else if (course === 'guitar') window.location.assign('../guitar/');
          else window.location.assign(`../#/${HUB_PATH[course]}`);
        }}
      />
      <div className="min-w-0 flex-1">
        <Header section={section} still={Boolean(lesson)} />
        <main className={`mx-auto px-4 sm:px-6 ${wide ? 'max-w-5xl' : section === 'lo-trinh' && !stage ? 'max-w-7xl' : 'max-w-3xl'} ${lesson ? '' : isRoom(page) ? 'pt-4 sm:pt-6' : 'pt-6 pb-12'}`}>
          {lesson ? (
            <LessonPage key={lesson.id} lesson={lesson} step={Number(step)} />
          ) : isRoom(page) ? (
            <PracticePage room={page} item={item} />
          ) : page === 'cai-dat' ? (
            <SettingsPage theme={theme} onToggleTheme={toggleTheme} />
          ) : page === 'video' ? (
            <VideoPage />
          ) : page === 'trac-nghiem' ? (
            stage ? (
              <QuizRunner key={stage.id} stage={stage} />
            ) : (
              <QuizHome />
            )
          ) : stage ? (
            <>
              <a href={href('')} className="-mt-2 -ml-2 mb-1 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
                <ArrowLeft className="h-5 w-5" aria-hidden />
                Lộ trình
              </a>
              <StagePage key={stage.id} stage={stage} />
            </>
          ) : (
            <Home />
          )}
        </main>
      </div>
    </div>
  );
}
