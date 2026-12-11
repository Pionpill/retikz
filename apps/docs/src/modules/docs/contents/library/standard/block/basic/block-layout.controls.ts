import type { Lang } from '@/i18n';
import { definePreviewControls } from '@/modules/docs/preview';
import type { PreviewControlContract } from '@/modules/docs/preview';

import { blockLayoutI18n } from './block-layout.i18n';

const createControls = (lang: Lang) => {
  const t = blockLayoutI18n[lang];
  return definePreviewControls({
    presentation: 'panel',
    title: t.title,
    sections: [
      {
        label: t.card,
        controls: [
          { kind: 'color', id: 'color', label: t.color, defaultValue: '#2563eb' },
          { kind: 'switch', id: 'showNote', label: t.showNote, defaultValue: true },
        ],
      },
      {
        label: t.section,
        controls: [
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
          {
            kind: 'select',
            id: 'columnRatio',
            label: t.columnRatio,
            defaultValue: '1:2',
            options: [
              { value: '1:2', label: t.ratio12 },
              { value: '1:1', label: t.ratio11 },
              { value: '2:3', label: t.ratio23 },
            ],
            visibleWhen: { controlId: 'fieldDirection', oneOf: ['row'] },
          },
          { kind: 'switch', id: 'hideTitle', label: t.hideTitle, defaultValue: false },
          { kind: 'switch', id: 'showFootnote', label: t.showFootnote, defaultValue: true },
        ],
      },
    ],
  });
};

export const createPreviewControlContract = (lang: Lang) =>
  ({
    controls: createControls(lang),
    canonicalValues: {
      color: '#2563eb',
      showNote: true,
      fieldDirection: 'row',
      columnRatio: '1:2',
      hideTitle: false,
      showFootnote: true,
    },
    presets: [
      {
        id: 'stacked',
        label: blockLayoutI18n[lang].presetStacked,
        values: { fieldDirection: 'column', showFootnote: true, hideTitle: false },
      },
    ],
    relatedApis: ['Block.color', 'Block.note', 'BlockSection.fieldDirection', 'BlockSection.columnRatio'],
  }) satisfies PreviewControlContract;

export const previewControlContract = createPreviewControlContract('zh');
