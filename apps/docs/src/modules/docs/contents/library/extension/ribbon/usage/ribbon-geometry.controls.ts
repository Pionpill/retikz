import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { ribbonGeometryI18n } from './ribbon-geometry.i18n';

/** Ribbon 宽度 playground 的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = ribbonGeometryI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'select',
            id: 'widthMode',
            label: text.model,
            defaultValue: 'taper',
            options: [
              { value: 'fixed', label: text.fixed },
              { value: 'taper', label: text.taper },
              { value: 'stops', label: text.stops },
              { value: 'profile', label: text.profile },
            ],
          },
          {
            kind: 'range',
            id: 'fixedWidth',
            label: text.fixedWidth,
            defaultValue: 24,
            min: 4,
            max: 64,
            step: 2,
            visibleWhen: { controlId: 'widthMode', oneOf: ['fixed'] },
          },
          {
            kind: 'range',
            id: 'startWidth',
            label: text.startWidth,
            defaultValue: 16,
            min: 4,
            max: 64,
            step: 2,
            visibleWhen: { controlId: 'widthMode', oneOf: ['taper', 'stops', 'profile'] },
          },
          {
            kind: 'range',
            id: 'endWidth',
            label: text.endWidth,
            defaultValue: 44,
            min: 4,
            max: 64,
            step: 2,
            visibleWhen: { controlId: 'widthMode', oneOf: ['taper', 'stops'] },
          },
          {
            kind: 'range',
            id: 'middleWidth',
            label: text.middleWidth,
            defaultValue: 10,
            min: 4,
            max: 64,
            step: 2,
            visibleWhen: { controlId: 'widthMode', oneOf: ['stops'] },
          },
          {
            kind: 'range',
            id: 'peakWidth',
            label: text.peakWidth,
            defaultValue: 58,
            min: 8,
            max: 72,
            step: 2,
            visibleWhen: { controlId: 'widthMode', oneOf: ['profile'] },
          },
          {
            kind: 'select',
            id: 'endpointInterpolation',
            label: text.interpolation,
            defaultValue: 'smooth',
            options: [
              { value: 'linear', label: 'linear' },
              { value: 'smooth', label: 'smooth' },
            ],
            visibleWhen: { controlId: 'widthMode', oneOf: ['taper'] },
          },
          {
            kind: 'select',
            id: 'stopInterpolation',
            label: text.interpolation,
            defaultValue: 'smooth',
            options: [
              { value: 'linear', label: 'linear' },
              { value: 'smooth', label: 'smooth' },
              { value: 'step', label: 'step' },
            ],
            visibleWhen: { controlId: 'widthMode', oneOf: ['stops'] },
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: {
      widthMode: 'taper',
      fixedWidth: 24,
      startWidth: 16,
      endWidth: 44,
      middleWidth: 10,
      peakWidth: 58,
      endpointInterpolation: 'smooth',
      stopInterpolation: 'smooth',
    },
    relatedApis: ['Path.kind', 'Path.kindOptions'],
  } satisfies PreviewControlContract;
};

/** Ribbon 宽度 playground 的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
