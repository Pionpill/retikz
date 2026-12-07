import type { Lang } from '@/i18n';
import type { PreviewControlContract } from '@/modules/docs/preview';
import { definePreviewControls } from '@/modules/docs/preview';

import { sectorExampleI18n } from './sector-example.i18n';

/** Sector 示例使用的稳定字段 id */
export const SectorExampleControlId = {
  InnerRadius: 'innerRadius',
  OuterRadius: 'outerRadius',
  StartAngle: 'startAngle',
  EndAngle: 'endAngle',
  CornerRadius: 'cornerRadius',
} as const;

/** Sector 示例的本地化属性面板与稳定契约 */
export const createPreviewControlContract = (lang: Lang) => {
  const text = sectorExampleI18n[lang];
  const controls = definePreviewControls({
    presentation: 'panel',
    title: text.title,
    sections: [
      {
        controls: [
          {
            kind: 'range',
            id: SectorExampleControlId.InnerRadius,
            label: text.innerRadius,
            defaultValue: 24,
            min: 0,
            max: 48,
            step: 2,
          },
          {
            kind: 'range',
            id: SectorExampleControlId.OuterRadius,
            label: text.outerRadius,
            defaultValue: 68,
            min: 50,
            max: 84,
            step: 2,
          },
          {
            kind: 'range',
            id: SectorExampleControlId.StartAngle,
            label: text.startAngle,
            defaultValue: 25,
            min: 0,
            max: 300,
            step: 5,
          },
          {
            kind: 'range',
            id: SectorExampleControlId.EndAngle,
            label: text.endAngle,
            defaultValue: 325,
            min: 60,
            max: 360,
            step: 5,
          },
          {
            kind: 'range',
            id: SectorExampleControlId.CornerRadius,
            label: text.cornerRadius,
            defaultValue: 4,
            min: 0,
            max: 16,
            step: 1,
          },
        ],
      },
    ],
  });

  return {
    controls,
    canonicalValues: { innerRadius: 24, outerRadius: 68, startAngle: 25, endAngle: 325, cornerRadius: 4 },
    relatedApis: ['Layout.compile.shapes', 'Node.shape'],
  } satisfies PreviewControlContract;
};

/** Sector 示例的默认中文契约 */
export const previewControlContract = createPreviewControlContract('zh');
