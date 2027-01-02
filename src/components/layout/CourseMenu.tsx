import { useRef } from 'react';
import { FlaskConical, GitFork, GraduationCap, Guitar, Languages, Menu, Piano, X } from 'lucide-react';
import type { ActiveCourse } from '../../types/dsa';

/** Piano và Guitar là trang riêng ở /piano/ và /guitar/, dùng chung bảng chọn môn này */
export type MenuCourse = ActiveCourse | 'piano' | 'guitar';

const COURSES: { id: MenuCourse; label: string; icon: typeof Menu }[] = [
  { id: 'dsa', label: 'DSA Exam', icon: GitFork },
  { id: 'ml', label: 'ML Research', icon: FlaskConical },
  { id: 'ielts', label: 'IELTS', icon: Languages },
  { id: 'viva', label: 'Q&A', icon: GraduationCap },
  { id: 'piano', label: 'Piano', icon: Piano },
  { id: 'guitar', label: 'Guitar', icon: Guitar },
];

const ICON_BUTTON =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-700 transition hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800';

interface CourseMenuProps {
  activeCourse: MenuCourse;
  /** Đang ở trang chung (giờ học, cài đặt) thì không mục nào được tô */
  onHubPage: boolean;
  onCourseChange: (course: MenuCourse) => void;
}

/** Nút ba gạch mở bảng chọn môn học bên trái, rộng vừa nội dung và cao hết màn hình. */
export function CourseMenu({ activeCourse, onHubPage, onCourseChange }: CourseMenuProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button
        type="button"
        aria-label="Chọn môn học"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={ICON_BUTTON}
      >
        <Menu className="h-5.5 w-5.5" aria-hidden />
      </button>
      {!onHubPage && <span className="font-bold">{COURSES.find(({ id }) => id === activeCourse)?.label}</span>}

      <dialog
        ref={dialogRef}
        aria-label="Chọn môn học"
        // Vùng mờ thuộc về dialog, nên chỉ bấm ra ngoài khung mới trúng chính nó
        onClick={(e) => e.target === e.currentTarget && close()}
        className="course-menu m-0 h-dvh max-h-none w-max max-w-[85vw] overflow-y-auto overscroll-contain border-r border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-950/50 motion-safe:transition-transform motion-safe:duration-200 motion-safe:starting:open:-translate-x-full dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
      >
        <nav aria-label="Môn học" className="min-h-full px-3 py-2.5">
          <button type="button" aria-label="Đóng" onClick={close} className={ICON_BUTTON}>
            <X className="h-5.5 w-5.5" aria-hidden />
          </button>
          <ul className="mt-3 space-y-1">
            {COURSES.map(({ id, label, icon: Icon }) => {
              const current = !onHubPage && id === activeCourse;
              return (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={current ? 'page' : undefined}
                    onClick={() => {
                      close();
                      onCourseChange(id);
                    }}
                    className={`flex min-h-12 w-full items-center gap-3 whitespace-nowrap rounded-xl pl-3 pr-8 text-left font-semibold transition ${
                      current ? 'bg-indigo-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" aria-hidden />
                    {label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </dialog>
    </>
  );
}
