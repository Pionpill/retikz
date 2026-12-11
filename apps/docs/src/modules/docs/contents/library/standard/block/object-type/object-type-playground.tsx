import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './object-type-playground.controls';
import { renderObjectTypePreview } from './object-type-playground.preview';

export const previewControls = previewControlContract.controls;

const preview = defineControlledPreview(previewControlContract, values => renderObjectTypePreview(values));

export const previewSource = preview.source;

const Demo = preview.Component;
export default Demo;
