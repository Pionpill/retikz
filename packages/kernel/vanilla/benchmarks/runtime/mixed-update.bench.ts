import type { WeaveBatch } from '@retikz/reconciler';
import { SceneRuntime } from '@retikz/vanilla';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../../scripts/benchmarks/scenario';
import { sceneScales } from '../../../_benchmarks/scene-scales';
import { connectedWorkload } from '../../../_benchmarks/scenes';

for (const { count, sampleLimit } of sceneScales) {
  defineBenchmark(
    {
      id: 'move-middle/' + count,
      sampleLimit,
      dimensions: ['会话', 'update(batch) / 移动中间节点', count + ' Node + ' + (count - 1) + ' Path'],
    },
    () => {
      const { ir, nodes } = connectedWorkload(count, 'chain');
      const index = Math.floor(count / 2);
      const current = nodes[index];
      const moved = {
        ...current,
        position: [20 + (index % 25) * 28, 27 + Math.floor(index / 25) * 18] as [number, number],
      };
      const runtime = new SceneRuntime(ir, { reconciler: { mode: 'incremental' } });
      const target = { kind: 'id' as const, id: current.id!, scopeId: runtime.getScopeId([], runtime.current) };
      const forward: WeaveBatch = { patched: [{ kind: 'update', target, input: moved }] };
      const reverse: WeaveBatch = { patched: [{ kind: 'update', target, input: current }] };
      const before = runtime.current.compilation.result.scene.primitives;
      let previous = before;
      let movedForward = false;
      const changedIds = new Set([current.id, 'edge-' + (index - 1), 'edge-' + index]);
      return {
        run: () => {
          previous = runtime.current.compilation.result.scene.primitives;
          runtime.update(movedForward ? reverse : forward);
          movedForward = !movedForward;
          return runtime.current.compilation.result.scene.primitives;
        },
        verify: after => {
          expect(after.length).toBe(before.length);
          const observed = new Set<string>();
          after.forEach((primitive, i) => {
            if (primitive.id && changedIds.has(primitive.id)) {
              observed.add(primitive.id);
              if (primitive.type === 'path') {
                expect(previous[i]).not.toMatchObject({ commands: primitive.commands });
              } else expect(primitive).not.toEqual(previous[i]);
            } else expect(primitive).toEqual(before[i]);
          });
          expect(observed).toEqual(changedIds);
          if (!movedForward) expect(after).toEqual(before);
        },
        dispose: () => runtime.dispose(),
      };
    },
    false,
    600000,
  );
}
