import { defineShape, rectangle } from '@retikz/core';
import type { CoreDependencyProvider, IRNode } from '@retikz/core';
import { localToWorld } from '@retikz/math';
import { number, strictObject } from 'zod';

const BlockFieldParamsSchema = strictObject({ inX: number(), inY: number(), outX: number(), outY: number() });

/**
 * 专用于具名 `blockField` 节点的不可见连线形状（注册名 `'standard.blockField'`）
 * @description 该形状不产出绘制图元，仅用于对外发布几何与连线锚点：除继承矩形的全部标准锚点外，
 * 还根据相对包围盒中心的比例参数 `inX`、`inY`、`outX`、`outY` 解析 `in` 与 `out` 两个首行锚点，
 * 并在节点缩放或旋转时随形状变换一同映射到世界坐标
 */
export const blockFieldShape = defineShape({
  ...rectangle,
  name: 'standard.blockField',
  paramsSchema: BlockFieldParamsSchema,
  resolveAnchor(bounds, name, params) {
    if (name === 'in' || name === 'out') {
      const x = name === 'in' ? params.inX : params.outX;
      const y = name === 'in' ? params.inY : params.outY;
      return localToWorld(bounds, [bounds.width * x, bounds.height * y]);
    }

    return rectangle.resolveAnchor(bounds, name, {});
  },
  scaleParams: params => params,
  emit: () => [],
});

/** 注册 `blockFieldShape` 形状定义的 Core 依赖提供者 */
export const blockFieldShapeProvider: CoreDependencyProvider = {
  key: { capability: 'shape', name: blockFieldShape.name },
  makeDefinition: () => blockFieldShape,
};

/**
 * 构造用于承载 `blockField` 连线锚点的透明引用节点
 * @description 将首行纵坐标偏移与左右锚点外延距离换算为相对包围盒中心的比例参数，挂载到 `standard.blockField` 形状上
 * @param id 字段节点的唯一标识
 * @param width 字段外框总宽度
 * @param height 字段外框总高度
 * @param inY `in` 锚点距离外框顶部的纵向像素偏移
 * @param outY `out` 锚点距离外框顶部的纵向像素偏移
 * @param outset 左右两侧锚点相对字段外框边缘额外向外延伸的距离，省略时两侧均为 `0`
 * @returns 透明且无描边的 `IRNode` 引用节点
 */
export const fieldReference = (
  id: string,
  width: number,
  height: number,
  inY: number,
  outY: number,
  outset?: { left: number; right: number },
): IRNode => ({
  type: 'node',
  id,
  shape: {
    type: blockFieldShape.name,
    params: {
      inX: -0.5 - (width ? (outset?.left ?? 0) / width : 0),
      outX: 0.5 + (width ? (outset?.right ?? 0) / width : 0),
      inY: height ? inY / height - 0.5 : 0,
      outY: height ? outY / height - 0.5 : 0,
    },
  },
  position: [width / 2, height / 2],
  layout: { padding: 0, margin: 0, minimumSize: { width, height } },
  style: { fill: 'none', stroke: 'none' },
});
