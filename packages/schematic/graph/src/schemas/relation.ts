import {
  ArrowStyleSchema,
  PathLabelSchema,
  NodeTargetSchema,
  DrawableInstanceSchema,
  PathGeometrySchema,
  PathTransformSchema,
  GraphicColorSchema,
  GraphicOpacitySchema,
  GraphicEffectsSchema,
  PathStrokeSchema,
  PathStyleSchema,
  StepSchema,
} from '@retikz/core';
import type { IRStep } from '@retikz/core';
import { createOpenStringSchema, NonBlankStringSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, enum as zodEnum, literal, strictObject, string, union } from 'zod';
import type { RefinementCtx, ZodType, infer as ZodInfer } from 'zod';

import { GRAPH_NAMESPACE, GraphType, BuiltinRelationRole } from '../shared';
import { GraphPredicateRefSchema } from './predicate';
import { GraphStatusSchema } from './status';

/** 关系的语义方向 */
export const RelationDirection = {
  /** 无向关系 */
  None: 'none',
  /** 从 `source` 指向 `target` */
  Forward: 'forward',
  /** 从 `target` 指向 `source` */
  Reverse: 'reverse',
  /** `source` 与 `target` 之间的双向关系 */
  Both: 'both',
} as const;

export type RelationDirection = ValueOf<typeof RelationDirection>;

const requireAtLeastOneField = (value: object, context: RefinementCtx): void => {
  if (Object.keys(value).length === 0) {
    context.addIssue({ code: 'custom', message: 'Relation structure overrides require at least one field.' });
  }
};

/** 校验关系的语义方向 */
export const RelationDirectionSchema = zodEnum(RelationDirection).describe('Semantic Relation direction.');

/** 校验关系角色键，支持内置角色及通过注册表扩展的自定义角色 */
export const RelationRoleSchema = createOpenStringSchema(BuiltinRelationRole).describe(
  'Open Relation role key resolved by the configured registry.',
);

/** 校验所选关系角色下的子类型键 */
export const RelationKindSchema = NonBlankStringSchema.describe(
  'Open stable subtype key within the selected Relation role.',
);

type GraphRelationRouteStep = IRStep extends infer TStep
  ? TStep extends Readonly<Record<string, unknown>>
    ? Omit<TStep, 'label'>
    : never
  : never;

/** 校验关系显式路由中的单个 Core 路径步骤；步骤内不可携带 `label`，标签需通过关系的 `labels` 字段声明 */
export const GraphRelationRouteStepSchema: ZodType<GraphRelationRouteStep> = StepSchema.superRefine((step, context) => {
  if ('label' in step) {
    context.addIssue({
      code: 'custom',
      path: ['label'],
      message: 'Relation route steps cannot contain labels; use the Relation labels field.',
    });
  }
}).transform(step => step);

/** 校验端点标记的几何结构配置（形状与尺寸） */
export const GraphRelationMarkerRecipeSchema = ArrowStyleSchema.pick({
  shape: true,
  scale: true,
  length: true,
  width: true,
})
  .extend({
    shape: ArrowStyleSchema.shape.shape.unwrap().describe('Registered Core Arrow provider name.'),
  })
  .describe('Structural marker recipe without appearance tokens.');

/** 校验单个端点标记的外观覆盖字段（颜色、填充、不透明度与线宽） */
export const GraphRelationMarkerAppearanceSchema = ArrowStyleSchema.pick({
  color: true,
  fill: true,
  opacity: true,
  strokeWidth: true,
}).describe('Sparse appearance fields for one Relation endpoint marker.');

/** 校验关系标签的默认文字颜色 */
export const GraphRelationLabelTextForegroundSchema = PathLabelSchema.shape.textColor.describe(
  'Relation root label text color.',
);

/** 校验关系标签的默认字体 */
export const GraphRelationLabelFontSchema = PathLabelSchema.shape.font.describe('Relation root label font.');

/** 校验关系标签的默认不透明度 */
export const GraphRelationLabelOpacitySchema = PathLabelSchema.shape.opacity.describe('Relation root label opacity.');

/** 校验 Graph 关系元素，整合起止端点、语义角色、显式路由与 Core Path 样式字段 */
export const RelationSchema = strictObject({
  namespace: literal(GRAPH_NAMESPACE).describe('Graph semantic element namespace.'),
  type: literal(GraphType.Relation).describe('Relation Source record discriminator.'),
  ...DrawableInstanceSchema.shape,
  ...PathTransformSchema.shape,
  cornerRadius: PathGeometrySchema.shape.cornerRadius,
  style: strictObject({
    ...GraphicColorSchema.shape,
    ...GraphicOpacitySchema.shape,
    ...GraphicEffectsSchema.shape,
    ...PathStrokeSchema.shape,
  })
    .optional()
    .describe('Path visual overrides without Relation fill fields.'),
  source: NodeTargetSchema.describe('Core source target reference.'),
  target: NodeTargetSchema.describe('Core target target reference.'),
  role: RelationRoleSchema,
  kind: RelationKindSchema.optional().describe('Open stable subtype key within the selected Relation role.'),
  predicate: GraphPredicateRefSchema.optional().describe('Optional precise semantic predicate reference.'),
  status: GraphStatusSchema.optional().describe('Optional closed Graph semantic status.'),
  direction: RelationDirectionSchema.optional().describe('Explicit semantic direction overriding role defaults.'),
  group: string().optional().describe('Optional Graph-root relation color grouping identifier.'),
  labels: array(PathLabelSchema)
    .optional()
    .describe('Optional complete Core Geometry Labels attached to the Relation path.'),
  route: array(GraphRelationRouteStepSchema)
    .min(2)
    .optional()
    .describe('Optional complete Core Path step sequence in the Graph root coordinate space.'),
  sourceMarker: GraphRelationMarkerAppearanceSchema.optional().describe('Source marker appearance fields.'),
  targetMarker: GraphRelationMarkerAppearanceSchema.optional().describe('Target marker appearance fields.'),
  labelTextForeground: GraphRelationLabelTextForegroundSchema,
  labelFont: GraphRelationLabelFontSchema,
  labelOpacity: GraphRelationLabelOpacitySchema,
}).describe('JSON-safe Graph Relation combining semantic endpoints with non-conflicting Core Path fields.');

const GraphRelationMarkerRecipeValueSchema = union([literal(false), GraphRelationMarkerRecipeSchema]);

const GraphRelationDashPatternRecipeSchema = union([literal(false), PathStyleSchema.shape.dashPattern.unwrap()]);

/** 校验关系角色在指定方向下的完整端点标记与虚线结构定义 */
export const GraphRelationRoleTokenRecipeSchema = strictObject({
  sourceMarker: GraphRelationMarkerRecipeValueSchema.describe('Complete source marker recipe or explicit absence.'),
  targetMarker: GraphRelationMarkerRecipeValueSchema.describe('Complete target marker recipe or explicit absence.'),
  dashPattern: GraphRelationDashPatternRecipeSchema.describe('Complete path dash recipe; false means a solid path.'),
}).describe('Complete Relation structure owned by a role direction.');

/** 校验关系结构的稀疏覆盖项，至少包含端点标记或虚线配置之一 */
export const GraphRelationStructureTokenOverridesSchema = strictObject({
  sourceMarker: GraphRelationMarkerRecipeValueSchema.optional().describe('Sparse source marker structure override.'),
  targetMarker: GraphRelationMarkerRecipeValueSchema.optional().describe('Sparse target marker structure override.'),
  dashPattern: GraphRelationDashPatternRecipeSchema.optional().describe('Sparse path dash structure override.'),
})
  .superRefine(requireAtLeastOneField)
  .describe('Non-empty sparse Relation structure overrides.');

export type IRGraphRelation = ZodInfer<typeof RelationSchema>;

export type IRGraphRelationRouteStep = ZodInfer<typeof GraphRelationRouteStepSchema>;

export type IRGraphRelationMarkerRecipe = ZodInfer<typeof GraphRelationMarkerRecipeSchema>;

export type IRGraphRelationMarkerAppearance = ZodInfer<typeof GraphRelationMarkerAppearanceSchema>;

export type IRGraphRelationRoleTokenRecipe = ZodInfer<typeof GraphRelationRoleTokenRecipeSchema>;

export type IRGraphRelationStructureTokenOverrides = ZodInfer<typeof GraphRelationStructureTokenOverridesSchema>;
