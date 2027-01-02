import { useSyncExternalStore } from 'react';

/**
 * Địa chỉ trong phân hệ Piano, ví dụ `#/bai/I-8.1`. Tách khỏi src/hooks/useRoute.ts vì hook đó
 * luôn đưa địa chỉ trống về môn học gần nhất của Study Hub.
 */
const read = () => decodeURIComponent(window.location.hash.replace(/^#?\/?/, '').replace(/\/+$/, ''));

let path = read();
const scrolls = new Map<string, number>();
const listeners = new Set<() => void>();

window.history.scrollRestoration = 'manual';

function show(next: string, scrollTo: number) {
  path = next;
  listeners.forEach((listener) => listener());
  // Đợi React vẽ xong trang mới rồi mới cuộn
  requestAnimationFrame(() => window.scrollTo({ top: scrollTo, behavior: 'instant' }));
}

function sync() {
  const next = read();
  if (next === path) return;
  scrolls.set(path, window.scrollY);
  show(next, scrolls.get(next) ?? 0);
}
window.addEventListener('popstate', sync);
window.addEventListener('hashchange', sync);

export const href = (to: string) => `#/${to}`;

export function navigate(to: string, { replace = false, keepScroll = false } = {}) {
  if (to === path) return;
  scrolls.set(path, window.scrollY);
  if (replace) window.history.replaceState(null, '', href(to));
  else window.history.pushState(null, '', href(to));
  show(to, keepScroll ? window.scrollY : 0);
}

export function useSegments(): string[] {
  const current = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => path
  );
  return current.split('/');
}
