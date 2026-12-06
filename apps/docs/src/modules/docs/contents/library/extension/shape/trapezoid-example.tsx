import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { createPreviewControlContract, previewControlContract } from './trapezoid-example.controls';
import { renderTrapezoidExamplePreview } from './trapezoid-example.preview';

export { createPreviewControlContract };
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values =>
  renderTrapezoidExamplePreview({
    shortSide: values.shortSide,
    shortSideRatio: values.shortSideRatio,
    cornerRadius: values.cornerRadius,
  }),
);

export const previewSource = controlledPreview.source;

/** 固定 Trapezoid 并调整其专有几何参数 */
const Demo: FC = controlledPreview.Component;
export default Demo;
