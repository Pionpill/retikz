import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { circleEllipseClipI18n } from './circle-ellipse-clip.i18n';

/** 圆形与椭圆裁剪示例使用的稳定字段 id */
export const CircleEllipseClipControlId = {
  CircleRadius: 'circleRadius',
  EllipseRadiusX: 'ellipseRadiusX',
  EllipseRadiusY: 'ellipseRadiusY',
} as const;

/** 圆形与椭圆裁剪示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = circleEllipseClipI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        label: text.circleSection,
        controls: [
          {
            kind: 'range',
            id: CircleEllipseClipControlId.CircleRadius,
            label: text.circleRadius,
            defaultValue: 48,
            min: 28,
            max: 66,
            step: 2,
          },
        ],
      },
      {
        label: text.ellipseSection,
        controls: [
          {
            kind: 'range',
            id: CircleEllipseClipControlId.EllipseRadiusX,
            label: text.ellipseRadiusX,
            defaultValue: 62,
            min: 34,
            max: 76,
            step: 2,
          },
          {
            kind: 'range',
            id: CircleEllipseClipControlId.EllipseRadiusY,
            label: text.ellipseRadiusY,
            defaultValue: 42,
            min: 24,
            max: 62,
            step: 2,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      circleRadius: 48,
      ellipseRadiusX: 62,
      ellipseRadiusY: 42,
    },
    relatedApis: ['Layout.compile.clips', 'Scope.clip', 'IRCircleClip.r', 'IREllipseClip.rx', 'IREllipseClip.ry'],
  } satisfies PreviewControlContract;
};

/** 圆形与椭圆裁剪示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
