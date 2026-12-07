import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { starExampleI18n } from './star-example.i18n';

/** Star 示例使用的稳定字段 id */
export const StarExampleControlId = {
  Points: 'points',
  InnerRadius: 'innerRadius',
  OuterRadius: 'outerRadius',
  Rotate: 'rotate',
  CornerRadius: 'cornerRadius',
} as const;

/** Star 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = starExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'range',
            id: StarExampleControlId.Points,
            label: text.points,
            defaultValue: 5,
            min: 3,
            max: 10,
            step: 1,
          },
          {
            kind: 'range',
            id: StarExampleControlId.InnerRadius,
            label: text.innerRadius,
            defaultValue: 30,
            min: 14,
            max: 52,
            step: 2,
          },
          {
            kind: 'range',
            id: StarExampleControlId.OuterRadius,
            label: text.outerRadius,
            defaultValue: 68,
            min: 54,
            max: 82,
            step: 2,
          },
          {
            kind: 'range',
            id: StarExampleControlId.Rotate,
            label: text.rotate,
            defaultValue: 0,
            min: -180,
            max: 180,
            step: 5,
          },
          {
            kind: 'range',
            id: StarExampleControlId.CornerRadius,
            label: text.cornerRadius,
            defaultValue: 3,
            min: 0,
            max: 14,
            step: 1,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { points: 5, innerRadius: 30, outerRadius: 68, rotate: 0, cornerRadius: 3 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Star 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
