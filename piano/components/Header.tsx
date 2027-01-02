import { Settings } from 'lucide-react';
import { CourseMenu, type MenuCourse } from '../../src/components/layout/CourseMenu';
import { href } from '../lib/route';

const NAV = [
  { id: 'lo-trinh', label: 'Lộ trình', to: '' },
  { id: 'phong-tap', label: 'Phòng tập', to: 'luyen-ngon' },
  { id: 'trac-nghiem', label: 'Trắc nghiệm', to: 'trac-nghiem' },
  { id: 'video', label: 'Video', to: 'video' },
] as const;
export type Section = (typeof NAV)[number]['id'] | 'cai-dat';

const HUB_PATH: Record<Exclude<MenuCourse, 'piano' | 'guitar'>, string> = { dsa: 'dsa', ml: 'ml', ielts: 'ielts', viva: 'q-a' };

/** Thanh trên cùng, cùng kiểu với Header của Study Hub; still là không dính theo khi cuộn */
export function Header({ section, still = false }: { section: Section; still?: boolean }) {
  return (
    <header className={`${still ? '' : 'sticky top-0 [@media(max-height:500px)]:static'} z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/90`}>
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-3 py-2.5">
        <div className="flex min-h-10 items-center gap-2 lg:flex-1">
          <CourseMenu
            activeCourse="piano"
            onHubPage={section === 'cai-dat'}
            onCourseChange={(course) => {
              if (course === 'piano') window.location.hash = '#/';
              else if (course === 'guitar') window.location.assign('../guitar/');
              else window.location.assign(`../#/${HUB_PATH[course]}`);
            }}
          />
        </div>
        <nav
          aria-label="Mục của phần Piano"
          className="order-3 flex w-full items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 lg:order-2 lg:w-auto dark:border-slate-800 dark:bg-slate-900"
        >
          {NAV.map(({ id, label, to }) => (
            <a
              key={id}
              href={href(to)}
              aria-current={section === id ? 'page' : undefined}
              className={`flex flex-1 items-center justify-center rounded-lg px-2 py-1.5 text-sm sm:px-3 font-semibold whitespace-nowrap transition lg:flex-initial ${
                section === id
                  ? 'bg-white text-indigo-600 shadow-xs dark:bg-slate-800 dark:text-indigo-400'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="order-2 flex items-center justify-end gap-2 lg:order-3 lg:flex-1">
          <a
            href={href('cai-dat')}
            aria-label="Cài đặt Piano"
            title="Cài đặt Piano"
            aria-current={section === 'cai-dat' ? 'page' : undefined}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition ${
              section === 'cai-dat'
                ? 'border-transparent bg-indigo-600 text-white dark:bg-indigo-500'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Settings className="h-4.5 w-4.5" aria-hidden />
          </a>
        </div>
      </div>
    </header>
  );
}
