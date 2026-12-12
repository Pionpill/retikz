import { JsonObjectSchema, NonBlankStringSchema } from '@retikz/foundation';
import { SurfaceSchema } from '@retikz/standard/presentation';
import { array, discriminatedUnion, literal, strictObject, union } from 'zod';
import type { RefinementCtx, ZodType, infer as ZodInfer } from 'zod';

import { GraphType } from '../shared';
import { EntityRoleSchema, EntitySchema } from './entity';
import { RelationDirectionSchema, RelationKindSchema, RelationRoleSchema, RelationSchema } from './relation';
import { GraphStatusSchema } from './status';

const requireAtLeastOneField =
  (label: string) =>
  (value: object, context: RefinementCtx): void => {
    if (Object.keys(value).length === 0) {
      context.addIssue({ code: 'custom', message: `${label} requires at least one field.` });
    }
  };

const selectorKeySchema = (keySchema: ZodType<string>, label: string) =>
  union([
    keySchema,
    array(keySchema)
      .min(1)
      .superRefine((keys, context) => {
        const seen = new Set<string>();
        keys.forEach((key, index) => {
          if (seen.has(key)) {
            context.addIssue({ code: 'custom', path: [index], message: `Duplicate ${label} selector key '${key}'.` });
          }

          seen.add(key);
        });
      }),
  ]);

const GraphPredicateThemeSelectorSchema = strictObject({
  name: selectorKeySchema(NonBlankStringSchema, 'predicate').describe(
    'One or more registered predicate definition names.',
  ),
  params: JsonObjectSchema.optional().describe('Recursive subset matched against Canonical predicate params.'),
}).describe('Predicate name and optional Canonical params subset selector.');

/** 校验按解析后实体语义（角色、子类型、谓词、状态）匹配的主题选择器，至少指定一个条件 */
export const GraphEntityThemeSelectorSchema = strictObject({
  role: selectorKeySchema(EntityRoleSchema, 'Entity role')
    .optional()
    .describe('One or more registered Entity role keys.'),
  kind: selectorKeySchema(NonBlankStringSchema, 'Entity kind')
    .optional()
    .describe('One or more registered Entity kind keys.'),
  predicate: GraphPredicateThemeSelectorSchema.optional().describe('Optional Entity predicate selector.'),
  status: selectorKeySchema(GraphStatusSchema, 'Entity status')
    .optional()
    .describe('One or more closed Entity semantic statuses.'),
})
  .superRefine(requireAtLeastOneField('Entity Graph selector'))
  .describe('Entity selector over complete Canonical semantics.');

/** 校验按解析后关系语义及有效方向匹配的主题选择器，至少指定一个条件 */
export const GraphRelationThemeSelectorSchema = strictObject({
  role: selectorKeySchema(RelationRoleSchema, 'Relation role')
    .optional()
    .describe('One or more registered Relation role keys.'),
  kind: selectorKeySchema(RelationKindSchema, 'Relation kind')
    .optional()
    .describe('One or more registered Relation kind keys.'),
  predicate: GraphPredicateThemeSelectorSchema.optional().describe('Optional Relation predicate selector.'),
  status: selectorKeySchema(GraphStatusSchema, 'Relation status')
    .optional()
    .describe('One or more closed Relation semantic statuses.'),
  direction: union([RelationDirectionSchema, array(RelationDirectionSchema).min(1)])
    .optional()
    .describe('One or more effective Relation directions.'),
})
  .superRefine(requireAtLeastOneField('Relation Graph selector'))
  .describe('Relation selector over complete Canonical semantics and effective direction.');

/** 校验实体可继承的稀疏样式默认值 */
export const GraphEntityDefaultsStyleSchema = EntitySchema.shape.style
  .unwrap()
  .pick({
    color: true,
    textColor: true,
    fill: true,
    stroke: true,

    strokeWidth: true,

    opacity: true,
    shadow: true,
    blendMode: true,
    dashed: true,
    dotted: true,
    dashPattern: true,
    dashOffset: true,
    font: true,
  })
  .describe('Sparse Entity Source style defaults.');

/** 校验实体规则可覆盖的样式字段（含颜色、描边、不透明度、虚线与特效） */
export const GraphEntityRuleStyleSchema = GraphEntityDefaultsStyleSchema.omit({ font: true }).describe(
  'Sparse Entity Source style rule fields without font.',
);

/** 校验实体可继承的稀疏布局默认值（含文本排版、最小尺寸与外边距） */
export const GraphEntityDefaultsLayoutSchema = EntitySchema.shape.layout
  .unwrap()
  .pick({
    textAlign: true,
    lineHeight: true,
    maxTextWidth: true,
    minimumSize: true,
    margin: true,
  })
  .describe('Sparse Entity Source layout defaults without role-owned padding.');

/** 校验关系可继承的路径视觉样式默认值（含颜色、线宽、端点样式与特效） */
export const GraphRelationDefaultsStyleSchema = RelationSchema.shape.style
  .unwrap()
  .pick({
    color: true,
    stroke: true,
    strokeWidth: true,

    opacity: true,
    shadow: true,
    blendMode: true,
    lineCap: true,
    lineJoin: true,
    dashOffset: true,
  })
  .describe('Sparse Relation Source path style without structural dash pattern or fill fields.');

const GraphRelationDefaultsRootSchema = RelationSchema.pick({
  sourceMarker: true,
  targetMarker: true,
  labelTextForeground: true,
  labelFont: true,
  labelOpacity: true,
});

/** 校验关系可继承的稀疏默认值（路径样式、端点标记外观与标签样式） */
export const GraphRelationDefaultsSchema = strictObject({
  style: GraphRelationDefaultsStyleSchema.optional(),
  ...GraphRelationDefaultsRootSchema.shape,
}).describe('Sparse Relation Source defaults.');

/** 校验关系规则中的虚线样式覆盖 */
export const GraphRelationRuleStructureSchema = strictObject({
  dashPattern: RelationSchema.shape.style
    .unwrap()
    .shape.dashPattern.unwrap()
    .describe('Complete Relation dash pattern.'),
}).describe('Relation rule structural override limited to the dash recipe.');

/** 校验 Group 或 Block 外框的默认背景、边框与圆角 */
export const GraphSurfaceDefaultsSchema = strictObject({
  background: SurfaceSchema.shape.background,
  border: SurfaceSchema.shape.border,
  cornerRadius: SurfaceSchema.shape.cornerRadius.unwrap().optional(),
}).describe('Sparse Group or Block Surface root defaults.');

/** 校验实体的默认样式与布局配置 */
export const GraphEntityDefaultsSchema = strictObject({
  style: GraphEntityDefaultsStyleSchema.optional(),
  layout: GraphEntityDefaultsLayoutSchema.optional(),
}).describe('Sparse Entity Source defaults.');

/** 校验按 Entity、Relation、Group 与 Block 分组的 Graph 局部默认配置 */
export const GraphDefaultsSchema = strictObject({
  entity: GraphEntityDefaultsSchema.optional(),
  relation: GraphRelationDefaultsSchema.optional(),
  group: GraphSurfaceDefaultsSchema.optional(),
  block: GraphSurfaceDefaultsSchema.optional(),
}).describe('Sparse Graph defaults grouped by semantic target.');

/** 校验按声明顺序匹配并覆盖实体样式的图规则 */
export const GraphEntityRuleSchema = strictObject({
  type: literal(GraphType.Entity).describe('Entity Graph rule discriminator.'),
  selector: GraphEntityThemeSelectorSchema.optional().describe('Optional Entity selector; omission matches all.'),
  style: GraphEntityRuleStyleSchema.optional().describe('Entity Source style rule fields.'),
}).describe('One ordered Entity Source rule.');

/** 校验按声明顺序匹配并覆盖关系样式与虚线结构的图规则 */
export const GraphRelationRuleSchema = strictObject({
  type: literal(GraphType.Relation).describe('Relation Graph rule discriminator.'),
  selector: GraphRelationThemeSelectorSchema.optional().describe('Optional Relation selector; omission matches all.'),
  structure: GraphRelationRuleStructureSchema.optional().describe('Optional Relation structural dash recipe.'),
  ...GraphRelationDefaultsSchema.shape,
}).describe('One ordered Relation Source rule.');

/** 校验面向实体或关系的有序 Graph 规则 */
export const GraphRuleSchema = discriminatedUnion('type', [GraphEntityRuleSchema, GraphRelationRuleSchema]).describe(
  'Ordered Graph Source rules for Entity and Relation targets.',
);

/** 实体默认配置中的样式片段 */
export type IRGraphEntityDefaultsStyle = ZodInfer<typeof GraphEntityDefaultsStyleSchema>;

/** 实体规则可覆盖的样式片段 */
export type IRGraphEntityRuleStyle = ZodInfer<typeof GraphEntityRuleStyleSchema>;

/** 实体默认配置中的布局片段 */
export type IRGraphEntityDefaultsLayout = ZodInfer<typeof GraphEntityDefaultsLayoutSchema>;

/** 实体的局部默认配置 */
export type IRGraphEntityDefaults = ZodInfer<typeof GraphEntityDefaultsSchema>;

/** 关系的局部默认配置 */
export type IRGraphRelationDefaults = ZodInfer<typeof GraphRelationDefaultsSchema>;

/** 关系默认配置与规则共用的路径样式片段 */
export type IRGraphRelationDefaultsStyle = ZodInfer<typeof GraphRelationDefaultsStyleSchema>;

/** 关系规则可覆盖的虚线结构配置 */
export type IRGraphRelationRuleStructure = ZodInfer<typeof GraphRelationRuleStructureSchema>;

/** Group 或 Block 外框的默认外观配置 */
export type IRGraphSurfaceDefaults = ZodInfer<typeof GraphSurfaceDefaultsSchema>;

/** Graph 或 Group 作用域的局部默认配置 */
export type IRGraphDefaults = ZodInfer<typeof GraphDefaultsSchema>;

/** 匹配实体的语义选择器 */
export type IRGraphEntityThemeSelector = ZodInfer<typeof GraphEntityThemeSelectorSchema>;

/** 单条按顺序生效的实体规则 */
export type IRGraphEntityRule = ZodInfer<typeof GraphEntityRuleSchema>;

/** 匹配关系的语义选择器 */
export type IRGraphRelationThemeSelector = ZodInfer<typeof GraphRelationThemeSelectorSchema>;

/** 单条按顺序生效的关系规则 */
export type IRGraphRelationRule = ZodInfer<typeof GraphRelationRuleSchema>;

/** 单条按顺序生效的 Graph 规则（实体或关系） */
export type IRGraphRule = ZodInfer<typeof GraphRuleSchema>;
