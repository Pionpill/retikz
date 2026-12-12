import { ArrowStyleSchema } from '@retikz/core';
import { boolean, strictObject, union } from 'zod';

import { OpenBorderSchema } from './open-border';

/**
 * 校验线性集合单个进出操作指示箭头的显示开关与外观配置
 * @description 路径几何由集合根据布局自动生成。传入 `true` 以默认样式显示箭头，传入 `false` 隐藏箭头；
 * 传入对象时可自定义路径 `style` 与末端箭头样式 `arrowDetail`
 * @default false
 */
export const OperationArrowSchema = union([
  boolean(),
  OpenBorderSchema.pick({ style: true }).extend({
    arrowDetail: ArrowStyleSchema.optional().describe(
      'Appearance of the terminal arrow tip; custom registered shapes are supported.',
    ),
  }),
])
  .default(false)
  .describe('Operation arrow; true uses the default appearance and false hides it.');

/**
 * 校验线性集合首尾成对操作指示箭头的配置
 * @description 传入布尔值时统一控制入向（`input`）与出向（`output`）两侧箭头的显隐；
 * 传入对象时分别独立配置两侧，未指定的侧默认隐藏
 * @default false
 */
export const CollectionArrowSchema = union([
  boolean(),
  strictObject({
    input: OperationArrowSchema.describe('Incoming operation arrow; omitted means hidden.'),
    output: OperationArrowSchema.describe('Outgoing operation arrow; omitted means hidden.'),
  }),
])
  .default(false)
  .describe('Operation arrows; boolean controls both sides, object configures each side independently.');
