import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { compoundClipI18n } from './compound-clip.i18n';

/** 组合裁剪示例使用的稳定字段 id */
export const CompoundClipControlId = {
  Radius: 'radius',
  Offset: 'offset',
  FillRule: 'fillRule',
} as const;

/** 组合裁剪示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = compoundClipI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        label: text.childSection,
        controls: [
          {
            kind: 'range',
            id: CompoundClipControlId.Radius,
            label: text.radius,
            defaultValue: 58,
            min: 34,
            max: 72,
            step: 2,
          },
          {
            kind: 'range',
            id: CompoundClipControlId.Offset,
            label: text.offset,
            defaultValue: 38,
            min: 16,
            max: 72,
            step: 2,
          },
        ],
      },
      {
        label: text.compoundSection,
        controls: [
          {
            kind: 'select',
            id: CompoundClipControlId.FillRule,
            label: text.fillRule,
            defaultValue: 'evenodd',
            options: [
              { value: 'nonzero', label: text.nonzero },
              { value: 'evenodd', label: text.evenodd },
            ],
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      radius: 58,
      offset: 38,
      fillRule: 'evenodd',
    },
    relatedApis: ['Layout.compile.clips', 'Scope.clip', 'IRCompoundClip.children', 'IRCompoundClip.fillRule'],
  } satisfies PreviewControlContract;
};

/** 组合裁剪示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
