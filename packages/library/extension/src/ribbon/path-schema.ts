import { PathSchema } from '@retikz/core';
import type { input as ZodInput } from 'zod';
import { literal, never, union } from 'zod';

import { BoundaryRibbonPathOptionsSchema, CenterlineRibbonPathOptionsSchema } from './schema';

/**
 * 完整流带路径（`kind: 'ribbon'`）的 IR 校验 schema
 * @description 按构造模式联动约束 `children` 与顶层 `label`：`centerline` 模式要求提供 `children` 作为中心线，
 * `boundary` 模式禁止传入 `children`；两种模式均不在路径顶层接受 `label`（中心线标签需写在 `kindOptions.label` 中）
 */
export const RibbonPathSchema = union([
  PathSchema.extend({
    kind: literal('ribbon'),
    label: never().optional(),
    kindOptions: CenterlineRibbonPathOptionsSchema,
    children: PathSchema.shape.children.unwrap(),
  }),
  PathSchema.extend({
    kind: literal('ribbon'),
    label: never().optional(),
    kindOptions: BoundaryRibbonPathOptionsSchema,
    children: never().optional(),
  }),
]).describe('Complete ribbon subject: centerline requires children; boundary forbids children.');

/** 完整流带路径的作者输入 IR 类型，对应 `RibbonPathSchema` 的输入形态 */
export type IRRibbonPath = ZodInput<typeof RibbonPathSchema>;
