import { useState } from 'react';
import { GitFork, Network } from 'lucide-react';
import { BstVisualizer } from './BstVisualizer';
import { GraphVisualizer } from './GraphVisualizer';

type VisualizerMode = 'bst' | 'graph';

export function VisualizerTab() {
  const [mode, setMode] = useState<VisualizerMode>('bst');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMode('bst')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              mode === 'bst'
                ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <GitFork className="h-4 w-4" />
            <span>Binary Search Tree (BST)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('graph')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition ${
              mode === 'graph'
                ? 'bg-indigo-600 text-white shadow-xs dark:bg-indigo-500'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Network className="h-4 w-4" />
            <span>Đồ thị BFS / DFS</span>
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Dùng <strong>Prev Step</strong> / <strong>Next Step</strong> / <strong>Reset</strong> để quan sát từng bước thuật toán.
        </p>
      </div>

      {mode === 'bst' ? <BstVisualizer /> : <GraphVisualizer />}
    </div>
  );
}
