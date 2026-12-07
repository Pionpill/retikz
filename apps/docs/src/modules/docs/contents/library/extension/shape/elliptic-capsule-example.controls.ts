import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { ellipticCapsuleExampleI18n } from './elliptic-capsule-example.i18n';

/** Elliptic Capsule 示例使用的稳定字段 id */
export const EllipticCapsuleExampleControlId = { Axis: 'axis', CapDepth: 'capDepth' } as const;

/** Elliptic Capsule 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = ellipticCapsuleExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: EllipticCapsuleExampleControlId.Axis,
            label: text.axis,
            defaultValue: 'vertical',
            options: [
              { value: 'vertical', label: text.vertical },
              { value: 'horizontal', label: text.horizontal },
            ],
          },
          {
            kind: 'range',
            id: EllipticCapsuleExampleControlId.CapDepth,
            label: text.capDepth,
            defaultValue: 8,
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
    canonicalValues: { axis: 'vertical', capDepth: 8 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Elliptic Capsule 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
