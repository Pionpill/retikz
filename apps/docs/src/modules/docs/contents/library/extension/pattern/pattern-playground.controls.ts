import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { patternPlaygroundI18n } from './pattern-playground.i18n';

/** 图案交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = patternPlaygroundI18n[lang];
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
            defaultValue: 'honeycomb',
            options: [
              { value: 'checkerboard', label: text.checkerboard },
              { value: 'bricks', label: text.bricks },
              { value: 'staggeredDots', label: text.staggeredDots },
              { value: 'stars', label: text.stars },
              { value: 'honeycomb', label: text.honeycomb },
              { value: 'waves', label: text.waves },
              { value: 'chevron', label: text.chevron },
              { value: 'triangles', label: text.triangles },
              { value: 'crosses', label: text.crosses },
            ],
          },
          { id: 'size', kind: 'range', label: text.size, defaultValue: 16, min: 8, max: 28, step: 2 },
          { id: 'rotation', kind: 'range', label: text.rotation, defaultValue: 0, min: -90, max: 90, step: 15 },
          {
            id: 'strokeWidth',
            kind: 'range',
            label: text.strokeWidth,
            defaultValue: 1.25,
            min: 0.5,
            max: 3,
            step: 0.25,
            visibleWhen: {
              controlId: 'shape',
              oneOf: ['bricks', 'honeycomb', 'waves', 'chevron', 'triangles', 'crosses'],
            },
          },
          {
            id: 'radius',
            kind: 'range',
            label: text.radius,
            defaultValue: 3.5,
            min: 1.5,
            max: 7,
            step: 0.5,
            visibleWhen: {
              controlId: 'shape',
              oneOf: ['staggeredDots', 'stars', 'crosses'],
            },
          },
          { id: 'color', kind: 'color', label: text.color, defaultValue: '#0f766e' },
          { id: 'background', kind: 'color', label: text.background, defaultValue: '#f0fdfa' },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      shape: 'honeycomb',
      size: 16,
      rotation: 0,
      strokeWidth: 1.25,
      radius: 3.5,
      color: '#0f766e',
      background: '#f0fdfa',
    },
    presets: [
      {
        id: 'dots',
        label: text.presetDots,
        values: {
          shape: 'staggeredDots',
          size: 16,
          rotation: 0,
          strokeWidth: 1.25,
          radius: 3.5,
          color: '#2563eb',
          background: '#eff6ff',
        },
      },
      {
        id: 'checker',
        label: text.presetChecker,
        values: {
          shape: 'checkerboard',
          size: 10,
          rotation: 30,
          strokeWidth: 1.25,
          radius: 3.5,
          color: '#7c3aed',
          background: '#f5f3ff',
        },
      },
    ],
    relatedApis: ['Layout.compile.patterns', 'IRPatternPaint'],
  } satisfies PreviewControlContract;
};

/** 图案交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
