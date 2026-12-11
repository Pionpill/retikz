import { Anchor, BoundaryFit, Side, defineBoundary, isDirectionalAnchor, rect, rectangle } from '@retikz/core';
import type { OpenString } from '@retikz/foundation';
import type { CenteredBox, Position } from '@retikz/math';
import { localToWorld, worldToLocal } from '@retikz/math';

import { RetikzExtensionError, RetikzExtensionErrorCode } from '../errors';
import { BuiltinExtensionBoundaryName } from './constants';
import type {
  CapsuleBoundaryParams,
  CardinalBoundaryParams,
  CenterBoundaryParams,
  CompassBoundaryParams,
  HorizontalPortsBoundaryParams,
  PaddedRectBoundaryParams,
  RoundedRectBoundaryParams,
  SidePortsBoundaryParams,
  VerticalPortsBoundaryParams,
} from './schema';
import {
  CapsuleBoundaryParamsSchema,
  CardinalBoundaryParamsSchema,
  CenterBoundaryParamsSchema,
  CompassBoundaryParamsSchema,
  HorizontalPortsBoundaryParamsSchema,
  PaddedRectBoundaryParamsSchema,
  RoundedRectBoundaryParamsSchema,
  SidePortsBoundaryParamsSchema,
  VerticalPortsBoundaryParamsSchema,
} from './schema';

const COMPASS_ANCHORS: ReadonlyArray<Anchor> = [
  Anchor.Right,
  Anchor.BottomRight,
  Anchor.Bottom,
  Anchor.BottomLeft,
  Anchor.Left,
  Anchor.TopLeft,
  Anchor.Top,
  Anchor.TopRight,
];

/** 对基准矩形双半轴叠加有符号留白，保留旋转角度并确保结果保持正宽高 */
const expandBoxByGap = (base: CenteredBox, gap: number, name: string): CenteredBox => {
  const halfWidth = base.width / 2 + gap;
  const halfHeight = base.height / 2 + gap;
  if (halfWidth <= 0 || halfHeight <= 0) {
    throw new RetikzExtensionError({
      code: RetikzExtensionErrorCode.GeometryInvalid,
      message: `Boundary '${name}' gap ${gap} produced a non-positive half-axis from [${base.width / 2}, ${base.height / 2}].`,
      details: { boundary: name, gap, halfWidth, halfHeight },
    });
  }

  return {
    x: base.x,
    y: base.y,
    width: halfWidth * 2,
    height: halfHeight * 2,
    ...(base.rotate === undefined ? {} : { rotate: base.rotate }),
  };
};

/** 计算圆角矩形或胶囊在标准 8 方位上的轮廓锚点（支持旋转坐标系） */
const roundedRectAnchor = (box: CenteredBox, name: OpenString<Anchor>, radius: number): Position | undefined => {
  const halfWidth = box.width / 2;
  const halfHeight = box.height / 2;
  const inset = radius * (1 - Math.SQRT1_2);

  switch (name) {
    case Anchor.Top:
      return rect.anchor(box, Anchor.Top);
    case Anchor.Right:
      return rect.anchor(box, Anchor.Right);
    case Anchor.Bottom:
      return rect.anchor(box, Anchor.Bottom);
    case Anchor.Left:
      return rect.anchor(box, Anchor.Left);
    case Anchor.TopLeft:
      return localToWorld(box, [-halfWidth + inset, -halfHeight + inset]);
    case Anchor.TopRight:
      return localToWorld(box, [halfWidth - inset, -halfHeight + inset]);
    case Anchor.BottomRight:
      return localToWorld(box, [halfWidth - inset, halfHeight - inset]);
    case Anchor.BottomLeft:
      return localToWorld(box, [-halfWidth + inset, halfHeight - inset]);
    default:
      return undefined;
  }
};

/** 四向主轴端口连接面：连线吸附到上下左右 4 个中点 */
export const cardinalBoundaryDefinition = defineBoundary<CardinalBoundaryParams>({
  name: BuiltinExtensionBoundaryName.Cardinal,
  paramsSchema: CardinalBoundaryParamsSchema,
  resolveRect: (context, params) =>
    expandBoxByGap(context.visualRect, params.gap, BuiltinExtensionBoundaryName.Cardinal),
  computeBoundaryPoint: (box, toward) => {
    const [dx, dy] = worldToLocal(box, toward);
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx < 0 ? rect.anchor(box, Anchor.Left) : rect.anchor(box, Anchor.Right);
    }

    return dy < 0 ? rect.anchor(box, Anchor.Top) : rect.anchor(box, Anchor.Bottom);
  },
  resolveAnchor: (box, name) => {
    switch (name) {
      case Anchor.Top:
        return rect.anchor(box, Anchor.Top);
      case Anchor.Right:
        return rect.anchor(box, Anchor.Right);
      case Anchor.Bottom:
        return rect.anchor(box, Anchor.Bottom);
      case Anchor.Left:
        return rect.anchor(box, Anchor.Left);
      default:
        return undefined;
    }
  },
});

/** 左右双端口连接面：连线仅吸附左/右边界端口，支持纵向 bias */
export const horizontalPortsBoundaryDefinition = defineBoundary<HorizontalPortsBoundaryParams>({
  name: BuiltinExtensionBoundaryName.HorizontalPorts,
  paramsSchema: HorizontalPortsBoundaryParamsSchema,
  resolveRect: (context, params) =>
    expandBoxByGap(context.visualRect, params.gap, BuiltinExtensionBoundaryName.HorizontalPorts),
  computeBoundaryPoint: (box, toward, params) => {
    const [dx] = worldToLocal(box, toward);
    const localY = (box.height / 2) * params.bias;
    return localToWorld(box, [dx < 0 ? -box.width / 2 : box.width / 2, localY]);
  },
  resolveAnchor: (box, name, params) => {
    const localY = (box.height / 2) * params.bias;
    switch (name) {
      case Anchor.Left:
        return localToWorld(box, [-box.width / 2, localY]);
      case Anchor.Right:
        return localToWorld(box, [box.width / 2, localY]);
      default:
        return undefined;
    }
  },
});

/** 上下双端口连接面：连线仅吸附上/下边界端口，支持横向 bias */
export const verticalPortsBoundaryDefinition = defineBoundary<VerticalPortsBoundaryParams>({
  name: BuiltinExtensionBoundaryName.VerticalPorts,
  paramsSchema: VerticalPortsBoundaryParamsSchema,
  resolveRect: (context, params) =>
    expandBoxByGap(context.visualRect, params.gap, BuiltinExtensionBoundaryName.VerticalPorts),
  computeBoundaryPoint: (box, toward, params) => {
    const [, dy] = worldToLocal(box, toward);
    const localX = (box.width / 2) * params.bias;
    return localToWorld(box, [localX, dy < 0 ? -box.height / 2 : box.height / 2]);
  },
  resolveAnchor: (box, name, params) => {
    const localX = (box.width / 2) * params.bias;
    switch (name) {
      case Anchor.Top:
        return localToWorld(box, [localX, -box.height / 2]);
      case Anchor.Bottom:
        return localToWorld(box, [localX, box.height / 2]);
      default:
        return undefined;
    }
  },
});

/** 八向罗盘端口连接面：按 45° 扇区吸附到 8 个标准方位 */
export const compassBoundaryDefinition = defineBoundary<CompassBoundaryParams>({
  name: BuiltinExtensionBoundaryName.Compass,
  paramsSchema: CompassBoundaryParamsSchema,
  resolveRect: (context, params) =>
    expandBoxByGap(context.visualRect, params.gap, BuiltinExtensionBoundaryName.Compass),
  computeBoundaryPoint: (box, toward) => {
    const [dx, dy] = worldToLocal(box, toward);
    if (dx === 0 && dy === 0) return rect.anchor(box, Anchor.Right);
    const sector = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 8) + 8) % 8;
    return rect.anchor(box, COMPASS_ANCHORS[sector]);
  },
  resolveAnchor: (box, name) => (isDirectionalAnchor(name) ? rect.anchor(box, name) : undefined),
});

/** 胶囊（跑道形）外包络连接面：沿短轴半圆封口，支持 tight / bounds 拟合与 gap */
export const capsuleBoundaryDefinition = defineBoundary<CapsuleBoundaryParams>({
  name: BuiltinExtensionBoundaryName.Capsule,
  paramsSchema: CapsuleBoundaryParamsSchema,
  resolveRect: (context, params) => {
    const base = params.fit === BoundaryFit.Tight ? context.computeConnectionEnvelope('ellipse') : context.visualRect;
    return expandBoxByGap(base, params.gap, BuiltinExtensionBoundaryName.Capsule);
  },
  computeBoundaryPoint: (box, toward) =>
    rectangle.computeBoundaryPoint(box, toward, { cornerRadius: Math.min(box.width, box.height) / 2 }),
  resolveAnchor: (box, name) => roundedRectAnchor(box, name, Math.min(box.width, box.height) / 2),
});

/** 圆角矩形连接面：按夹紧后的圆角半径计算射线交点与 8 方位轮廓锚点 */
export const roundedRectBoundaryDefinition = defineBoundary<RoundedRectBoundaryParams>({
  name: BuiltinExtensionBoundaryName.RoundedRect,
  paramsSchema: RoundedRectBoundaryParamsSchema,
  resolveRect: (context, params) =>
    expandBoxByGap(context.visualRect, params.gap, BuiltinExtensionBoundaryName.RoundedRect),
  computeBoundaryPoint: (box, toward, params) =>
    rectangle.computeBoundaryPoint(box, toward, {
      cornerRadius: Math.min(params.radius, box.width / 2, box.height / 2),
    }),
  resolveAnchor: (box, name, params) =>
    roundedRectAnchor(box, name, Math.min(params.radius, box.width / 2, box.height / 2)),
});

/** 按边等分多槽位端口连接面：在允许边上均匀分布槽位并吸附夹角最小槽位 */
export const sidePortsBoundaryDefinition = defineBoundary<SidePortsBoundaryParams>({
  name: BuiltinExtensionBoundaryName.SidePorts,
  paramsSchema: SidePortsBoundaryParamsSchema,
  resolveRect: (context, params) =>
    expandBoxByGap(context.visualRect, params.gap, BuiltinExtensionBoundaryName.SidePorts),
  computeBoundaryPoint: (box, toward, params) => {
    const halfWidth = box.width / 2;
    const halfHeight = box.height / 2;
    const [dx, dy] = worldToLocal(box, toward);
    const rayLen = Math.hypot(dx, dy);
    const ux = rayLen > 0 ? dx / rayLen : 1;
    const uy = rayLen > 0 ? dy / rayLen : 0;

    let bestLocal: Position | undefined;
    let bestScore = -Infinity;

    for (const side of params.sides) {
      for (let index = 0; index < params.count; index++) {
        const fraction = (index + 1) / (params.count + 1);
        let lx: number;
        let ly: number;
        switch (side) {
          case Side.Top:
            lx = -halfWidth + box.width * fraction;
            ly = -halfHeight;
            break;
          case Side.Right:
            lx = halfWidth;
            ly = -halfHeight + box.height * fraction;
            break;
          case Side.Bottom:
            lx = -halfWidth + box.width * fraction;
            ly = halfHeight;
            break;
          case Side.Left:
            lx = -halfWidth;
            ly = -halfHeight + box.height * fraction;
            break;
        }

        const portLen = Math.hypot(lx, ly);
        const score = portLen > 0 ? (lx * ux + ly * uy) / portLen : -Infinity;
        if (bestLocal === undefined || score > bestScore) {
          bestScore = score;
          bestLocal = [lx, ly];
        }
      }
    }

    return bestLocal === undefined ? [box.x, box.y] : localToWorld(box, bestLocal);
  },
  resolveAnchor: (box, name, params) => {
    switch (name) {
      case Anchor.Top:
        return params.sides.includes(Side.Top) ? rect.anchor(box, Anchor.Top) : undefined;
      case Anchor.Right:
        return params.sides.includes(Side.Right) ? rect.anchor(box, Anchor.Right) : undefined;
      case Anchor.Bottom:
        return params.sides.includes(Side.Bottom) ? rect.anchor(box, Anchor.Bottom) : undefined;
      case Anchor.Left:
        return params.sides.includes(Side.Left) ? rect.anchor(box, Anchor.Left) : undefined;
      default:
        return undefined;
    }
  },
});

/** 四向独立边距矩形连接面：允许四边非对称外扩或内缩，并保留节点旋转角度 */
export const paddedRectBoundaryDefinition = defineBoundary<PaddedRectBoundaryParams>({
  name: BuiltinExtensionBoundaryName.PaddedRect,
  paramsSchema: PaddedRectBoundaryParamsSchema,
  resolveRect: (context, params) => {
    const base = context.visualRect;
    const width = base.width + params.left + params.right;
    const height = base.height + params.top + params.bottom;
    if (width <= 0 || height <= 0) {
      throw new RetikzExtensionError({
        code: RetikzExtensionErrorCode.GeometryInvalid,
        message: `Boundary '${BuiltinExtensionBoundaryName.PaddedRect}' margins produced a non-positive box (${width} x ${height}).`,
        details: { boundary: BuiltinExtensionBoundaryName.PaddedRect, width, height, ...params },
      });
    }

    const [x, y] = localToWorld(base, [(params.right - params.left) / 2, (params.bottom - params.top) / 2]);
    return {
      x,
      y,
      width,
      height,
      ...(base.rotate === undefined ? {} : { rotate: base.rotate }),
    };
  },
  computeBoundaryPoint: (box, toward) => rectangle.computeBoundaryPoint(box, toward, {}),
  resolveAnchor: (box, name) => (isDirectionalAnchor(name) ? rect.anchor(box, name) : undefined),
});

/** 中心点连接面：所有连线与标准方位锚点恒指向偏移后的中心点 */
export const centerBoundaryDefinition = defineBoundary<CenterBoundaryParams>({
  name: BuiltinExtensionBoundaryName.Center,
  paramsSchema: CenterBoundaryParamsSchema,
  computeBoundaryPoint: (box, _toward, params) => localToWorld(box, [params.offsetX, params.offsetY]),
  resolveAnchor: (box, name, params) =>
    isDirectionalAnchor(name) ? localToWorld(box, [params.offsetX, params.offsetY]) : undefined,
});
