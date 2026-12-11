import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { arrowPlaygroundI18n } from './arrow-playground.i18n';

/** 箭头交互示例的稳定控件契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = arrowPlaygroundI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            id: 'shape',
            kind: 'select',
            label: text.shape,
            defaultValue: 'diamond',
            options: [
              { value: 'diamond', label: text.diamond },
              { value: 'openDiamond', label: text.openDiamond },
              { value: 'kite', label: text.kite },
              { value: 'openKite', label: text.openKite },
              { value: 'square', label: text.square },
              { value: 'openSquare', label: text.openSquare },
              { value: 'straightBarb', label: text.straightBarb },
              { value: 'bar', label: text.bar },
              { value: 'crowFoot', label: text.crowFoot },
            ],
          },
          {
            id: 'placement',
            kind: 'select',
            label: text.placement,
            defaultValue: 'end',
            options: [
              { value: 'end', label: text.endOnly },
              { value: 'both', label: text.bothEnds },
            ],
          },
          { id: 'scale', kind: 'range', label: text.scale, defaultValue: 1.5, min: 0.8, max: 2.6, step: 0.2 },
          {
            id: 'strokeWidth',
            kind: 'range',
            label: text.strokeWidth,
            defaultValue: 1.5,
            min: 0.75,
            max: 3,
            step: 0.25,
          },
          { id: 'color', kind: 'color', label: text.color, defaultValue: '#2563eb' },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      shape: 'diamond',
      placement: 'end',
      scale: 1.5,
      strokeWidth: 1.5,
      color: '#2563eb',
    },
    presets: [
      {
        id: 'crow-foot-both',
        label: text.presetCrowFoot,
        values: {
          shape: 'crowFoot',
          placement: 'both',
          scale: 1.6,
          strokeWidth: 1.75,
          color: '#dc2626',
        },
      },
    ],
    relatedApis: ['Layout.compile.arrows', 'Path.arrow'],
  } satisfies PreviewControlContract;
};

/** 箭头交互示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
