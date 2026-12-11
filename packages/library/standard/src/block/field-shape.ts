import { defineShape, rectangle } from '@retikz/core';
import type { CoreDependencyProvider, IRNode } from '@retikz/core';
import { localToWorld } from '@retikz/math';
import { number, strictObject } from 'zod';

const BlockFieldParamsSchema = strictObject({ inX: number(), inY: number(), outX: number(), outY: number() });

/** 仅发布 Field 的引用几何，不额外绘制矩形。参数是相对外框的比例，随已有形状变换投影 */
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

/** BlockField 引用形状的按需依赖提供者 */
export const blockFieldShapeProvider: CoreDependencyProvider = {
  key: { capability: 'shape', name: blockFieldShape.name },
  makeDefinition: () => blockFieldShape,
};

/** 生成带有首行 in/out 锚点比例参数的透明 BlockField 引用节点 */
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
