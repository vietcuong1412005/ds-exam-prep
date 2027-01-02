import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, FlaskConical, GitFork, GraduationCap, Guitar, Languages, Menu, PanelLeft, Piano } from 'lucide-react';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import type { ActiveCourse } from '../../types/dsa';

/** Piano và Guitar là trang riêng ở /piano/ và /guitar/, dùng chung thanh bên này */
export type MenuCourse = ActiveCourse | 'piano' | 'guitar';

/** Một bài cụ thể đang mở; href tính từ trang chủ Study Hub, ví dụ `#/q-a/bai/thanh-rang` hay `piano/#/bai/3` */
export interface Place {
  href: string;
  title: string;
}

const COURSES: { id: MenuCourse; label: string; icon: typeof Menu }[] = [
  { id: 'dsa', label: 'DSA Exam', icon: GitFork },
  { id: 'ml', label: 'ML Research', icon: FlaskConical },
  { id: 'ielts', label: 'IELTS', icon: Languages },
  { id: 'viva', label: 'Q&A', icon: GraduationCap },
  { id: 'piano', label: 'Piano', icon: Piano },
  { id: 'guitar', label: 'Guitar', icon: Guitar },
];

const MAX_RECENT = 5;
const ICON_BUTTON =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 transition hover:bg-slate-200 disabled:pointer-events-none disabled:opacity-35 dark:text-slate-300 dark:hover:bg-slate-700';
const ROW = 'flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left transition';

// ---- Mở hay đóng: màn hình rộng thì gắn cố định bên trái, hẹp hơn thì là ngăn kéo

const WIDE = '(min-width: 80rem)';
const OPEN_KEY = 'study-hub-sidebar';
const MENU_BUTTON_ID = 'sidebar-open';
const listeners = new Set<() => void>();
let docked = true;
try {
  docked = localStorage.getItem(OPEN_KEY) !== '"closed"';
} catch {
  // Không đọc được thì để mở
}

function setDocked(next: boolean) {
  docked = next;
  try {
    localStorage.setItem(OPEN_KEY, next ? '"open"' : '"closed"');
  } catch {
    // Không lưu được thì lần sau mở lại như mặc định
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const useDocked = () => useSyncExternalStore(subscribe, () => docked);
const drawer = () => document.querySelector<HTMLDialogElement>('dialog.course-menu');

/** Nút ba gạch trên thanh đầu trang, kèm tên môn đang học. Thanh bên đang gắn cố định thì nút ẩn đi. */
export function SidebarButton({ activeCourse }: { activeCourse: MenuCourse | null }) {
  const isDocked = useDocked();
  return (
    <>
      <button
        id={MENU_BUTTON_ID}
        type="button"
        aria-label="Mở thanh bên"
        onClick={() => (window.matchMedia(WIDE).matches ? setDocked(true) : drawer()?.showModal())}
        className={`${ICON_BUTTON} ${isDocked ? 'xl:hidden' : ''}`}
      >
        <Menu className="h-5.5 w-5.5" aria-hidden />
      </button>
      {activeCourse && <span className={`font-bold ${isDocked ? 'xl:pl-2' : ''}`}>{COURSES.find(({ id }) => id === activeCourse)?.label}</span>}
    </>
  );
}

// ---- Nút lùi, tới: trình duyệt có Navigation API thì biết còn trang để lùi hay không

interface NavigationLike extends EventTarget {
  canGoBack: boolean;
  canGoForward: boolean;
}
const nav = (window as { navigation?: NavigationLike }).navigation;
const onEntryChange = (listener: () => void) => {
  nav?.addEventListener('currententrychange', listener);
  return () => nav?.removeEventListener('currententrychange', listener);
};
const useCanGo = (key: 'canGoBack' | 'canGoForward') => useSyncExternalStore(onEntryChange, () => nav?.[key] ?? true);

interface SidebarProps {
  /** null là đang ở trang chung (giờ học, cài đặt) nên không mục nào được tô */
  activeCourse: MenuCourse | null;
  onCourseChange: (course: MenuCourse) => void;
  /** Bài đang mở, để ghi vào Gần đây; null nếu chỉ đang ở danh sách */
  place: Place | null;
  /** Đường từ trang này về trang chủ Study Hub */
  root: './' | '../';
}

export function Sidebar({ activeCourse, onCourseChange, place, root }: SidebarProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const isDocked = useDocked();
  const canGoBack = useCanGo('canGoBack');
  const canGoForward = useCanGo('canGoForward');
  const [recent, setRecent] = useLocalStorage<Place[]>('study-hub-recent', []);
  const [showRecent, setShowRecent] = useState(true);

  const { href, title } = place ?? {};
  useEffect(() => {
    if (!href || !title) return;
    // Bài đã có trong danh sách thì giữ nguyên chỗ, để hàng không nhảy khi vừa bấm
    setRecent((list) => (list.some((item) => item.href === href) ? list : [{ href, title }, ...list].slice(0, MAX_RECENT)));
  }, [href, title, setRecent]);

  const close = () => dialogRef.current?.close();
  const collapse = () => {
    if (dialogRef.current?.open) return close();
    setDocked(false);
    requestAnimationFrame(() => document.getElementById(MENU_BUTTON_ID)?.focus());
  };

  const body = (
    <nav aria-label="Môn học" className="flex min-h-full flex-col px-2.5 py-2.5">
      <div className="flex items-center gap-0.5">
        <button type="button" aria-label="Đóng thanh bên" title="Đóng thanh bên" onClick={collapse} className={ICON_BUTTON}>
          <PanelLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" aria-label="Quay lại" title="Quay lại" disabled={!canGoBack} onClick={() => window.history.back()} className={ICON_BUTTON}>
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button type="button" aria-label="Đi tới" title="Đi tới" disabled={!canGoForward} onClick={() => window.history.forward()} className={ICON_BUTTON}>
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <ul className="mt-3 space-y-0.5">
        {COURSES.map(({ id, label, icon: Icon }) => {
          const current = id === activeCourse;
          return (
            <li key={id}>
              <button
                type="button"
                aria-current={current ? 'page' : undefined}
                onClick={() => {
                  close();
                  onCourseChange(id);
                }}
                className={`${ROW} font-medium ${current ? 'bg-brand-tint text-brand-tint-ink' : 'hover:bg-slate-200 dark:hover:bg-slate-800'}`}
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden />
                {label}
              </button>
            </li>
          );
        })}
      </ul>

      {recent.length > 0 && (
        <div className="mt-6">
          <button
            type="button"
            aria-expanded={showRecent}
            onClick={() => setShowRecent(!showRecent)}
            className="flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:text-black dark:text-slate-400 dark:hover:text-white"
          >
            Gần đây
            <ChevronDown className={`h-4 w-4 transition-transform ${showRecent ? '' : '-rotate-90'}`} aria-hidden />
          </button>
          {showRecent && (
            <ul className="space-y-0.5">
              {recent.map((item) => {
                const current = activeCourse !== null && item.href === href;
                return (
                  <li key={item.href}>
                    <a
                      href={root + item.href}
                      title={item.title}
                      aria-current={current ? 'page' : undefined}
                      onClick={close}
                      className={`${ROW} ${current ? 'bg-slate-200 dark:bg-slate-700' : 'hover:bg-slate-200 dark:hover:bg-slate-800'}`}
                    >
                      <span className="truncate">{item.title}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </nav>
  );

  const SURFACE = 'border-r border-slate-200 bg-slate-50 text-black dark:border-slate-800 dark:bg-[#141414] dark:text-white';
  return (
    <>
      {isDocked && <aside className={`sticky top-0 hidden h-dvh w-64 shrink-0 overflow-y-auto overscroll-contain xl:block ${SURFACE}`}>{body}</aside>}
      <dialog
        ref={dialogRef}
        aria-label="Thanh bên"
        // Vùng mờ thuộc về dialog, nên chỉ bấm ra ngoài khung mới trúng chính nó
        onClick={(event) => event.target === event.currentTarget && close()}
        className={`course-menu m-0 h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto overscroll-contain p-0 shadow-xl backdrop:bg-black/50 motion-safe:transition-transform motion-safe:duration-200 motion-safe:starting:open:-translate-x-full ${SURFACE}`}
      >
        {body}
      </dialog>
    </>
  );
}
