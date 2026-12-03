import type { ClipDefinition } from '../contract';
import { defineClip } from '../contract';
import { RectClipSchema } from '../schemas';
import { createProviderRegistry } from './registry';

/** Core 内置的完整矩形 Clip Definition */
const rectClip = defineClip({
  kind: 'rect',
  schema: RectClipSchema,
  lower: shape => ({
    commands: [
      { kind: 'move', to: [shape.params.x, shape.params.y] },
      { kind: 'line', to: [shape.params.x + shape.params.width, shape.params.y] },
      { kind: 'line', to: [shape.params.x + shape.params.width, shape.params.y + shape.params.height] },
      { kind: 'line', to: [shape.params.x, shape.params.y + shape.params.height] },
      { kind: 'close' },
    ],
    fillRule: 'nonzero',
  }),
});

/** 内置 clip provider 注册项，按 `kind` 索引 */
export const BUILTIN_CLIPS: ReadonlyMap<string, ClipDefinition> = new Map([[rectClip.kind, rectClip]]);

/**
 * 构建裁剪（clip）定义注册表（内置裁剪先注册，自定义裁剪后注册）
 * @param clips 可选的自定义裁剪定义列表
 * @returns 按 `kind` 索引的只读裁剪注册表
 * @throws 存在重复 `kind` 时抛出 `RetikzCoreError`
 */
export const resolveClipRegistry = (clips?: ReadonlyArray<ClipDefinition>): ReadonlyMap<string, ClipDefinition> =>
  createProviderRegistry({
    capability: 'clip',
    builtins: BUILTIN_CLIPS,
    custom: clips,
    keyOf: definition => definition.kind,
  });
