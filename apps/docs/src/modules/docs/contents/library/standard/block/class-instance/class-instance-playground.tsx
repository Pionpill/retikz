import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './class-instance-playground.controls';
import { renderClassInstancePreview } from './class-instance-playground.preview';

export const previewControls = previewControlContract.controls;

const preview = defineControlledPreview(previewControlContract, values => renderClassInstancePreview(values));

export const previewSource = preview.source;

const Demo = preview.Component;
export default Demo;
