import type { IRPathMark } from '@retikz/core';
import { extensionMarkDefinitions } from '@retikz/extension';
import { Draw, Layout } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './symbol-mark-playground.controls';

export { createPreviewControlContract } from './symbol-mark-playground.controls';
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const shape = String(values.shape);
  const baseMark: Omit<IRPathMark, 'pos'> = {
    shape,
    scale: Number(values.scale),
    color: String(values.color),
  };

  let mark: Omit<IRPathMark, 'pos'> = baseMark;
  if (shape === 'oplus' || shape === 'otimes') {
    mark = { ...baseMark, params: { filled: Boolean(values.filled) } };
  } else if (shape === 'asterisk') {
    mark = { ...baseMark, params: { rays: Number(values.rays) as 6 | 8 } };
  } else if (shape === 'halfCircle') {
    mark = { ...baseMark, params: { side: String(values.side) } };
  }

  return (
    <Layout viewBox={{ x: -150, y: -55, width: 300, height: 110 }} compile={{ marks: extensionMarkDefinitions }}>
      <Draw
        way={[
          [-120, 0],
          [120, 0],
        ]}
        marks={[
          { pos: 0.25, ...mark },
          { pos: 0.5, ...mark },
          { pos: 0.75, ...mark },
        ]}
        style={{ stroke: '#94a3b8', strokeWidth: 1.5 }}
      />
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** 符号与几何标记参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
