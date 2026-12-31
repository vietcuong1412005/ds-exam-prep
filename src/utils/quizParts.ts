const WHOLE_LIMIT = 15;
const PART_SIZE = 10;

/** Bộ tối đa 15 câu giữ nguyên. Bộ lớn hơn chia đều thành các phần khoảng 10 câu. */
export function splitIntoParts<T>(items: T[]): T[][] {
  if (items.length <= WHOLE_LIMIT) return [items];
  const count = Math.round(items.length / PART_SIZE);
  return Array.from({ length: count }, (_, i) =>
    items.slice(Math.floor((i * items.length) / count), Math.floor(((i + 1) * items.length) / count))
  );
}
