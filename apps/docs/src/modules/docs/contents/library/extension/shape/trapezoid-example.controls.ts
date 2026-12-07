import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { trapezoidExampleI18n } from './trapezoid-example.i18n';

/** Trapezoid 示例使用的稳定字段 id */
export const TrapezoidExampleControlId = {
  ShortSide: 'shortSide',
  ShortSideRatio: 'shortSideRatio',
  CornerRadius: 'cornerRadius',
} as const;

/** Trapezoid 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = trapezoidExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: TrapezoidExampleControlId.ShortSide,
            label: text.shortSide,
            defaultValue: 'top',
            options: [
              { value: 'top', label: text.top },
              { value: 'right', label: text.right },
              { value: 'bottom', label: text.bottom },
              { value: 'left', label: text.left },
            ],
          },
          {
            kind: 'range',
            id: TrapezoidExampleControlId.ShortSideRatio,
            label: text.shortSideRatio,
            defaultValue: 0.72,
            min: 0.3,
            max: 1,
            step: 0.02,
          },
          {
            kind: 'range',
            id: TrapezoidExampleControlId.CornerRadius,
            label: text.cornerRadius,
            defaultValue: 4,
            min: 0,
            max: 20,
            step: 1,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { shortSide: 'top', shortSideRatio: 0.72, cornerRadius: 4 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Trapezoid 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
