import type { IRBoundary } from '@retikz/core';
import { centerBoundaryDefinition, paddedRectBoundaryDefinition } from '@retikz/extension';
import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './padded-center-playground.controls';

export { createPreviewControlContract } from './padded-center-playground.controls';
export const previewControls = previewControlContract.controls;

const NODE_W = 104;
const NODE_H = 48;

const RAYS: ReadonlyArray<readonly [number, number]> = [
  [-124, -52],
  [0, -68],
  [124, -52],
  [134, 0],
  [124, 52],
  [0, 68],
  [-124, 52],
  [-134, 0],
];

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const type = String(values.type);
  const top = Number(values.top);
  const right = Number(values.right);
  const bottom = Number(values.bottom);
  const left = Number(values.left);
  const offsetX = Number(values.offsetX);
  const offsetY = Number(values.offsetY);

  const boundary: IRBoundary =
    type === 'paddedRect'
      ? { type: 'paddedRect', params: { top, right, bottom, left } }
      : { type: 'center', params: { offsetX, offsetY } };

  const accent = type === 'paddedRect' ? '#0f766e' : '#7c3aed';

  return (
    <Layout
      viewBox={{ x: -160, y: -84, width: 320, height: 168 }}
      compile={{ boundaries: [paddedRectBoundaryDefinition, centerBoundaryDefinition] }}
    >
      {type === 'paddedRect' && (
        <Node
          position={[(right - left) / 2, (bottom - top) / 2]}
          layout={{ minimumSize: { width: NODE_W + left + right, height: NODE_H + top + bottom } }}
          style={{ fill: 'none', stroke: '#2dd4bf', strokeWidth: 1.25, dashPattern: [4, 3] }}
        />
      )}
      <Node
        id="target"
        position={[0, 0]}
        boundary={boundary}
        layout={{ minimumSize: { width: NODE_W, height: NODE_H } }}
        style={{
          fill: type === 'paddedRect' ? '#f0fdf4' : '#faf5ff',
          stroke: accent,
          strokeWidth: 1.5,
        }}
      >
        {type === 'paddedRect' && (
          <Text font={{ size: 12 }} fill="#1e293b">
            paddedRect
          </Text>
        )}
      </Node>
      {RAYS.map(([rx, ry], index) => (
        <Draw
          key={index}
          way={[[rx, ry], { id: 'target' }]}
          arrow={{ end: { shape: 'stealth', scale: 0.85, color: accent } }}
          style={{ stroke: '#94a3b8', strokeWidth: 1.25 }}
        />
      ))}
      {type === 'center' && (
        <Node
          position={[offsetX, offsetY]}
          shape="circle"
          layout={{ minimumSize: { width: 7, height: 7 } }}
          style={{ fill: accent, stroke: '#ffffff', strokeWidth: 1.2 }}
        />
      )}
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** paddedRect 与 center 连接面参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
