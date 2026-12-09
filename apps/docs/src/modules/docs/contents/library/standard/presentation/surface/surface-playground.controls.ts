import type { Lang } from '@/i18n';
import { definePreviewControls } from '@/modules/docs/preview';
import type { PreviewControlContract } from '@/modules/docs/preview';

import { surfacePlaygroundI18n } from './surface-playground.i18n';

const createControls = (lang: Lang) => {
  const t = surfacePlaygroundI18n[lang];
  return definePreviewControls({
    presentation: 'panel',
    title: t.title,
    sections: [
      {
        controls: [
          { kind: 'range', id: 'padding', label: t.padding, defaultValue: 16, min: 0, max: 32, step: 2 },
          { kind: 'range', id: 'cornerRadius', label: t.cornerRadius, defaultValue: 12, min: 0, max: 32, step: 2 },
          {
            kind: 'select',
            id: 'overflow',
            label: t.overflow,
            defaultValue: 'clip',
            options: [
              { value: 'visible', label: t.visible },
              { value: 'clip', label: t.clip },
            ],
          },
          { kind: 'switch', id: 'showBackground', label: t.showBackground, defaultValue: true },
          { kind: 'color', id: 'borderColor', label: t.borderColor, defaultValue: '#2563eb' },
          { kind: 'range', id: 'borderWidth', label: t.borderWidth, defaultValue: 1.5, min: 0, max: 4, step: 0.5 },
        ],
      },
    ],
  });
};

export const createPreviewControlContract = (lang: Lang) =>
  ({
    controls: createControls(lang),
    canonicalValues: {
      padding: 16,
      cornerRadius: 12,
      overflow: 'clip',
      showBackground: true,
      borderColor: '#2563eb',
      borderWidth: 1.5,
    },
    presets: [
      {
        id: 'clipped',
        label: surfacePlaygroundI18n[lang].presetClipped,
        values: { padding: 12, cornerRadius: 20, overflow: 'clip', showBackground: true, borderWidth: 2 },
      },
    ],
    relatedApis: [
      'Surface.padding',
      'Surface.cornerRadius',
      'Surface.overflow',
      'Surface.background',
      'Surface.border',
    ],
  }) satisfies PreviewControlContract;

export const previewControlContract = createPreviewControlContract('zh');
