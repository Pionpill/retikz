import type { FC } from 'react';

import { defineControlledPreview } from '@/modules/docs/preview';

import { contourFilletControls, previewControlContract } from './contour-fillet.controls';
import { ContourFilletPreview } from './contour-fillet.preview';

export const previewControls = contourFilletControls;

const controlledPreview = defineControlledPreview(previewControlContract, values =>
  ContourFilletPreview({
    shape: values.shape,
    radius: values.radius,
    rayAngle: values.rayAngle,
  }),
);

export const previewSource = controlledPreview.source;

/** 受控展示圆角轮廓求解、命令构建与倒角感知射线求交 */
const Demo: FC = controlledPreview.Component;

export default Demo;
