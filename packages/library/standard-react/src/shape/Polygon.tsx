import type { HydrationEventProps } from '@retikz/react';
import type { InputPolygon } from '@retikz/standard-vanilla/shape';
import { polygonInputEmbedAdapter } from '@retikz/standard-vanilla/shape';
import type { FC } from 'react';

import { StandardDisplayName } from '../display-name';
import type { StandardEmbeddableComponent } from '../embeddable-component';
import { shapeEmbedProps } from './shared';

/**
 * 正多边形组件 `Polygon` 的属性配置
 * @description 合并 `@retikz/standard-vanilla/shape` 的 `InputPolygon` 几何样式输入与 `@retikz/react` 的宿主交互事件，并允许指定路径 `id`；尺寸通过外接圆半径 `radius` 或边长 `sideLength` 两种互斥方式指定
 */
export type PolygonProps = InputPolygon &
  HydrationEventProps & {
    /** 显式指定的图形路径标识，用于锚点引用、连线定位或事件关联 */
    id?: string;
  };

const PolygonComponent: FC<PolygonProps> = () => null;

/**
 * 绘制正多边形的声明式 React 组件，对应 `@retikz/standard/shape` 的 `polygon` 复合图元
 * @description 通过中心坐标、边数 `sides`（至少为 `3`）、首顶点旋转角 `rotate` 以及互斥的 `radius` 或 `sideLength` 确定轮廓，并支持宿主交互事件
 */
export const Polygon = PolygonComponent as StandardEmbeddableComponent<PolygonProps>;
Polygon.displayName = StandardDisplayName.Polygon;
Polygon.isTier2Embeddable = true;
Polygon.inputEmbedAdapter = polygonInputEmbedAdapter;
Polygon.createInputEmbedProps = shapeEmbedProps;
