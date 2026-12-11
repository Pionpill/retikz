import { ChildSchema } from '@retikz/core';
import type { IRChild } from '@retikz/core';
import type { RequireExactlyOne } from '@retikz/foundation';
import {
  array,
  boolean,
  literal,
  null as nullType,
  number,
  partialRecord,
  strictObject,
  string,
  union,
  enum as zodEnum,
} from 'zod';
import type { RefinementCtx, input as ZodInput } from 'zod';

import { BlockSchema } from '../schema';

const EntityNameSchema = string().min(1);

const FieldDirectionSchema = zodEnum(['row', 'column']);

const EntityIdSchema = BlockSchema.shape.id;

const VisibilitySchema = zodEnum(['private', 'protected', 'public']).optional();

const LiteralValueSchema = union([string(), number(), boolean(), nullType()]);

const AttributeSchema = strictObject({
  id: EntityIdSchema,
  name: EntityNameSchema,
  type: EntityNameSchema.optional(),
  value: LiteralValueSchema.optional(),
  optional: boolean().optional(),
});

const ParameterSchema = AttributeSchema.omit({ value: true }).extend({ defaultValue: LiteralValueSchema.optional() });

const ParamsSchema = array(union([EntityNameSchema, ParameterSchema])).optional();

// 内联签名参数不生成可独立连线的字段行
const SignatureParamsSchema = array(union([EntityNameSchema, ParameterSchema.omit({ id: true })])).optional();

const CallableSchema = strictObject({
  id: EntityIdSchema,
  name: EntityNameSchema,
  params: SignatureParamsSchema,
  returns: EntityNameSchema.optional(),
});

const MethodsSchema = array(union([EntityNameSchema, CallableSchema])).optional();

const AttributesSchema = array(union([EntityNameSchema, AttributeSchema])).optional();

const ConstructorRowsSchema = array(
  union([
    EntityNameSchema,
    CallableSchema.omit({ name: true, returns: true }).extend({ visibility: VisibilitySchema }),
  ]),
);

const ClassMembersShape = {
  attributes: array(union([EntityNameSchema, AttributeSchema.extend({ visibility: VisibilitySchema })])).optional(),
  methods: array(union([EntityNameSchema, CallableSchema.extend({ visibility: VisibilitySchema })])).optional(),
  showVisibility: boolean()
    .optional()
    .describe('Force visibility markers on or off. Omit to show all markers only when a member is non-public.'),
};

const TextRowSchema = union([EntityNameSchema, strictObject({ id: EntityIdSchema, text: EntityNameSchema })]);

const EntityBaseSchema = BlockSchema.omit({ children: true, type: true, namespace: true }).extend({
  namespace: literal('standard'),
  name: EntityNameSchema,
  description: string().optional(),
});

const EntityTemplateBaseSchema = EntityBaseSchema.extend({
  templates: array(TextRowSchema).optional().describe('Generic parameters or bindings in display order.'),
});

const ModuleEntrySchema = strictObject({
  id: EntityIdSchema,
  name: EntityNameSchema,
  value: EntityNameSchema.optional().describe(
    'Optional detail, summary, signature, or export list shown beside the entry name.',
  ),
  direction: FieldDirectionSchema.optional().describe(
    "Optional per-entry layout direction ('row' or 'column'), overriding section fieldDirection.",
  ),
});

const ModuleEntriesSchema = array(union([EntityNameSchema, ModuleEntrySchema])).optional();

const FunctionBodyFieldSchema = strictObject({
  id: EntityIdSchema,
  label: EntityNameSchema.optional().describe('Optional left/top field label; omit to render a value-only row.'),
  value: EntityNameSchema.describe('Required field text value.'),
  direction: FieldDirectionSchema.optional().describe(
    "Optional per-field layout direction ('row' or 'column'), overriding section fieldDirection.",
  ),
});

const FunctionBodyItemSchema = union([string(), FunctionBodyFieldSchema, ChildSchema]);

const FunctionBodySectionSchema = strictObject({
  id: EntityIdSchema,
  title: EntityNameSchema.optional().describe(
    'Optional subsection heading; omitted titles stay hidden while keeping section padding.',
  ),
  hideTitle: boolean().optional().describe('Explicitly hide or show this subsection heading when a title is provided.'),
  footnote: EntityNameSchema.optional().describe(
    'Optional 12px secondary note shown at the bottom of this subsection.',
  ),
  fieldDirection: FieldDirectionSchema.optional().describe(
    'Optional layout direction for structured fields in this subsection; inherits sectionFieldDirections.body.',
  ),
  items: array(FunctionBodyItemSchema)
    .min(1)
    .describe('Non-empty ordered items of text, structured fields, or drawings.'),
});

const FunctionBodySchema = union([
  string(),
  array(FunctionBodyItemSchema),
  strictObject({ sections: array(FunctionBodySectionSchema).min(1) }),
]);

const createSectionFields = <const TSectionKeys extends readonly [string, ...Array<string>]>(
  ...names: TSectionKeys
) => {
  const key = zodEnum(names);
  return {
    sectionOrder: array(key)
      .refine(keys => new Set(keys).size === keys.length, 'Duplicate section')
      .optional()
      .describe('List sections to display first; remaining nonempty sections follow.'),
    sectionIds: partialRecord(key, EntityNameSchema)
      .optional()
      .describe('Optional explicit IDs for rendered sections.'),
    sectionTitles: partialRecord(key, EntityNameSchema)
      .optional()
      .describe('Optional custom headings for rendered sections.'),
    sectionFootnotes: partialRecord(key, EntityNameSchema)
      .optional()
      .describe('Optional secondary footnotes shown at the bottom of rendered sections.'),
    sectionFieldDirections: partialRecord(key, FieldDirectionSchema)
      .optional()
      .describe("Optional label and value layout direction per rendered section ('row' or 'column')."),
    hiddenSectionTitles: union([boolean(), array(key)])
      .optional()
      .describe(
        'False shows all headings; true hides all; a list hides only named headings. Omit for entity defaults.',
      ),
  };
};

const TypeShellSchema = EntityTemplateBaseSchema.extend({
  type: literal('typeBlock'),
  ...createSectionFields('templates', 'definition', 'attributes', 'methods'),
});

const TypeStructureSchema = strictObject({
  attributes: AttributesSchema,
  methods: MethodsSchema,
});

const CLASS_SECTION_KEYS = [
  'templates',
  'attributes',
  'staticAttributes',
  'constructor',
  'methods',
  'staticMethods',
] as const;

const ClassSectionKeySchema = zodEnum(CLASS_SECTION_KEYS);

const ClassShellSchema = EntityTemplateBaseSchema.extend({
  type: literal('classBlock'),
  ...ClassMembersShape,
  staticAttributes: ClassMembersShape.attributes,
  staticMethods: ClassMembersShape.methods,
  ...createSectionFields(...CLASS_SECTION_KEYS),
  // 普通 JS 对象会继承原型上的 constructor 函数，缺省时不按字符串配置校验
  sectionIds: union([
    partialRecord(ClassSectionKeySchema.exclude(['constructor']), EntityNameSchema),
    partialRecord(ClassSectionKeySchema, EntityNameSchema),
  ]).optional(),
  sectionTitles: union([
    partialRecord(ClassSectionKeySchema.exclude(['constructor']), EntityNameSchema),
    partialRecord(ClassSectionKeySchema, EntityNameSchema),
  ]).optional(),
  sectionFootnotes: union([
    partialRecord(ClassSectionKeySchema.exclude(['constructor']), EntityNameSchema),
    partialRecord(ClassSectionKeySchema, EntityNameSchema),
  ]).optional(),
  sectionFieldDirections: union([
    partialRecord(ClassSectionKeySchema.exclude(['constructor']), FieldDirectionSchema),
    partialRecord(ClassSectionKeySchema, FieldDirectionSchema),
  ]).optional(),
});

const refineBodySections = (
  value: {
    body?: ZodInput<typeof FunctionBodySchema>;
    sectionIds?: { body?: string };
    sectionTitles?: { body?: string };
    sectionFootnotes?: { body?: string };
  },
  ctx: RefinementCtx,
): void => {
  if (value.body === undefined || typeof value.body === 'string' || Array.isArray(value.body)) return;

  for (const key of ['sectionIds', 'sectionTitles', 'sectionFootnotes'] as const) {
    if (value[key]?.body !== undefined) {
      ctx.addIssue({
        code: 'custom',
        path: [key, 'body'],
        message: `${key}.body cannot be used with body.sections; set the property on individual body sections instead.`,
      });
    }
  }
};

/** 具体对象结构块 Schema，描述属性及其当前值与可选方法 */
export const ObjectBlockSchema = EntityTemplateBaseSchema.extend({
  type: literal('objectBlock'),
  attributes: AttributesSchema,
  methods: MethodsSchema,
  ...createSectionFields('templates', 'attributes', 'methods'),
}).describe('Concrete object: properties and their current values, with optional methods.');

/** 类型声明结构块 Schema，支持表达式定义或结构成员二选一 */
export const TypeBlockSchema = union([
  TypeShellSchema.extend({ definition: EntityNameSchema }),
  TypeShellSchema.extend(TypeStructureSchema.shape),
]).describe('Type declaration: either a definition expression or any combination of structural fields, never both.');

/** 类定义结构块 Schema，支持访问修饰成员与构造函数（省略 constructor 不读取原型属性） */
export const ClassBlockSchema = union([
  ClassShellSchema,
  ClassShellSchema.extend({ constructor: ConstructorRowsSchema }),
]).describe('Class definition with access-controlled members and constructors.');

/** 类实例结构块 Schema，描述运行时状态及可选类名与构造信息 */
export const InstanceBlockSchema = EntityTemplateBaseSchema.extend({
  type: literal('instanceBlock'),
  className: EntityNameSchema.optional(),
  ...ClassMembersShape,
  constructors: ConstructorRowsSchema.optional(),
  ...createSectionFields('templates', 'attributes', 'constructors', 'methods'),
}).describe('Concrete instance with actual state and optional class name and construction details.');

/** 函数结构块 Schema，描述泛型、参数、返回值与逻辑区 */
export const FunctionBlockSchema = EntityTemplateBaseSchema.extend({
  type: literal('functionBlock'),
  params: ParamsSchema,
  returns: union([TextRowSchema, strictObject({ fields: array(AttributeSchema.omit({ value: true })) })])
    .optional()
    .describe('Return text, or an ordered list of named object fields with optional types and IDs.'),
  body: FunctionBodySchema.optional().describe(
    'Function body text, mixed items of text/key-value fields/drawings, or grouped body sections.',
  ),
  ...createSectionFields('templates', 'params', 'body', 'returns'),
})
  .superRefine(refineBodySections)
  .describe(
    'Callable with parameters, return description, generic parameters, and a non-executable body of text, structured fields, drawings, or sections.',
  );

/** 独立逻辑结构块 Schema，用于展示规则、阶段或状态流转 */
export const LogicBlockSchema = EntityTemplateBaseSchema.omit({ templates: true })
  .extend({
    type: literal('logicBlock'),
    body: FunctionBodySchema.optional().describe(
      'Logic body text, mixed items of text/key-value fields/drawings, or grouped body sections.',
    ),
    ...createSectionFields('body'),
  })
  .superRefine(refineBodySections)
  .describe(
    'Standalone logic, rules, or state transitions composed of text, structured fields, drawings, or grouped sections.',
  );

/** 分发包结构块 Schema，展示依赖、入口、子模块与公开导出 */
export const PackageBlockSchema = EntityBaseSchema.extend({
  type: literal('packageBlock'),
  dependencies: ModuleEntriesSchema.describe('Upstream packages this package depends on.'),
  entries: ModuleEntriesSchema.describe('Subpath entry points or concrete entry modules exposed by the package.'),
  modules: ModuleEntriesSchema.describe(
    'Exportable sub-modules inside the package whose exports can be expanded in dedicated ModuleBlocks.',
  ),
  exports: ModuleEntriesSchema.describe('Package-level public exports.'),
  ...createSectionFields('dependencies', 'entries', 'modules', 'exports'),
}).describe('Distribution package with optional dependencies, subpath entries, sub-modules, and package exports.');

/** 模块结构块 Schema，展示导入、子模块、导出与内部实现 */
export const ModuleBlockSchema = EntityBaseSchema.extend({
  type: literal('moduleBlock'),
  imports: ModuleEntriesSchema.describe('External packages or sibling modules imported by this module.'),
  modules: ModuleEntriesSchema.describe('Nested child modules or folders.'),
  exports: ModuleEntriesSchema.describe('Public members exported by this module (functions, types, classes, values).'),
  internals: ModuleEntriesSchema.describe('Internal or private members and helpers inside this module.'),
  ...createSectionFields('imports', 'modules', 'exports', 'internals'),
}).describe('Exportable module, folder, or sub-entry with optional imports, child modules, exports, and internals.');

/** 全部代码实体结构块的联合 Schema */
export const CodeEntitySchema = union([
  ObjectBlockSchema,
  TypeBlockSchema,
  ClassBlockSchema,
  InstanceBlockSchema,
  FunctionBlockSchema,
  LogicBlockSchema,
  PackageBlockSchema,
  ModuleBlockSchema,
]);

type TypeStructure = ZodInput<typeof TypeStructureSchema>;

// 表达式形态仅允许 definition；结构形态允许属性与方法共存
type TypeContents =
  | Extract<RequireExactlyOne<TypeStructure & { definition: string }>, { definition: string }>
  | (TypeStructure & { definition?: never });

type RawCodeEntitySource = ZodInput<typeof CodeEntitySchema>;

type WithoutIdentity<TEntity> = TEntity extends unknown ? Omit<TEntity, 'namespace' | 'type'> : never;

/** 函数逻辑区中的结构化键值字段，省略 label 时退化为纯值行并保留可选连线 id */
export type FunctionBodyField = ZodInput<typeof FunctionBodyFieldSchema>;

/**
 * 函数逻辑区单个行项：纯文本、结构化字段或嵌入式绘图
 * @template TChild 嵌入式绘图节点类型，默认使用 Core `IRChild`
 */
export type FunctionBodyItem<TChild = IRChild> = string | FunctionBodyField | TChild;

/**
 * 函数逻辑区中的独立子分区，对应展开后的一个 `BlockSection`
 * @template TChild 子分区内嵌入式绘图节点类型，默认使用 Core `IRChild`
 */
export type FunctionBodySection<TChild = IRChild> = Omit<ZodInput<typeof FunctionBodySectionSchema>, 'items'> & {
  items: Array<FunctionBodyItem<TChild>>;
};

/**
 * 函数逻辑区输入：单段描述、混合行数组或多子分区
 * @template TChild 逻辑区内嵌入式绘图节点类型，默认使用 Core `IRChild`
 */
export type FunctionBody<TChild = IRChild> =
  | string
  | Array<FunctionBodyItem<TChild>>
  | { sections: Array<FunctionBodySection<TChild>> };

/** 持久化的代码实体结构块 Source 联合类型 */
export type IRCodeEntity =
  | Exclude<RawCodeEntitySource, { type: 'functionBlock' | 'logicBlock' | 'typeBlock' }>
  | (ZodInput<typeof TypeShellSchema> & TypeContents)
  | (Omit<ZodInput<typeof FunctionBlockSchema>, 'body'> & { body?: FunctionBody })
  | (Omit<ZodInput<typeof LogicBlockSchema>, 'body'> & { body?: FunctionBody });

/** 代码实体结构块的类型判别字面量联合 */
export type CodeEntityKind = IRCodeEntity['type'];

/**
 * 指定代码实体类型的作者输入配置（不含固定 namespace 与 type）
 * @template TKind 代码实体类型判别名
 */
export type CodeEntityOptions<TKind extends CodeEntityKind> = WithoutIdentity<Extract<IRCodeEntity, { type: TKind }>>;
