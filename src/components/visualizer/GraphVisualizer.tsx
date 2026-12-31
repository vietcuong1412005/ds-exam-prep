import { useEffect, useMemo, useState } from 'react';
import {
  GRAPH_PRESETS,
  generateBfsSteps,
  generateDfsSteps,
  type GraphPreset,
  type GraphStep,
} from '../../utils/graphEngine';
import { StepControls } from './StepControls';

type GraphAlgo = 'bfs' | 'dfs';

export function GraphVisualizer() {
  const [presetId, setPresetId] = useState(GRAPH_PRESETS[0].id);
  const [algo, setAlgo] = useState<GraphAlgo>('bfs');
  const [startNode, setStartNode] = useState(GRAPH_PRESETS[0].nodes[0].id);
  const [stepIdx, setStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(850);

  const preset: GraphPreset = useMemo(
    () => GRAPH_PRESETS.find((g) => g.id === presetId) ?? GRAPH_PRESETS[0],
    [presetId]
  );

  const validStart = useMemo(
    () => (preset.nodes.some((n) => n.id === startNode) ? startNode : preset.nodes[0].id),
    [preset, startNode]
  );

  const steps: GraphStep[] = useMemo(() => {
    return algo === 'bfs' ? generateBfsSteps(preset, validStart) : generateDfsSteps(preset, validStart);
  }, [preset, algo, validStart]);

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

  const currentStep = steps[Math.min(stepIdx, steps.length - 1)];

  const nodeMap = useMemo(() => {
    const map = new Map<string, { x: number; y: number }>();
    for (const n of preset.nodes) map.set(n.id, { x: n.x, y: n.y });
    return map;
  }, [preset]);

  const changePreset = (id: string) => {
    const next = GRAPH_PRESETS.find((g) => g.id === id) ?? GRAPH_PRESETS[0];
    setPresetId(next.id);
    setStartNode(next.nodes[0].id);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const changeAlgo = (nextAlgo: GraphAlgo) => {
    setAlgo(nextAlgo);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const changeStart = (nodeId: string) => {
    setStartNode(nodeId);
    setStepIdx(0);
    setIsPlaying(false);
  };

  const isEdgeActive = (from: string, to: string) => {
    if (!currentStep.activeEdge) return false;
    const [a, b] = currentStep.activeEdge;
    if (preset.directed) return a === from && b === to;
    return (a === from && b === to) || (a === to && b === from);
  };

  return (
    <div className="space-y-4">
      {/* Config Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          {/* Algorithm Switcher */}
          <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => changeAlgo('bfs')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                algo === 'bfs'
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              BFS (Queue · Chiều rộng)
            </button>
            <button
              type="button"
              onClick={() => changeAlgo('dfs')}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                algo === 'dfs'
                  ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              DFS (Stack · Chiều sâu)
            </button>
          </div>

          {/* Preset Selector */}
          <select
            value={preset.id}
            onChange={(e) => changePreset(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {GRAPH_PRESETS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>

        {/* Start Node Picker */}
        <div className="flex items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600 dark:text-slate-400">Đỉnh bắt đầu:</span>
          <div className="flex flex-wrap gap-1">
            {preset.nodes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => changeStart(n.id)}
                className={`h-7 w-7 rounded-lg font-mono text-xs font-bold transition ${
                  validStart === n.id
                    ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                }`}
              >
                {n.id}
              </button>
            ))}
          </div>
        </div>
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
        onReset={() => {
          setIsPlaying(false);
          setStepIdx(0);
        }}
        onSeek={(idx) => {
          setIsPlaying(false);
          setStepIdx(idx);
        }}
        speedMs={speedMs}
        onSpeedChange={setSpeedMs}
      />

      {/* Main Graph Canvas + Frontier Data Structure Panel */}
      <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
        {/* Graph SVG Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-950/60">
            <span className="font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {algo === 'bfs' ? 'Breadth-First Search (BFS)' : 'Depth-First Search (DFS)'} —{' '}
              {preset.directed ? 'Có hướng' : 'Vô hướng'}
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" /> Đang xét
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" /> Trong {algo === 'bfs' ? 'Queue' : 'Stack'}
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Đã thăm
              </span>
            </div>
          </div>

          <div className="p-4">
            <svg viewBox="0 0 650 330" className="mx-auto h-auto max-h-[340px] w-full">
              <defs>
                <marker
                  id="arrow-default"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" className="fill-slate-400 dark:fill-slate-600" />
                </marker>
                <marker
                  id="arrow-active"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" className="fill-indigo-500" />
                </marker>
              </defs>

              {/* Edges */}
              {preset.edges.map((edge, idx) => {
                const p1 = nodeMap.get(edge.from);
                const p2 = nodeMap.get(edge.to);
                if (!p1 || !p2) return null;
                const active = isEdgeActive(edge.from, edge.to);

                const dx = p2.x - p1.x;
                const dy = p2.y - p1.y;
                const len = Math.hypot(dx, dy) || 1;
                const r = 24;
                const x1 = p1.x + (dx / len) * r;
                const y1 = p1.y + (dy / len) * r;
                const x2 = p2.x - (dx / len) * (preset.directed ? r + 4 : r);
                const y2 = p2.y - (dy / len) * (preset.directed ? r + 4 : r);

                return (
                  <line
                    key={`${edge.from}-${edge.to}-${idx}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    strokeWidth={active ? 3.5 : 2}
                    markerEnd={
                      preset.directed
                        ? active
                          ? 'url(#arrow-active)'
                          : 'url(#arrow-default)'
                        : undefined
                    }
                    className={
                      active
                        ? 'stroke-indigo-500 transition-all duration-300'
                        : 'stroke-slate-300 dark:stroke-slate-700'
                    }
                  />
                );
              })}

              {/* Nodes */}
              {preset.nodes.map((node) => {
                const isActive = currentStep.activeNode === node.id;
                const isVisited = currentStep.visitOrder.includes(node.id);
                const inFrontier = currentStep.frontier.includes(node.id);

                let fillClass = 'fill-white dark:fill-slate-900';
                let strokeClass = 'stroke-slate-300 dark:stroke-slate-600';
                let textClass = 'fill-slate-800 dark:fill-slate-100';

                if (isActive) {
                  fillClass = 'fill-indigo-600';
                  strokeClass = 'stroke-indigo-700';
                  textClass = 'fill-white';
                } else if (isVisited) {
                  fillClass = 'fill-emerald-500';
                  strokeClass = 'stroke-emerald-600';
                  textClass = 'fill-white';
                } else if (inFrontier) {
                  fillClass = 'fill-amber-100 dark:fill-amber-500/20';
                  strokeClass = 'stroke-amber-400 dark:stroke-amber-400';
                  textClass = 'fill-amber-900 dark:fill-amber-200';
                }

                return (
                  <g
                    key={node.id}
                    onClick={() => changeStart(node.id)}
                    className="cursor-pointer transition-all duration-300"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={24}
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
                      {node.id}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60">
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {currentStep.message}
            </p>
          </div>
        </div>

        {/* Side Panel: Live Queue / Stack + Visit Order */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {algo === 'bfs' ? 'Trạng thái Queue (FIFO)' : 'Trạng thái Stack (LIFO)'}
              </h4>
              <span className="font-mono text-[11px] text-slate-400">
                size = {currentStep.frontier.length}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {algo === 'bfs' ? 'Đầu hàng (Front) → Cuối hàng (Rear)' : 'Đỉnh Stack (Top) ở trên cùng'}
            </p>

            <div className="mt-3 min-h-[110px] rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-950/50">
              {currentStep.frontier.length === 0 ? (
                <div className="flex h-20 items-center justify-center font-mono text-xs text-slate-400">
                  [ Rỗng ]
                </div>
              ) : algo === 'bfs' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentStep.frontier.map((id, idx) => (
                    <span
                      key={`${id}-${idx}`}
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                        idx === 0
                          ? 'bg-amber-500 text-white'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                      }`}
                    >
                      {id}
                      {idx === 0 ? ' (front)' : ''}
                    </span>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col-reverse gap-1.5">
                  {currentStep.frontier.map((id, idx) => {
                    const isTop = idx === currentStep.frontier.length - 1;
                    return (
                      <div
                        key={`${id}-${idx}`}
                        className={`flex items-center justify-between rounded-lg px-3 py-1 font-mono text-xs font-bold ${
                          isTop
                            ? 'bg-amber-500 text-white'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                        }`}
                      >
                        <span>{id}</span>
                        {isTop && <span className="text-[10px] font-normal">← TOP</span>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Thứ tự duyệt (Visited Order)
            </h4>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {currentStep.visitOrder.length === 0 ? (
                <span className="font-mono text-xs text-slate-400">Chưa thăm đỉnh nào</span>
              ) : (
                currentStep.visitOrder.map((id, idx) => (
                  <div key={`${id}-${idx}`} className="flex items-center gap-1">
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-mono text-xs font-bold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
                      {id}
                    </span>
                    {idx < currentStep.visitOrder.length - 1 && (
                      <span className="text-xs text-slate-400">→</span>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
