import type { CanonicalDropShadow } from '../../contract';
import type { IRDropShadow, ShadowPreset, StrokeDashPattern } from '../../schemas';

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

/** 虚线预设 */
const DASHED_PATTERN: StrokeDashPattern = [4, 2];

/** 点线预设 */
const DOTTED_PATTERN: StrokeDashPattern = [1, 2];

/** 投影缺省颜色 */
const DEFAULT_SHADOW_COLOR = 'rgba(0,0,0,0.5)';

/** 合并阴影预设与显式配置；未提供阴影或合并后缺少任一偏移量时返回 undefined */
export const resolveDropShadow = (shadow: ShadowPreset | IRDropShadow | undefined): CanonicalDropShadow | undefined => {
  if (shadow === undefined) return undefined;

  if (typeof shadow === 'string') {
    return SHADOW_PRESETS[shadow] ?? undefined;
  }

  const { preset, ...explicit } = shadow;
  const base = preset ? SHADOW_PRESETS[preset] : undefined;
  const merged: Omit<IRDropShadow, 'preset'> = { ...(base ?? {}), ...explicit };

  if (merged.offsetX === undefined || merged.offsetY === undefined) return undefined;

  return {
    ...merged,
    offsetX: merged.offsetX,
    offsetY: merged.offsetY,
    color: merged.color ?? DEFAULT_SHADOW_COLOR,
  };
};

/** 将描边虚线简写按显式数组、虚线、点线的优先级解析 */
export const resolveDashPattern = (
  dashPattern: StrokeDashPattern | undefined,
  dashed: boolean | undefined,
  dotted: boolean | undefined,
): StrokeDashPattern | undefined => {
  if (dashPattern !== undefined) return dashPattern;
  if (dashed) return DASHED_PATTERN;
  if (dotted) return DOTTED_PATTERN;

  return undefined;
};
