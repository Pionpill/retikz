import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { createPreviewControlContract, previewControlContract } from './cross-example.controls';
import { renderCrossExamplePreview } from './cross-example.preview';

export { createPreviewControlContract };
export const previewControls = previewControlContract.controls;

const controlledPreview = defineControlledPreview(previewControlContract, values =>
  renderCrossExamplePreview({
    horizontalWidth: values.horizontalWidth,
    verticalWidth: values.verticalWidth,
    topHeight: values.topHeight,
    rightHeight: values.rightHeight,
    bottomHeight: values.bottomHeight,
    leftHeight: values.leftHeight,
    fill: values.fill,
  }),
);

export const previewSource = controlledPreview.source;

/** 调整 Cross 的臂宽、四向延伸与填充 */
const Demo: FC = controlledPreview.Component;
export default Demo;
