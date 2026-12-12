import type { HydrationEventProps } from '@retikz/react';
import type { InputSector } from '@retikz/standard-vanilla/shape';
import { sectorInputEmbedAdapter } from '@retikz/standard-vanilla/shape';
import type { FC } from 'react';

import { StandardDisplayName } from '../display-name';
import type { StandardEmbeddableComponent } from '../embeddable-component';
import { shapeEmbedProps } from './shared';

/**
 * 扇形与环形扇区组件 `Sector` 的属性配置
 * @description 合并 `@retikz/standard-vanilla/shape` 的 `InputSector` 几何样式输入与 `@retikz/react` 的宿主交互事件，并允许指定路径 `id`；须在 `startAngle`、`endAngle` 与 `sweepAngle` 中恰好提供两项
 */
export type SectorProps = InputSector &
  HydrationEventProps & {
    /** 显式指定的图形路径标识，用于锚点引用、连线定位或事件关联 */
    id?: string;
  };

const SectorComponent: FC<SectorProps> = () => null;

/**
 * 绘制实心扇形或环形扇区的声明式 React 组件，对应 `@retikz/standard/shape` 的 `sector` 复合图元
 * @description 支持圆形与椭圆轮廓；省略 `innerRadius` 或取零值时绘制实心扇形，指定正值 `innerRadius` 时绘制环形扇区（此时 `center` 须为字面笛卡尔坐标），并支持附着路径标注与宿主交互事件
 */
export const Sector = SectorComponent as StandardEmbeddableComponent<SectorProps>;
Sector.displayName = StandardDisplayName.Sector;
Sector.isTier2Embeddable = true;
Sector.inputEmbedAdapter = sectorInputEmbedAdapter;
Sector.createInputEmbedProps = shapeEmbedProps;
