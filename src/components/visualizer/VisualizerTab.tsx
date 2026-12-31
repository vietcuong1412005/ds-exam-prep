import { useState } from 'react';
import { GitFork, Network } from 'lucide-react';
import { Segmented } from '../layout/ui';
import { BstVisualizer } from './BstVisualizer';
import { GraphVisualizer } from './GraphVisualizer';

type VisualizerMode = 'bst' | 'graph';

export function VisualizerTab() {
  const [mode, setMode] = useState<VisualizerMode>('bst');

  return (
    <div className="space-y-5">
      <Segmented
        label="Chọn mô phỏng"
        value={mode}
        onChange={setMode}
        className="w-full sm:w-auto"
        options={[
          { value: 'bst', label: 'Cây BST', icon: GitFork },
          { value: 'graph', label: 'Đồ thị BFS / DFS', icon: Network },
        ]}
      />
      {mode === 'bst' ? <BstVisualizer /> : <GraphVisualizer />}
    </div>
  );
}
