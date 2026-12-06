import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { barArrowI18n } from './bar-arrow.i18n';

/** Bar 示例使用的稳定字段 id */
export const BarArrowControlId = {
  Length: 'length',
  Width: 'width',
  LineWidth: 'strokeWidth',
  Color: 'color',
} as const;

/** Bar 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = barArrowI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'range',
            id: BarArrowControlId.Length,
            label: text.length,
            defaultValue: 10,
            min: 4,
            max: 20,
            step: 1,
          },
          { kind: 'range', id: BarArrowControlId.Width, label: text.width, defaultValue: 14, min: 6, max: 24, step: 1 },
          {
            kind: 'range',
            id: BarArrowControlId.LineWidth,
            label: text.strokeWidth,
            defaultValue: 1.5,
            min: 0.5,
            max: 4,
            step: 0.5,
          },
          { kind: 'color', id: BarArrowControlId.Color, label: text.color, defaultValue: '#2563eb' },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { length: 10, width: 14, strokeWidth: 1.5, color: '#2563eb' },
    relatedApis: ['Layout.compile.arrows', 'Draw.arrow'],
  } satisfies PreviewControlContract;
};

/** Bar 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
