import {
  BookOpen,
  BrainCircuit,
  Clock,
  GitFork,
  Settings,
} from 'lucide-react';
import { CourseMenu } from './CourseMenu';
import type { ActiveCourse, ActiveTab } from '../../types/dsa';
import type { IeltsSkill } from '../../types/ielts';

/** Trang chung của Study Hub, nằm ngoài các môn */
type HubPage = 'time' | 'settings';

interface HeaderProps {
  activeCourse: ActiveCourse;
  onCourseChange: (course: ActiveCourse) => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  ieltsSkill: IeltsSkill;
  onIeltsSkillChange: (skill: IeltsSkill) => void;
  /** Trang chung đang mở; null là đang ở trong môn học */
  page: HubPage | null;
  onOpenPage: (page: HubPage) => void;
  wrongCount: number;
}

/** Piano và Guitar là hai trang riêng, mã nguồn ở thư mục piano/ và guitar/ */
const INSTRUMENTS = [
  { id: 'piano', label: 'Piano', emoji: '🎹', url: './piano/' },
  { id: 'guitar', label: 'Guitar', emoji: '🎸', url: './guitar/' },
] as const;

const PAGES: { id: HubPage; label: string; icon: typeof BookOpen }[] = [
  { id: 'time', label: 'Thời gian học', icon: Clock },
  { id: 'settings', label: 'Cài đặt', icon: Settings },
];

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof BookOpen }[] = [
  { id: 'cheatsheet', label: 'Lý thuyết', icon: BookOpen },
  { id: 'quiz', label: 'Luyện đề', icon: BrainCircuit },
  { id: 'visualizer', label: 'Mô phỏng', icon: GitFork },
];

const IELTS_ITEMS: { id: IeltsSkill; label: string }[] = [
  { id: 'listening', label: 'Listening' },
  { id: 'reading', label: 'Reading' },
  { id: 'writing', label: 'Writing' },
  { id: 'speaking', label: 'Speaking' },
];

export function Header({
  activeCourse,
  onCourseChange,
  activeTab,
  onTabChange,
  ieltsSkill,
  onIeltsSkillChange,
  page,
  onOpenPage,
  wrongCount,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90">
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5">
        <div className="flex min-h-10 items-center gap-2 lg:flex-1">
          <CourseMenu
            activeCourse={activeCourse}
            onHubPage={page !== null}
            onCourseChange={(course) => {
              if (course === 'piano' || course === 'guitar') window.location.assign(`./${course}/`);
              else onCourseChange(course);
            }}
          />
        </div>

        {/* Center Navigation (DSA sub-tabs or ML info strip) */}
        {page ? null : activeCourse === 'dsa' ? (
          <nav className="order-3 flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900 lg:order-2 lg:w-auto">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onTabChange(id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold whitespace-nowrap transition lg:flex-initial ${
                    isActive
                      ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
                  <span>{label}</span>
                  {id === 'quiz' && wrongCount > 0 && (
                    <span className="ml-0.5 rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-600 dark:bg-rose-500/20 dark:text-rose-400">
                      {wrongCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        ) : activeCourse === 'ielts' ? (
          <nav
            aria-label="Kỹ năng IELTS"
            className="order-3 flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900 lg:order-2 lg:w-auto"
          >
            {IELTS_ITEMS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-current={ieltsSkill === id ? 'true' : undefined}
                onClick={() => onIeltsSkillChange(id)}
                className={`flex-1 rounded-lg px-1.5 py-1.5 text-sm font-semibold whitespace-nowrap transition sm:px-3 lg:flex-initial ${
                  ieltsSkill === id
                    ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {label}
              </button>
            ))}
          </nav>
        ) : activeCourse === 'ml' ? (
          <div className="order-3 hidden items-center gap-2 text-xs text-slate-500 dark:text-slate-400 md:flex lg:order-2">
            <span>Lộ trình, Quiz song ngữ, Radar Rubric &amp; Nhật ký lỗi sai</span>
          </div>
        ) : null}

        {/* Right Controls */}
        <div className="order-2 flex items-center justify-end gap-2 lg:order-3 lg:flex-1">
          {INSTRUMENTS.map(({ id, label, emoji, url }) => (
            <a
              key={id}
              href={url}
              aria-label={label}
              title={label}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-sm font-semibold whitespace-nowrap text-slate-700 transition hover:bg-slate-100 sm:px-3 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <span aria-hidden>{emoji}</span>
              <span className="hidden sm:inline">{label}</span>
            </a>
          ))}
          {PAGES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              title={label}
              aria-current={page === id ? 'page' : undefined}
              onClick={() => onOpenPage(id)}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                page === id
                  ? 'border-transparent bg-indigo-600 text-white dark:bg-indigo-500'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-4.5 w-4.5" aria-hidden />
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
