import type { CanonicalLayoutContainerBox } from '@retikz/layout';

import type { IRLegend, IRLegendItemsContent, IRLegendRampContent } from '..';

/** 已补齐所有默认值并展开行列间距的离散图例内容配置 */
export type CanonicalLegendItemsContent = Required<Omit<IRLegendItemsContent, 'gap'>> & {
  /** 已展开为独立行距与列距的图例项间距 */
  gap: Exclude<NonNullable<IRLegendItemsContent['gap']>, number>;
};

/** 已补齐排列方向与样本间距默认值的连续图例内容配置 */
export type CanonicalLegendRampContent = Required<IRLegendRampContent>;

/** 已解析容器盒模型及所有布局默认值的图例配置 */
export type CanonicalLegend = Omit<IRLegend, keyof CanonicalLayoutContainerBox | 'content'> &
  CanonicalLayoutContainerBox &
  Required<Pick<IRLegend, 'titleGap' | 'contentAlign'>> & {
    /** 已补齐默认值的离散图例或连续图例内容 */
    content: CanonicalLegendItemsContent | CanonicalLegendRampContent;
  };
