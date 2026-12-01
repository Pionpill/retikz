import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { demoI18n } from './kite-arrows.i18n';

/** 本节端点的本地化控件与重置基线 */
export const createPreviewControlContract = (lang: Lang) => {
  const label = demoI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: label.title,
    sections: [
      {
        controls: [
          { id: 'length', kind: 'range', label: label.length, defaultValue: 11, min: 4, max: 22, step: 1 },
          { id: 'width', kind: 'range', label: label.width, defaultValue: 6, min: 4, max: 20, step: 1 },
          {
            id: 'strokeWidth',
            kind: 'range',
            label: label.strokeWidth,
            defaultValue: 1.5,
            min: 0.5,
            max: 4,
            step: 0.5,
          },
          { id: 'color', kind: 'color', label: label.color, defaultValue: '#2563eb' },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { length: 11, width: 6, strokeWidth: 1.5, color: '#2563eb' },
    relatedApis: ['Draw.arrowDetail'],
  } satisfies PreviewControlContract;
};

export const previewControlContract = createPreviewControlContract('zh');
