import { discriminatedUnion, union } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { FlexLayoutArtifactSchema, FlexLayoutItemSchema } from './flex';
import type { IRFlexLayoutItem } from './flex';
import { GridLayoutArtifactSchema, GridLayoutItemSchema } from './grid';
import type { IRGridLayoutItem } from './grid';
import { OverlayLayoutArtifactSchema, OverlayLayoutItemSchema } from './overlay';
import type { IROverlayLayoutItem } from './overlay';

/** 按 kind 校验 Flex、Grid 或 Overlay 的编译观测产物 */
export const LayoutArtifactSchema = discriminatedUnion('kind', [
  FlexLayoutArtifactSchema,
  GridLayoutArtifactSchema,
  OverlayLayoutArtifactSchema,
]).describe('Closed union of Layout compile artifact payloads.');

/** 按 kind 校验 Flex、Grid 或 Overlay 容器接受的子项 */
export const LayoutItemSchema = union([FlexLayoutItemSchema, GridLayoutItemSchema, OverlayLayoutItemSchema]).describe(
  'Closed union of items accepted by Layout containers.',
);

/** 三种 Layout compile artifact payload 的判别联合 */
export type LayoutArtifact = ZodInfer<typeof LayoutArtifactSchema>;

/** 三种 Layout item canonical IR 的判别联合 */
export type IRLayoutItem = IRFlexLayoutItem | IRGridLayoutItem | IROverlayLayoutItem;
