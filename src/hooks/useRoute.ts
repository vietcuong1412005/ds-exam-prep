import { useSyncExternalStore } from 'react';

/**
 * Mỗi mục có địa chỉ riêng sau dấu #, ví dụ `#/q-a/bai/thanh-rang`, nên nút quay lại của trình duyệt,
 * tải lại trang và lưu dấu trang đều về đúng chỗ. GitHub Pages là trang tĩnh nên phải dùng phần sau dấu #.
 */
export interface Route {
  path: string;
  /** Mục của môn học đang mở, giữ nguyên khi xem Thời gian học hay Cài đặt để bài đang làm không mất */
  coursePath: string;
  /** Mục ngay trước đó trong lịch sử trình duyệt */
  from: string | null;
  /** Cần cuộn tới đâu sau khi đổi mục; null là giữ nguyên */
  scrollTo: number | null;
}

/** Trang chung của Study Hub, nằm ngoài các môn */
export const HUB_PATHS = ['thoi-gian-hoc', 'cai-dat'];

const SCROLL_KEY = 'study-hub-scroll';
const readHash = () => window.location.hash.replace(/^#?\/?/, '').replace(/\/+$/, '');
const toHash = (path: string) => `#/${path}`;

function readScroll(): Record<string, number> {
  try {
    return JSON.parse(sessionStorage.getItem(SCROLL_KEY) ?? '{}');
  } catch {
    return {};
  }
}

const COURSE_PATHS: Record<string, string> = { dsa: 'dsa', ml: 'ml', ielts: 'ielts', viva: 'q-a' };

/** Mở web mà địa chỉ không ghi mục nào thì vào môn học lần trước */
function lastCoursePath() {
  try {
    return COURSE_PATHS[JSON.parse(localStorage.getItem('study-hub-active-course') ?? '')] ?? 'dsa';
  } catch {
    return 'dsa';
  }
}

// Chỗ đang đọc dở của từng mục
const scrolls = readScroll();
const listeners = new Set<() => void>();

function firstRoute(): Route {
  const path = readHash() || lastCoursePath();
  window.history.scrollRestoration = 'manual';
  const from: string | null = window.history.state?.from ?? null;
  window.history.replaceState({ from }, '', toHash(path));
  const [entry] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return {
    path,
    coursePath: HUB_PATHS.includes(path) ? lastCoursePath() : path,
    from,
    scrollTo: entry?.type === 'navigate' ? null : (scrolls[path] ?? null),
  };
}

let route = firstRoute();

function show(path: string, scrollTo: number | null) {
  route = {
    path,
    coursePath: HUB_PATHS.includes(path) ? route.coursePath : path,
    from: window.history.state?.from ?? null,
    scrollTo,
  };
  listeners.forEach((listener) => listener());
}

function sync() {
  const path = readHash() || lastCoursePath();
  if (path === route.path) return;
  scrolls[route.path] = window.scrollY;
  show(path, scrolls[path] ?? 0);
}

window.addEventListener('popstate', sync);
window.addEventListener('hashchange', sync);
window.addEventListener('pagehide', () => {
  scrolls[route.path] = window.scrollY;
  try {
    sessionStorage.setItem(SCROLL_KEY, JSON.stringify(scrolls));
  } catch {
    // Không lưu được thì lần sau mở từ đầu trang
  }
});

interface NavigateOptions {
  /** Thay địa chỉ hiện tại, không thêm bước quay lại */
  replace?: boolean;
  /** Mặc định về đầu trang */
  scrollTo?: number | null;
}

/** Mở một mục, ví dụ `navigate('dsa/ly-thuyet/quick-sort')`. */
export function navigate(path: string, { replace = false, scrollTo = 0 }: NavigateOptions = {}) {
  if (path === route.path) {
    if (scrollTo !== null) window.scrollTo({ top: scrollTo, behavior: 'instant' });
    return;
  }
  scrolls[route.path] = window.scrollY;
  if (replace) window.history.replaceState({ from: route.from }, '', toHash(path));
  else window.history.pushState({ from: route.path }, '', toHash(path));
  show(path, scrollTo);
}

/** Nút quay lại trong trang: về mục cha, đúng chỗ vừa bấm. */
export function goUp(parent: string) {
  if (route.from === parent) window.history.back();
  else navigate(parent, { scrollTo: scrolls[parent] ?? 0 });
}

export function useRoute(): Route {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => route
  );
}

/** Các phần của địa chỉ môn học, ví dụ ['q-a', 'bai', 'thanh-rang'] */
export function useCourseSegments() {
  return useRoute().coursePath.split('/');
}
