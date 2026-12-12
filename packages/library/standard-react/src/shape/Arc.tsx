import type { HydrationEventProps } from '@retikz/react';
import type { InputArc } from '@retikz/standard-vanilla/shape';
import { arcInputEmbedAdapter } from '@retikz/standard-vanilla/shape';
import type { FC } from 'react';

import { StandardDisplayName } from '../display-name';
import type { StandardEmbeddableComponent } from '../embeddable-component';
import { shapeEmbedProps } from './shared';

/**
 * 圆弧与椭圆弧组件 `Arc` 的属性配置
 * @description 合并 `@retikz/standard-vanilla/shape` 的 `InputArc` 几何样式输入与 `@retikz/react` 的宿主交互事件，并允许指定路径 `id`；须在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项
 */
export type ArcProps = InputArc &
  HydrationEventProps & {
    /** 显式指定的图形路径标识，用于锚点引用、连线定位或事件关联 */
    id?: string;
  };

const ArcComponent: FC<ArcProps> = () => null;

/**
 * 绘制圆弧或椭圆弧的声明式 React 组件，对应 `@retikz/standard/shape` 的 `arc` 复合图元
 * @description 支持单一数值半径（圆弧）或 `{ x, y }` 双半轴（椭圆弧），通过 `close` 控制开放弧、弦闭合或扇形闭合，并支持附着路径标注与宿主交互事件
 */
export const Arc = ArcComponent as StandardEmbeddableComponent<ArcProps>;
Arc.displayName = StandardDisplayName.Arc;
Arc.isTier2Embeddable = true;
Arc.inputEmbedAdapter = arcInputEmbedAdapter;
Arc.createInputEmbedProps = shapeEmbedProps;
