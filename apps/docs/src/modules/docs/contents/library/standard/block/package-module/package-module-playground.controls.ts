import type { Lang } from '@/i18n';
import { definePreviewControls } from '@/modules/docs/preview';
import type { PreviewControlContract } from '@/modules/docs/preview';

import { packageModulePlaygroundI18n } from './package-module-playground.i18n';

const createControls = (lang: Lang) => {
  const t = packageModulePlaygroundI18n[lang];
  return definePreviewControls({
    presentation: 'panel',
    title: t.title,
    sections: [
      {
        controls: [
          { kind: 'switch', id: 'showDependencies', label: t.showDependencies, defaultValue: true },
          { kind: 'switch', id: 'showInternals', label: t.showInternals, defaultValue: true },
          {
            kind: 'select',
            id: 'fieldDirection',
            label: t.fieldDirection,
            defaultValue: 'row',
            options: [
              { value: 'row', label: t.row },
              { value: 'column', label: t.column },
            ],
          },
          { kind: 'switch', id: 'hideTitles', label: t.hideTitles, defaultValue: false },
        ],
      },
    ],
  });
};

export const createPreviewControlContract = (lang: Lang) =>
  ({
    controls: createControls(lang),
    canonicalValues: {
      showDependencies: true,
      showInternals: true,
      fieldDirection: 'row',
      hideTitles: false,
    },
    presets: [
      {
        id: 'compact',
        label: packageModulePlaygroundI18n[lang].presetCompact,
        values: { hideTitles: true, fieldDirection: 'column', showInternals: false },
      },
    ],
    relatedApis: ['PackageBlock.entries', 'PackageBlock.modules', 'ModuleBlock.exports', 'ModuleBlock.internals'],
  }) satisfies PreviewControlContract;

export const previewControlContract = createPreviewControlContract('zh');
