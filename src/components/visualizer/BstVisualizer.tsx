import { useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BST_PRESETS,
  buildTreeFromArray,
  computeTreeLayout,
  generateDeleteSteps,
  generateInsertSteps,
  generateTraversalSteps,
  type BstNode,
  type BstStep,
} from '../../utils/bstEngine';
import { StepControls } from './StepControls';
import { BUTTON, BUTTON_PRIMARY, CARD, FIELD } from '../layout/ui';

export function BstVisualizer() {
  const [presetId, setPresetId] = useState(BST_PRESETS[0].id);
  const [committedTree, setCommittedTree] = useState<BstNode | null>(() =>
    buildTreeFromArray(BST_PRESETS[0].values)
  );
  const [inputValue, setInputValue] = useState('12');
  const [steps, setSteps] = useState<BstStep[]>(() => [
    {
      tree: buildTreeFromArray(BST_PRESETS[0].values),
      activeNode: null,
      visitedNodes: [],
      pathNodes: [],
      message: 'Nhập số rồi bấm Chèn hoặc Xóa, hay chọn một kiểu duyệt để xem từng bước.',
    },
  ]);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(850);
  const [activeOperationLabel, setActiveOperationLabel] = useState('Trạng thái ban đầu');

  useEffect(() => {
    if (!isPlaying) return;
    if (stepIdx >= steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, stepIdx, steps.length, speedMs]);

  const currentSnapshot = steps[Math.min(stepIdx, steps.length - 1)];
  const layout = useMemo(() => computeTreeLayout(currentSnapshot?.tree ?? null), [currentSnapshot?.tree]);

  const loadPreset = (id: string) => {
    const found = BST_PRESETS.find((p) => p.id === id) ?? BST_PRESETS[0];
    const tree = buildTreeFromArray(found.values);
    setPresetId(found.id);
    setCommittedTree(tree);
    setIsPlaying(false);
    setStepIdx(0);
    setActiveOperationLabel(`Đã nạp: ${found.label}`);
    setSteps([
      {
        tree,
        activeNode: null,
        visitedNodes: [],
        pathNodes: [],
        message: `Đã nạp cây mẫu [${found.values.join(', ')}]. Chọn Chèn / Xóa / Duyệt để mô phỏng.`,
      },
    ]);
  };

  const handleInsert = () => {
    const val = Number.parseInt(inputValue.trim(), 10);
    if (Number.isNaN(val)) return;
    const { steps: nextSteps, finalTree } = generateInsertSteps(committedTree, val);
    setCommittedTree(finalTree);
    setSteps(nextSteps);
    setStepIdx(0);
    setIsPlaying(false);
    setActiveOperationLabel(`Chèn (Insert) khóa ${val}`);
  };

  const handleDelete = () => {
    const val = Number.parseInt(inputValue.trim(), 10);
    if (Number.isNaN(val)) return;
    const { steps: nextSteps, finalTree } = generateDeleteSteps(committedTree, val);
    setCommittedTree(finalTree);
    setSteps(nextSteps);
    setStepIdx(0);
    setIsPlaying(false);
    setActiveOperationLabel(`Xóa (Delete) khóa ${val}`);
  };

  const handleTraverse = (order: 'preorder' | 'inorder' | 'postorder') => {
    const nextSteps = generateTraversalSteps(committedTree, order);
    setSteps(nextSteps);
    setStepIdx(0);
    setIsPlaying(false);
    const labelMap = {
      preorder: 'Duyệt Pre-order (N-L-R)',
      inorder: 'Duyệt In-order (L-N-R)',
      postorder: 'Duyệt Post-order (L-R-N)',
    };
    setActiveOperationLabel(labelMap[order]);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setStepIdx(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex w-full items-center gap-2 sm:w-auto">
          <select
            aria-label="Cây mẫu"
            value={presetId}
            onChange={(e) => loadPreset(e.target.value)}
            className={`${FIELD} min-w-0 flex-1`}
          >
            {BST_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadPreset(presetId)}
            className={BUTTON}
            aria-label="Khôi phục cây gốc"
            title="Khôi phục cây gốc"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="number"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleInsert()}
            aria-label="Giá trị cần chèn hoặc xóa"
            className={`${FIELD} w-20`}
          />
          <button type="button" onClick={handleInsert} className={BUTTON_PRIMARY}>Chèn</button>
          <button type="button" onClick={handleDelete} className={BUTTON}>Xóa</button>
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <span className="w-full text-sm text-slate-600 dark:text-slate-400 sm:w-auto">Duyệt cây</span>
          {(
            [
              ['preorder', 'Pre-order'],
              ['inorder', 'In-order'],
              ['postorder', 'Post-order'],
            ] as const
          ).map(([ord, label]) => (
            <button key={ord} type="button" onClick={() => handleTraverse(ord)} className={BUTTON}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className={`${CARD} overflow-hidden`}>
        {/* Status Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-6">
          <h2 className="font-semibold">{activeOperationLabel}</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Đang xét
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Nút thay thế
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Đích, đã thăm
            </span>
          </div>
        </div>

        {/* SVG Stage */}
        <div className="overflow-x-auto p-4">
          {layout.nodes.length === 0 ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-400">
              Cây rỗng (NULL). Hãy nhập giá trị và bấm Chèn.
            </div>
          ) : (
            <svg
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              className="mx-auto h-auto max-h-[340px] w-full"
            >
              {/* Edges */}
              {layout.nodes.map((node) => {
                if (node.parentX === undefined || node.parentY === undefined) return null;
                const onPath = currentSnapshot.pathNodes.includes(node.value);
                return (
                  <line
                    key={`edge-${node.value}`}
                    x1={node.parentX}
                    y1={node.parentY}
                    x2={node.x}
                    y2={node.y}
                    strokeWidth={onPath ? 3 : 2}
                    className={
                      onPath
                        ? 'stroke-indigo-500 transition-all duration-300'
                        : 'stroke-slate-300 dark:stroke-slate-700'
                    }
                  />
                );
              })}

              {/* Nodes */}
              {layout.nodes.map((node) => {
                const isTarget = currentSnapshot.highlightTarget === node.value;
                const isActive = currentSnapshot.activeNode === node.value;
                const isSecondary = currentSnapshot.secondaryNode === node.value;
                const isVisited = currentSnapshot.visitedNodes.includes(node.value);

                let fillClass = 'fill-white dark:fill-slate-900';
                let strokeClass = 'stroke-slate-300 dark:stroke-slate-600';
                let textClass = 'fill-slate-800 dark:fill-slate-100';

                if (isTarget) {
                  fillClass = 'fill-emerald-500';
                  strokeClass = 'stroke-emerald-600';
                  textClass = 'fill-white';
                } else if (isSecondary) {
                  fillClass = 'fill-amber-500';
                  strokeClass = 'stroke-amber-600';
                  textClass = 'fill-white';
                } else if (isActive) {
                  fillClass = 'fill-indigo-600';
                  strokeClass = 'stroke-indigo-700';
                  textClass = 'fill-white';
                } else if (isVisited) {
                  fillClass = 'fill-emerald-50 dark:fill-emerald-500/20';
                  strokeClass = 'stroke-emerald-400 dark:stroke-emerald-500';
                  textClass = 'fill-emerald-800 dark:fill-emerald-200';
                }

                return (
                  <g key={`node-${node.value}`} className="transition-all duration-300">
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={22}
                      strokeWidth={2.5}
                      className={`${fillClass} ${strokeClass}`}
                    />
                    <text
                      x={node.x}
                      y={node.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      className={`font-mono text-sm font-bold select-none ${textClass}`}
                    >
                      {node.value}
                    </text>
                  </g>
                );
              })}
            </svg>
          )}
        </div>

        {/* Live Explanation & Traversal Output */}
        <div className="min-h-20 space-y-3 px-4 pb-4 sm:px-6">
          <p className="font-medium text-slate-800 dark:text-slate-200">
            {currentSnapshot.message}
          </p>

          {currentSnapshot.output && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-slate-600 dark:text-slate-400">
                Thứ tự duyệt:
              </span>
              {currentSnapshot.output.length === 0 ? (
                <span className="font-mono text-xs text-slate-400">[ ]</span>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentSnapshot.output.map((val, idx) => (
                    <span
                      key={`${val}-${idx}`}
                      className="rounded-lg bg-emerald-100 px-2.5 py-0.5 font-mono text-sm font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300"
                    >
                      {val}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Step Controls */}
        <StepControls
          currentStep={stepIdx}
          totalSteps={steps.length}
          isPlaying={isPlaying}
          onPrev={() => {
            setIsPlaying(false);
            setStepIdx((i) => Math.max(0, i - 1));
          }}
          onNext={() => {
            setIsPlaying(false);
            setStepIdx((i) => Math.min(steps.length - 1, i + 1));
          }}
          onTogglePlay={() => {
            if (stepIdx >= steps.length - 1) setStepIdx(0);
            setIsPlaying((p) => !p);
          }}
          onReset={handleReset}
          onSeek={(idx) => {
            setIsPlaying(false);
            setStepIdx(idx);
          }}
          speedMs={speedMs}
          onSpeedChange={setSpeedMs}
        />
      </div>
    </div>
  );
}
