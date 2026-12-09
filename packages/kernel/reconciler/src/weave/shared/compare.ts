import type { CanonicalTextBlock, InputPaintResolution } from '@retikz/core';
import { compareProperties, jsonStructuralEquals } from '@retikz/foundation';

type PatternStyleResolution = Extract<InputPaintResolution, { pattern: unknown }>['pattern']['style'];
type PatternLineResolution = PatternStyleResolution['base'];

/** 比较图案单组线型解析结果；嵌套描边 paint 继续按 Definition 身份递归比较 */
const comparePatternLineResolution = (
  left: PatternLineResolution | undefined,
  right: PatternLineResolution | undefined,
): boolean => {
  if (left === right) return true;
  if (left === undefined || right === undefined) return false;
  return (
    left.color === right.color &&
    left.opacity === right.opacity &&
    left.strokeOpacity === right.strokeOpacity &&
    left.strokeWidth === right.strokeWidth &&
    left.dashOffset === right.dashOffset &&
    left.lineCap === right.lineCap &&
    left.lineJoin === right.lineJoin &&
    left.blendMode === right.blendMode &&
    jsonStructuralEquals(left.shadow, right.shadow) &&
    compareProperties(left.dashPattern, right.dashPattern) &&
    comparePaintResolutions(left.stroke, right.stroke)
  );
};

/** 比较图案基础、方向及周期线型解析结果 */
const comparePatternStyleResolution = (left: PatternStyleResolution, right: PatternStyleResolution): boolean =>
  left === right ||
  (comparePatternLineResolution(left.base, right.base) &&
    comparePatternLineResolution(left.horizontalStyle, right.horizontalStyle) &&
    comparePatternLineResolution(left.verticalStyle, right.verticalStyle) &&
    (left.lineStyleCycle === right.lineStyleCycle ||
      (left.lineStyleCycle !== undefined &&
        right.lineStyleCycle !== undefined &&
        left.lineStyleCycle.period === right.lineStyleCycle.period &&
        left.lineStyleCycle.styles.length === right.lineStyleCycle.styles.length &&
        left.lineStyleCycle.styles.every((style, index) =>
          comparePatternLineResolution(style, right.lineStyleCycle!.styles[index]),
        ))));

/** 比较有效绘制资源，图案能力按 Definition 身份判断 */
export const comparePaintResolutions = (
  left: InputPaintResolution | undefined,
  right: InputPaintResolution | undefined,
): boolean => {
  if (left === right) return true;
  if (typeof left !== 'object' || typeof right !== 'object') return false;
  if ('pattern' in left || 'pattern' in right) {
    if (!('pattern' in left) || !('pattern' in right)) return false;
    return (
      left.pattern.definition === right.pattern.definition &&
      left.pattern.mode === right.pattern.mode &&
      left.pattern.size === right.pattern.size &&
      jsonStructuralEquals(left.spec, right.spec) &&
      comparePatternStyleResolution(left.pattern.style, right.pattern.style) &&
      comparePaintResolutions(left.pattern.fill, right.pattern.fill)
    );
  }
  return jsonStructuralEquals(left, right);
};

/** 比较解析后的固定文本层级；测量模式忽略颜色和透明度，不构造投影文本树 */
export const compareTextBlocks = (
  previous: CanonicalTextBlock | undefined,
  current: CanonicalTextBlock | undefined,
  appearance = true,
): boolean => {
  if (previous === current) return true;
  if (previous === undefined || current === undefined) return false;
  // 省略标记与末尾文字能否作为同一样式一起测量也取决于外观。
  appearance ||= previous.textOverflow?.mode === 'ellipsis';
  if (
    !compareProperties(previous.font, current.font) ||
    previous.textAlign !== current.textAlign ||
    previous.textWrap !== current.textWrap ||
    previous.textOverflow?.mode !== current.textOverflow?.mode ||
    previous.textOverflow?.maxLines !== current.textOverflow?.maxLines ||
    previous.maxTextWidth !== current.maxTextWidth ||
    previous.lineHeight !== current.lineHeight ||
    (appearance && previous.color !== current.color) ||
    previous.lines.length !== current.lines.length
  )
    return false;
  return previous.lines.every((line, index) => {
    const next = current.lines[index];
    if (line === next) return true;
    if (
      line.mixed !== next.mixed ||
      line.plainText !== next.plainText ||
      !compareProperties(line.style?.font, next.style?.font) ||
      (appearance && (line.style?.fill !== next.style?.fill || line.style?.opacity !== next.style?.opacity)) ||
      line.segments.length !== next.segments.length
    )
      return false;
    return line.segments.every((segment, slot) => {
      const after = next.segments[slot];
      if (segment === after) return true;
      // 已类型化片段的字体是唯一对象字段；公式及文字字段直接比较，不展开任意深度
      for (const key of Object.keys(segment)) {
        if (!appearance && (key === 'fill' || key === 'opacity')) continue;
        if (!compareProperties(Reflect.get(segment, key), Reflect.get(after, key))) return false;
      }
      for (const key of Object.keys(after)) {
        if (Object.hasOwn(segment, key)) continue;
        if (!appearance && (key === 'fill' || key === 'opacity')) continue;
        if (!compareProperties(undefined, Reflect.get(after, key))) return false;
      }
      return true;
    });
  });
};
