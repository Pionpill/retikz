import { defineControlledPreview } from '@/modules/docs/preview';

import { previewControlContract } from './package-module-playground.controls';
import { renderPackageModulePreview } from './package-module-playground.preview';

export const previewControls = previewControlContract.controls;

const preview = defineControlledPreview(previewControlContract, values => renderPackageModulePreview(values));

export const previewSource = preview.source;

const Demo = preview.Component;
export default Demo;
