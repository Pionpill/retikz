import { extensionPatternDefinitions } from '@retikz/extension';
import { Layout, Node } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './pattern-playground.controls';

export { createPreviewControlContract } from './pattern-playground.controls';
export const previewControls = previewControlContract.controls;

const STROKE_PATTERNS = new Set(['bricks', 'honeycomb', 'waves', 'chevron', 'triangles', 'crosses']);
const RADIUS_PATTERNS = new Set(['staggeredDots', 'stars', 'crosses']);

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const shape = String(values.shape);
  return (
    <Layout viewBox={{ x: -135, y: -70, width: 270, height: 140 }} compile={{ patterns: extensionPatternDefinitions }}>
      <Node
        position={[0, 0]}
        layout={{ minimumSize: { width: 200, height: 96 } }}
        style={{
          fill: {
            kind: 'pattern',
            shape,
            size: Number(values.size),
            rotation: Number(values.rotation),
            color: String(values.color),
            background: String(values.background),
            ...(STROKE_PATTERNS.has(shape) ? { strokeWidth: Number(values.strokeWidth) } : {}),
            ...(RADIUS_PATTERNS.has(shape) ? { radius: Number(values.radius) } : {}),
          },
          stroke: '#64748b',
          strokeWidth: 1.5,
        }}
      />
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** 图案参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
