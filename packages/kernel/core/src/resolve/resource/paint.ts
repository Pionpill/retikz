import type { PropertyPath } from '@retikz/foundation';

import type { PatternDefinition } from '../../contract';
import { RetikzCoreError, RetikzCoreErrorCode } from '../../error';
import type { ProviderRegistry } from '../../providers';
import { requireProviderDefinition } from '../../providers';
import type { IRPaint, IRPatternPaint } from '../../schemas';
import { ThemeMode } from '../../shared';
import { resolveContextualColor } from '../style';
import { resolvePatternStyle } from './pattern';
import type { PaintResolution, PatternResolution } from './types';

const DEFAULT_PATTERN_SIZE = 8;

const DEFAULT_MOTIF_COLOR = 'currentColor';

/** 解析图案填充所需的定义注册表与尺寸舍入规则 */
type PaintResolveContext = Readonly<{
  /** 当前可用的图案定义注册表 */
  patternRegistry: ProviderRegistry<PatternDefinition>;
  /** 圆整尺寸，保持资源与 Scene 几何一致 */
  round: (value: number) => number;
  /** 调用方传入的 IR 路径；当前图案解析未使用此字段 */
  irPath?: PropertyPath;
  mode?: ThemeMode;
}>;

/** 查找图案定义，确定尺寸并解析图案线型 */
const resolvePattern = (
  spec: Extract<IRPaint, { kind: 'pattern' }>,
  context: PaintResolveContext,
  active: Set<IRPatternPaint>,
): PatternResolution => {
  const definition = requireProviderDefinition(context.patternRegistry, spec.shape);
  const rawSize = spec.size ?? definition.defaultSize ?? DEFAULT_PATTERN_SIZE;

  const bindPaint = (paint: IRPatternPaint['fill'], color: string) =>
    resolvePaint(
      typeof paint === 'number'
        ? resolveContextualColor(paint, {
            masterColor: color,
            mode: context.mode ?? ThemeMode.Light,
            fieldPath: context.irPath ?? [],
          })
        : paint,
      context,
      active,
    );
  return {
    definition,
    mode: context.mode ?? ThemeMode.Light,
    size: context.round(rawSize),
    fill: bindPaint(spec.fill, spec.color ?? DEFAULT_MOTIF_COLOR),
    style: resolvePatternStyle(spec, DEFAULT_MOTIF_COLOR, bindPaint),
  };
};

/** 颜色字符串和 undefined 原样返回；绘制配置包装为资源输入，图案另行绑定定义与线型 */
export const resolvePaint = (
  paint: string | IRPaint | undefined,
  context: PaintResolveContext,
  ancestors?: Set<IRPatternPaint>,
): string | PaintResolution | undefined => {
  if (paint === undefined || typeof paint === 'string') return paint;

  if (paint.kind !== 'pattern') return { kind: 'paint', spec: paint };
  const active = ancestors ?? new Set<IRPatternPaint>();
  if (active.has(paint)) throw new RetikzCoreError(RetikzCoreErrorCode.Resolve, 'Cyclic pattern paint dependency');
  active.add(paint);
  try {
    return { kind: 'paint', spec: paint, pattern: resolvePattern(paint, context, active) };
  } finally {
    active.delete(paint);
  }
};
