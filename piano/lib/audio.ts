import { frequency } from './music';
import { settingsStore } from './storage';

/** Tiếng đàn tổng hợp bằng Web Audio, không cần tải file âm thanh. */

interface Voice {
  gain: GainNode;
  sources: AudioScheduledSourceNode[];
}

let context: AudioContext | null = null;
let master: GainNode;
let noise: AudioBuffer;
const waves = new Map<number, PeriodicWave>();
/** Nốt đang giữ phím */
const held = new Map<number, Voice>();
/** Nốt và tiếng gõ đã hẹn giờ, để dừng được khi bấm Dừng */
const scheduled = new Set<Voice>();

export function audio(): AudioContext {
  if (!context) {
    context = new AudioContext({ latencyHint: 'interactive' });
    master = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.ratio.value = 6;
    master.connect(limiter).connect(context.destination);
    noise = context.createBuffer(1, context.sampleRate * 0.05, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    applyVolume();
  }
  // iPad chỉ cho phát tiếng sau lần chạm đầu tiên
  if (context.state !== 'running') void context.resume();
  return context;
}

function applyVolume() {
  if (context) master.gain.setTargetAtTime(settingsStore.get().volume * 0.9, context.currentTime, 0.01);
}
settingsStore.subscribe(applyVolume);

/** Phím càng thấp càng nhiều họa âm */
function waveFor(ctx: AudioContext, midi: number) {
  const register = Math.floor(midi / 6);
  let wave = waves.get(register);
  if (!wave) {
    const count = midi < 55 ? 18 : midi < 72 ? 12 : 7;
    const imag = new Float32Array(count + 1);
    const shape = [0, 1, 0.62, 0.38, 0.3, 0.2, 0.14, 0.05, 0.08, 0.06];
    for (let k = 1; k <= count; k++) imag[k] = (shape[k] ?? 0.45 / k) * (midi < 55 && k === 1 ? 0.8 : 1);
    wave = ctx.createPeriodicWave(new Float32Array(count + 1), imag);
    waves.set(register, wave);
  }
  return wave;
}

function startVoice(midi: number, when: number, velocity: number): Voice {
  const ctx = audio();
  const f = frequency(midi);
  const gain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const peak = 0.34 * velocity ** 1.4;
  const ring = Math.max(0.7, 2.6 - (midi - 48) * 0.045);

  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + 0.004);
  gain.gain.setTargetAtTime(peak * 0.42, when + 0.01, 0.16);
  gain.gain.setTargetAtTime(0.0001, when + 0.5, ring);

  filter.type = 'lowpass';
  filter.Q.value = 0.4;
  const bright = Math.min(9000, f * (4 + 7 * velocity) + 900);
  filter.frequency.setValueAtTime(bright, when);
  filter.frequency.setTargetAtTime(Math.max(700, f * 2.6), when + 0.02, 0.45);
  filter.connect(gain).connect(master);

  const sources: AudioScheduledSourceNode[] = [-1.6, 1.4].map((detune) => {
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(waveFor(ctx, midi));
    osc.frequency.value = f;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start(when);
    return osc;
  });

  // Tiếng búa gõ vào dây
  const hammer = ctx.createBufferSource();
  const hammerGain = ctx.createGain();
  const band = ctx.createBiquadFilter();
  hammer.buffer = noise;
  band.type = 'bandpass';
  band.frequency.value = Math.min(5000, f * 5);
  hammerGain.gain.setValueAtTime(0.12 * velocity, when);
  hammerGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.035);
  hammer.connect(band).connect(hammerGain).connect(master);
  hammer.start(when);

  const end = when + ring * 7;
  for (const source of sources) source.stop(end);
  return { gain, sources };
}

function stopVoice(voice: Voice, when: number, fade = 0.07) {
  const now = audio().currentTime;
  const at = Math.max(now, when);
  voice.gain.gain.cancelScheduledValues(at);
  voice.gain.gain.setTargetAtTime(0.0001, at, fade);
  for (const source of voice.sources) {
    try {
      source.stop(at + fade * 8);
    } catch {
      // Nguồn âm đã tự dừng
    }
  }
}

export function noteOn(midi: number, velocity = 0.75) {
  noteOff(midi);
  held.set(midi, startVoice(midi, audio().currentTime, velocity));
}

export function noteOff(midi: number) {
  const voice = held.get(midi);
  if (!voice) return;
  held.delete(midi);
  stopVoice(voice, 0);
}

/** Phát một nốt đã định trước lúc bắt đầu và độ dài, tính bằng giây của AudioContext */
export function playNote(midi: number, when: number, duration: number, velocity = 0.7) {
  const voice = startVoice(midi, when, velocity);
  track(voice);
  voice.gain.gain.setTargetAtTime(0.0001, when + duration, 0.07);
  for (const source of voice.sources) source.stop(when + duration + 0.6);
}

export type ClickKind = 'strong' | 'beat' | 'sub';
const CLICK = { strong: [1760, 0.5], beat: [1175, 0.32], sub: [880, 0.14] } as const;

export function playClick(kind: ClickKind, when: number) {
  const ctx = audio();
  const [pitch, level] = CLICK[kind];
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(pitch, when);
  gain.gain.setValueAtTime(level, when);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05);
  osc.connect(gain).connect(master);
  osc.start(when);
  osc.stop(when + 0.06);
  track({ gain, sources: [osc] });
}

function track(voice: Voice) {
  scheduled.add(voice);
  voice.sources[0].onended = () => scheduled.delete(voice);
}

/** Dừng mọi tiếng đã hẹn giờ */
export function silence() {
  if (!context) return;
  const now = context.currentTime;
  for (const voice of scheduled) {
    voice.gain.gain.cancelScheduledValues(0);
    voice.gain.gain.setTargetAtTime(0, now, 0.02);
    for (const source of voice.sources) source.stop(now + 0.15);
  }
  scheduled.clear();
}

/** Đổi mốc thời gian của sự kiện (event.timeStamp) sang lúc người học đang nghe trên đồng hồ âm thanh */
export function heardTime(timeStamp: number) {
  const ctx = audio();
  const latency = ctx.outputLatency || ctx.baseLatency || 0;
  return ctx.currentTime - (performance.now() - timeStamp) / 1000 - latency;
}
