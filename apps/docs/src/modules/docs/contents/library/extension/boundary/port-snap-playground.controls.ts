import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { portSnapPlaygroundI18n } from './port-snap-playground.i18n';

/** 端口吸附连接面交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = portSnapPlaygroundI18n[lang];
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
            defaultValue: 'horizontalPorts',
            options: [
              { value: 'cardinal', label: text.cardinal },
              { value: 'horizontalPorts', label: text.horizontalPorts },
              { value: 'verticalPorts', label: text.verticalPorts },
              { value: 'compass', label: text.compass },
            ],
          },
          { id: 'gap', kind: 'range', label: text.gap, defaultValue: 4, min: 0, max: 16, step: 2 },
          {
            id: 'bias',
            kind: 'range',
            label: text.bias,
            defaultValue: 0.4,
            min: -1,
            max: 1,
            step: 0.2,
            visibleWhen: {
              controlId: 'type',
              oneOf: ['horizontalPorts', 'verticalPorts'],
            },
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      type: 'horizontalPorts',
      gap: 4,
      bias: 0.4,
    },
    presets: [
      {
        id: 'cardinal',
        label: text.presetCardinal,
        values: { type: 'cardinal', gap: 4, bias: 0.4 },
      },
      {
        id: 'compass',
        label: text.presetCompass,
        values: { type: 'compass', gap: 6, bias: 0.4 },
      },
    ],
    relatedApis: ['Layout.compile.boundaries', 'Node.boundary'],
  } satisfies PreviewControlContract;
};

/** 端口吸附连接面交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
