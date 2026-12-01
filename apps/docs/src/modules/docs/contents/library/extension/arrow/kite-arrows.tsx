import { kiteArrowDefinition, openKiteArrowDefinition } from '@retikz/extension';
import { Draw, Layout } from '@retikz/react';
import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './kite-arrows.controls';

export { createPreviewControlContract } from './kite-arrows.controls';
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values => {
  const detail = { length: values.length, width: values.width, strokeWidth: values.strokeWidth, color: values.color };
  return (
    <Layout
      viewBox={{ x: -190, y: -55, width: 380, height: 110 }}
      compile={{ arrows: [kiteArrowDefinition, openKiteArrowDefinition] }}
    >
      <Draw
        way={[
          [-140, 0],
          [-20, 0],
        ]}
        arrow={{ end: { ...detail, shape: 'kite' } }}

        style={{ stroke: '#94a3b8', strokeWidth: 2 }}
      />
      <Draw
        way={[
          [20, 0],
          [140, 0],
        ]}
        arrow={{ end: { ...detail, shape: 'openKite' } }}

        style={{ stroke: '#94a3b8', strokeWidth: 2 }}
      />
    </Layout>
  );
});

export const previewSource = controlledPreview.source;

/** 风筝形箭头的交互示例 */
const Demo: FC = controlledPreview.Component;
export default Demo;
