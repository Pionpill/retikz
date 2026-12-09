import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './function-logic-playground.controls';
import { renderFunctionLogicPreview } from './function-logic-playground.preview';

export const previewControls = previewControlContract.controls;

const preview = defineControlledPreview(previewControlContract, values => renderFunctionLogicPreview(values));

export const previewSource = preview.source;

const Demo = preview.Component;
export default Demo;
