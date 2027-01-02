import { pluck } from './pluck.js';
import { settingsStore } from './storage';
import { midisOf, type Shape } from './theory.js';

/** Mọi tiếng đều tổng hợp bằng Web Audio, không tải file âm thanh. */

interface Voice {
  gain: GainNode;
  source: AudioScheduledSourceNode;
}

let context: AudioContext | null = null;
let master: GainNode;
let guitar: BiquadFilterNode;
let noise: AudioBuffer;
const buffers = new Map<string, AudioBuffer>();
/** Tiếng đã hẹn giờ, để dừng được khi bấm Dừng */
const scheduled = new Set<Voice>();

export function audio(): AudioContext {
  if (!context) {
    context = new AudioContext({ latencyHint: 'interactive' });
    master = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.ratio.value = 6;
    master.connect(limiter).connect(context.destination);

    // Thùng đàn: dày hơn quanh 110 và 220 Hz, bớt tiếng xì ở trên cao
    guitar = context.createBiquadFilter();
    guitar.type = 'peaking';
    guitar.frequency.value = 115;
    guitar.Q.value = 1.1;
    guitar.gain.value = 4;
    const top = context.createBiquadFilter();
    top.type = 'peaking';
    top.frequency.value = 225;
    top.Q.value = 1.4;
    top.gain.value = 3;
    const air = context.createBiquadFilter();
    air.type = 'lowpass';
    air.frequency.value = 5200;
    guitar.connect(top).connect(air).connect(master);

    noise = context.createBuffer(1, context.sampleRate * 0.25, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    applyVolume();
  }
  // iPad chỉ cho phát tiếng sau lần chạm đầu tiên
  if (context.state !== 'running') void context.resume();
  return context;
}

function applyVolume() {
  if (context) master.gain.setTargetAtTime(settingsStore.get().volume, context.currentTime, 0.01);
}
settingsStore.subscribe(applyVolume);

function bufferFor(ctx: AudioContext, midi: number, muted: boolean) {
  const key = `${midi}${muted}`;
  let buffer = buffers.get(key);
  if (!buffer) {
    const samples = pluck(440 * 2 ** ((midi - 69) / 12), ctx.sampleRate, muted ? 0.25 : 3.5, { muted, seed: midi });
    buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
    buffer.copyToChannel(samples, 0);
    buffers.set(key, buffer);
  }
  return buffer;
}

function track(voice: Voice) {
  scheduled.add(voice);
  voice.source.onended = () => scheduled.delete(voice);
}

/** Gảy một nốt, mốc thời gian tính bằng giây của AudioContext */
export function playNote(midi: number, when: number, duration = 2, velocity = 0.7, muted = false) {
  const ctx = audio();
  const source = ctx.createBufferSource();
  const gain = ctx.createGain();
  source.buffer = bufferFor(ctx, midi, muted);
  const at = Math.max(when, ctx.currentTime);
  gain.gain.setValueAtTime(0.62 * velocity ** 1.3, at);
  gain.gain.setTargetAtTime(0, at + duration, 0.06);
  source.connect(gain).connect(guitar);
  source.start(at);
  source.stop(at + Math.min(duration + 0.5, 3.5));
  track({ gain, source });
}

export interface StrumOptions {
  /** Quạt lên: từ dây 1 về dây trầm, bỏ bớt dây trầm */
  up?: boolean;
  duration?: number;
  velocity?: number;
  muted?: boolean;
  /** Giây giữa hai dây liền nhau */
  spread?: number;
}
export function strum(shape: Shape, when: number, { up = false, duration = 2, velocity = 0.6, muted = false, spread = 0.012 }: StrumOptions = {}) {
  const midis = midisOf(shape);
  const order = up ? midis.slice(-4).reverse() : midis;
  order.forEach((midi, i) => playNote(midi, when + i * spread, duration, velocity * (up ? 0.85 : 1) * (1 - i * 0.03), muted));
  if (muted) burst(when, 1800, 0.05, 0.25 * velocity);
}

function burst(when: number, frequency: number, seconds: number, level: number, type: BiquadFilterType = 'bandpass') {
  const ctx = audio();
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = noise;
  filter.type = type;
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(level, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(when);
  source.stop(when + seconds + 0.02);
  track({ gain, source });
}
function tone(when: number, from: number, to: number, seconds: number, level: number, type: OscillatorType = 'sine') {
  const ctx = audio();
  const source = ctx.createOscillator();
  const gain = ctx.createGain();
  source.type = type;
  source.frequency.setValueAtTime(from, when);
  source.frequency.exponentialRampToValueAtTime(to, when + seconds * 0.6);
  gain.gain.setValueAtTime(level, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + seconds);
  source.connect(gain).connect(master);
  source.start(when);
  source.stop(when + seconds + 0.02);
  track({ gain, source });
}

/** Tiếng gõ thùng đàn bằng cườm tay */
export const thump = (when: number, level = 0.7) => {
  tone(when, 130, 62, 0.2, level);
  burst(when, 320, 0.03, level * 0.35, 'lowpass');
};
/** Tiếng vỗ dây làm phách 2 và 4 */
export const slap = (when: number, level = 0.5) => {
  burst(when, 1500, 0.07, level);
  tone(when, 210, 150, 0.05, level * 0.5, 'triangle');
};
/** Tiếng xập xình của bộ trống jazz */
export const ride = (when: number, level = 0.12) => burst(when, 7000, 0.12, level, 'highpass');

export type ClickKind = 'strong' | 'beat' | 'sub' | 'ghost';
const CLICK = { strong: [1760, 0.5], beat: [1175, 0.32], sub: [880, 0.13], ghost: [660, 0.05] } as const;
export function click(kind: ClickKind, when: number) {
  const [pitch, level] = CLICK[kind];
  tone(when, pitch, pitch * 0.999, 0.05, level, 'triangle');
}

/** Dừng mọi tiếng đã hẹn giờ */
export function silence() {
  if (!context) return;
  const now = context.currentTime;
  for (const { gain, source } of scheduled) {
    gain.gain.cancelScheduledValues(0);
    gain.gain.setTargetAtTime(0, now, 0.02);
    source.stop(now + 0.15);
  }
  scheduled.clear();
}

/** Phát ngay một hay nhiều nốt cùng lúc */
export function sound(midi: number | number[], duration = 1.8) {
  const now = audio().currentTime;
  [midi].flat().forEach((note, i) => playNote(note, now + i * 0.012, duration));
}
export const soundShape = (shape: Shape) => strum(shape, audio().currentTime, { spread: 0.03 });
