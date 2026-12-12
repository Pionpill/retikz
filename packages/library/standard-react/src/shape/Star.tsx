import type { HydrationEventProps } from '@retikz/react';
import type { InputStar } from '@retikz/standard-vanilla/shape';
import { starInputEmbedAdapter } from '@retikz/standard-vanilla/shape';
import type { FC } from 'react';

import { StandardDisplayName } from '../display-name';
import type { StandardEmbeddableComponent } from '../embeddable-component';
import { shapeEmbedProps } from './shared';

/**
 * 星形多边形组件 `Star` 的属性配置
 * @description 合并 `@retikz/standard-vanilla/shape` 的 `InputStar` 几何样式输入与 `@retikz/react` 的宿主交互事件，并允许指定路径 `id`；凹陷内顶点可通过绝对内半径 `innerRadius` 或内外半径比值 `innerRatio` 两种互斥方式指定
 */
export type StarProps = InputStar &
  HydrationEventProps & {
    /** 显式指定的图形路径标识，用于锚点引用、连线定位或事件关联 */
    id?: string;
  };

const StarComponent: FC<StarProps> = () => null;

/**
 * 绘制星形多边形的声明式 React 组件，对应 `@retikz/standard/shape` 的 `star` 复合图元
 * @description 通过中心坐标、外角顶点数 `points`（至少为 `2`）、外半径 `outerRadius`、首外顶点旋转角 `rotate` 以及互斥的 `innerRadius` 或 `innerRatio` 确定轮廓，并支持宿主交互事件
 */
export const Star = StarComponent as StandardEmbeddableComponent<StarProps>;
Star.displayName = StandardDisplayName.Star;
Star.isTier2Embeddable = true;
Star.inputEmbedAdapter = starInputEmbedAdapter;
Star.createInputEmbedProps = shapeEmbedProps;
