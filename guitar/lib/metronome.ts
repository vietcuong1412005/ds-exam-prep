import type { ClickKind } from './audio';

export const TIMES = ['4/4', '3/4', '2/4'] as const;
export type Time = (typeof TIMES)[number];
export const ACCENTS = [
  { id: 'phach', label: 'Từng phách' },
  { id: 'chia', label: 'Chia nhỏ phách' },
  { id: 'muoi-sau', label: '16 nốt' },
  { id: 'backbeat', label: 'Backbeat (2 và 4)' },
  { id: 'bossa', label: 'Bossa Nova' },
] as const;
export type Accent = (typeof ACCENTS)[number]['id'];

export interface Click {
  beat: number;
  kind: ClickKind;
}

/** Clave bossa: 5 tiếng nhấn trong 16 bước, trải trên hai ô nhịp */
export const BOSSA_CLAVE = [0, 3, 6, 10, 13];

export const beatsOf = (time: Time) => Number(time[0]);

/** Kiểu nhấn nào không hợp với nhịp và cách chia phách đang chọn; trả về lý do để hiện cho người học */
export function clash(accent: Accent, time: Time, split: number): string | null {
  if (accent === 'bossa' && time === '3/4') return 'Bossa Nova chỉ đi với nhịp 4/4 hoặc 2/4.';
  if ((accent === 'bossa' || accent === 'muoi-sau') && split === 3) return 'Mẫu chia ba không khớp với kiểu nhấn chia bốn.';
  return null;
}

/** Các tiếng gõ trong hai ô nhịp */
export function clicksFor(time: Time, accent: Accent, split = 2): Click[] {
  const beats = beatsOf(time);
  const total = beats * 2;
  if (accent === 'bossa') {
    const unit = total / 16;
    return Array.from({ length: 16 }, (_, i) => ({ beat: i * unit, kind: BOSSA_CLAVE.includes(i) ? 'strong' : 'ghost' }));
  }
  const step = accent === 'chia' ? split : accent === 'muoi-sau' ? 4 : 1;
  return Array.from({ length: total * step }, (_, i) => {
    const beat = i / step;
    const inBar = beat % beats;
    if (!Number.isInteger(beat)) return { beat, kind: 'sub' as const };
    if (accent === 'backbeat') return { beat, kind: inBar % 2 === 1 || (time === '3/4' && inBar === 2) ? ('strong' as const) : ('sub' as const) };
    return { beat, kind: inBar === 0 ? ('strong' as const) : ('beat' as const) };
  });
}
