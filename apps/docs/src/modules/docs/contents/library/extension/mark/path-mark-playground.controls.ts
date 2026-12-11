import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { pathMarkPlaygroundI18n } from './path-mark-playground.i18n';

/** 沿线刻度、折角与断口标记交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = pathMarkPlaygroundI18n[lang];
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
            defaultValue: 'ticks',
            options: [
              { value: 'ticks', label: text.ticks },
              { value: 'chevrons', label: text.chevrons },
              { value: 'breakMark', label: text.breakMark },
            ],
          },
          { id: 'scale', kind: 'range', label: text.scale, defaultValue: 1.6, min: 1, max: 2.4, step: 0.2 },
          { id: 'color', kind: 'color', label: text.color, defaultValue: '#0f766e' },
          {
            id: 'count',
            kind: 'select',
            label: text.count,
            defaultValue: '2',
            options: [
              { value: '1', label: '1' },
              { value: '2', label: '2' },
              { value: '3', label: '3' },
            ],
            visibleWhen: { controlId: 'shape', oneOf: ['ticks', 'chevrons'] },
          },
          {
            id: 'angle',
            kind: 'range',
            label: text.angle,
            defaultValue: 30,
            min: -60,
            max: 60,
            step: 15,
            visibleWhen: { controlId: 'shape', oneOf: ['ticks'] },
          },
          {
            id: 'spacing',
            kind: 'range',
            label: text.spacing,
            defaultValue: 2.5,
            min: 1.5,
            max: 5,
            step: 0.5,
            visibleWhen: { controlId: 'shape', oneOf: ['ticks', 'chevrons'] },
          },
          {
            id: 'style',
            kind: 'select',
            label: text.style,
            defaultValue: 'wave',
            options: [
              { value: 'wave', label: text.wave },
              { value: 'zigzag', label: text.zigzag },
            ],
            visibleWhen: { controlId: 'shape', oneOf: ['breakMark'] },
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      shape: 'ticks',
      scale: 1.6,
      color: '#0f766e',
      count: '2',
      angle: 30,
      spacing: 2.5,
      style: 'wave',
    },
    presets: [
      {
        id: 'chevrons',
        label: text.presetChevrons,
        values: {
          shape: 'chevrons',
          scale: 1.6,
          color: '#ea580c',
          count: '2',
          angle: 30,
          spacing: 3,
          style: 'wave',
        },
      },
      {
        id: 'break-zigzag',
        label: text.presetBreak,
        values: {
          shape: 'breakMark',
          scale: 1.8,
          color: '#7c3aed',
          count: '2',
          angle: 30,
          spacing: 2.5,
          style: 'zigzag',
        },
      },
    ],
    relatedApis: ['ticksMarkDefinition', 'chevronsMarkDefinition', 'breakMarkDefinition'],
  } satisfies PreviewControlContract;
};

/** 沿线刻度、折角与断口标记交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
