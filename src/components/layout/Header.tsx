import {
  BookOpen,
  BrainCircuit,
  Clock,
  ExternalLink,
  FlaskConical,
  GitFork,
  GraduationCap,
  Languages,
  Moon,
  Settings,
} from 'lucide-react';
import type { ActiveCourse, ActiveTab } from '../../types/dsa';
import type { IeltsSkill } from '../../types/ielts';
import type { Theme } from '../../hooks/useTheme';
import { HeaderMenu } from './HeaderMenu';
import { StudyTimePanel } from './StudyTimePanel';

interface HeaderProps {
  activeCourse: ActiveCourse;
  onCourseChange: (course: ActiveCourse) => void;
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  ieltsSkill: IeltsSkill;
  onIeltsSkillChange: (skill: IeltsSkill) => void;
  theme: Theme;
  onToggleTheme: () => void;
  wrongCount: number;
}

const INDIGO = 'bg-indigo-600 dark:bg-indigo-500';

const COURSES: { id: ActiveCourse; label: string; extra?: string; icon: typeof BookOpen; active: string }[] = [
  { id: 'dsa', label: 'DSA', extra: 'Exam', icon: GitFork, active: INDIGO },
  { id: 'ml', label: 'ML', extra: 'Research', icon: FlaskConical, active: 'bg-teal-600 dark:bg-teal-500' },
  { id: 'ielts', label: 'IELTS', icon: Languages, active: INDIGO },
  { id: 'viva', label: 'Q&A', icon: GraduationCap, active: INDIGO },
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
  theme,
  onToggleTheme,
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
                aria-selected={activeCourse === id}
                onClick={() => onCourseChange(id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition sm:px-3 sm:text-sm ${
                  activeCourse === id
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
        {activeCourse === 'dsa' ? (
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
        <div className="relative order-2 flex items-center gap-2 lg:order-3">
          <HeaderMenu label="Thời gian học" icon={Clock}>
            <StudyTimePanel courses={COURSES} />
          </HeaderMenu>
          <HeaderMenu label="Cài đặt" icon={Settings}>
            <h2 className="mb-2 font-bold">Cài đặt</h2>
            <button
              type="button"
              role="switch"
              aria-checked={theme === 'dark'}
              onClick={onToggleTheme}
              className="flex min-h-11 w-full items-center gap-3 text-left font-medium"
            >
              <Moon className="h-4.5 w-4.5 shrink-0" aria-hidden />
              <span className="flex-1">Chế độ tối</span>
              <span
                className={`flex h-6 w-11 items-center rounded-full p-0.5 transition ${
                  theme === 'dark' ? 'justify-end bg-indigo-500' : 'justify-start bg-slate-300'
                }`}
              >
                <span className="h-5 w-5 rounded-full bg-white shadow-sm" />
              </span>
            </button>
            {activeCourse === 'ml' && (
              <a
                href="./ml-study/index.html"
                target="_blank"
                rel="noreferrer"
                className="flex min-h-11 items-center gap-3 font-medium"
              >
                <ExternalLink className="h-4.5 w-4.5 shrink-0" aria-hidden />
                Mở ML trong tab riêng
              </a>
            )}
          </HeaderMenu>
        </div>
      </div>
    </header>
  );
}
