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

/** Frame 标题区的排列方向 */
export const FrameHeaderDirection = {
  Horizontal: 'horizontal',
  Vertical: 'vertical',
} as const;

/** Frame 标题区排列方向取值 */
export type FrameHeaderDirection = ValueOf<typeof FrameHeaderDirection>;

const frameHeaderShape = {
  ...strictObject(NodeSchema.shape).omit({ type: true, position: true, text: true, aliasIds: true }).shape,
  text: NodeSchema.shape.text.unwrap().describe('Required Core Node text rendered as Frame header content.'),
};

/** 校验由 Frame 布局定位的主标题，不接受调用者指定标题位置 */
export const FrameTitleSchema = strictObject(frameHeaderShape).describe(
  'Node-like primary title authored without an explicit position.',
);

/** 校验由 Frame 布局定位的辅助说明，不接受调用者指定说明位置 */
export const FrameDescriptionSchema = strictObject(frameHeaderShape).describe(
  'Node-like supporting description authored without an explicit position.',
);

/** 校验 Frame 的边框样式与圆角，并提供默认描边 */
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

/** 校验带标题和说明的内容框，并检查内部保留标识与作者输入的冲突 */
export const FrameSchema = FrameBaseSchema.superRefine(refineReservedIds);

/** Frame 主标题的持久化 Node-like 输入 */
export type IRFrameTitle = ZodInfer<typeof FrameTitleSchema>;

/** Frame 辅助说明的持久化 Node-like 输入 */
export type IRFrameDescription = ZodInfer<typeof FrameDescriptionSchema>;

/** 持久化的 Standard Frame composite */
export type IRFrame = Omit<ZodInput<typeof FrameSchema>, keyof IRScopeProps | 'children' | 'title' | 'description'> &
  IRScopeProps &
  Pick<ZodInfer<typeof FrameSchema>, 'title' | 'description'> & {
    /** Frame 正文使用 Core Node Source，保留可省略的位置 */
    children: Array<IRNode>;
  };
