import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { symbolMarkPlaygroundI18n } from './symbol-mark-playground.i18n';

/** 符号与几何标记交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = symbolMarkPlaygroundI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            id: 'shape',
            kind: 'select',
            label: text.shape,
            defaultValue: 'oplus',
            options: [
              { value: 'oplus', label: 'oplus' },
              { value: 'otimes', label: 'otimes' },
              { value: 'asterisk', label: 'asterisk' },
              { value: 'halfCircle', label: 'halfCircle' },
              { value: 'dash', label: 'dash' },
              { value: 'openStar', label: 'openStar' },
              { value: 'triangle', label: 'triangle' },
              { value: 'openTriangle', label: 'openTriangle' },
              { value: 'pentagon', label: 'pentagon' },
              { value: 'openPentagon', label: 'openPentagon' },
              { value: 'bullseye', label: 'bullseye' },
            ],
          },
          { id: 'scale', kind: 'range', label: text.scale, defaultValue: 1.8, min: 0.8, max: 2.6, step: 0.2 },
          { id: 'color', kind: 'color', label: text.color, defaultValue: '#2563eb' },
          {
            id: 'filled',
            kind: 'switch',
            label: text.filled,
            defaultValue: false,
            visibleWhen: { controlId: 'shape', oneOf: ['oplus', 'otimes'] },
          },
          {
            id: 'rays',
            kind: 'select',
            label: text.rays,
            defaultValue: '6',
            options: [
              { value: '6', label: text.rays6 },
              { value: '8', label: text.rays8 },
            ],
            visibleWhen: { controlId: 'shape', oneOf: ['asterisk'] },
          },
          {
            id: 'side',
            kind: 'select',
            label: text.side,
            defaultValue: 'left',
            options: [
              { value: 'left', label: text.left },
              { value: 'right', label: text.right },
              { value: 'top', label: text.top },
              { value: 'bottom', label: text.bottom },
            ],
            visibleWhen: { controlId: 'shape', oneOf: ['halfCircle'] },
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      shape: 'oplus',
      scale: 1.8,
      color: '#2563eb',
      filled: false,
      rays: '6',
      side: 'left',
    },
    presets: [
      {
        id: 'asterisk-8',
        label: text.presetAsterisk,
        values: {
          shape: 'asterisk',
          scale: 2,
          color: '#0f766e',
          filled: false,
          rays: '8',
          side: 'left',
        },
      },
      {
        id: 'half-circle',
        label: text.presetHalfCircle,
        values: {
          shape: 'halfCircle',
          scale: 2,
          color: '#0891b2',
          filled: false,
          rays: '6',
          side: 'right',
        },
      },
    ],
    relatedApis: ['Layout.compile.marks', 'Draw.marks'],
  } satisfies PreviewControlContract;
};

/** 符号与几何标记交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
