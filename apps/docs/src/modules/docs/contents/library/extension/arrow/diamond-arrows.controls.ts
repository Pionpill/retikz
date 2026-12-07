import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { diamondArrowsI18n } from './diamond-arrows.i18n';

/** 菱形箭头使用的稳定字段 id */
export const DiamondArrowsControlId = {
  Color: 'color',
  Scale: 'scale',
  LineWidth: 'strokeWidth',
} as const;

/** 菱形箭头的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = diamondArrowsI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          { kind: 'color', id: DiamondArrowsControlId.Color, label: text.color, defaultValue: '#2563eb' },
          {
            kind: 'range',
            id: DiamondArrowsControlId.Scale,
            label: text.scale,
            defaultValue: 1,
            min: 0.5,
            max: 2,
            step: 0.1,
          },
          {
            kind: 'range',
            id: DiamondArrowsControlId.LineWidth,
            label: text.strokeWidth,
            defaultValue: 1.5,
            min: 0.5,
            max: 4,
            step: 0.5,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { color: '#2563eb', scale: 1, strokeWidth: 1.5 },
    relatedApis: ['Layout.compile.arrows', 'Draw.arrow'],
  } satisfies PreviewControlContract;
};

/** 菱形箭头的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
