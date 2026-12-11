import type { Lang } from '@/i18n';
import { definePreviewControls } from '@/modules/docs/preview';
import type { PreviewControlContract } from '@/modules/docs/preview';

import { classInstancePlaygroundI18n } from './class-instance-playground.i18n';

const createControls = (lang: Lang) => {
  const t = classInstancePlaygroundI18n[lang];
  return definePreviewControls({
    presentation: 'panel',
    title: t.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: 'visibilityMode',
            label: t.visibility,
            defaultValue: 'auto',
            options: [
              { value: 'auto', label: t.visAuto },
              { value: 'show', label: t.visShow },
              { value: 'hide', label: t.visHide },
            ],
          },
          { kind: 'switch', id: 'showStatic', label: t.showStatic, defaultValue: true },
          {
            kind: 'select',
            id: 'methodsDirection',
            label: t.methodsDirection,
            defaultValue: 'column',
            options: [
              { value: 'column', label: t.column },
              { value: 'row', label: t.row },
            ],
          },
          { kind: 'switch', id: 'showClassName', label: t.showClassName, defaultValue: true },
        ],
      },
    ],
  });
};

export const createPreviewControlContract = (lang: Lang) =>
  ({
    controls: createControls(lang),
    canonicalValues: {
      visibilityMode: 'auto',
      showStatic: true,
      methodsDirection: 'column',
      showClassName: true,
    },
    presets: [
      {
        id: 'compact',
        label: classInstancePlaygroundI18n[lang].presetCompact,
        values: { visibilityMode: 'hide', methodsDirection: 'row', showStatic: false },
      },
    ],
    relatedApis: ['ClassBlock.showVisibility', 'ClassBlock.staticAttributes', 'InstanceBlock.className'],
  }) satisfies PreviewControlContract;

export const previewControlContract = createPreviewControlContract('zh');
