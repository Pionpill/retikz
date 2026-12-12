import type { HydrationEventProps } from '@retikz/react';
import type { InputRectangle } from '@retikz/standard-vanilla/shape';
import { rectangleInputEmbedAdapter } from '@retikz/standard-vanilla/shape';
import type { FC } from 'react';

import { StandardDisplayName } from '../display-name';
import type { StandardEmbeddableComponent } from '../embeddable-component';
import { shapeEmbedProps } from './shared';

/**
 * 矩形与正方形组件 `Rectangle` 的属性配置
 * @description 合并 `@retikz/standard-vanilla/shape` 的 `InputRectangle` 几何样式输入与 `@retikz/react` 的宿主交互事件，并允许指定路径 `id`；支持对角目标、中心宽高、中心正方形边长及起点角加宽高四种互斥几何写法
 */
export type RectangleProps = InputRectangle &
  HydrationEventProps & {
    /** 显式指定的图形路径标识，用于锚点引用、连线定位或事件关联 */
    id?: string;
  };

const RectangleComponent: FC<RectangleProps> = () => null;

/**
 * 绘制矩形或正方形的声明式 React 组件，对应 `@retikz/standard/shape` 的 `rectangle` 复合图元
 * @description 支持多种互斥的定位与尺寸写法及圆角半径 `cornerRadius` 配置，并支持宿主交互事件
 */
export const Rectangle = RectangleComponent as StandardEmbeddableComponent<RectangleProps>;
Rectangle.displayName = StandardDisplayName.Rectangle;
Rectangle.isTier2Embeddable = true;
Rectangle.inputEmbedAdapter = rectangleInputEmbedAdapter;
Rectangle.createInputEmbedProps = shapeEmbedProps;
