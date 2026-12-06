import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { pathClipI18n } from './path-clip.i18n';

/** 路径裁剪示例使用的稳定字段 id */
export const PathClipControlId = {
  TipX: 'tipX',
  NotchX: 'notchX',
  HalfHeight: 'halfHeight',
  HoleSize: 'holeSize',
  FillRule: 'fillRule',
} as const;

/** 路径裁剪示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = pathClipI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        label: text.coordsSection,
        controls: [
          {
            kind: 'range',
            id: PathClipControlId.TipX,
            label: text.tipX,
            defaultValue: 78,
            min: 48,
            max: 92,
            step: 2,
          },
          {
            kind: 'range',
            id: PathClipControlId.NotchX,
            label: text.notchX,
            defaultValue: -38,
            min: -58,
            max: -18,
            step: 2,
          },
          {
            kind: 'range',
            id: PathClipControlId.HalfHeight,
            label: text.halfHeight,
            defaultValue: 50,
            min: 32,
            max: 66,
            step: 2,
          },
          {
            kind: 'range',
            id: PathClipControlId.HoleSize,
            label: text.holeSize,
            defaultValue: 14,
            min: 6,
            max: 24,
            step: 2,
          },
        ],
      },
      {
        label: text.fillRuleSection,
        controls: [
          {
            kind: 'select',
            id: PathClipControlId.FillRule,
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
      tipX: 78,
      notchX: -38,
      halfHeight: 50,
      holeSize: 14,
      fillRule: 'evenodd',
    },
    relatedApis: ['Layout.compile.clips', 'Scope.clip', 'IRPathClip.commands', 'IRPathClip.fillRule'],
  } satisfies PreviewControlContract;
};

/** 路径裁剪示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
