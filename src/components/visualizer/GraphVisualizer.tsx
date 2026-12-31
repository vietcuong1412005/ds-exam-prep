import { useEffect, useMemo, useState } from 'react';
import {
  GRAPH_PRESETS,
  generateBfsSteps,
  generateDfsSteps,
  type GraphPreset,
  type GraphStep,
} from '../../utils/graphEngine';
import { StepControls } from './StepControls';
import { CARD, FIELD, Segmented } from '../layout/ui';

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

  // Khung vừa khít các đỉnh để chữ vẫn đọc được trên điện thoại
  const viewBox = useMemo(() => {
    const xs = preset.nodes.map((n) => n.x);
    const ys = preset.nodes.map((n) => n.y);
    const pad = 32;
    const left = Math.min(...xs) - pad;
    const top = Math.min(...ys) - pad;
    return `${left} ${top} ${Math.max(...xs) + pad - left} ${Math.max(...ys) + pad - top}`;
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
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Thuật toán duyệt"
          value={algo}
          onChange={changeAlgo}
          options={[
            { value: 'bfs', label: 'BFS (Queue)' },
            { value: 'dfs', label: 'DFS (Stack)' },
          ]}
        />
        <select
          aria-label="Đồ thị mẫu"
          value={preset.id}
          onChange={(e) => changePreset(e.target.value)}
          className={`${FIELD} w-full sm:w-auto`}
        >
          {GRAPH_PRESETS.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm lg:ml-auto">
          Bắt đầu từ
          <select value={validStart} onChange={(e) => changeStart(e.target.value)} className={FIELD}>
            {preset.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.id}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Main Graph Canvas + Frontier Data Structure Panel */}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        {/* Graph SVG Card */}
        <div className={`${CARD} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 dark:border-slate-800 sm:px-6">
            <h2 className="font-semibold">
              {algo === 'bfs' ? 'Duyệt theo chiều rộng' : 'Duyệt theo chiều sâu'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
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
            <svg viewBox={viewBox} className="mx-auto h-auto max-h-[340px] w-full">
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

          <p className="min-h-20 px-4 pb-4 font-medium sm:px-6">{currentStep.message}</p>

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
        </div>

        {/* Side Panel: Live Queue / Stack + Visit Order */}
        <aside className="flex flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold">
                {algo === 'bfs' ? 'Queue (FIFO)' : 'Stack (LIFO)'}
              </h4>
            </div>
            <div className="mt-3 min-h-[110px] rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-950/50">
              {currentStep.frontier.length === 0 ? (
                <div className="flex h-20 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                  Rỗng
                </div>
              ) : algo === 'bfs' ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {currentStep.frontier.map((id, idx) => (
                    <span
                      key={`${id}-${idx}`}
                      className={`rounded-lg px-2.5 py-1 font-mono text-sm font-semibold ${
                        idx === 0
                          ? 'bg-amber-500 text-white'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                      }`}
                    >
                      {id}
                      {idx === 0 ? ' ← đầu' : ''}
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
                        className={`flex items-center justify-between rounded-lg px-3 py-1 font-mono text-sm font-semibold ${
                          isTop
                            ? 'bg-amber-500 text-white'
                            : 'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200'
                        }`}
                      >
                        <span>{id}</span>
                        {isTop && <span className="font-normal">← đỉnh</span>}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <h4 className="font-semibold">
              Thứ tự đã thăm
            </h4>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {currentStep.visitOrder.length === 0 ? (
                <span className="text-sm text-slate-500 dark:text-slate-400">Chưa thăm đỉnh nào</span>
              ) : (
                currentStep.visitOrder.map((id, idx) => (
                  <div key={`${id}-${idx}`} className="flex items-center gap-1">
                    <span className="rounded-lg bg-emerald-100 px-2.5 py-1 font-mono text-sm font-semibold text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300">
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
