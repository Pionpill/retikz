import { ChildSchema } from '@retikz/core';
import type { IRChild } from '@retikz/core';
import type { RequireExactlyOne } from '@retikz/foundation';
import {
  array,
  boolean,
  enum as enumeration,
  literal,
  null as nullType,
  number,
  partialRecord,
  strictObject,
  string,
  union,
} from 'zod';
import type { input as ZodInput } from 'zod';

import { BlockSchema } from '../schema';

const name = string().min(1);
const fieldDirection = enumeration(['row', 'column']);
const id = BlockSchema.shape.id;
const visibility = enumeration(['private', 'protected', 'public']).optional();
const literalValue = union([string(), number(), boolean(), nullType()]);
const attribute = strictObject({
  id,
  name,
  type: name.optional(),
  value: literalValue.optional(),
  optional: boolean().optional(),
});
const parameter = attribute.omit({ value: true }).extend({ defaultValue: literalValue.optional() });
const params = array(union([name, parameter])).optional();
// Inline signature parameters do not create independently addressable fields.
const signatureParams = array(union([name, parameter.omit({ id: true })])).optional();
const callable = strictObject({ id, name, params: signatureParams, returns: name.optional() });
const methods = array(union([name, callable])).optional();
const attributes = array(union([name, attribute])).optional();
const constructorRows = array(union([name, callable.omit({ name: true, returns: true }).extend({ visibility })]));
const members = {
  attributes: array(union([name, attribute.extend({ visibility })])).optional(),
  methods: array(union([name, callable.extend({ visibility })])).optional(),
  showVisibility: boolean()
    .optional()
    .describe('Force visibility markers on or off. Omit to show all markers only when a member is non-public.'),
};
const textRow = union([name, strictObject({ id, text: name })]);
const entityBase = BlockSchema.omit({ children: true, type: true, namespace: true }).extend({
  namespace: literal('standard'),
  name,
  description: string().optional(),
});
const base = entityBase.extend({
  templates: array(textRow).optional().describe('Generic parameters or bindings in display order.'),
});
const moduleEntry = strictObject({
  id,
  name,
  value: name.optional().describe('Optional detail, summary, signature, or export list shown beside the entry name.'),
  direction: fieldDirection
    .optional()
    .describe("Optional per-entry layout direction ('row' or 'column'), overriding section fieldDirection."),
});
const moduleEntries = array(union([name, moduleEntry])).optional();
function sections<const S extends readonly [string, ...Array<string>]>(...names: S) {
  const key = enumeration(names);
  return {
    sectionOrder: array(key)
      .refine(keys => new Set(keys).size === keys.length, 'Duplicate section')
      .optional()
      .describe('List sections to display first; remaining nonempty sections follow.'),
    sectionIds: partialRecord(key, name).optional().describe('Optional explicit IDs for rendered sections.'),
    sectionTitles: partialRecord(key, name).optional().describe('Optional custom headings for rendered sections.'),
    sectionFootnotes: partialRecord(key, name)
      .optional()
      .describe('Optional secondary footnotes shown at the bottom of rendered sections.'),
    sectionFieldDirections: partialRecord(key, fieldDirection)
      .optional()
      .describe("Optional label and value layout direction per rendered section ('row' or 'column')."),
    hiddenSectionTitles: union([boolean(), array(key)])
      .optional()
      .describe(
        'False shows all headings; true hides all; a list hides only named headings. Omit for entity defaults.',
      ),
  };
}
export const ObjectBlockSchema = base
  .extend({ type: literal('objectBlock'), attributes, methods, ...sections('templates', 'attributes', 'methods') })
  .describe('Concrete object: properties and their current values, with optional methods.');
const typeShell = base.extend({
  type: literal('typeBlock'),
  ...sections('templates', 'definition', 'attributes', 'methods'),
});
const typeStructure = strictObject({
  attributes,
  methods,
});
export const TypeBlockSchema = union([
  typeShell.extend({ definition: name }),
  typeShell.extend(typeStructure.shape),
]).describe('Type declaration: either a definition expression or any combination of structural fields, never both.');
type Structure = ZodInput<typeof typeStructure>;
// In expression form, definition alone is selected. Structural fields may coexist in the other form.
type TypeContents =
  | Extract<RequireExactlyOne<Structure & { definition: string }>, { definition: string }>
  | (Structure & { definition?: never });
const classKeys = ['templates', 'attributes', 'staticAttributes', 'constructor', 'methods', 'staticMethods'] as const;
const classKey = enumeration(classKeys);
const classShell = base.extend({
  type: literal('classBlock'),
  ...members,
  staticAttributes: members.attributes,
  staticMethods: members.methods,
  ...sections(...classKeys),
  // Ordinary JS objects inherit a function called constructor; its absence is not a string ID, title, footnote, or direction.
  sectionIds: union([partialRecord(classKey.exclude(['constructor']), name), partialRecord(classKey, name)]).optional(),
  sectionTitles: union([
    partialRecord(classKey.exclude(['constructor']), name),
    partialRecord(classKey, name),
  ]).optional(),
  sectionFootnotes: union([
    partialRecord(classKey.exclude(['constructor']), name),
    partialRecord(classKey, name),
  ]).optional(),
  sectionFieldDirections: union([
    partialRecord(classKey.exclude(['constructor']), fieldDirection),
    partialRecord(classKey, fieldDirection),
  ]).optional(),
});
// An omitted JSON field must not be validated as the inherited Object.prototype.constructor.
export const ClassBlockSchema = union([classShell, classShell.extend({ constructor: constructorRows })]).describe(
  'Class definition with access-controlled members and constructors.',
);
export const InstanceBlockSchema = base
  .extend({
    type: literal('instanceBlock'),
    className: name.optional(),
    ...members,
    constructors: constructorRows.optional(),
    ...sections('templates', 'attributes', 'constructors', 'methods'),
  })
  .describe('Concrete instance with actual state and optional class name and construction details.');
const functionBodyField = strictObject({
  id,
  label: name.optional().describe('Optional left/top field label; omit to render a value-only row.'),
  value: name.describe('Required field text value.'),
  direction: fieldDirection
    .optional()
    .describe("Optional per-field layout direction ('row' or 'column'), overriding section fieldDirection."),
});
const functionBodyItem = union([string(), functionBodyField, ChildSchema]);
const functionBodySection = strictObject({
  id,
  title: name
    .optional()
    .describe('Optional subsection heading; omitted titles stay hidden while keeping section padding.'),
  hideTitle: boolean().optional().describe('Explicitly hide or show this subsection heading when a title is provided.'),
  footnote: name.optional().describe('Optional 12px secondary note shown at the bottom of this subsection.'),
  fieldDirection: fieldDirection
    .optional()
    .describe(
      'Optional layout direction for structured fields in this subsection; inherits sectionFieldDirections.body.',
    ),
  items: array(functionBodyItem).min(1).describe('Non-empty ordered items of text, structured fields, or drawings.'),
});
const functionBody = union([
  string(),
  array(functionBodyItem),
  strictObject({ sections: array(functionBodySection).min(1) }),
]);
const refineBodySections = (
  value: {
    body?: ZodInput<typeof functionBody>;
    sectionIds?: { body?: string };
    sectionTitles?: { body?: string };
    sectionFootnotes?: { body?: string };
  },
  ctx: Parameters<Parameters<typeof base.superRefine>[0]>[1],
) => {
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
export const FunctionBlockSchema = base
  .extend({
    type: literal('functionBlock'),
    params,
    returns: union([textRow, strictObject({ fields: array(attribute.omit({ value: true })) })])
      .optional()
      .describe('Return text, or an ordered list of named object fields with optional types and IDs.'),
    body: functionBody
      .optional()
      .describe('Function body text, mixed items of text/key-value fields/drawings, or grouped body sections.'),
    ...sections('templates', 'params', 'body', 'returns'),
  })
  .superRefine(refineBodySections)
  .describe(
    'Callable with parameters, return description, generic parameters, and a non-executable body of text, structured fields, drawings, or sections.',
  );
export const LogicBlockSchema = base
  .omit({ templates: true })
  .extend({
    type: literal('logicBlock'),
    body: functionBody
      .optional()
      .describe('Logic body text, mixed items of text/key-value fields/drawings, or grouped body sections.'),
    ...sections('body'),
  })
  .superRefine(refineBodySections)
  .describe(
    'Standalone logic, rules, or state transitions composed of text, structured fields, drawings, or grouped sections.',
  );
export const PackageBlockSchema = entityBase
  .extend({
    type: literal('packageBlock'),
    dependencies: moduleEntries.describe('Upstream packages this package depends on.'),
    entries: moduleEntries.describe('Subpath entry points or concrete entry modules exposed by the package.'),
    modules: moduleEntries.describe(
      'Exportable sub-modules inside the package whose exports can be expanded in dedicated ModuleBlocks.',
    ),
    exports: moduleEntries.describe('Package-level public exports.'),
    ...sections('dependencies', 'entries', 'modules', 'exports'),
  })
  .describe('Distribution package with optional dependencies, subpath entries, sub-modules, and package exports.');
export const ModuleBlockSchema = entityBase
  .extend({
    type: literal('moduleBlock'),
    imports: moduleEntries.describe('External packages or sibling modules imported by this module.'),
    modules: moduleEntries.describe('Nested child modules or folders.'),
    exports: moduleEntries.describe('Public members exported by this module (functions, types, classes, values).'),
    internals: moduleEntries.describe('Internal or private members and helpers inside this module.'),
    ...sections('imports', 'modules', 'exports', 'internals'),
  })
  .describe('Exportable module, folder, or sub-entry with optional imports, child modules, exports, and internals.');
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
/** 函数逻辑区中的结构化键值字段，省略 label 时退化为纯值行并保留可选连线 id */
export type FunctionBodyField = ZodInput<typeof functionBodyField>;
/**
 * 函数逻辑区单个行项：纯文本、结构化字段或嵌入式绘图
 * @template TChild 嵌入式绘图节点类型，默认使用 Core `IRChild`
 */
export type FunctionBodyItem<TChild = IRChild> = string | FunctionBodyField | TChild;
/**
 * 函数逻辑区中的独立子分区，对应展开后的一个 `BlockSection`
 * @template TChild 子分区内嵌入式绘图节点类型，默认使用 Core `IRChild`
 */
export type FunctionBodySection<TChild = IRChild> = Omit<ZodInput<typeof functionBodySection>, 'items'> & {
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
type Source = ZodInput<typeof CodeEntitySchema>;
// Keep sparse Block surface options, but type validated body drawings as Core children.
export type IRCodeEntity =
  | Exclude<Source, { type: 'functionBlock' | 'logicBlock' | 'typeBlock' }>
  | (ZodInput<typeof typeShell> & TypeContents)
  | (Omit<ZodInput<typeof FunctionBlockSchema>, 'body'> & { body?: FunctionBody })
  | (Omit<ZodInput<typeof LogicBlockSchema>, 'body'> & { body?: FunctionBody });
export type CodeEntityKind = IRCodeEntity['type'];
type WithoutIdentity<T> = T extends unknown ? Omit<T, 'namespace' | 'type'> : never;
export type CodeEntityOptions<K extends CodeEntityKind> = WithoutIdentity<Extract<IRCodeEntity, { type: K }>>;
