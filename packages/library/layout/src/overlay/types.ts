import type { IRChild } from '@retikz/core';
import type { infer as ZodInfer, input as ZodInput } from 'zod';

import type {
  OverlayLayoutArtifactSchema,
  OverlayLayoutItemSchema,
  OverlayLayoutSchema,
  OverlayPlacementSchema,
} from './schema';

type DistributiveItemIR<TInput> = TInput extends unknown ? Omit<TInput, 'child'> & { child: IRChild } : never;

/** Overlay placement 的 canonical JSON IR */
export type IROverlayPlacement = ZodInput<typeof OverlayPlacementSchema>;

/** Overlay placement 的作者输入 */
export type InputOverlayPlacement = ZodInput<typeof OverlayPlacementSchema>;

/** OverlayLayout item 的 canonical JSON IR */
export type IROverlayLayoutItem = DistributiveItemIR<ZodInput<typeof OverlayLayoutItemSchema>>;

/** OverlayLayout item 的作者输入 */
export type InputOverlayLayoutItemConfig = IROverlayLayoutItem;

/** OverlayLayout 的 canonical JSON IR */
export type IROverlayLayout = Omit<ZodInput<typeof OverlayLayoutSchema>, 'children'> & {
  /** 作者声明的直属子项，省略时按空列表处理
   * @default []
   */
  children?: Array<IROverlayLayoutItem>;
};

/** OverlayLayout factory 接受的作者输入 */
export type InputOverlayLayoutConfig = Omit<IROverlayLayout, 'namespace' | 'type'>;

/** OverlayLayout 的 JSON-safe compile artifact payload */
export type OverlayLayoutArtifact = ZodInfer<typeof OverlayLayoutArtifactSchema>;
