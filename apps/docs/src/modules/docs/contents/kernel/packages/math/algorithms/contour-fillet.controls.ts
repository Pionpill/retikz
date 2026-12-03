import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { contourFilletI18n } from './contour-fillet.i18n';

/** 圆角轮廓 playground 的稳定字段 id */
export const ContourFilletControlId = {
  Shape: 'shape',
  Radius: 'radius',
  RayAngle: 'rayAngle',
} as const;

/** 圆角轮廓与射线求交控制面板 */
export const createContourFilletControls = (i18n: typeof contourFilletI18n.zh) =>
  definePreviewControls({
    presentation: 'panel',
    title: i18n.label1,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: ContourFilletControlId.Shape,
            label: i18n.label2,
            defaultValue: 'pentagon',
            options: [
              { value: 'pentagon', label: i18n.label3 },
              { value: 'star', label: i18n.label4 },
              { value: 'arcCap', label: i18n.label5 },
            ],
          },
          {
            kind: 'range',
            id: ContourFilletControlId.Radius,
            label: i18n.label6,
            defaultValue: 18,
            min: 0,
            max: 45,
            step: 3,
          },
          {
            kind: 'range',
            id: ContourFilletControlId.RayAngle,
            label: i18n.label7,
            defaultValue: 45,
            min: 0,
            max: 345,
            step: 15,
          },
        ],
      },
    ],
  });

export const contourFilletControls = createContourFilletControls(contourFilletI18n.zh);

/** 圆角轮廓 playground 的稳定状态、预设与 API 覆盖 */
export const createPreviewControlContract = (lang: Lang) => {
  const i18n = contourFilletI18n[lang];

  return {
    controls: createContourFilletControls(i18n),
    canonicalValues: { shape: 'pentagon', radius: 18, rayAngle: 45 },
    presets: [
      { id: 'rounded-pentagon', label: i18n.label8, values: { shape: 'pentagon', radius: 18, rayAngle: 45 } },
      { id: 'concave-star', label: i18n.label9, values: { shape: 'star', radius: 24, rayAngle: 90 } },
      { id: 'arc-line-cap', label: i18n.label10, values: { shape: 'arcCap', radius: 18, rayAngle: 45 } },
    ],
    relatedApis: [
      'verticesToSegments',
      'solveContourFillets',
      'buildContourCommands',
      'intersectContourRay',
      'ContourSegment',
      'ContourCommand',
    ],
  } satisfies PreviewControlContract;
};

export const previewControlContract = createPreviewControlContract('zh');
