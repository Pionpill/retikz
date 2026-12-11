import type { Lang } from '@/i18n';
import { definePreviewControls } from '@/modules/docs/preview';
import type { PreviewControlContract } from '@/modules/docs/preview';

import { functionLogicPlaygroundI18n } from './function-logic-playground.i18n';

const createControls = (lang: Lang) => {
  const t = functionLogicPlaygroundI18n[lang];
  return definePreviewControls({
    presentation: 'panel',
    title: t.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: 'bodyMode',
            label: t.bodyMode,
            defaultValue: 'mixed',
            options: [
              { value: 'text', label: t.textBody },
              { value: 'mixed', label: t.mixedBody },
              { value: 'sections', label: t.sectionsBody },
            ],
          },
          {
            kind: 'select',
            id: 'returnsMode',
            label: t.returnsMode,
            defaultValue: 'fields',
            options: [
              { value: 'text', label: t.textReturns },
              { value: 'fields', label: t.fieldsReturns },
            ],
          },
          { kind: 'switch', id: 'showLogicTitle', label: t.showLogicTitle, defaultValue: false },
        ],
      },
    ],
  });
};

export const createPreviewControlContract = (lang: Lang) =>
  ({
    controls: createControls(lang),
    canonicalValues: {
      bodyMode: 'mixed',
      returnsMode: 'fields',
      showLogicTitle: false,
    },
    presets: [
      {
        id: 'sections',
        label: functionLogicPlaygroundI18n[lang].presetSections,
        values: { bodyMode: 'sections', returnsMode: 'fields', showLogicTitle: true },
      },
    ],
    relatedApis: ['FunctionBlock.body', 'FunctionBlock.returns', 'LogicBlock.body'],
  }) satisfies PreviewControlContract;

export const previewControlContract = createPreviewControlContract('zh');
