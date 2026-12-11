import type { IRPathMark } from '@retikz/core';
import { breakMarkDefinition, chevronsMarkDefinition, ticksMarkDefinition } from '@retikz/extension';
import { Draw, Layout } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './path-mark-playground.controls';

export { createPreviewControlContract } from './path-mark-playground.controls';
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const shape = String(values.shape);
  const scale = Number(values.scale);
  const color = String(values.color);
  const count = Number(values.count) as 1 | 2 | 3;

  let mark: Omit<IRPathMark, 'pos'>;
  if (shape === 'ticks') {
    mark = {
      shape: 'ticks',
      scale,
      color,
      params: { count, angle: Number(values.angle), spacing: Number(values.spacing) },
    };
  } else if (shape === 'chevrons') {
    mark = {
      shape: 'chevrons',
      scale,
      color,
      params: { count, spacing: Number(values.spacing) },
    };
  } else {
    mark = {
      shape: 'breakMark',
      scale,
      color,
      params: { style: String(values.style) },
    };
  }

  return (
    <Layout
      viewBox={{ x: -150, y: -55, width: 300, height: 110 }}
      compile={{ marks: [ticksMarkDefinition, chevronsMarkDefinition, breakMarkDefinition] }}
    >
      <Draw
        way={[
          [-120, 0],
          [120, 0],
        ]}
        marks={[{ pos: 0.5, ...mark }]}
        style={{ stroke: '#64748b', strokeWidth: 1.5 }}
      />
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** 沿线工程标记参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
