import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { crowFootArrowI18n } from './crow-foot-arrow.i18n';

/** CrowFoot 示例使用的稳定字段 id */
export const CrowFootArrowControlId = {
  Length: 'length',
  Width: 'width',
  LineWidth: 'strokeWidth',
  Color: 'color',
} as const;

/** CrowFoot 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = crowFootArrowI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'range',
            id: CrowFootArrowControlId.Length,
            label: text.length,
            defaultValue: 12,
            min: 4,
            max: 24,
            step: 1,
          },
          {
            kind: 'range',
            id: CrowFootArrowControlId.Width,
            label: text.width,
            defaultValue: 16,
            min: 6,
            max: 28,
            step: 1,
          },
          {
            kind: 'range',
            id: CrowFootArrowControlId.LineWidth,
            label: text.strokeWidth,
            defaultValue: 1.5,
            min: 0.5,
            max: 4,
            step: 0.5,
          },
          { kind: 'color', id: CrowFootArrowControlId.Color, label: text.color, defaultValue: '#2563eb' },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { length: 12, width: 16, strokeWidth: 1.5, color: '#2563eb' },
    relatedApis: ['Layout.compile.arrows', 'Draw.arrow'],
  } satisfies PreviewControlContract;
};

/** CrowFoot 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
