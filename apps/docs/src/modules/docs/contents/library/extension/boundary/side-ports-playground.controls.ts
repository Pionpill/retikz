import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { sidePortsPlaygroundI18n } from './side-ports-playground.i18n';

/** sidePorts 交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = sidePortsPlaygroundI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          { id: 'count', kind: 'range', label: text.count, defaultValue: 3, min: 1, max: 6, step: 1 },
          {
            id: 'sides',
            kind: 'select',
            label: text.sides,
            defaultValue: 'horizontal',
            options: [
              { value: 'horizontal', label: text.horizontal },
              { value: 'vertical', label: text.vertical },
              { value: 'all', label: text.all },
            ],
          },
          { id: 'gap', kind: 'range', label: text.gap, defaultValue: 4, min: 0, max: 14, step: 2 },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      count: 3,
      sides: 'horizontal',
      gap: 4,
    },
    presets: [
      {
        id: 'all-sides',
        label: text.presetAll,
        values: { count: 3, sides: 'all', gap: 4 },
      },
    ],
    relatedApis: ['sidePortsBoundaryDefinition', 'Node.boundary'],
  } satisfies PreviewControlContract;
};

/** sidePorts 交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
