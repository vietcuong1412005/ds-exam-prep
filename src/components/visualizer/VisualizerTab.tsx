import { GitFork, Network } from 'lucide-react';
import { navigate, useCourseSegments } from '../../hooks/useRoute';
import { Segmented } from '../layout/ui';
import { BstVisualizer } from './BstVisualizer';
import { GraphVisualizer } from './GraphVisualizer';

type VisualizerMode = 'bst' | 'graph';

export function VisualizerTab() {
  const mode: VisualizerMode = useCourseSegments()[2] === 'do-thi' ? 'graph' : 'bst';

  return (
    <div className="space-y-5">
      <Segmented
        label="Chọn mô phỏng"
        value={mode}
        onChange={(value) => navigate(value === 'graph' ? 'dsa/mo-phong/do-thi' : 'dsa/mo-phong', { scrollTo: null })}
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
