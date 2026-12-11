import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { paddedCenterPlaygroundI18n } from './padded-center-playground.i18n';

/** paddedRect / center 连接面交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = paddedCenterPlaygroundI18n[lang];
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
            defaultValue: 'paddedRect',
            options: [
              { value: 'paddedRect', label: text.paddedRect },
              { value: 'center', label: text.center },
            ],
          },
          {
            id: 'top',
            kind: 'range',
            label: text.top,
            defaultValue: 10,
            min: -8,
            max: 20,
            step: 4,
            visibleWhen: { controlId: 'type', oneOf: ['paddedRect'] },
          },
          {
            id: 'right',
            kind: 'range',
            label: text.right,
            defaultValue: 14,
            min: -8,
            max: 20,
            step: 4,
            visibleWhen: { controlId: 'type', oneOf: ['paddedRect'] },
          },
          {
            id: 'bottom',
            kind: 'range',
            label: text.bottom,
            defaultValue: 4,
            min: -8,
            max: 20,
            step: 4,
            visibleWhen: { controlId: 'type', oneOf: ['paddedRect'] },
          },
          {
            id: 'left',
            kind: 'range',
            label: text.left,
            defaultValue: 4,
            min: -8,
            max: 20,
            step: 4,
            visibleWhen: { controlId: 'type', oneOf: ['paddedRect'] },
          },
          {
            id: 'offsetX',
            kind: 'range',
            label: text.offsetX,
            defaultValue: 0,
            min: -24,
            max: 24,
            step: 6,
            visibleWhen: { controlId: 'type', oneOf: ['center'] },
          },
          {
            id: 'offsetY',
            kind: 'range',
            label: text.offsetY,
            defaultValue: 0,
            min: -18,
            max: 18,
            step: 6,
            visibleWhen: { controlId: 'type', oneOf: ['center'] },
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      type: 'paddedRect',
      top: 10,
      right: 14,
      bottom: 4,
      left: 4,
      offsetX: 0,
      offsetY: 0,
    },
    presets: [
      {
        id: 'center-offset',
        label: text.presetCenter,
        values: {
          type: 'center',
          top: 10,
          right: 14,
          bottom: 4,
          left: 4,
          offsetX: 12,
          offsetY: -6,
        },
      },
    ],
    relatedApis: ['paddedRectBoundaryDefinition', 'centerBoundaryDefinition'],
  } satisfies PreviewControlContract;
};

/** paddedRect / center 连接面交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
