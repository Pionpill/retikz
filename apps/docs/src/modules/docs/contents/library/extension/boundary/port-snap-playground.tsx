import type { IRBoundary } from '@retikz/core';
import { extensionBoundaryDefinitions } from '@retikz/extension';
import { Draw, Layout, Node, Text } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './port-snap-playground.controls';

export { createPreviewControlContract } from './port-snap-playground.controls';
export const previewControls = previewControlContract.controls;

const HORIZONTAL_RAYS: ReadonlyArray<readonly [number, number]> = [
  [-118, -44],
  [-126, 0],
  [-118, 44],
  [118, -44],
  [126, 0],
  [118, 44],
];

const VERTICAL_RAYS: ReadonlyArray<readonly [number, number]> = [
  [-56, -64],
  [0, -68],
  [56, -64],
  [-56, 64],
  [0, 68],
  [56, 64],
];

const OMNI_RAYS: ReadonlyArray<readonly [number, number]> = [
  [-112, -46],
  [0, -66],
  [112, -46],
  [124, 0],
  [112, 46],
  [0, 66],
  [-112, 46],
  [-124, 0],
];

const getRaysForType = (type: string): ReadonlyArray<readonly [number, number]> => {
  if (type === 'horizontalPorts') return HORIZONTAL_RAYS;
  if (type === 'verticalPorts') return VERTICAL_RAYS;
  return OMNI_RAYS;
};

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const type = String(values.type);
  const gap = Number(values.gap);
  const bias = Number(values.bias);
  const boundary: IRBoundary =
    type === 'horizontalPorts' || type === 'verticalPorts'
      ? { type, params: { gap, bias } }
      : { type, params: { gap } };
  const rays = getRaysForType(type);

  return (
    <Layout
      viewBox={{ x: -150, y: -82, width: 300, height: 164 }}
      compile={{ boundaries: extensionBoundaryDefinitions }}
    >
      {gap > 0 && (
        <Node
          position={[0, 0]}
          layout={{ minimumSize: { width: 108 + gap * 2, height: 48 + gap * 2 } }}
          style={{ fill: 'none', stroke: '#93c5fd', strokeWidth: 1.2, dashPattern: [3, 3] }}
        />
      )}
      <Node
        id="hub"
        position={[0, 0]}
        boundary={boundary}
        layout={{ minimumSize: { width: 108, height: 48 } }}
        style={{ fill: '#eff6ff', stroke: '#2563eb', strokeWidth: 1.5 }}
      >
        <Text font={{ size: 12 }} fill="#1e293b">
          {type}
        </Text>
      </Node>
      {rays.map(([rx, ry], index) => (
        <Draw
          key={`${type}-${index}`}
          way={[[rx, ry], { id: 'hub' }]}
          arrow={{ end: { shape: 'stealth', scale: 0.85, color: '#2563eb' } }}
          style={{ stroke: '#94a3b8', strokeWidth: 1.25 }}
        />
      ))}
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** 端口吸附连接面参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
