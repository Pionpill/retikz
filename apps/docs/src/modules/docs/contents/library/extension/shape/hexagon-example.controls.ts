import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { hexagonExampleI18n } from './hexagon-example.i18n';

/** Hexagon 示例使用的稳定字段 id */
export const HexagonExampleControlId = { ShoulderDepth: 'shoulderDepth', CornerRadius: 'cornerRadius' } as const;

/** Hexagon 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = hexagonExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'range',
            id: HexagonExampleControlId.ShoulderDepth,
            label: text.shoulderDepth,
            defaultValue: 12,
            min: 0,
            max: 40,
            step: 1,
          },
          {
            kind: 'range',
            id: HexagonExampleControlId.CornerRadius,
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
    canonicalValues: { shoulderDepth: 12, cornerRadius: 4 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Hexagon 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
