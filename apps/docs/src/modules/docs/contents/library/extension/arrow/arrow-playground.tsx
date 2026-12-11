import { extensionArrowDefinitions } from '@retikz/extension';
import { Draw, Layout } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './arrow-playground.controls';

export { createPreviewControlContract } from './arrow-playground.controls';
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const arrowStyle = {
    shape: String(values.shape),
    scale: Number(values.scale),
    strokeWidth: Number(values.strokeWidth),
    color: String(values.color),
  };

  return (
    <Layout viewBox={{ x: -130, y: -45, width: 260, height: 90 }} compile={{ arrows: extensionArrowDefinitions }}>
      <Draw
        way={[
          [-88, 0],
          [88, 0],
        ]}
        arrow={values.placement === 'both' ? { start: arrowStyle, end: arrowStyle } : { end: arrowStyle }}
        style={{ stroke: '#64748b', strokeWidth: 2 }}
      />
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** 箭头参数交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
