import { useEffect } from 'react';
import type { ActiveCourse } from '../types/dsa';
import { addStudyTime } from '../utils/studyTime';

const TICK_MS = 5_000;
/** Không chạm, cuộn hay gõ quá lâu thì coi như đã rời máy */
const IDLE_MS = 5 * 60_000;
const ACTIVITY = ['pointerdown', 'pointermove', 'keydown', 'scroll', 'touchstart', 'wheel'] as const;

/** Cộng thời gian học cho môn đang mở, chỉ khi trang đang hiện và người học còn thao tác. */
export function useStudyTimer(course: ActiveCourse | null) {
  useEffect(() => {
    if (!course) return;
    let last = Date.now();
    let lastActive = last;
    const markActive = () => {
      lastActive = Date.now();
    };
    const targets = new Set<EventTarget>();
    const listen = (target: EventTarget) => {
      if (targets.has(target)) return;
      targets.add(target);
      for (const type of ACTIVITY) target.addEventListener(type, markActive, { capture: true, passive: true });
    };

    const flush = () => {
      const now = Date.now();
      // Máy ngủ hoặc tab bị dừng: khoảng trống dài không tính là học
      const elapsed = now - last;
      last = now;
      if (elapsed > 0 && elapsed <= TICK_MS * 3 && now - lastActive < IDLE_MS) addStudyTime(course, elapsed / 1000);
    };

    const tick = () => {
      // Phần ML nằm trong iframe cùng nguồn, thao tác bên trong không nổi lên trang cha
      const frame = document.querySelector('iframe')?.contentDocument;
      if (frame) listen(frame);
      if (document.visibilityState === 'visible') flush();
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
      else {
        last = Date.now();
        markActive();
      }
    };

    listen(window);
    document.addEventListener('visibilitychange', onVisibility);
    const timer = window.setInterval(tick, TICK_MS);
    return () => {
      if (document.visibilityState === 'visible') flush();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      for (const target of targets) {
        for (const type of ACTIVITY) target.removeEventListener(type, markActive, { capture: true });
      }
    };
  }, [course]);
}
