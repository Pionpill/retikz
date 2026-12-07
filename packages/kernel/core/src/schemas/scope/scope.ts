import type { ValueOf } from '@retikz/foundation';
import { NonBlankStringSchema, JsonObjectSchema } from '@retikz/foundation';
import { union, strictObject, literal, boolean, array, number, enum as zodEnum, lazy, string } from 'zod';
import type { input as ZodInput, infer as ZodInfer } from 'zod';

import type { IRCoordinate } from '../node/coordinate';
import type { IRNode } from '../node/node';
import type { IRPathBase } from '../path/path';
import { PositionSchema } from '../position/position';
import { NodeTargetSchema } from '../position/target';
import { TransformSchema } from '../position/transform';
import { AnimationTrackSchema } from '../scene/animation';
import type { IRComposite } from '../scene/composite';
import { ElementParticipationSchema } from '../scene/participation';
import { getRecursiveChildSchema } from '../scene/recursive';
import { ClipSchema } from './clip';
import { ScopeDefaultsSchema } from './defaults';
import { ScopeSelfPointSchema } from './self-point';
import { ThemeSchema } from './theme';

/**
 * 作用域命名包络的几何形状（闭合枚举）
 * @description 支持轴对齐外接矩形（`'rectangle'`，默认）与最小外接圆（`'circle'`）；需要针对任意子树点集计算最小外包形状，因此为闭合枚举而非开放形状引用
 * @todo 自定义Scope包络: 评估是否将 ScopeBoundingShape 从闭合枚举扩展为支持自定义包络计算契约
 */
export const ScopeBoundingShape = {
  /** 轴对齐外接矩形（默认） */
  Rectangle: 'rectangle',
  /** 最小外接圆 */
  Circle: 'circle',
} as const;

/** scope 包络形状名联合（'rectangle' | 'circle'） */
export type ScopeBoundingShape = ValueOf<typeof ScopeBoundingShape>;

/** Scope 锚点对齐的父坐标系目标 */
export const ScopePositionTargetSchema = union([PositionSchema, NodeTargetSchema]).describe(
  'Parent-frame Cartesian point or previously resolved Node, Coordinate, or Scope target.',
);

/** 将变换后的 Scope 自身锚点对齐到目标 */
export const ScopeAnchorPositionSchema = strictObject({
  kind: literal('anchor'),
  target: ScopePositionTargetSchema.describe('Alignment target resolved in the parent coordinate frame.'),
  selfAnchor: ScopeSelfPointSchema.optional().describe(
    'Point on the transformed Scope envelope aligned to target. Omitted fields use center.',
  ),
}).describe('Align a transformed scope point to a parent-frame target.');

/** Scope 原点位置或最终锚点对齐 */
export const ScopePositionSchema = union([PositionSchema, ScopeAnchorPositionSchema]).describe(
  'Parent-frame origin position applied outside local transforms, or final transformed-envelope anchor alignment.',
);

/** 校验容器变换、样式继承、命名空间与最终放置等作用域属性 */
export const ScopePropsSchema = strictObject({
  key: string().optional().describe('Sibling identity for reconciliation, defaulting to the string index.'),
  theme: ThemeSchema.optional().describe('Sparse Theme override inherited by this Scope descendants.'),
  id: NonBlankStringSchema.optional().describe(
    'Optional reference id for targeting the scope as a whole. Always registers in the parent namespace.',
  ),
  localNamespace: boolean()
    .optional()
    .describe(
      'When true, child node, coordinate, and nested-scope ids stay local to this scope. The scope id itself still registers in the parent namespace.',
    ),
  transforms: array(TransformSchema).optional().describe('Local transforms on all children; the last item acts first.'),
  position: ScopePositionSchema.default([0, 0]).describe(
    'Parent-frame origin position, or final anchor alignment after local transforms. Defaults to [0, 0].',
  ),
  zIndex: number()
    .int()
    .optional()
    .describe(
      'Stacking order of this scope among sibling IR children. Applies to the scope group as one unit, not to children inside it.',
    ),
  clip: ClipSchema.optional().describe(
    'Clip region for this scope in scope-local coordinates. Applies to clipped children through the emitted scope group.',
  ),
  boundingShape: zodEnum(ScopeBoundingShape)
    .optional()
    .describe("Synthetic bounding envelope for this scope's id: rectangle or circle."),
  meta: JsonObjectSchema.optional().describe('Copied unchanged to Scene primitives without affecting compilation.'),
  animations: array(AnimationTrackSchema)
    .optional()
    .describe('Animate the group without affecting layout or propagating tracks to children.'),
  defaults: ScopeDefaultsSchema.optional().describe('Named descendant defaults and their inheritance barrier.'),
  ...ElementParticipationSchema.shape,
});

/** 递归校验分组容器及其子项，保留局部变换与级联样式描述 */
export const ScopeSchema = strictObject({
  type: literal('scope').describe('Discriminator marking this child as a scope container.'),
  ...ScopePropsSchema.shape,
  children: array(lazy(() => getRecursiveChildSchema())).describe(
    'Scope children: nested nodes, paths, coordinates, scopes, or composites.',
  ),
}).describe(
  'Scope container: groups child IR elements, applies local transforms, and provides cascading style defaults.',
);

/** Scope 锚点定位允许的闭合目标 */
export type IRScopePositionTarget = ZodInput<typeof ScopePositionTargetSchema>;

/** Scope 最终锚点对齐放置 */
export type IRScopeAnchorPosition = ZodInput<typeof ScopeAnchorPositionSchema>;

/** Scope 原点位置或最终锚点对齐 */
export type IRScopePosition = ZodInput<typeof ScopePositionSchema>;

/** 作用域除 `type` 与 `children` 外的完整属性集合 */
export type IRScopeProps = Omit<ZodInfer<typeof ScopePropsSchema>, 'position'> & {
  /** 父坐标系原点位置或最终锚点对齐，省略时为原点 */
  position?: IRScopePosition;
};

/** 分组容器及其递归子项，支持局部变换和样式继承 */
export type IRScope = IRScopeProps & {
  /** 固定为 scope 的容器判别字段 */
  type: 'scope';
  /** 按声明顺序处理的节点、路径、坐标点、作用域或复合组件 */
  children: Array<IRNode | IRPathBase | IRCoordinate | IRScope | IRComposite>;
};
