import type { IRBoundary } from '@retikz/core';
import { capsuleBoundaryDefinition, roundedRectBoundaryDefinition } from '@retikz/extension';
import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './envelope-playground.controls';

export { createPreviewControlContract } from './envelope-playground.controls';
export const previewControls = previewControlContract.controls;

const NODE_W = 108;
const NODE_H = 50;

const RAYS: ReadonlyArray<readonly [number, number]> = [
  [-126, -54],
  [126, -54],
  [126, 54],
  [-126, 54],
  [-134, 0],
  [134, 0],
  [0, -68],
  [0, 68],
];

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const type = String(values.type);
  const gap = Number(values.gap);
  const fit = String(values.fit);
  const radius = Number(values.radius);
  const boundary: IRBoundary =
    type === 'capsule' ? { type: 'capsule', params: { fit, gap } } : { type: 'roundedRect', params: { radius, gap } };

  const baseW = type === 'capsule' && fit === 'tight' ? NODE_W * Math.SQRT2 : NODE_W;
  const baseH = type === 'capsule' && fit === 'tight' ? NODE_H * Math.SQRT2 : NODE_H;
  const guideW = baseW + gap * 2;
  const guideH = baseH + gap * 2;
  const guideRadius = type === 'capsule' ? Math.min(guideW, guideH) / 2 : Math.min(radius, guideW / 2, guideH / 2);

  return (
    <Layout
      viewBox={{ x: -160, y: -84, width: 320, height: 168 }}
      compile={{ boundaries: [capsuleBoundaryDefinition, roundedRectBoundaryDefinition] }}
    >
      <Node
        position={[0, 0]}
        shape={{ type: 'rectangle', params: { cornerRadius: guideRadius } }}
        layout={{ minimumSize: { width: guideW, height: guideH } }}
        style={{ fill: 'none', stroke: '#4ade80', strokeWidth: 1.25, dashPattern: [4, 3] }}
      />
      <Node
        id="env"
        position={[0, 0]}
        boundary={boundary}
        layout={{ minimumSize: { width: NODE_W, height: NODE_H } }}
        style={{ fill: '#f0fdf4', stroke: '#16a34a', strokeWidth: 1.5 }}
      >
        <Text font={{ size: 12 }} fill="#1e293b">
          {type}
        </Text>
      </Node>
      {RAYS.map(([rx, ry], index) => (
        <Draw
          key={index}
          way={[[rx, ry], { id: 'env' }]}
          arrow={{ end: { shape: 'stealth', scale: 0.85, color: '#16a34a' } }}
          style={{ stroke: '#94a3b8', strokeWidth: 1.25 }}
        />
      ))}
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** capsule 与 roundedRect 连接面参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
