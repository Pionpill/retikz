import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './block-layout.controls';
import { renderBlockLayoutPreview } from './block-layout.preview';

export const previewControls = previewControlContract.controls;

const preview = defineControlledPreview(previewControlContract, values => renderBlockLayoutPreview(values));

export const previewSource = preview.source;

const Demo = preview.Component;
export default Demo;
