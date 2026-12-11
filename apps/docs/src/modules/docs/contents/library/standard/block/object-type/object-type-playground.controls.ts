import type { Lang } from '@/i18n';
import { definePreviewControls } from '@/modules/docs/preview';
import type { PreviewControlContract } from '@/modules/docs/preview';

import { objectTypePlaygroundI18n } from './object-type-playground.i18n';

const createControls = (lang: Lang) => {
  const t = objectTypePlaygroundI18n[lang];
  return definePreviewControls({
    presentation: 'panel',
    title: t.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: 'typeMode',
            label: t.typeMode,
            defaultValue: 'structure',
            options: [
              { value: 'structure', label: t.structure },
              { value: 'definition', label: t.definition },
            ],
          },
          { kind: 'switch', id: 'showTemplates', label: t.showTemplates, defaultValue: true },
          { kind: 'switch', id: 'hideSectionTitles', label: t.hideSectionTitles, defaultValue: false },
          {
            kind: 'switch',
            id: 'methodsFirst',
            label: t.methodsFirst,
            defaultValue: false,
            visibleWhen: { controlId: 'typeMode', oneOf: ['structure'] },
          },
        ],
      },
    ],
  });
};

export const createPreviewControlContract = (lang: Lang) =>
  ({
    controls: createControls(lang),
    canonicalValues: {
      typeMode: 'structure',
      showTemplates: true,
      hideSectionTitles: false,
      methodsFirst: false,
    },
    presets: [
      {
        id: 'alias',
        label: objectTypePlaygroundI18n[lang].presetAlias,
        values: { typeMode: 'definition', hideSectionTitles: true, showTemplates: false },
      },
    ],
    relatedApis: ['TypeBlock.definition', 'TypeBlock.attributes', 'ObjectBlock.sectionOrder'],
  }) satisfies PreviewControlContract;

export const previewControlContract = createPreviewControlContract('zh');
