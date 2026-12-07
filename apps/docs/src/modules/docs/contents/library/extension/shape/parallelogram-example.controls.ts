import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { parallelogramExampleI18n } from './parallelogram-example.i18n';

/** Parallelogram 示例使用的稳定字段 id */
export const ParallelogramExampleControlId = {
  Direction: 'slantDirection',
  Angle: 'slantAngle',
  CornerRadius: 'cornerRadius',
} as const;

/** Parallelogram 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = parallelogramExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: ParallelogramExampleControlId.Direction,
            label: text.direction,
            defaultValue: 'right',
            options: [
              { value: 'left', label: text.left },
              { value: 'right', label: text.right },
            ],
          },
          {
            kind: 'range',
            id: ParallelogramExampleControlId.Angle,
            label: text.angle,
            defaultValue: 70,
            min: 45,
            max: 90,
            step: 1,
          },
          {
            kind: 'range',
            id: ParallelogramExampleControlId.CornerRadius,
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
    canonicalValues: { slantDirection: 'right', slantAngle: 70, cornerRadius: 4 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Parallelogram 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
