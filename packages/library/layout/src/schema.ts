import { discriminatedUnion, union } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { FlexLayoutArtifactSchema, FlexLayoutItemSchema } from './flex';
import type { IRFlexLayoutItem } from './flex';
import { GridLayoutArtifactSchema, GridLayoutItemSchema } from './grid';
import type { IRGridLayoutItem } from './grid';
import { OverlayLayoutArtifactSchema, OverlayLayoutItemSchema } from './overlay';
import type { IROverlayLayoutItem } from './overlay';

/** 按 `kind` 判别校验 Flex、Grid 或 Overlay 布局容器的编译观测产物 */
export const LayoutArtifactSchema = discriminatedUnion('kind', [
  FlexLayoutArtifactSchema,
  GridLayoutArtifactSchema,
  OverlayLayoutArtifactSchema,
]).describe('Closed union of Layout compile artifact payloads.');

/** 校验 Flex、Grid 或 Overlay 布局容器接受的子项联合配置 */
export const LayoutItemSchema = union([FlexLayoutItemSchema, GridLayoutItemSchema, OverlayLayoutItemSchema]).describe(
  'Closed union of items accepted by Layout containers.',
);

/** Flex、Grid 与 Overlay 三类布局编译产物的判别联合类型 */
export type LayoutArtifact = ZodInfer<typeof LayoutArtifactSchema>;

/** Flex、Grid 与 Overlay 三类布局子项持久化 IR 的联合类型 */
export type IRLayoutItem = IRFlexLayoutItem | IRGridLayoutItem | IROverlayLayoutItem;
