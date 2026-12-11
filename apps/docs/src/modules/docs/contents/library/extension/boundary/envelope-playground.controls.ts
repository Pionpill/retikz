import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { envelopePlaygroundI18n } from './envelope-playground.i18n';

/** capsule / roundedRect 包络连接面交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = envelopePlaygroundI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            id: 'type',
            kind: 'select',
            label: text.type,
            defaultValue: 'capsule',
            options: [
              { value: 'capsule', label: text.capsule },
              { value: 'roundedRect', label: text.roundedRect },
            ],
          },
          {
            id: 'fit',
            kind: 'select',
            label: text.fit,
            defaultValue: 'bounds',
            options: [
              { value: 'tight', label: text.tight },
              { value: 'bounds', label: text.bounds },
            ],
            visibleWhen: { controlId: 'type', oneOf: ['capsule'] },
          },
          {
            id: 'radius',
            kind: 'range',
            label: text.radius,
            defaultValue: 16,
            min: 0,
            max: 24,
            step: 4,
            visibleWhen: { controlId: 'type', oneOf: ['roundedRect'] },
          },
          { id: 'gap', kind: 'range', label: text.gap, defaultValue: 4, min: 0, max: 16, step: 2 },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      type: 'capsule',
      fit: 'bounds',
      radius: 16,
      gap: 4,
    },
    presets: [
      {
        id: 'rounded-rect',
        label: text.presetRounded,
        values: { type: 'roundedRect', fit: 'bounds', radius: 16, gap: 4 },
      },
    ],
    relatedApis: ['capsuleBoundaryDefinition', 'roundedRectBoundaryDefinition'],
  } satisfies PreviewControlContract;
};

/** capsule / roundedRect 包络连接面交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
