import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { createPreviewControlContract, previewControlContract } from './sector-example.controls';
import { renderSectorExamplePreview } from './sector-example.preview';

export { createPreviewControlContract };
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values => renderSectorExamplePreview(values));

export const previewSource = controlledPreview.source;

/** 调整 Sector 的半径、角度和圆角 */
const Demo: FC = controlledPreview.Component;
export default Demo;
