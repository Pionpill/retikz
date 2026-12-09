import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './surface-playground.controls';
import { renderSurfacePlayground } from './surface-playground.preview';

export const previewControls = previewControlContract.controls;

const preview = defineControlledPreview(previewControlContract, values => renderSurfacePlayground(values));

export const previewSource = preview.source;

const Demo = preview.Component;
export default Demo;
