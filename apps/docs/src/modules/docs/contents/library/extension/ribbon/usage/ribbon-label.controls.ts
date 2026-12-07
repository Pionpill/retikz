import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { ribbonLabelI18n } from './ribbon-label.i18n';

/** Ribbon 标注的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = ribbonLabelI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          { kind: 'range', id: 'position', label: text.position, defaultValue: 0.5, min: 0, max: 1, step: 0.05 },
          {
            kind: 'select',
            id: 'placement',
            label: text.placement,
            defaultValue: 'inside',
            options: [
              { value: 'inside', label: text.inside },
              { value: 'outside', label: text.outside },
            ],
          },
          {
            kind: 'select',
            id: 'side',
            label: text.side,
            defaultValue: 'top',
            options: [
              { value: 'top', label: text.top },
              { value: 'bottom', label: text.bottom },
              { value: 'left', label: text.left },
              { value: 'right', label: text.right },
            ],
            visibleWhen: { controlId: 'placement', oneOf: ['outside'] },
          },
          { kind: 'switch', id: 'sloped', label: text.sloped, defaultValue: true },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { position: 0.5, placement: 'inside', side: 'top', sloped: true },
    relatedApis: ['Path.kindOptions.label'],
  } satisfies PreviewControlContract;
};

/** Ribbon 标注的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
