import type { ActiveCourse } from '../types/dsa';

/** Số giây học theo ngày (giờ máy, YYYY-MM-DD) và theo môn */
export type StudyTime = Record<string, Partial<Record<ActiveCourse, number>>>;

const KEY = 'study-hub-study-time';

export function dayKey(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function readStudyTime(): StudyTime {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? (data as StudyTime) : {};
  } catch {
    return {};
  }
}

/** Đọc lại trước khi cộng để nhiều tab không ghi đè nhau */
export function addStudyTime(course: ActiveCourse, seconds: number) {
  const data = readStudyTime();
  const today = dayKey();
  data[today] = { ...data[today], [course]: (data[today]?.[course] ?? 0) + seconds };
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Bộ nhớ trình duyệt đầy thì bỏ qua
  }
}

export function totalSeconds(data: StudyTime, course: ActiveCourse): number {
  return Object.values(data).reduce((sum, day) => sum + (day[course] ?? 0), 0);
}

/** "0 phút", "25 phút", "1 giờ 05" */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút`;
  return `${Math.floor(minutes / 60)} giờ ${String(minutes % 60).padStart(2, '0')}`;
}
