import { BendOutAngleSchema, BendInAngleSchema, BendLoosenessSchema, SmoothTensionSchema } from '@retikz/core';

import type {
  CanonicalFlowLayoutOptions,
  CanonicalFlowPlacement,
  FlowLayoutDefinition,
  FlowLayoutRouting,
} from '../../contract';
import type { IRFlowLayout, IRFlowLayoutIntent, IRFlowRouting } from '../../schemas';

/**
 * 解析固定排列容器的完整有效配置；间距优先级为容器显式 `gap`、容器作用域 `nodeGap`、布局定义的物理轴默认间距
 *
 * @param source 固定排列容器的原始 IR
 * @param layout 当前容器作用域的稀疏布局意图
 * @param definition 当前选定的 Flow 布局定义
 * @returns 已补全默认值的线性或网格排列配置
 */
export const resolveEffectiveFlowPlacement = (
  source: IRFlowLayout,
  layout: IRFlowLayoutIntent,
  definition: FlowLayoutDefinition,
): CanonicalFlowPlacement =>
  source.kind === 'linear'
    ? {
        kind: source.kind,
        direction: source.direction,
        gap:
          source.gap ??
          layout.nodeGap ??
          (source.direction === 'left' || source.direction === 'right'
            ? definition.defaults.placementGap.horizontal
            : definition.defaults.placementGap.vertical),
        align: source.align ?? 'center',
        ...(source.excludeFromBounds === undefined ? {} : { excludeFromBounds: source.excludeFromBounds }),
      }
    : {
        kind: source.kind,
        gap: {
          row:
            (typeof source.gap === 'number' ? source.gap : source.gap?.row) ??
            layout.nodeGap ??
            definition.defaults.placementGap.vertical,
          column:
            (typeof source.gap === 'number' ? source.gap : source.gap?.column) ??
            layout.nodeGap ??
            definition.defaults.placementGap.horizontal,
        },
        reserveLabelSpace: source.reserveLabelSpace ?? true,
        placements: source.placements,
        ...(source.excludeFromBounds === undefined ? {} : { excludeFromBounds: source.excludeFromBounds }),
      };

const resolveFlowLayoutRouting = (
  definition: FlowLayoutDefinition,
  intent: IRFlowRouting | undefined,
  inheritedRouting: FlowLayoutRouting | undefined,
): FlowLayoutRouting => {
  const routing = intent ?? inheritedRouting ?? definition.defaults.routing;
  if (routing.kind === 'smooth')
    return { ...routing, tension: routing.tension ?? SmoothTensionSchema.parse(undefined) };
  if (routing.kind === 'curve' || routing.kind === 'cubic') return routing;
  if (routing.kind === 'straight') return { kind: routing.kind };
  if (routing.kind === 'bend') {
    const authored = intent?.kind === 'bend' ? intent : undefined;
    const ancestor = inheritedRouting?.kind === 'bend' ? inheritedRouting : undefined;
    const localTangents = authored?.outAngle !== undefined || authored?.inAngle !== undefined;
    const localSymmetric =
      !localTangents && (authored?.bendDirection !== undefined || authored?.bendAngle !== undefined);
    const inheritedTangents = ancestor !== undefined && 'outAngle' in ancestor ? ancestor : undefined;
    if (localTangents || (!localSymmetric && inheritedTangents !== undefined)) {
      return {
        kind: 'bend',
        outAngle: authored?.outAngle ?? inheritedTangents?.outAngle ?? BendOutAngleSchema.parse(undefined),
        inAngle: authored?.inAngle ?? inheritedTangents?.inAngle ?? BendInAngleSchema.parse(undefined),
        looseness: authored?.looseness ?? inheritedTangents?.looseness ?? BendLoosenessSchema.parse(undefined),
      };
    }

    const inheritedSymmetric = ancestor !== undefined && !('outAngle' in ancestor) ? ancestor : undefined;
    const bendDirection = authored?.bendDirection ?? inheritedSymmetric?.bendDirection;
    const bendAngle = authored?.bendAngle ?? inheritedSymmetric?.bendAngle;

    return {
      kind: 'bend',
      ...(bendAngle === undefined ? {} : { bendAngle }),
      ...(bendDirection === undefined ? {} : { bendDirection }),
    };
  }

  const turnPosition =
    routing.kind === 'orthogonal'
      ? (('turnPosition' in routing ? routing.turnPosition : undefined) ??
        (inheritedRouting?.kind === 'orthogonal' ? inheritedRouting.turnPosition : undefined))
      : undefined;

  return {
    kind: routing.kind,
    ...(turnPosition === undefined ? {} : { turnPosition }),
    cornerRadius:
      ('cornerRadius' in routing ? routing.cornerRadius : undefined) ??
      (inheritedRouting !== undefined && 'cornerRadius' in inheritedRouting
        ? inheritedRouting.cornerRadius
        : undefined) ??
      definition.defaults.routing.orthogonalCornerRadius ??
      0,
  };
};

/**
 * 按当前作用域显式意图、祖先作用域继承值与布局定义兜底默认值的优先级，解析单个作用域的完整布局配置
 *
 * @param definition 当前选定的 Flow 布局定义
 * @param intent 当前作用域的稀疏布局意图
 * @param inheritedLayout 祖先作用域已解析的布局配置
 * @param routing 当前作用域或关系显式声明的路由覆盖
 * @returns 已补全方向、间距与路由参数的完整作用域配置
 */
export const resolveEffectiveFlowLayout = (
  definition: FlowLayoutDefinition,
  intent: IRFlowLayoutIntent,
  inheritedLayout?: CanonicalFlowLayoutOptions,
  routing?: IRFlowRouting,
): CanonicalFlowLayoutOptions => ({
  direction: intent.direction ?? inheritedLayout?.direction ?? definition.defaults.direction,
  nodeGap: intent.nodeGap ?? inheritedLayout?.nodeGap ?? definition.defaults.nodeGap,
  rankGap: intent.rankGap ?? inheritedLayout?.rankGap ?? definition.defaults.rankGap,
  routing: resolveFlowLayoutRouting(definition, routing, inheritedLayout?.routing),
});
