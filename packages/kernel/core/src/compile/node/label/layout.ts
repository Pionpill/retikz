import type { Position } from '@retikz/math';
import { DEG_TO_RAD } from '@retikz/math';

import { RetikzCoreError, RetikzCoreErrorCode } from '../../../error';
import type { CanonicalNodeLabel, CanonicalNodeLabelSidePosition } from '../../../resolve';
import { anchorUnitVectorByAnchor } from '../../../shared';
import { evaluateNamedBoundaryAnchor, evaluateAngleBoundaryPoint } from '../../boundary';
import type { CompiledBoundaryGeometry } from '../../boundary';
import { placeLabelBox, calculateLabelRotation, layoutTextBlock } from '../../text';
import type {
  CompiledNodeLayout,
  MeasuredNodeLabel,
  NodeLabelLayout,
  CompiledNodeLabelPlacement,
  NodeCompileContext,
} from '../types';

const isLabelSidePosition = (position: CanonicalNodeLabel['position']): position is CanonicalNodeLabelSidePosition =>
  typeof position === 'object';

const assertBoxLikeLabelBoundary = (layout: CompiledBoundaryGeometry): void => {
  if (layout.shape.name !== 'rectangle') {
    throw new RetikzCoreError(
      RetikzCoreErrorCode.Compile,
      `Node label boundary position requires a box-like boundary; shape '${layout.shape.name}' is not supported.`,
    );
  }
};

const calculateLabelBoundaryPoint = (
  layout: CompiledBoundaryGeometry,
  canon: CanonicalNodeLabelSidePosition,
): Position => {
  assertBoxLikeLabelBoundary(layout);
  const fraction = canon.fraction;
  const left = layout.geometry.rect.x - layout.geometry.rect.width / 2;
  const right = layout.geometry.rect.x + layout.geometry.rect.width / 2;
  const top = layout.geometry.rect.y - layout.geometry.rect.height / 2;
  const bottom = layout.geometry.rect.y + layout.geometry.rect.height / 2;
  if (canon.side === 'top') return [left + layout.geometry.rect.width * fraction, top];
  if (canon.side === 'right') return [right, top + layout.geometry.rect.height * fraction];
  if (canon.side === 'bottom') return [left + layout.geometry.rect.width * fraction, bottom];

  return [left, top + layout.geometry.rect.height * fraction];
};

const getLabelBoundaryDirection = (canon: CanonicalNodeLabelSidePosition): Position => {
  if (canon.side === 'top') return [0, -1];
  if (canon.side === 'right') return [1, 0];
  if (canon.side === 'bottom') return [0, 1];

  return [-1, 0];
};

/** 从 attachment 直接解析 label 放置单位向量 */
const calculateLabelPlacementVector = (position: CanonicalNodeLabel['position']): Position => {
  if (position === 'center') return [1, 0];
  if (isLabelSidePosition(position)) return getLabelBoundaryDirection(position);
  if (typeof position === 'number') {
    const rad = position * DEG_TO_RAD;
    return [Math.cos(rad), Math.sin(rad)];
  }

  return anchorUnitVectorByAnchor[position];
};

/** 从 label 附着方向取得稳定的切线正向 */
const calculateLabelTangentVector = (position: CanonicalNodeLabel['position']): Position => {
  if (isLabelSidePosition(position)) {
    if (position.side === 'top' || position.side === 'bottom') return [1, 0];
    return [0, 1];
  }

  if (position === 'top' || position === 'bottom') return [1, 0];
  if (position === 'left' || position === 'right') return [0, 1];
  if (position === 'center') return [1, 0];

  const radial = calculateLabelPlacementVector(position);

  return [-radial[1], radial[0]];
};

/** label 在 node 边界上的附着点 */
export const calculateNodeLabelBorderPoint = (
  layout: CompiledBoundaryGeometry,
  position: CanonicalNodeLabel['position'],
): Position => {
  if (position === 'center') return [layout.geometry.rect.x, layout.geometry.rect.y];

  // ⚡旋转已为规范化零值时直接消费布局，省去附着点查询的三层对象复制
  const aaLayout: CompiledBoundaryGeometry = Object.is(layout.geometry.rect.rotate, 0)
    ? layout
    : {
        ...layout,
        geometry: { ...layout.geometry, rect: { ...layout.geometry.rect, rotate: 0 } },
      };
  if (isLabelSidePosition(position)) {
    return calculateLabelBoundaryPoint(aaLayout, position);
  }

  if (typeof position === 'number') {
    return evaluateAngleBoundaryPoint(aaLayout, position);
  }

  return evaluateNamedBoundaryAnchor(aaLayout, position);
};

/** 将标签相对节点中心的偏移换算为当前布局坐标中的中心点 */
export const calculateNodeLabelCenter = (
  layout: Pick<CompiledNodeLayout, 'geometry'>,
  label: Pick<NodeLabelLayout, 'centerOffset'>,
): Position => {
  return [layout.geometry.rect.x + label.centerOffset[0], layout.geometry.rect.y + label.centerOffset[1]];
};

/**
 * 算 label 文本自旋角度
 * @description keepUpright 会翻转倒置文本
 */
const calculateLabelRotationDegrees = (
  label: Pick<CanonicalNodeLabel, 'position' | 'rotate' | 'keepUpright'>,
): number => {
  return calculateLabelRotation(label.rotate, label.keepUpright, calculateLabelPlacementVector(label.position));
};

/** 把已测量 label 解析为相对最终 Node rect 的局部几何 */
export const placeNodeLabel = (
  layout: CompiledBoundaryGeometry,
  label: MeasuredNodeLabel,
  canon: CanonicalNodeLabel,
): CompiledNodeLabelPlacement => {
  if (canon.position === 'center') {
    return { rotateDeg: calculateLabelRotationDegrees(canon), centerOffset: [0, 0] };
  }

  const placed = placeLabelBox({
    label: {
      rotate: canon.rotate,
      keepUpright: canon.keepUpright,
      placement: canon.placement,
      align: canon.align,
    },
    point: calculateNodeLabelBorderPoint(layout, canon.position),
    outward: calculateLabelPlacementVector(canon.position),
    tangent: calculateLabelTangentVector(canon.position),
    width: label.lineLayout.width,
    height: label.lineLayout.height,
    distance: canon.distance,
  });

  return {
    rotateDeg: placed.rotateDeg,
    centerOffset: [placed.center[0] - layout.geometry.rect.x, placed.center[1] - layout.geometry.rect.y],
  };
};

/**
 * 节点 label 的外接点
 * @description 用于顶层 bbox / viewBox 计算
 */
export const calculateNodeLabelExtentPoints = (
  layout: Pick<CompiledNodeLayout, 'geometry' | 'labels'>,
): Array<Position> => {
  if (!layout.labels || layout.labels.length === 0) return [];

  const cx = layout.geometry.rect.x;
  const cy = layout.geometry.rect.y;
  const rad = layout.geometry.rect.rotate ?? 0;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const pts: Array<Position> = [];

  for (const lab of layout.labels) {
    // ⚡以标量中心和角点符号直接生成包络，省去中心坐标与四角偏移的临时数组
    const lx = cx + lab.centerOffset[0];
    const ly = cy + lab.centerOffset[1];
    const halfW = lab.lineLayout.width / 2;
    const halfH = lab.lineLayout.height / 2;
    const labelRad = lab.rotateDeg * DEG_TO_RAD;
    const labelCos = Math.cos(labelRad);
    const labelSin = Math.sin(labelRad);
    for (let corner = 0; corner < 4; corner++) {
      const offsetX = (corner & 1) === 0 ? -halfW : halfW;
      const offsetY = (corner & 2) === 0 ? -halfH : halfH;
      const px = lx + offsetX * labelCos - offsetY * labelSin;
      const py = ly + offsetX * labelSin + offsetY * labelCos;
      if (rad === 0) {
        pts.push([px, py]);
      } else {
        const dx = px - cx;
        const dy = py - cy;
        pts.push([cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]);
      }
    }
  }

  return pts;
};

/** 测量单个节点附属标签，不读取主体几何或附着配置 */
export const measureNodeLabel = (
  canon: CanonicalNodeLabel,
  context: Pick<NodeCompileContext, 'measureText' | 'texLowering'>,
): MeasuredNodeLabel => {
  const { measureText, texLowering } = context;
  const inlineWarn = texLowering?.warn ?? ((): void => {});
  const lineLayout = layoutTextBlock(
    canon.text.lines,
    {
      lineHeight: canon.text.lineHeight,
      textWrap: canon.text.textWrap,
      textOverflow: canon.text.textOverflow,
      maxTextWidth: canon.text.maxTextWidth,
    },
    { measureText, lowerTex: texLowering?.lowerTex, font: canon.text.font, warn: inlineWarn },
  );
  return {
    lineLayout,
  };
};
