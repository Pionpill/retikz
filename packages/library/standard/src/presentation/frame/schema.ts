import {
  BoxSpacingValueSchema,
  CompositeBaseSchema,
  NodeSchema,
  RectangleStepSchema,
  ScopePropsSchema,
} from '@retikz/core';
import type { IRNode, IRScopeProps } from '@retikz/core';
import { NonBlankStringSchema, NonNegativeNumberSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { array, enum as zodEnum, literal, strictObject } from 'zod';
import type { infer as ZodInfer, RefinementCtx, input as ZodInput } from 'zod';

import { STANDARD_NAMESPACE } from '../../_shared';
import { StandardPathBorderStyleSchema } from '../_shared/path-style';

/** 画框标题区中主标题与辅助说明的排列方向 */
export const FrameHeaderDirection = {
  /** 主标题在左、辅助说明在右，沿底边对齐横向排列 */
  Horizontal: 'horizontal',
  /** 主标题在上、辅助说明在下，沿左边对齐纵向堆叠 */
  Vertical: 'vertical',
} as const;

/** 画框标题区排列方向的联合类型 */
export type FrameHeaderDirection = ValueOf<typeof FrameHeaderDirection>;

const frameHeaderShape = {
  ...strictObject(NodeSchema.shape).omit({ type: true, position: true, text: true, aliasIds: true }).shape,
  text: NodeSchema.shape.text.unwrap().describe('Required Core Node text rendered as Frame header content.'),
};

/**
 * 校验由画框自动排布的主标题配置
 * @description 复用核心 `Node` 的必填 `text` 与外观、布局属性；位置由画框编译时根据正文边界计算，不开放 `position` 与 `aliasIds`
 */
export const FrameTitleSchema = strictObject(frameHeaderShape).describe(
  'Node-like primary title authored without an explicit position.',
);

/**
 * 校验由画框自动排布的辅助说明配置
 * @description 复用核心 `Node` 的必填 `text` 与外观、布局属性；位置由画框编译时根据正文与主标题边界计算，不开放 `position` 与 `aliasIds`
 */
export const FrameDescriptionSchema = strictObject(frameHeaderShape).describe(
  'Node-like supporting description authored without an explicit position.',
);

/**
 * 校验画框外边框的描边、填充样式与圆角半径
 * @description 省略 `style` 时默认采用 1 单位宽度的 `currentColor` 描边
 */
export const FrameBorderSchema = strictObject({
  style: StandardPathBorderStyleSchema.default({ stroke: 'currentColor', strokeWidth: 1 }),
  cornerRadius: RectangleStepSchema.shape.cornerRadius,
});

const FrameBaseSchema = CompositeBaseSchema.extend({
  namespace: literal(STANDARD_NAMESPACE).describe('Composite namespace for Standard drawing capabilities.'),
  type: literal('frame').describe('Composite type for a bordered semantic group of Core nodes.'),
  ...ScopePropsSchema.shape,
  id: NonBlankStringSchema.optional().describe('Optional stable identity for the compiled outer Scope.'),
  localNamespace: ScopePropsSchema.shape.localNamespace
    .default(false)
    .describe('Whether child identities are local to this frame; the frame identity remains in the parent namespace.'),
  boundingShape: ScopePropsSchema.shape.boundingShape
    .default('rectangle')
    .describe('Synthetic reference boundary of the outer frame scope.'),
  border: FrameBorderSchema.default(() => FrameBorderSchema.parse({})).describe(
    'Border Path style and corner radius, separate from the root Scope cascade.',
  ),
  padding: BoxSpacingValueSchema.default(8).describe('Border padding around the final body and header bounds.'),
  gap: NonNegativeNumberSchema.default(4).describe(
    'Gap between adjacent header parts and between the header and body.',
  ),
  headerDirection: zodEnum(FrameHeaderDirection)
    .default(FrameHeaderDirection.Horizontal)
    .describe('Horizontal or vertical arrangement of the optional title and description.'),
  title: FrameTitleSchema.optional().describe('Optional Node-like primary title arranged above the Frame body.'),
  description: FrameDescriptionSchema.optional().describe(
    'Optional Node-like supporting description arranged above the Frame body.',
  ),
  children: array(NodeSchema).min(1).describe('Non-empty direct Core Node body contributing to Frame bounds.'),
});

type InputFrameRefinement = ZodInfer<typeof FrameBaseSchema>;

/** 检查正文子节点、主标题与辅助说明的标识是否与画框自身的 `id` 冲突 */
const refineReservedIds = (frame: InputFrameRefinement, ctx: RefinementCtx): void => {
  if (frame.id === undefined) return;

  const reservedIds = new Set([frame.id]);
  frame.children.forEach((child, index) => {
    if (child.id !== undefined && reservedIds.has(child.id)) {
      ctx.addIssue({
        code: 'custom',
        path: ['children', index, 'id'],
        message: `Frame child id '${child.id}' is reserved by Frame '${frame.id}'.`,
      });
    }
  });
  const headers = [
    ['title', frame.title],
    ['description', frame.description],
  ] as const;
  headers.forEach(([key, header]) => {
    if (header?.id !== undefined && reservedIds.has(header.id)) {
      ctx.addIssue({
        code: 'custom',
        path: [key, 'id'],
        message: `Frame ${key} id '${header.id}' is reserved by Frame '${frame.id}'.`,
      });
    }
  });
};

/**
 * 校验带边框与可选标题区的内容画框复合图元
 * @description 支持配置外框样式、内边距、标题间距、标题排列方向及至少一个正文 `Node`，并确保子节点及标题标识不与画框自身 `id` 重名
 */
export const FrameSchema = FrameBaseSchema.superRefine(refineReservedIds);

/** 画框主标题的持久化节点输入类型 */
export type IRFrameTitle = ZodInfer<typeof FrameTitleSchema>;

/** 画框辅助说明的持久化节点输入类型 */
export type IRFrameDescription = ZodInfer<typeof FrameDescriptionSchema>;

/** 带边框与可选标题区的内容画框持久化复合图元类型 */
export type IRFrame = Omit<ZodInput<typeof FrameSchema>, keyof IRScopeProps | 'children' | 'title' | 'description'> &
  IRScopeProps &
  Pick<ZodInfer<typeof FrameSchema>, 'title' | 'description'> & {
    /** 画框正文包含的核心节点列表，保留节点可选位置的输入语义 */
    children: Array<IRNode>;
  };
