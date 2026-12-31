export interface GraphNodeDef {
  id: string;
  x: number;
  y: number;
}

export interface GraphEdgeDef {
  from: string;
  to: string;
}

export interface GraphPreset {
  id: string;
  label: string;
  directed: boolean;
  nodes: GraphNodeDef[];
  edges: GraphEdgeDef[];
}

export interface GraphStep {
  activeNode: string | null;
  activeEdge: [string, string] | null;
  visitedNodes: string[];
  frontier: string[]; // Queue (Front -> Rear) for BFS, Stack (Bottom -> Top) for DFS
  visitOrder: string[];
  message: string;
}

export const GRAPH_PRESETS: GraphPreset[] = [
  {
    id: 'undirected-7',
    label: 'Đồ thị vô hướng (A–G, có chu trình)',
    directed: false,
    nodes: [
      { id: 'A', x: 110, y: 165 },
      { id: 'B', x: 245, y: 75 },
      { id: 'C', x: 245, y: 255 },
      { id: 'D', x: 395, y: 75 },
      { id: 'E', x: 395, y: 175 },
      { id: 'F', x: 395, y: 275 },
      { id: 'G', x: 540, y: 165 },
    ],
    edges: [
      { from: 'A', to: 'B' },
      { from: 'A', to: 'C' },
      { from: 'B', to: 'D' },
      { from: 'B', to: 'E' },
      { from: 'C', to: 'E' },
      { from: 'C', to: 'F' },
      { from: 'D', to: 'G' },
      { from: 'E', to: 'G' },
      { from: 'F', to: 'G' },
    ],
  },
  {
    id: 'directed-6',
    label: 'Đồ thị có hướng (0–5)',
    directed: true,
    nodes: [
      { id: '0', x: 105, y: 165 },
      { id: '1', x: 255, y: 75 },
      { id: '2', x: 255, y: 255 },
      { id: '3', x: 410, y: 75 },
      { id: '4', x: 410, y: 255 },
      { id: '5', x: 545, y: 165 },
    ],
    edges: [
      { from: '0', to: '1' },
      { from: '0', to: '2' },
      { from: '1', to: '3' },
      { from: '1', to: '4' },
      { from: '2', to: '4' },
      { from: '3', to: '5' },
      { from: '4', to: '3' },
      { from: '4', to: '5' },
    ],
  },
  {
    id: 'tree-7',
    label: 'Cây nhị phân 7 đỉnh (Đề 50 câu - Q45)',
    directed: false,
    nodes: [
      { id: '1', x: 320, y: 55 },
      { id: '2', x: 185, y: 155 },
      { id: '3', x: 455, y: 155 },
      { id: '4', x: 115, y: 265 },
      { id: '5', x: 255, y: 265 },
      { id: '6', x: 385, y: 265 },
      { id: '7', x: 525, y: 265 },
    ],
    edges: [
      { from: '1', to: '2' },
      { from: '1', to: '3' },
      { from: '2', to: '4' },
      { from: '2', to: '5' },
      { from: '3', to: '6' },
      { from: '3', to: '7' },
    ],
  },
];

function buildAdjacency(graph: GraphPreset): Record<string, string[]> {
  const adj: Record<string, string[]> = {};
  for (const n of graph.nodes) adj[n.id] = [];
  for (const e of graph.edges) {
    adj[e.from].push(e.to);
    if (!graph.directed) {
      adj[e.to].push(e.from);
    }
  }
  for (const k of Object.keys(adj)) {
    adj[k].sort();
  }
  return adj;
}

export function generateBfsSteps(graph: GraphPreset, startId: string): GraphStep[] {
  const adj = buildAdjacency(graph);
  const steps: GraphStep[] = [];
  const visited = new Set<string>();
  const queue: string[] = [];
  const visitOrder: string[] = [];

  visited.add(startId);
  queue.push(startId);

  steps.push({
    activeNode: startId,
    activeEdge: null,
    visitedNodes: Array.from(visited),
    frontier: [...queue],
    visitOrder: [],
    message: `[BFS] Khởi tạo: đánh dấu đỉnh ${startId} đã thăm và đẩy vào Queue (FIFO).`,
  });

  while (queue.length > 0) {
    const u = queue.shift()!;
    visitOrder.push(u);

    steps.push({
      activeNode: u,
      activeEdge: null,
      visitedNodes: Array.from(visited),
      frontier: [...queue],
      visitOrder: [...visitOrder],
      message: `[BFS] Lấy đỉnh ${u} ở ĐẦU Queue (dequeue) → ghi vào kết quả duyệt và xét các đỉnh kề: [${adj[u].join(', ') || 'không có'}].`,
    });

    for (const v of adj[u]) {
      if (!visited.has(v)) {
        visited.add(v);
        queue.push(v);
        steps.push({
          activeNode: u,
          activeEdge: [u, v],
          visitedNodes: Array.from(visited),
          frontier: [...queue],
          visitOrder: [...visitOrder],
          message: `[BFS] Xét cạnh (${u} → ${v}): đỉnh ${v} chưa thăm → đánh dấu visited và đẩy ${v} vào CUỐI Queue.`,
        });
      } else {
        steps.push({
          activeNode: u,
          activeEdge: [u, v],
          visitedNodes: Array.from(visited),
          frontier: [...queue],
          visitOrder: [...visitOrder],
          message: `[BFS] Xét cạnh (${u} → ${v}): đỉnh ${v} đã được đánh dấu trước đó → bỏ qua.`,
        });
      }
    }
  }

  steps.push({
    activeNode: null,
    activeEdge: null,
    visitedNodes: Array.from(visited),
    frontier: [],
    visitOrder: [...visitOrder],
    message: `[BFS] Queue rỗng — Hoàn tất duyệt theo chiều rộng! Thứ tự: ${visitOrder.join(' → ')}.`,
  });

  return steps;
}

export function generateDfsSteps(graph: GraphPreset, startId: string): GraphStep[] {
  const adj = buildAdjacency(graph);
  const steps: GraphStep[] = [];
  const visited = new Set<string>();
  const stack: string[] = [startId];
  const visitOrder: string[] = [];

  steps.push({
    activeNode: startId,
    activeEdge: null,
    visitedNodes: [],
    frontier: [...stack],
    visitOrder: [],
    message: `[DFS] Khởi tạo: đẩy đỉnh bắt đầu ${startId} vào Stack (LIFO).`,
  });

  while (stack.length > 0) {
    const u = stack.pop()!;

    if (visited.has(u)) {
      steps.push({
        activeNode: u,
        activeEdge: null,
        visitedNodes: Array.from(visited),
        frontier: [...stack],
        visitOrder: [...visitOrder],
        message: `[DFS] Pop đỉnh ${u} khỏi Stack, nhưng ${u} đã thăm trước đó → bỏ qua.`,
      });
      continue;
    }

    visited.add(u);
    visitOrder.push(u);

    const neighbors = adj[u];
    steps.push({
      activeNode: u,
      activeEdge: null,
      visitedNodes: Array.from(visited),
      frontier: [...stack],
      visitOrder: [...visitOrder],
      message: `[DFS] Pop đỉnh ${u} ở ĐỈNH Stack → đánh dấu đã thăm và xét các đỉnh kề: [${neighbors.join(', ') || 'không có'}].`,
    });

    // Push in reverse order so top of stack is the lexicographically smallest neighbor
    const unvisited = neighbors.filter((v) => !visited.has(v));
    for (let i = unvisited.length - 1; i >= 0; i--) {
      const v = unvisited[i];
      stack.push(v);
      steps.push({
        activeNode: u,
        activeEdge: [u, v],
        visitedNodes: Array.from(visited),
        frontier: [...stack],
        visitOrder: [...visitOrder],
        message: `[DFS] Cạnh (${u} → ${v}): đỉnh ${v} chưa thăm → đẩy ${v} lên ĐỈNH Stack để ưu tiên đi sâu.`,
      });
    }
  }

  steps.push({
    activeNode: null,
    activeEdge: null,
    visitedNodes: Array.from(visited),
    frontier: [],
    visitOrder: [...visitOrder],
    message: `[DFS] Stack rỗng — Hoàn tất duyệt theo chiều sâu! Thứ tự: ${visitOrder.join(' → ')}.`,
  });

  return steps;
}
