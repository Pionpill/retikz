import type { HydrationEventProps } from '@retikz/react';
import type { InputEllipse } from '@retikz/standard-vanilla/shape';
import { ellipseInputEmbedAdapter } from '@retikz/standard-vanilla/shape';
import type { FC } from 'react';

import { StandardDisplayName } from '../display-name';
import type { StandardEmbeddableComponent } from '../embeddable-component';
import { shapeEmbedProps } from './shared';

/**
 * 椭圆组件 `Ellipse` 的属性配置
 * @description 合并 `@retikz/standard-vanilla/shape` 的 `InputEllipse` 几何样式输入与 `@retikz/react` 的宿主交互事件，并允许指定路径 `id`；支持中心与双半轴、中心与双轴直径、对角点及边界盒四种互斥几何写法
 */
export type EllipseProps = InputEllipse &
  HydrationEventProps & {
    /** 显式指定的图形路径标识，用于锚点引用、连线定位或事件关联 */
    id?: string;
  };

const EllipseComponent: FC<EllipseProps> = () => null;

/**
 * 绘制椭圆或局部椭圆弧的声明式 React 组件，对应 `@retikz/standard/shape` 的 `ellipse` 复合图元
 * @description 省略角度字段时绘制完整椭圆，在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项时绘制局部椭圆弧并支持通过 `closed` 控制闭合方式，同时支持宿主交互事件
 */
export const Ellipse = EllipseComponent as StandardEmbeddableComponent<EllipseProps>;
Ellipse.displayName = StandardDisplayName.Ellipse;
Ellipse.isTier2Embeddable = true;
Ellipse.inputEmbedAdapter = ellipseInputEmbedAdapter;
Ellipse.createInputEmbedProps = shapeEmbedProps;
