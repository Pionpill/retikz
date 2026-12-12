import { resolveLayoutContainerBox } from '@retikz/layout';

import { LegendContentKind } from '../constants';
import { LegendItemsContentSchema, LegendRampContentSchema, LegendSchema } from '../schema';
import type { IRLegend } from '../schema';
import type { CanonicalLegend } from './types';

/**
 * 补齐图例的默认布局属性，并将简写内边距与行列间距展开为标准结构
 * @description 对离散图例，会将单数值 `gap` 展开为行列相等的 `{ row, column }` 对象并补齐排列方向、换行策略、样本间距与对齐方式；对连续图例，会补齐排列方向与样本间距
 * @param source 原始图例 IR 配置
 * @returns 所有容器盒模型字段与内容布局字段均已确定的规范化图例配置
 */
export const resolveLegend = (source: IRLegend): CanonicalLegend => {
  const content = source.content;
  return {
    ...source,
    ...resolveLayoutContainerBox(source),
    titleGap: source.titleGap ?? LegendSchema.shape.titleGap.parse(undefined),
    contentAlign: source.contentAlign ?? LegendSchema.shape.contentAlign.parse(undefined),
    content:
      content.kind === LegendContentKind.Items
        ? {
            ...content,
            direction: content.direction ?? LegendItemsContentSchema.shape.direction.parse(undefined),
            wrap: content.wrap ?? LegendItemsContentSchema.shape.wrap.parse(undefined),
            sampleGap: content.sampleGap ?? LegendItemsContentSchema.shape.sampleGap.parse(undefined),
            sampleAlign: content.sampleAlign ?? LegendItemsContentSchema.shape.sampleAlign.parse(undefined),
            gap: (() => {
              const gap = content.gap ?? LegendItemsContentSchema.shape.gap.parse(undefined);
              return typeof gap === 'number' ? { row: gap, column: gap } : gap;
            })(),
          }
        : {
            ...content,
            direction: content.direction ?? LegendRampContentSchema.shape.direction.parse(undefined),
            sampleGap: content.sampleGap ?? LegendRampContentSchema.shape.sampleGap.parse(undefined),
          },
  };
};
