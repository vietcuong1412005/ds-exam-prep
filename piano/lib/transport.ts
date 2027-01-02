import { audio, playClick, playNote, silence, type ClickKind } from './audio';

/**
 * Bộ đếm phách chạy theo đồng hồ của Web Audio: hẹn trước các tiếng trong khoảng gần,
 * nên nhịp không trôi dù trang đang vẽ nặng. Mỗi lúc chỉ có một bộ chạy.
 */
const TICK_MS = 25;
const AHEAD = 0.12;
/** Tab bị ẩn thì trình duyệt chỉ gọi hẹn giờ mỗi giây một lần */
const AHEAD_HIDDEN = 1.5;

export interface Cue {
  beat: number;
  click?: ClickKind;
  notes?: { midi: number; beats: number; velocity?: number }[];
}

export interface TransportOptions {
  bpm: number;
  /** Trả về việc cần làm thứ i, null là hết */
  cue: (index: number) => Cue | null;
  /** Gọi khi tới lúc nghe thấy việc thứ i */
  onCue?: (cue: Cue, index: number) => void;
  /** Hết bài */
  onEnd?: () => void;
  /** Dừng vì bất kỳ lý do nào: hết bài, bấm Dừng, hoặc phần khác bắt đầu phát */
  onStop?: () => void;
}

let active: Transport | null = null;

export class Transport {
  private timer = 0;
  private frame = 0;
  private index = 0;
  /** Giây trên đồng hồ âm thanh ứng với phách đang hẹn gần nhất */
  private anchorTime: number;
  private anchorBeat = 0;
  private finished = false;
  private stopped = false;
  private pending: { time: number; cue: Cue; index: number }[] = [];
  private bpm: number;

  constructor(private options: TransportOptions) {
    active?.stop();
    active = this;
    this.bpm = options.bpm;
    this.anchorTime = audio().currentTime + 0.15;
    // Phách đếm trước có thể là số âm
    this.anchorBeat = options.cue(0)?.beat ?? 0;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), TICK_MS);
    this.frame = requestAnimationFrame(this.draw);
  }

  /** Giây trên đồng hồ âm thanh của một phách */
  timeOf(beat: number) {
    return this.anchorTime + ((beat - this.anchorBeat) * 60) / this.bpm;
  }

  /** Phách người học đang nghe, có phần lẻ */
  get beat() {
    const ctx = audio();
    return this.anchorBeat + ((ctx.currentTime - (ctx.outputLatency || 0) - this.anchorTime) * this.bpm) / 60;
  }

  setBpm(bpm: number) {
    if (bpm === this.bpm) return;
    const last = this.pending.at(-1);
    if (last) {
      this.anchorTime = last.time;
      this.anchorBeat = last.cue.beat;
    }
    this.bpm = bpm;
  }

  private tick() {
    const now = audio().currentTime;
    const ahead = document.hidden ? AHEAD_HIDDEN : AHEAD;
    while (!this.finished) {
      const cue = this.options.cue(this.index);
      if (!cue) {
        this.finished = true;
        break;
      }
      const time = this.timeOf(cue.beat);
      if (time > now + ahead) break;
      if (cue.click) playClick(cue.click, time);
      for (const note of cue.notes ?? []) playNote(note.midi, time, (note.beats * 60) / this.bpm, note.velocity);
      // Giữ mốc theo phách vừa hẹn để đổi tốc độ giữa chừng không bị nhảy
      this.anchorTime = time;
      this.anchorBeat = cue.beat;
      this.pending.push({ time, cue, index: this.index });
      this.index++;
    }
  }

  private draw = () => {
    const ctx = audio();
    const heard = ctx.currentTime - (ctx.outputLatency || 0);
    while (this.pending.length && this.pending[0].time <= heard) {
      const { cue, index } = this.pending.shift()!;
      this.options.onCue?.(cue, index);
      if (this.stopped) return;
    }
    if (this.finished && !this.pending.length) {
      this.options.onEnd?.();
      this.stop(false);
      return;
    }
    this.frame = requestAnimationFrame(this.draw);
  };

  stop(cut = true) {
    if (this.stopped) return;
    this.stopped = true;
    window.clearInterval(this.timer);
    cancelAnimationFrame(this.frame);
    if (active === this) {
      if (cut) silence();
      active = null;
    }
    this.options.onStop?.();
  }
}
