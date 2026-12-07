import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { createPreviewControlContract, previewControlContract } from './diamond-arrows.controls';
import { renderDiamondArrowsPreview } from './diamond-arrows.preview';

export { createPreviewControlContract };
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values =>
  renderDiamondArrowsPreview({
    color: values.color,
    scale: values.scale,
    strokeWidth: values.strokeWidth,
  }),
);

export const previewSource = controlledPreview.source;

/** 对照实心与空心菱形箭头 */
const Demo: FC = controlledPreview.Component;
export default Demo;
