import { ChildSchema } from '@retikz/core';
import type { infer as ZodInfer, input as ZodInput } from 'zod';
import { array, boolean, discriminatedUnion, literal, strictObject, string } from 'zod';

import { BlockSchema } from '../schema';

const blockFields = strictObject(BlockSchema.shape).omit({ namespace: true, type: true, children: true }).shape;

/** 校验代码块实体共用的块外框与基础元信息字段（名称、说明、头部图标与尾部装饰），不包含组件类型标识与直接子项 */
export const CodeBlockPropsSchema = strictObject({
  ...blockFields,
  name: string().min(1).describe('Code entity name.'),
  description: string().optional().describe('Optional entity description.'),
  icon: ChildSchema.nullable().optional().describe('Header icon; omitted uses the entity marker, null hides it.'),
  trail: ChildSchema.nullable().optional().describe('Header trail; omitted uses the entity marker, null hides it.'),
}).describe('Code entity Block surface without discriminator or authored children.');

/** 校验可调用成员单个参数的描述性声明，包含名称、可选标记、类型文本与说明 */
export const CodeParameterSchema = strictObject({
  name: string().min(1).describe('Parameter name.'),
  typeText: string().optional().describe('Descriptive type expression.'),
  optional: boolean().optional().describe('Optional parameter; omitted means false.'),
  description: string().optional().describe('Parameter description.'),
}).describe('Descriptive parameter contract, without executable default values.');

/** 校验可调用成员的描述性签名，包含有序参数列表、返回类型文本与补充说明 */
export const CodeSignatureSchema = strictObject({
  parameters: array(CodeParameterSchema)
    .optional()
    .describe('Ordered parameters; omitted means unspecified, empty means no parameters.'),
  returnType: string().optional().describe('Return type expression; omitted means unspecified.'),
  description: string().optional().describe('Signature description.'),
}).describe('Descriptive callable signature.');

/** 校验属性成员的声明信息，包含可选连线标识、名称、类型文本、可选与只读标记及说明 */
export const CodePropertySchema = strictObject({
  id: BlockSchema.shape.id,
  name: string().min(1).describe('Property name.'),
  typeText: string().optional().describe('Descriptive type expression.'),
  optional: boolean().optional().describe('Optional property; omitted means false.'),
  readonly: boolean().optional().describe('Read-only marker; omitted means false.'),
  description: string().optional().describe('Property description.'),
}).describe('Property declaration without an actual or initial value.');

const CodeLogicTextSchema = strictObject({
  kind: literal('text').describe('Text logic discriminator.'),
  text: string().min(1).describe('Nonempty logic description.'),
});

const CodeLogicStepsSchema = strictObject({
  kind: literal('steps').describe('Ordered steps discriminator.'),
  steps: array(string().min(1)).min(1).describe('Nonempty ordered descriptive steps; positions are not identities.'),
});

/** 校验用于展示行为说明的描述性逻辑区域，支持纯文本段落或有序步骤列表 */
export const CodeLogicSchema = strictObject({
  id: BlockSchema.shape.id,
  title: string().optional().describe('Optional logic title.'),
  body: discriminatedUnion('kind', [CodeLogicTextSchema, CodeLogicStepsSchema]).describe(
    'Descriptive logic content, never executed.',
  ),
}).describe('A named or anonymous descriptive logic region.');

/** 校验方法成员的声明信息，包含可选连线标识、方法名、调用签名与可选行为逻辑描述 */
export const CodeMethodSchema = strictObject({
  id: BlockSchema.shape.id,
  name: string().min(1).describe('Callable member name; overload names may repeat.'),
  signature: CodeSignatureSchema.describe('Required callable signature.'),
  logic: CodeLogicSchema.optional().describe('Optional behavior description.'),
}).describe('Callable member contract.');

/** 代码块实体共用的外框与基础元信息输入类型，`position` 兼容未归一化前的输入形态 */
export type IRCodeBlockProps = Omit<ZodInfer<typeof CodeBlockPropsSchema>, 'position'> &
  Pick<ZodInput<typeof CodeBlockPropsSchema>, 'position'>;

/** 描述性参数声明 IR 类型 */
export type IRCodeParameter = ZodInfer<typeof CodeParameterSchema>;

/** 可调用成员签名 IR 类型 */
export type IRCodeSignature = ZodInfer<typeof CodeSignatureSchema>;

/** 属性成员声明 IR 类型 */
export type IRCodeProperty = ZodInfer<typeof CodePropertySchema>;

/** 描述性逻辑区域 IR 类型 */
export type IRCodeLogic = ZodInfer<typeof CodeLogicSchema>;

/** 方法成员声明 IR 类型 */
export type IRCodeMethod = ZodInfer<typeof CodeMethodSchema>;

/** 自定义代码块实体的公共输入基类型，汇总块外框与通用元信息，并由具体实体补充固定的 `namespace` 与 `type` */
export type IRCodeBlock = IRCodeBlockProps & {
  /** 自定义代码块注册时使用的命名空间 */
  namespace: string;
  /** 命名空间内区分具体代码块的实体类型标识 */
  type: string;
};
