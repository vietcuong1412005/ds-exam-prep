/** Các phép tính của đồ án hộp giảm tốc, dùng cho hình tương tác trong bài học Q&A. Đơn vị: N, mm, kW, vg/ph. */

const G = 9.81;

export const LIFT = {
  carriageKg: 300,
  loadKg: 400,
  /** Chiều dài khung nâng, hàng đặt ở đầu ngoài cùng */
  armMm: 1200,
  /** Khoảng cách hai cụm con lăn */
  rollerMm: 300,
  friction: 0.01,
  speed: 6,
  rackGearMm: 160,
  motorKw: 1.1,
  motorRpm: 715,
};

/** Lực lên xe nâng khi hàng nặng `loadKg` đặt cách cột `at` mm */
export function liftForces(loadKg = LIFT.loadKg, at = LIFT.armMm, friction = LIFT.friction) {
  const carriage = LIFT.carriageKg * G;
  const load = loadKg * G;
  const weight = carriage + load;
  const roller = (carriage * (LIFT.armMm / 2) + load * at) / LIFT.rollerMm;
  const drag = 2 * roller * friction;
  return { carriage, load, weight, roller, drag, up: weight + drag, down: weight - drag };
}

/** Hiệu suất từng chặng từ động cơ ra thanh răng */
export const STAGES = [
  { name: 'Trục I', loss: 'khớp nối', eff: 0.99 },
  { name: 'Trục II', loss: 'cấp nhanh và ổ', eff: 0.97 * 0.995 },
  { name: 'Trục III', loss: 'cấp chậm và ổ', eff: 0.97 * 0.995 },
  { name: 'Nâng xe', loss: 'ổ và thanh răng', eff: 0.995 * 0.95 },
];

/** Công suất ở động cơ rồi ở từng chặng, kW */
export function powerFlow(loadKg: number) {
  const lifting = (liftForces(loadKg).up * LIFT.speed) / 60000;
  const total = STAGES.reduce((acc, s) => acc * s.eff, 1);
  const flow = [lifting / total];
  for (const stage of STAGES) flow.push(flow[flow.length - 1] * stage.eff);
  return flow;
}

export const TEETH = { z1: 20, z2: 180, z3: 25, z4: 167 };
export const RATIO_FAST = TEETH.z2 / TEETH.z1;
export const RATIO_SLOW = TEETH.z4 / TEETH.z3;

/** Số răng khi giữ khoảng cách trục và đổi mô đun */
export function teethFor(axisMm: number, ratio: number, module: number) {
  const z1 = Math.round((2 * axisMm) / (module * (ratio + 1)));
  const z2 = (2 * axisMm) / module - z1;
  return { z1, z2, ratio: z2 / z1 };
}

export interface ShaftLoad {
  z: number;
  name: string;
  x: number;
  y: number;
  support?: boolean;
}

export interface Shaft {
  name: string;
  loads: ShaftLoad[];
  /** Đoạn truyền mô-men xoắn: [từ, đến, N.mm] */
  torque: [number, number, number][];
}

/** Tải và phản lực lấy theo mục 4.4 và 4.8 của thuyết minh */
export const SHAFTS: Shaft[] = [
  {
    name: 'Trục I',
    loads: [
      { z: 0, name: 'Ổ', x: -243.797, y: -75.0981, support: true },
      { z: 134, name: 'Bánh 1', x: 738.02, y: 268.62 },
      { z: 186, name: 'Ổ', x: -415.475, y: -193.5219, support: true },
      { z: 274.5, name: 'Khớp', x: -78.748, y: 0 },
    ],
    torque: [[134, 274.5, 11070.36]],
  },
  {
    name: 'Trục II',
    loads: [
      { z: 0, name: 'Ổ', x: -2207.7295, y: 653.3439, support: true },
      { z: 65.5, name: 'Bánh 3', x: 3089.3, y: -1124.4 },
      { z: 134, name: 'Bánh 2', x: 738.02, y: 268.62 },
      { z: 186, name: 'Ổ', x: -1619.5905, y: 202.4361, support: true },
    ],
    torque: [[65.5, 134, 96161.02]],
  },
  {
    name: 'Trục III',
    loads: [
      { z: -112.5, name: 'Khớp', x: -968.7024, y: 0 },
      { z: 0, name: 'Ổ', x: -1009.3953, y: -719.9602, support: true },
      { z: 70.5, name: 'Bánh 4', x: 3089.3, y: 1124.4 },
      { z: 196, name: 'Ổ', x: -142.4999, y: -404.4398, support: true },
      { z: 308.5, name: 'Khớp', x: -968.7024, y: 0 },
    ],
    torque: [
      [-112.5, 70.5, 309984.765],
      [70.5, 308.5, -309984.765],
    ],
  },
];

/** Mô-men tại tiết diện cách gốc `z` mm, cộng từ các lực bên trái, và đường kính cần với [σ] = 50 MPa */
export function shaftAt(shaft: Shaft, z: number) {
  let mx = 0;
  let my = 0;
  for (const load of shaft.loads) {
    if (load.z >= z) continue;
    mx += load.y * (z - load.z);
    my += load.x * (z - load.z);
  }
  const torque = shaft.torque.reduce((max, [from, to, t]) => (z >= from && z <= to && Math.abs(t) > Math.abs(max) ? t : max), 0);
  const bending = Math.hypot(mx, my);
  const equivalent = Math.sqrt(bending ** 2 + 0.75 * torque ** 2);
  return { mx, my, bending, torque, diameter: Math.cbrt(equivalent / (0.1 * 50)) };
}

/** Then 18×11 của bánh răng 4 khi dài `length` mm */
export function keyStress(length: number) {
  const working = length - 18;
  const force = (2 * 619969.53) / 60;
  return { working, crush: force / (working * (11 - 7)), shear: force / (working * 18) };
}

export const BEARINGS = [
  { code: '305', shaft: 'Trục I', bore: 25, outer: 62, c: 17.6, q: 676.1925, rpm: 715 },
  { code: '306', shaft: 'Trục II', bore: 30, outer: 72, c: 22, q: 2302.3744, rpm: 715 / 9 },
  { code: '311', shaft: 'Trục III', bore: 55, outer: 120, c: 56, q: 3033.4755, rpm: 715 / 60.12 },
];
export const NEEDED_HOURS = 12000;

/** Tuổi thọ tính toán của ổ bi, giờ */
export function bearingHours(bearing: (typeof BEARINGS)[number], loadFactor: number) {
  return (1e6 * ((bearing.c * 1000) / (bearing.q * loadFactor)) ** 3) / (60 * bearing.rpm);
}

/** Kích thước để vẽ mức dầu, mm tính từ đáy trong của hộp */
export const OIL = { min: 56, max: 93, gear4Low: 40, gear4Radius: 211.25, gear2Low: 114.75, toothHeight: 5.63 };
