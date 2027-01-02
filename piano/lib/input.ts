import { useEffect, useSyncExternalStore } from 'react';
import { audio, noteOff, noteOn } from './audio';
import { settingsStore } from './storage';

/** Nơi gom phím bấm từ chuột, màn hình cảm ứng, bàn phím máy tính và đàn MIDI. */

type Source = 'screen' | 'computer' | 'midi';
type PressListener = (midi: number, timeStamp: number) => void;

let pressed: ReadonlySet<number> = new Set();
const pressListeners = new Set<PressListener>();
const viewListeners = new Set<() => void>();
const notify = () => viewListeners.forEach((listener) => listener());

export function press(midi: number, source: Source, velocity = 0.75, timeStamp = performance.now()) {
  if (source !== 'midi' || settingsStore.get().midiSound) noteOn(midi, velocity);
  pressed = new Set(pressed).add(midi);
  notify();
  pressListeners.forEach((listener) => listener(midi, timeStamp));
}

export function release(midi: number) {
  noteOff(midi);
  if (!pressed.has(midi)) return;
  const next = new Set(pressed);
  next.delete(midi);
  pressed = next;
  notify();
}

export function usePressed() {
  return useSyncExternalStore(
    (listener) => {
      viewListeners.add(listener);
      return () => viewListeners.delete(listener);
    },
    () => pressed
  );
}

/** Gọi handler mỗi lần có phím được bấm xuống; truyền null để ngừng nghe */
export function useNotePress(handler: PressListener | null) {
  useEffect(() => {
    if (!handler) return;
    pressListeners.add(handler);
    return () => {
      pressListeners.delete(handler);
    };
  }, [handler]);
}

/**
 * Bàn phím máy tính: hàng ZXCV là quãng tám C3, hàng QWERTY là C4 trở lên, phím đen ở hàng ngay trên.
 * Dùng event.code (vị trí phím) nên bộ gõ tiếng Việt không làm sai nốt.
 */
export const COMPUTER_KEYS: Record<string, number> = {
  KeyZ: 48, KeyS: 49, KeyX: 50, KeyD: 51, KeyC: 52, KeyV: 53, KeyG: 54, KeyB: 55, KeyH: 56, KeyN: 57, KeyJ: 58, KeyM: 59,
  KeyQ: 60, Digit2: 61, KeyW: 62, Digit3: 63, KeyE: 64, KeyR: 65, Digit5: 66, KeyT: 67, Digit6: 68, KeyY: 69, Digit7: 70, KeyU: 71,
  KeyI: 72, Digit9: 73, KeyO: 74, Digit0: 75, KeyP: 76, BracketLeft: 77, Equal: 78, BracketRight: 79,
};

export const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && (target.isContentEditable || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement || (target instanceof HTMLInputElement && !['checkbox', 'range', 'button'].includes(target.type)));

export function useComputerKeyboard() {
  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
      const midi = COMPUTER_KEYS[event.code];
      if (midi === undefined) return;
      event.preventDefault();
      press(midi, 'computer', 0.75, event.timeStamp);
    };
    const up = (event: KeyboardEvent) => {
      const midi = COMPUTER_KEYS[event.code];
      if (midi !== undefined) release(midi);
    };
    // Chuyển sang cửa sổ khác thì không nhận được lúc nhả phím
    const releaseAll = () => pressed.forEach(release);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', releaseAll);
      releaseAll();
    };
  }, []);
}

// Đàn MIDI

export type MidiStatus = 'unsupported' | 'idle' | 'asking' | 'denied' | 'waiting' | 'connected';
interface MidiState {
  status: MidiStatus;
  devices: string[];
}

let midiState: MidiState = { status: 'requestMIDIAccess' in navigator ? 'idle' : 'unsupported', devices: [] };
let access: MIDIAccess | null = null;
const midiListeners = new Set<() => void>();
function setMidi(next: MidiState) {
  midiState = next;
  midiListeners.forEach((listener) => listener());
}

function onMidiMessage(event: MIDIMessageEvent) {
  const data = event.data;
  if (!data || data.length < 3) return;
  const [status, midi, velocity] = data;
  const command = status & 0xf0;
  if (command === 0x90 && velocity > 0) press(midi, 'midi', 0.25 + (velocity / 127) * 0.75, event.timeStamp);
  else if (command === 0x80 || command === 0x90) release(midi);
}

function refreshDevices() {
  if (!access) return;
  const inputs = [...access.inputs.values()].filter((input) => input.state === 'connected');
  for (const input of inputs) input.onmidimessage = onMidiMessage;
  setMidi({ status: inputs.length ? 'connected' : 'waiting', devices: inputs.map((input) => input.name ?? 'Đàn MIDI') });
}

export async function connectMidi() {
  if (midiState.status === 'unsupported' || midiState.status === 'asking') return;
  setMidi({ status: 'asking', devices: [] });
  try {
    access = await navigator.requestMIDIAccess();
    access.onstatechange = refreshDevices;
    refreshDevices();
    audio();
  } catch {
    setMidi({ status: 'denied', devices: [] });
  }
}

/** Lần trước đã cho phép thì tự kết nối, không hỏi lại */
export async function reconnectMidi() {
  if (midiState.status !== 'idle') return;
  try {
    const permission = await navigator.permissions.query({ name: 'midi' as PermissionName });
    if (permission.state === 'granted') await connectMidi();
  } catch {
    // Trình duyệt không cho hỏi quyền thì chờ người học bấm nút
  }
}

export function useMidi() {
  return useSyncExternalStore(
    (listener) => {
      midiListeners.add(listener);
      return () => midiListeners.delete(listener);
    },
    () => midiState
  );
}
