import type { ValueOf } from '@retikz/foundation';
import { NonNegativeNumberSchema } from '@retikz/foundation';
import { strictObject, enum as zodEnum, number } from 'zod';
import type { infer as ZodInfer } from 'zod';

import { CssColorSchema, OpacitySchema } from './color';

/**
 * 阴影预设档位关键字（Tailwind 风格刻度）
 * @description 预设字符串（如 `'md'`）等价于 `{ preset: 'md' }`；`'none'` 表示显式关闭阴影
 */
export const ShadowPreset = {
  None: 'none',
  Sm: 'sm',
  Md: 'md',
  Lg: 'lg',
  Xl: 'xl',
  Xxl: '2xl',
} as const;

/** 阴影预设档位值联合 */
export type ShadowPreset = ValueOf<typeof ShadowPreset>;

/**
 * W3C 分离式混合模式集合（16 种）
 * @description 为 SVG `mix-blend-mode` 与 Canvas `globalCompositeOperation` 的共有交集；`'normal'` 等价于省略，用于显式覆盖外层设置
 */
export const BlendMode = {
  Normal: 'normal',
  Multiply: 'multiply',
  Screen: 'screen',
  Overlay: 'overlay',
  Darken: 'darken',
  Lighten: 'lighten',
  ColorDodge: 'color-dodge',
  ColorBurn: 'color-burn',
  HardLight: 'hard-light',
  SoftLight: 'soft-light',
  Difference: 'difference',
  Exclusion: 'exclusion',
  Hue: 'hue',
  Saturation: 'saturation',
  Color: 'color',
  Luminosity: 'luminosity',
} as const;

/** 混合模式值联合 */
export type BlendMode = ValueOf<typeof BlendMode>;

/** 校验预设阴影或显式偏移；单独指定的样式字段覆盖预设值 */
export const DropShadowSchema = strictObject({
  preset: zodEnum(ShadowPreset).optional().describe('Seeds offsets, blur and color.'),
  offsetX: number().optional().describe('Horizontal offset in user units.'),
  offsetY: number().optional().describe('Vertical offset in user units; positive is down.'),
  blur: NonNegativeNumberSchema.optional().describe('Blur radius in user units; zero gives a hard edge.'),
  color: CssColorSchema.optional().describe(
    'Shadow color, any CSS color (overrides preset); when neither preset nor color given = translucent black rgba(0,0,0,0.5).',
  ),
  opacity: OpacitySchema.optional().describe('Shadow opacity multiplier applied to the resolved shadow color.'),
})
  .refine(s => s.preset !== undefined || (s.offsetX !== undefined && s.offsetY !== undefined), {
    message: 'Provide a `preset`, or explicit `offsetX` + `offsetY`.',
  })
  .describe('Explicit fields override the shadow preset.');

/** IR shadow 对象分支（可带 preset 与显式字段覆盖） */
export type IRDropShadow = ZodInfer<typeof DropShadowSchema>;

/** 解析后的投影对象（preset 已展开，offset / color 已补齐，不再携带 preset） */
export type CanonicalDropShadow = Omit<IRDropShadow, 'preset'> &
  Required<Pick<IRDropShadow, 'offsetX' | 'offsetY' | 'color'>>;

/**
 * 阴影预设档位到标准投影对象的映射表
 * @description 编译阶段通过本表将预设展开为具体投影参数；`'none'` 映射为 `null`（不生成阴影）
 */
export const SHADOW_PRESETS: Record<ShadowPreset, CanonicalDropShadow | null> = {
  none: null,
  sm: { offsetX: 0, offsetY: 1, blur: 2, color: 'rgba(0,0,0,0.10)' },
  md: { offsetX: 0, offsetY: 3, blur: 6, color: 'rgba(0,0,0,0.12)' },
  lg: { offsetX: 0, offsetY: 8, blur: 15, color: 'rgba(0,0,0,0.12)' },
  xl: { offsetX: 0, offsetY: 12, blur: 25, color: 'rgba(0,0,0,0.12)' },
  '2xl': { offsetX: 0, offsetY: 20, blur: 40, color: 'rgba(0,0,0,0.18)' },
};
