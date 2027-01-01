import {
  BookOpen,
  BrainCircuit,
  Clock,
  FlaskConical,
  GitFork,
  GraduationCap,
  Languages,
  Settings,
} from 'lucide-react';
import type { ActiveCourse, ActiveTab } from '../../types/dsa';
import type { IeltsSkill } from '../../types/ielts';
import type { HubPage } from '../../hooks/useHubPage';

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

const INDIGO = 'bg-indigo-600 dark:bg-indigo-500';

const COURSES: { id: ActiveCourse; label: string; extra?: string; icon: typeof BookOpen; active: string }[] = [
  { id: 'dsa', label: 'DSA', extra: 'Exam', icon: GitFork, active: INDIGO },
  { id: 'ml', label: 'ML', extra: 'Research', icon: FlaskConical, active: 'bg-teal-600 dark:bg-teal-500' },
  { id: 'ielts', label: 'IELTS', icon: Languages, active: INDIGO },
  { id: 'viva', label: 'Q&A', icon: GraduationCap, active: INDIGO },
];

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
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6">
        {/* Unified Study Hub Switcher */}
        <div className="flex items-center gap-2">
          <div
            className="inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/90 p-1 dark:border-slate-800 dark:bg-slate-900"
            role="tablist"
            aria-label="Chọn môn học"
          >
            {COURSES.map(({ id, label, extra, icon: Icon, active }) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={!page && activeCourse === id}
                onClick={() => onCourseChange(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:px-3 sm:text-sm ${
                  !page && activeCourse === id
                    ? `${active} text-white shadow-xs`
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="hidden h-4 w-4 shrink-0 sm:block" />
                <span>
                  {label}
                  {extra && <span className="hidden sm:inline"> {extra}</span>}
                </span>
              </button>
            ))}
          </div>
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
            <span className="font-semibold text-teal-700 dark:text-teal-300">ML Milk Research</span>
            <span>·</span>
            <span>Lộ trình, Quiz song ngữ, Radar Rubric &amp; Nhật ký lỗi sai</span>
          </div>
        ) : null}

        {/* Right Controls */}
        <div className="order-2 flex items-center gap-2 lg:order-3">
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
