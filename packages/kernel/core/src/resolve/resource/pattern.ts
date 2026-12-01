import type { IRPatternLineStyle, IRPatternPaint } from '../../schemas';
import { resolveGraphicOpacity, resolveDropShadow, resolveDashPattern } from '../style';
import type { PatternStyleResolution, InputPaintResolution } from './types';

type PatternLineResolution = PatternStyleResolution['base'];

type BindStroke = (paint: IRPatternLineStyle['stroke'], color: string) => InputPaintResolution | undefined;

const hasOwn = (value: object, key: PropertyKey): boolean => Object.prototype.hasOwnProperty.call(value, key);

/** 提取图案顶层的线型覆盖，保留字段省略语义 */
const lineStyleInputOf = (spec: IRPatternPaint): IRPatternLineStyle => ({
  stroke: spec.stroke,
  opacity: resolveGraphicOpacity(spec.opacity).opacity,
  shadow: spec.shadow,
  blendMode: spec.blendMode,
  ...(spec.color === undefined ? {} : { color: spec.color }),
  ...(spec.strokeWidth === undefined ? {} : { strokeWidth: spec.strokeWidth }),
  ...(spec.dashed === undefined ? {} : { dashed: spec.dashed }),
  ...(spec.dotted === undefined ? {} : { dotted: spec.dotted }),
  ...(spec.dashPattern === undefined ? {} : { dashPattern: spec.dashPattern }),
  ...(spec.dashOffset === undefined ? {} : { dashOffset: spec.dashOffset }),
  ...(spec.lineCap === undefined ? {} : { lineCap: spec.lineCap }),
  ...(spec.lineJoin === undefined ? {} : { lineJoin: spec.lineJoin }),
});

/** 在基础线型上应用局部覆盖；显式提供虚线相关字段时重新解析虚线，解析为空则清除继承值 */
const resolvePatternLineStyle = (
  base: PatternLineResolution,
  override: IRPatternLineStyle,
  bindStroke: BindStroke,
): PatternLineResolution => {
  const resolved: PatternLineResolution = {
    ...base,
  };
  if (override.stroke !== undefined) resolved.stroke = bindStroke(override.stroke, override.color ?? base.color);
  if (override.opacity !== undefined) resolved.opacity = override.opacity;
  if (override.shadow !== undefined) resolved.shadow = resolveDropShadow(override.shadow);
  if (override.blendMode !== undefined) resolved.blendMode = override.blendMode;
  if (override.color !== undefined) resolved.color = override.color;
  if (override.strokeWidth !== undefined) resolved.strokeWidth = override.strokeWidth;
  if (override.dashOffset !== undefined) resolved.dashOffset = override.dashOffset;
  if (override.lineCap !== undefined) resolved.lineCap = override.lineCap;
  if (override.lineJoin !== undefined) resolved.lineJoin = override.lineJoin;
  if (hasOwn(override, 'dashPattern') || hasOwn(override, 'dashed') || hasOwn(override, 'dotted')) {
    const dashPattern = resolveDashPattern(override.dashPattern, override.dashed, override.dotted);
    if (dashPattern === undefined) delete resolved.dashPattern;
    else resolved.dashPattern = [...dashPattern];
  }

  return resolved;
};

/** 解析图案基础线型，并据此补齐水平、垂直及周期内每项的线型 */
export const resolvePatternStyle = (
  spec: IRPatternPaint,
  defaultColor: string,
  bindStroke: BindStroke,
): PatternStyleResolution => {
  const baseInput = lineStyleInputOf(spec);
  const base = resolvePatternLineStyle(
    { color: defaultColor, strokeOpacity: resolveGraphicOpacity(spec.opacity).strokeOpacity },
    baseInput,
    bindStroke,
  );
  const resolved: {
    base: PatternLineResolution;
    horizontalStyle?: PatternLineResolution;
    verticalStyle?: PatternLineResolution;
    lineStyleCycle?: NonNullable<PatternStyleResolution['lineStyleCycle']>;
  } = { base };

  if (spec.horizontalStyle !== undefined) {
    resolved.horizontalStyle = resolvePatternLineStyle(base, spec.horizontalStyle, bindStroke);
  }

  if (spec.verticalStyle !== undefined) {
    resolved.verticalStyle = resolvePatternLineStyle(base, spec.verticalStyle, bindStroke);
  }

  if (spec.lineStyleCycle !== undefined) {
    const cycle = spec.lineStyleCycle;
    const overridesByIndex = new Map(cycle.overrides.map(override => [override.index, override.style]));
    resolved.lineStyleCycle = {
      period: cycle.period,
      styles: Array.from({ length: cycle.period }, (_, index) => {
        const override = overridesByIndex.get(index);
        return override === undefined
          ? resolvePatternLineStyle(base, {}, bindStroke)
          : resolvePatternLineStyle(base, override, bindStroke);
      }),
    };
  }

  return resolved;
};
