import { embed } from '@retikz/vanilla';
import type { InputEmbed } from '@retikz/vanilla';

import type { InputArc } from './arc';
import { arcInputEmbedAdapter } from './arc';
import type { InputCircle } from './circle';
import { circleInputEmbedAdapter } from './circle';
import type { InputEllipse } from './ellipse';
import { ellipseInputEmbedAdapter } from './ellipse';
import type { InputPolygon } from './polygon';
import { polygonInputEmbedAdapter } from './polygon';
import type { InputRectangle } from './rectangle';
import { rectangleInputEmbedAdapter } from './rectangle';
import type { InputSector } from './sector';
import { sectorInputEmbedAdapter } from './sector';
import type { InputStar } from './star';
import { starInputEmbedAdapter } from './star';

/**
 * 标准几何形状的 Vanilla 场景创建入口集合
 * @description 汇总圆形、椭圆、矩形、正多边形、星形、圆弧与扇形的工厂函数，各项均返回可直接放入场景的 `InputEmbed` 对象，并在场景归一化阶段通过对应适配器下沉为标准形状复合节点
 */
export const shape = Object.freeze({
  /**
   * 创建可嵌入 Vanilla 场景的圆形或局部圆弧图元
   * @description 若 `input.id` 已指定，会同时作为该嵌入对象与最终编译路径的标识
   * @param input 圆形的几何、角度、样式及可选标识配置
   * @returns 可直接作为 Vanilla 场景子节点的圆形嵌入对象
   */
  circle: (input: InputCircle): InputEmbed<InputCircle> =>
    embed({
      adapter: circleInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /**
   * 创建可嵌入 Vanilla 场景的椭圆或局部椭圆弧图元
   * @description 若 `input.id` 已指定，会同时作为该嵌入对象与最终编译路径的标识
   * @param input 椭圆的几何、角度、样式及可选标识配置
   * @returns 可直接作为 Vanilla 场景子节点的椭圆嵌入对象
   */
  ellipse: (input: InputEllipse): InputEmbed<InputEllipse> =>
    embed({
      adapter: ellipseInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /**
   * 创建可嵌入 Vanilla 场景的矩形或正方形图元
   * @description 若 `input.id` 已指定，会同时作为该嵌入对象与最终编译路径的标识
   * @param input 矩形的几何、圆角、样式及可选标识配置
   * @returns 可直接作为 Vanilla 场景子节点的矩形嵌入对象
   */
  rectangle: (input: InputRectangle): InputEmbed<InputRectangle> =>
    embed({
      adapter: rectangleInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /**
   * 创建可嵌入 Vanilla 场景的正多边形图元
   * @description 若 `input.id` 已指定，会同时作为该嵌入对象与最终编译路径的标识
   * @param input 正多边形的中心坐标、边数、尺寸、朝向、样式及可选标识配置
   * @returns 可直接作为 Vanilla 场景子节点的正多边形嵌入对象
   */
  polygon: (input: InputPolygon): InputEmbed<InputPolygon> =>
    embed({
      adapter: polygonInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /**
   * 创建可嵌入 Vanilla 场景的星形图元
   * @description 若 `input.id` 已指定，会同时作为该嵌入对象与最终编译路径的标识
   * @param input 星形的中心坐标、外角顶点数、内外半径、朝向、样式及可选标识配置
   * @returns 可直接作为 Vanilla 场景子节点的星形嵌入对象
   */
  star: (input: InputStar): InputEmbed<InputStar> =>
    embed({
      adapter: starInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /**
   * 创建可嵌入 Vanilla 场景的圆弧或椭圆弧图元
   * @description 若 `input.id` 已指定，会同时作为该嵌入对象与最终编译路径的标识
   * @param input 圆弧的中心目标、半径、角度、闭合方式、样式及可选标识配置
   * @returns 可直接作为 Vanilla 场景子节点的圆弧嵌入对象
   */
  arc: (input: InputArc): InputEmbed<InputArc> =>
    embed({
      adapter: arcInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
  /**
   * 创建可嵌入 Vanilla 场景的实心扇形或环形扇区图元
   * @description 若 `input.id` 已指定，会同时作为该嵌入对象与最终编译路径的标识
   * @param input 扇形的中心、内外半径、角度、样式及可选标识配置
   * @returns 可直接作为 Vanilla 场景子节点的扇形嵌入对象
   */
  sector: (input: InputSector): InputEmbed<InputSector> =>
    embed({
      adapter: sectorInputEmbedAdapter,
      ...(input.id === undefined ? {} : { id: input.id }),
      props: input,
    }),
});
