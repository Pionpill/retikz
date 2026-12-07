import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { createPreviewControlContract, previewControlContract } from './ribbon-geometry.controls';
import { renderRibbonGeometryPreview } from './ribbon-geometry.preview';

export { createPreviewControlContract };
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values =>
  renderRibbonGeometryPreview(values),
);

export const previewSource = controlledPreview.source;

/** Ribbon 宽度 playground */
const Demo: FC = controlledPreview.Component;
export default Demo;
