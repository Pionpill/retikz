import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { crossExampleI18n } from './cross-example.i18n';

/** Cross 示例使用的稳定字段 id */
export const CrossExampleControlId = {
  HorizontalWidth: 'horizontalWidth',
  VerticalWidth: 'verticalWidth',
  TopHeight: 'topHeight',
  RightHeight: 'rightHeight',
  BottomHeight: 'bottomHeight',
  LeftHeight: 'leftHeight',
  Fill: 'fill',
} as const;

/** Cross 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = crossExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'range',
            id: CrossExampleControlId.HorizontalWidth,
            label: text.horizontalWidth,
            defaultValue: 14,
            min: 6,
            max: 28,
            step: 2,
          },
          {
            kind: 'range',
            id: CrossExampleControlId.VerticalWidth,
            label: text.verticalWidth,
            defaultValue: 14,
            min: 6,
            max: 28,
            step: 2,
          },
          {
            kind: 'range',
            id: CrossExampleControlId.TopHeight,
            label: text.topHeight,
            defaultValue: 48,
            min: 24,
            max: 72,
            step: 2,
          },
          {
            kind: 'range',
            id: CrossExampleControlId.RightHeight,
            label: text.rightHeight,
            defaultValue: 48,
            min: 24,
            max: 72,
            step: 2,
          },
          {
            kind: 'range',
            id: CrossExampleControlId.BottomHeight,
            label: text.bottomHeight,
            defaultValue: 48,
            min: 24,
            max: 72,
            step: 2,
          },
          {
            kind: 'range',
            id: CrossExampleControlId.LeftHeight,
            label: text.leftHeight,
            defaultValue: 48,
            min: 24,
            max: 72,
            step: 2,
          },
          { kind: 'color', id: CrossExampleControlId.Fill, label: text.fill, defaultValue: '#dbeafe' },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      horizontalWidth: 14,
      verticalWidth: 14,
      topHeight: 48,
      rightHeight: 48,
      bottomHeight: 48,
      leftHeight: 48,
      fill: '#dbeafe',
    },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Cross 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
