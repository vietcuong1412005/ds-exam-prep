/** Partition theo slide của lớp: mốc là phần tử đầu, i quét từ trái, j quét từ phải. */
export interface PartitionRound {
  /** Mảng lúc i và j dừng, trước khi đổi chỗ. */
  before: number[];
  i: number;
  j: number;
  /** i đã gặp hoặc vượt j: hết vòng lặp, tới lúc đặt mốc. */
  crossed: boolean;
}

export function swapped(array: number[], a: number, b: number): number[] {
  const next = [...array];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function tracePartition(input: number[]): { rounds: PartitionRound[]; result: number[]; pivotIndex: number } {
  let array = [...input];
  const pivot = array[0];
  const rounds: PartitionRound[] = [];
  let i = 0;
  let j = array.length;
  for (;;) {
    do i++; while (i < array.length && array[i] < pivot);
    do j--; while (array[j] > pivot);
    const crossed = i >= j;
    rounds.push({ before: array, i, j, crossed });
    if (crossed) return { rounds, result: swapped(array, 0, j), pivotIndex: j };
    array = swapped(array, i, j);
  }
}

export interface Segment {
  start: number;
  length: number;
  /** Vị trí của mốc trong mảng sau khi chia. */
  pivot: number;
}

/** Các đoạn phải chia ở từng tầng đệ quy, và tổng số lần so với mốc (mỗi phần tử khác mốc tính một lần mỗi lần chia). */
export function quickSortLevels(input: number[], pick: (length: number) => number) {
  const levels: Segment[][] = [];
  let comparisons = 0;
  const visit = (array: number[], start: number, depth: number) => {
    if (array.length === 0) return;
    const { result, pivotIndex } = tracePartition(swapped(array, 0, pick(array.length)));
    (levels[depth] ??= []).push({ start, length: array.length, pivot: start + pivotIndex });
    comparisons += array.length - 1;
    visit(result.slice(0, pivotIndex), start, depth + 1);
    visit(result.slice(pivotIndex + 1), start + pivotIndex + 1, depth + 1);
  };
  visit(input, 0, 0);
  return { levels, comparisons };
}
