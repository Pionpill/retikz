import { ChildSchema } from '@retikz/core';
import type { RequireExactlyOne } from '@retikz/foundation';
import { BlockSchema } from '@retikz/standard/block';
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
import type { input as ZodInput, infer as ZodInfer } from 'zod';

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
const base = BlockSchema.omit({ children: true, type: true, namespace: true }).extend({
  namespace: literal('graph'),
  name,
  description: string().optional(),
  templates: array(textRow).optional().describe('Generic parameters or bindings in display order.'),
});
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
export const FunctionBlockSchema = base
  .extend({
    type: literal('functionBlock'),
    params,
    returns: union([textRow, strictObject({ fields: array(attribute.omit({ value: true })) })])
      .optional()
      .describe('Return text, or an ordered list of named object fields with optional types and IDs.'),
    body: union([string(), array(union([string(), ChildSchema]))]).optional(),
    ...sections('templates', 'params', 'body', 'returns'),
  })
  .describe(
    'Callable with parameters, return description, generic parameters, and a non-executable body of text or drawings.',
  );
export const CodeEntitySchema = union([
  ObjectBlockSchema,
  TypeBlockSchema,
  ClassBlockSchema,
  InstanceBlockSchema,
  FunctionBlockSchema,
]);
type Source = ZodInput<typeof CodeEntitySchema>;
// Keep sparse Block surface options, but type validated body drawings as Core children.
export type IRCodeEntity =
  | Exclude<Source, { type: 'functionBlock' | 'typeBlock' }>
  | (ZodInput<typeof typeShell> & TypeContents)
  | (Omit<ZodInput<typeof FunctionBlockSchema>, 'body'> & Pick<ZodInfer<typeof FunctionBlockSchema>, 'body'>);
export type CodeEntityKind = IRCodeEntity['type'];
type WithoutIdentity<T> = T extends unknown ? Omit<T, 'namespace' | 'type'> : never;
export type CodeEntityOptions<K extends CodeEntityKind> = WithoutIdentity<Extract<IRCodeEntity, { type: K }>>;
