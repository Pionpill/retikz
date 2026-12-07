import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { contourExampleI18n } from './contour-example.i18n';

/** Contour 示例使用的稳定字段 id */
export const ContourExampleControlId = {
  Preset: 'preset',
  CornerRadius: 'cornerRadius',
} as const;

/** Contour 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = contourExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: ContourExampleControlId.Preset,
            label: text.preset,
            defaultValue: 'tag',
            options: [
              { value: 'tag', label: text.tag },
              { value: 'shield', label: text.shield },
              { value: 'notch', label: text.notch },
            ],
          },
          {
            kind: 'range',
            id: ContourExampleControlId.CornerRadius,
            label: text.cornerRadius,
            defaultValue: 8,
            min: 0,
            max: 24,
            step: 1,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { preset: 'tag', cornerRadius: 8 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Contour 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
