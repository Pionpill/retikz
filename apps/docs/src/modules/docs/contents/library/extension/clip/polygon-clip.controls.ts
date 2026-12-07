import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { polygonClipI18n } from './polygon-clip.i18n';

/** 多边形裁剪示例使用的稳定字段 id */
export const PolygonClipControlId = {
  Top: 'top',
  Right: 'right',
  Left: 'left',
} as const;

/** 多边形裁剪示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = polygonClipI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'point',
            id: PolygonClipControlId.Top,
            label: text.top,
            defaultValue: [100, 24],
            min: [70, 10],
            max: [130, 60],
            step: 2,
          },
          {
            kind: 'point',
            id: PolygonClipControlId.Right,
            label: text.right,
            defaultValue: [180, 164],
            min: [140, 120],
            max: [190, 184],
            step: 2,
          },
          {
            kind: 'point',
            id: PolygonClipControlId.Left,
            label: text.left,
            defaultValue: [20, 164],
            min: [10, 120],
            max: [60, 184],
            step: 2,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      top: [100, 24],
      right: [180, 164],
      left: [20, 164],
    },
    relatedApis: ['Layout.compile.clips', 'Scope.clip', 'IRPolygonClip.points'],
  } satisfies PreviewControlContract;
};

/** 多边形裁剪示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
