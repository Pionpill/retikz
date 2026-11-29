import { renderToSvgString } from '@retikz/render/svg';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../../scripts/benchmarks/scenario';
import { compileFrame, frameCounts } from '../_frames';
import { makeSceneInput } from '../_workloads';

for (const count of [100, 1000]) {
  defineBenchmark(
    { id: 'svg/string/mixed/' + count, dimensions: ['svg', '专项', '混合流程图', '字符串', String(count)] },
    () => {
      const frame = compileFrame(makeSceneInput('混合流程图', count));
      let scene = frame.compilation.result.scene;
      return {
        observations: frameCounts(frame),
        beforeEach: () => {
          scene = { ...scene };
        },
        run: () => renderToSvgString(scene, { idPrefix: 'bench' }),
        verify: svg => {
          expect(svg).toContain('<linearGradient');
          expect(svg).toContain('0.0');
          expect(svg).toContain('node-' + (count / 10 - 1) + '-9');
        },
      };
    },
  );
}
