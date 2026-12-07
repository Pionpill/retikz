import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { cylinderExampleI18n } from './cylinder-example.i18n';

/** Cylinder 示例使用的稳定字段 id */
export const CylinderExampleControlId = { Axis: 'axis', CapDepth: 'capDepth' } as const;

/** Cylinder 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = cylinderExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: CylinderExampleControlId.Axis,
            label: text.axis,
            defaultValue: 'vertical',
            options: [
              { value: 'vertical', label: text.vertical },
              { value: 'horizontal', label: text.horizontal },
            ],
          },
          {
            kind: 'range',
            id: CylinderExampleControlId.CapDepth,
            label: text.capDepth,
            defaultValue: 12,
            min: 0,
            max: 28,
            step: 1,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { axis: 'vertical', capDepth: 12 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Cylinder 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
