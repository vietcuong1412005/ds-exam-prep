/**
 * Tiếng gảy dây tổng hợp theo thuật toán Karplus–Strong: một chùm nhiễu ngắn chạy vòng trong
 * bộ trễ dài đúng một chu kỳ, mỗi vòng bị lọc bớt tiếng cao nên nghe như dây nylon tắt dần.
 * Hàm thuần, không đụng tới Web Audio, để scripts/validate-guitar.mjs đo được cao độ.
 */
export function pluck(frequency, sampleRate, seconds, { muted = false, seed = 1 } = {}) {
  const total = Math.floor(sampleRate * seconds);
  const out = new Float32Array(total);
  const period = sampleRate / frequency;
  // Bộ lọc trung bình hai mẫu trễ thêm nửa mẫu; phần lẻ còn lại do bộ lọc thông mọi tần bù để dây đúng cao độ
  const smooth = 0.5;
  const length = Math.floor(period - smooth - 0.1);
  const fraction = period - smooth - length;
  const allpass = (1 - fraction) / (1 + fraction);

  let state = seed * 7919 + Math.round(frequency * 10);
  const random = () => {
    state = (state * 1103515245 + 12345) & 0x7fffffff;
    return state / 0x3fffffff - 1;
  };
  const burst = new Float32Array(length);
  let soft = 0;
  for (let i = 0; i < length; i++) {
    soft += 0.42 * (random() - soft);
    burst[i] = soft;
  }
  // Gảy cách ngựa đàn chừng một phần năm dây thì vắng bớt một số họa âm
  const line = new Float32Array(length);
  const gap = Math.max(1, Math.round(length / 5));
  let mean = 0;
  for (let i = 0; i < length; i++) {
    line[i] = burst[i] - 0.85 * burst[(i - gap + length) % length];
    mean += line[i] / length;
  }

  // Dây càng cao tắt càng nhanh
  const decay = muted ? 0.9 : Math.pow(0.001, 1 / (frequency * Math.max(2.2, 5.4 - frequency / 190)));
  let index = 0;
  let previous = 0;
  let lastIn = 0;
  let lastOut = 0;
  let peak = 0;
  for (let i = 0; i < total; i++) {
    const sample = line[index] - (i < length ? mean : 0);
    out[i] = sample;
    const averaged = decay * (0.5 * sample + 0.5 * previous);
    previous = sample;
    lastOut = allpass * averaged + lastIn - allpass * lastOut;
    lastIn = averaged;
    line[index] = lastOut;
    index = index + 1 === length ? 0 : index + 1;
    if (Math.abs(sample) > peak) peak = Math.abs(sample);
  }
  const attack = Math.floor(sampleRate * 0.0015);
  const fade = Math.floor(sampleRate * 0.05);
  for (let i = 0; i < total; i++) out[i] *= (1 / (peak || 1)) * Math.min(1, i / attack) * Math.min(1, (total - i) / fade);
  return out;
}
