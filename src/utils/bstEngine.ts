export interface BstNode {
  value: number;
  left: BstNode | null;
  right: BstNode | null;
}

export interface BstStep {
  tree: BstNode | null;
  activeNode: number | null;
  secondaryNode?: number | null;
  visitedNodes: number[];
  pathNodes: number[];
  highlightTarget?: number | null;
  output?: number[];
  message: string;
}

export interface PositionedNode {
  value: number;
  x: number;
  y: number;
  parentX?: number;
  parentY?: number;
}

export function cloneTree(node: BstNode | null): BstNode | null {
  if (!node) return null;
  return {
    value: node.value,
    left: cloneTree(node.left),
    right: cloneTree(node.right),
  };
}

export function insertPure(root: BstNode | null, value: number): BstNode {
  if (!root) return { value, left: null, right: null };
  if (value < root.value) {
    return { ...root, left: insertPure(root.left, value) };
  }
  if (value > root.value) {
    return { ...root, right: insertPure(root.right, value) };
  }
  return root;
}

export function buildTreeFromArray(values: number[]): BstNode | null {
  let root: BstNode | null = null;
  for (const v of values) {
    root = insertPure(root, v);
  }
  return root;
}

export function generateInsertSteps(
  root: BstNode | null,
  value: number
): { steps: BstStep[]; finalTree: BstNode | null } {
  const steps: BstStep[] = [];
  const path: number[] = [];

  if (!root) {
    const newTree: BstNode = { value, left: null, right: null };
    steps.push({
      tree: null,
      activeNode: null,
      visitedNodes: [],
      pathNodes: [],
      message: `Cây đang rỗng. Chuẩn bị chèn khóa ${value} làm nút gốc (root).`,
    });
    steps.push({
      tree: cloneTree(newTree),
      activeNode: value,
      visitedNodes: [value],
      pathNodes: [value],
      highlightTarget: value,
      message: `Đã chèn ${value} làm gốc của Binary Search Tree.`,
    });
    return { steps, finalTree: newTree };
  }

  steps.push({
    tree: cloneTree(root),
    activeNode: root.value,
    visitedNodes: [],
    pathNodes: [],
    message: `Bắt đầu chèn khóa ${value} từ nút gốc ${root.value}.`,
  });

  let cur: BstNode | null = root;
  while (cur) {
    path.push(cur.value);
    if (value === cur.value) {
      steps.push({
        tree: cloneTree(root),
        activeNode: cur.value,
        visitedNodes: [...path],
        pathNodes: [...path],
        message: `Khóa ${value} đã tồn tại tại nút ${cur.value}. BST chuẩn không chèn khóa trùng lặp.`,
      });
      return { steps, finalTree: root };
    }

    if (value < cur.value) {
      steps.push({
        tree: cloneTree(root),
        activeNode: cur.value,
        visitedNodes: [...path],
        pathNodes: [...path],
        message: `So sánh ${value} < ${cur.value} → rẽ sang cây con TRÁI của ${cur.value}.`,
      });
      if (!cur.left) {
        const finalTree = insertPure(root, value);
        steps.push({
          tree: cloneTree(finalTree),
          activeNode: value,
          visitedNodes: [...path, value],
          pathNodes: [...path, value],
          highlightTarget: value,
          message: `Con trái của ${cur.value} đang NULL → tạo nút mới ${value} gắn vào con trái của ${cur.value}.`,
        });
        return { steps, finalTree };
      }
      cur = cur.left;
    } else {
      steps.push({
        tree: cloneTree(root),
        activeNode: cur.value,
        visitedNodes: [...path],
        pathNodes: [...path],
        message: `So sánh ${value} > ${cur.value} → rẽ sang cây con PHẢI của ${cur.value}.`,
      });
      if (!cur.right) {
        const finalTree = insertPure(root, value);
        steps.push({
          tree: cloneTree(finalTree),
          activeNode: value,
          visitedNodes: [...path, value],
          pathNodes: [...path, value],
          highlightTarget: value,
          message: `Con phải của ${cur.value} đang NULL → tạo nút mới ${value} gắn vào con phải của ${cur.value}.`,
        });
        return { steps, finalTree };
      }
      cur = cur.right;
    }
  }

  return { steps, finalTree: root };
}

function deletePure(root: BstNode | null, value: number): BstNode | null {
  if (!root) return null;
  if (value < root.value) return { ...root, left: deletePure(root.left, value) };
  if (value > root.value) return { ...root, right: deletePure(root.right, value) };
  if (!root.left) return root.right;
  if (!root.right) return root.left;
  let succ = root.right;
  while (succ.left) succ = succ.left;
  return {
    value: succ.value,
    left: root.left,
    right: deletePure(root.right, succ.value),
  };
}

export function generateDeleteSteps(
  root: BstNode | null,
  value: number
): { steps: BstStep[]; finalTree: BstNode | null } {
  const steps: BstStep[] = [];
  const path: number[] = [];

  if (!root) {
    steps.push({
      tree: null,
      activeNode: null,
      visitedNodes: [],
      pathNodes: [],
      message: `Cây đang rỗng, không thể xóa ${value}.`,
    });
    return { steps, finalTree: null };
  }

  steps.push({
    tree: cloneTree(root),
    activeNode: root.value,
    visitedNodes: [],
    pathNodes: [],
    message: `Bắt đầu tìm nút cần xóa ${value} từ gốc ${root.value}.`,
  });

  let cur: BstNode | null = root;
  while (cur && cur.value !== value) {
    path.push(cur.value);
    if (value < cur.value) {
      steps.push({
        tree: cloneTree(root),
        activeNode: cur.value,
        visitedNodes: [...path],
        pathNodes: [...path],
        message: `${value} < ${cur.value} → tiếp tục tìm ở cây con TRÁI.`,
      });
      cur = cur.left;
    } else {
      steps.push({
        tree: cloneTree(root),
        activeNode: cur.value,
        visitedNodes: [...path],
        pathNodes: [...path],
        message: `${value} > ${cur.value} → tiếp tục tìm ở cây con PHẢI.`,
      });
      cur = cur.right;
    }
  }

  if (!cur) {
    steps.push({
      tree: cloneTree(root),
      activeNode: null,
      visitedNodes: [...path],
      pathNodes: [...path],
      message: `Đi tới NULL — không tìm thấy khóa ${value} trong BST.`,
    });
    return { steps, finalTree: root };
  }

  path.push(cur.value);
  steps.push({
    tree: cloneTree(root),
    activeNode: cur.value,
    visitedNodes: [...path],
    pathNodes: [...path],
    highlightTarget: cur.value,
    message: `Đã tìm thấy nút ${cur.value}! Kiểm tra số con của nút này.`,
  });

  const finalTree = deletePure(root, value);

  if (!cur.left && !cur.right) {
    steps.push({
      tree: cloneTree(root),
      activeNode: cur.value,
      visitedNodes: [...path],
      pathNodes: [...path],
      highlightTarget: cur.value,
      message: `Trường hợp 1 (Nút lá — 0 con): Xóa trực tiếp nút ${cur.value}.`,
    });
    steps.push({
      tree: cloneTree(finalTree),
      activeNode: null,
      visitedNodes: path.slice(0, -1),
      pathNodes: [],
      message: `Hoàn tất xóa nút lá ${value}.`,
    });
  } else if (!cur.left || !cur.right) {
    const childVal = cur.left ? cur.left.value : cur.right!.value;
    steps.push({
      tree: cloneTree(root),
      activeNode: cur.value,
      secondaryNode: childVal,
      visitedNodes: [...path],
      pathNodes: [...path],
      highlightTarget: cur.value,
      message: `Trường hợp 2 (Có 1 con là ${childVal}): Nối trực tiếp nút cha của ${cur.value} với con ${childVal}.`,
    });
    steps.push({
      tree: cloneTree(finalTree),
      activeNode: childVal,
      visitedNodes: [childVal],
      pathNodes: [],
      highlightTarget: childVal,
      message: `Hoàn tất xóa ${value}, nút ${childVal} thay thế vị trí của nó.`,
    });
  } else {
    // Case 3: 2 children -> find in-order successor
    let succ = cur.right;
    const succPath = [...path, succ.value];
    steps.push({
      tree: cloneTree(root),
      activeNode: cur.value,
      secondaryNode: succ.value,
      visitedNodes: [...succPath],
      pathNodes: [...succPath],
      highlightTarget: cur.value,
      message: `Trường hợp 3 (Có 2 con): Tìm In-order Successor (nút nhỏ nhất của cây con phải, bắt đầu từ ${succ.value}).`,
    });

    while (succ.left) {
      succ = succ.left;
      succPath.push(succ.value);
      steps.push({
        tree: cloneTree(root),
        activeNode: cur.value,
        secondaryNode: succ.value,
        visitedNodes: [...succPath],
        pathNodes: [...succPath],
        highlightTarget: cur.value,
        message: `Đi tiếp sang con trái đến ${succ.value} để tìm phần tử nhỏ nhất cây con phải.`,
      });
    }

    steps.push({
      tree: cloneTree(root),
      activeNode: cur.value,
      secondaryNode: succ.value,
      visitedNodes: [...succPath],
      pathNodes: [...succPath],
      highlightTarget: succ.value,
      message: `Tìm được In-order Successor là ${succ.value}. Thay khóa ${cur.value} bằng ${succ.value}, sau đó xóa nút ${succ.value} cũ ở cây con phải.`,
    });

    steps.push({
      tree: cloneTree(finalTree),
      activeNode: succ.value,
      visitedNodes: [succ.value],
      pathNodes: [],
      highlightTarget: succ.value,
      message: `Hoàn tất xóa ${value}! Khóa ${succ.value} đã thay thế và tính chất BST được bảo toàn.`,
    });
  }

  return { steps, finalTree };
}

export function generateTraversalSteps(
  root: BstNode | null,
  order: 'preorder' | 'inorder' | 'postorder'
): BstStep[] {
  const steps: BstStep[] = [];
  const output: number[] = [];

  const orderLabels = {
    preorder: 'Pre-order (N-L-R: Gốc → Trái → Phải)',
    inorder: 'In-order (L-N-R: Trái → Gốc → Phải)',
    postorder: 'Post-order (L-R-N: Trái → Phải → Gốc)',
  };

  if (!root) {
    return [
      {
        tree: null,
        activeNode: null,
        visitedNodes: [],
        pathNodes: [],
        output: [],
        message: 'Cây đang rỗng — không có nút nào để duyệt.',
      },
    ];
  }

  steps.push({
    tree: cloneTree(root),
    activeNode: root.value,
    visitedNodes: [],
    pathNodes: [],
    output: [],
    message: `Bắt đầu duyệt ${orderLabels[order]} từ nút gốc ${root.value}.`,
  });

  function dfs(node: BstNode | null, stackPath: number[]) {
    if (!node) return;
    const curPath = [...stackPath, node.value];

    if (order === 'preorder') {
      output.push(node.value);
      steps.push({
        tree: cloneTree(root),
        activeNode: node.value,
        visitedNodes: [...output],
        pathNodes: curPath,
        highlightTarget: node.value,
        output: [...output],
        message: `[Pre-order] Thăm & in ngay nút ${node.value} → tiếp tục duyệt cây con trái rồi phải.`,
      });
      dfs(node.left, curPath);
      dfs(node.right, curPath);
    } else if (order === 'inorder') {
      if (node.left) {
        steps.push({
          tree: cloneTree(root),
          activeNode: node.value,
          visitedNodes: [...output],
          pathNodes: curPath,
          output: [...output],
          message: `[In-order] Tại nút ${node.value}: ưu tiên đi xuống cây con TRÁI trước.`,
        });
      }
      dfs(node.left, curPath);
      output.push(node.value);
      steps.push({
        tree: cloneTree(root),
        activeNode: node.value,
        visitedNodes: [...output],
        pathNodes: curPath,
        highlightTarget: node.value,
        output: [...output],
        message: `[In-order] Đã xong nhánh trái của ${node.value} → Thăm & in nút ${node.value}.`,
      });
      dfs(node.right, curPath);
    } else {
      if (node.left || node.right) {
        steps.push({
          tree: cloneTree(root),
          activeNode: node.value,
          visitedNodes: [...output],
          pathNodes: curPath,
          output: [...output],
          message: `[Post-order] Tại nút ${node.value}: duyệt xong cả hai cây con trước khi in ${node.value}.`,
        });
      }
      dfs(node.left, curPath);
      dfs(node.right, curPath);
      output.push(node.value);
      steps.push({
        tree: cloneTree(root),
        activeNode: node.value,
        visitedNodes: [...output],
        pathNodes: curPath,
        highlightTarget: node.value,
        output: [...output],
        message: `[Post-order] Đã xong cả hai cây con của ${node.value} → Thăm & in nút ${node.value}.`,
      });
    }
  }

  dfs(root, []);

  steps.push({
    tree: cloneTree(root),
    activeNode: null,
    visitedNodes: [...output],
    pathNodes: [],
    output: [...output],
    message: `Hoàn tất duyệt ${orderLabels[order]}! Kết quả: [ ${output.join(', ')} ].`,
  });

  return steps;
}

export function computeTreeLayout(root: BstNode | null): {
  nodes: PositionedNode[];
  width: number;
  height: number;
} {
  if (!root) return { nodes: [], width: 640, height: 300 };

  // Compute in-order horizontal slot index so no two nodes ever collide
  let slot = 0;
  const xIndex = new Map<number, number>();
  let maxDepth = 0;

  function assignSlots(node: BstNode | null, depth: number) {
    if (!node) return;
    if (depth > maxDepth) maxDepth = depth;
    assignSlots(node.left, depth + 1);
    xIndex.set(node.value, slot++);
    assignSlots(node.right, depth + 1);
  }
  assignSlots(root, 0);

  const count = Math.max(slot, 1);
  const paddingX = 28;
  const paddingY = 32;
  // Khung vừa khít cây để nút vẫn đọc được trên điện thoại
  const width = Math.max(420, count * 50 + paddingX * 2);
  const levelGap = 68;
  const height = Math.max(200, maxDepth * levelGap + paddingY * 2);
  const usableW = width - paddingX * 2;

  const getX = (val: number) => {
    const idx = xIndex.get(val) ?? 0;
    if (count === 1) return width / 2;
    return paddingX + (idx / (count - 1)) * usableW;
  };

  const positioned: PositionedNode[] = [];
  function collect(node: BstNode | null, depth: number, px?: number, py?: number) {
    if (!node) return;
    const x = getX(node.value);
    const y = paddingY + depth * levelGap;
    positioned.push({ value: node.value, x, y, parentX: px, parentY: py });
    collect(node.left, depth + 1, x, y);
    collect(node.right, depth + 1, x, y);
  }
  collect(root, 0);

  return { nodes: positioned, width, height };
}

export const BST_PRESETS: { id: string; label: string; values: number[] }[] = [
  { id: 'quiz6', label: 'Cây đề Quiz 6 (8,4,15,2,6,10,20)', values: [8, 4, 15, 2, 6, 10, 20] },
  { id: 'balanced9', label: 'BST mẫu 9 nút (50..80)', values: [50, 30, 70, 20, 40, 60, 80, 35, 65] },
  { id: 'skewed', label: 'Cây không cân bằng', values: [25, 12, 40, 8, 18, 32, 55, 15] },
];
