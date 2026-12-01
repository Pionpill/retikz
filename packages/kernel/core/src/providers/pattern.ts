import type {
  PathPrimitive,
  ScenePrimitive,
  PatternDefinition,
  PatternEmitContext,
  CanonicalPatternLineStyle,
} from '../contract';
import { definePattern } from '../contract';
import { BuiltinPatternShape } from '../schemas';
import { createProviderRegistry } from './registry';

const DEFAULT_PATTERN_SIZE = 8;

const DEFAULT_STROKE_WIDTH = 1;

const withBackground = (
  context: PatternEmitContext,
  tileSize: number,
  motif: ReadonlyArray<ScenePrimitive>,
): Array<ScenePrimitive> =>
  context.background === undefined
    ? [...motif]
    : [{ type: 'rect', x: 0, y: 0, width: tileSize, height: tileSize, fill: context.background }, ...motif];

/** Pattern 基础线型上下文转为 resolved style */
const baseLineStyleOf = (context: PatternEmitContext): CanonicalPatternLineStyle => ({
  color: context.color,
  stroke: context.stroke,
  opacity: context.opacity,
  strokeOpacity: context.strokeOpacity,
  shadow: context.shadow,
  blendMode: context.blendMode,
  ...(context.strokeWidth === undefined ? {} : { strokeWidth: context.strokeWidth }),
  ...(context.dashPattern === undefined ? {} : { dashPattern: context.dashPattern }),
  ...(context.dashOffset === undefined ? {} : { dashOffset: context.dashOffset }),
  ...(context.lineCap === undefined ? {} : { lineCap: context.lineCap }),
  ...(context.lineJoin === undefined ? {} : { lineJoin: context.lineJoin }),
});

/** 已解析 Pattern 线型到 marker path 描边字段的统一映射 */
const markerLineStyleOf = (
  style: CanonicalPatternLineStyle,
): Pick<
  PathPrimitive,
  | 'strokeOpacity'
  | 'opacity'
  | 'shadow'
  | 'blendMode'
  | 'stroke'
  | 'strokeWidth'
  | 'dashPattern'
  | 'dashOffset'
  | 'lineCap'
  | 'lineJoin'
> => ({
  stroke: style.stroke ?? style.color,
  opacity: style.opacity,
  strokeOpacity: style.strokeOpacity,
  shadow: style.shadow,
  blendMode: style.blendMode,
  strokeWidth: style.strokeWidth ?? DEFAULT_STROKE_WIDTH,
  ...(style.dashPattern === undefined ? {} : { dashPattern: style.dashPattern }),
  ...(style.dashOffset === undefined ? {} : { dashOffset: style.dashOffset }),
  ...(style.lineCap === undefined ? {} : { lineCap: style.lineCap }),
  ...(style.lineJoin === undefined ? {} : { lineJoin: style.lineJoin }),
});

/** 构建一个水平线 motif */
const horizontalLineOf = (tileSize: number, y: number, style: CanonicalPatternLineStyle): PathPrimitive => ({
  type: 'path',
  commands: [
    { kind: 'move', to: [0, y] },
    { kind: 'line', to: [tileSize, y] },
  ],
  ...markerLineStyleOf(style),
});

/** 横线 pattern motif：在 tile 中线位置绘制一条水平线 */
const linesPattern = definePattern({
  name: BuiltinPatternShape.Lines,
  defaultSize: DEFAULT_PATTERN_SIZE,
  emit: context => {
    const styles = context.lineStyleCycle?.styles ?? [baseLineStyleOf(context)];
    const tileSize = context.round(context.size * styles.length);
    const motif = styles.map((style, index) =>
      horizontalLineOf(tileSize, context.round(context.size * (index + 0.5)), style),
    );
    const withTileBackground = withBackground(context, tileSize, motif);

    return context.lineStyleCycle === undefined
      ? withTileBackground
      : {
          tileSize,
          motif: withTileBackground,
        };
  },
});

/** 网格 pattern motif：在 tile 中线位置绘制水平线和垂直线 */
const gridPattern = definePattern({
  name: BuiltinPatternShape.Grid,
  defaultSize: DEFAULT_PATTERN_SIZE,
  emit: (context): Array<ScenePrimitive> => {
    const half = context.round(context.size / 2);
    const baseStyle = baseLineStyleOf(context);

    return withBackground(context, context.size, [
      {
        type: 'path',
        commands: [
          { kind: 'move', to: [0, half] },
          { kind: 'line', to: [context.size, half] },
        ],
        ...markerLineStyleOf(context.horizontalStyle ?? baseStyle),
      },
      {
        type: 'path',
        commands: [
          { kind: 'move', to: [half, 0] },
          { kind: 'line', to: [half, context.size] },
        ],
        ...markerLineStyleOf(context.verticalStyle ?? baseStyle),
      },
    ]);
  },
});

/** 圆点 pattern motif：在 tile 中心绘制一个圆点 */
const dotsPattern = definePattern({
  name: BuiltinPatternShape.Dots,
  defaultSize: DEFAULT_PATTERN_SIZE,
  emit: (context): Array<ScenePrimitive> => {
    const radius = context.round(context.radius ?? context.size / 5);
    const center = context.round(context.size / 2);

    return withBackground(context, context.size, [
      {
        type: 'ellipse',
        cx: center,
        cy: center,
        rx: radius,
        ry: radius,
        ...(context.stroke === undefined ? {} : markerLineStyleOf(context)),
        opacity: context.opacity,
        shadow: context.shadow,
        blendMode: context.blendMode,
        stroke: context.stroke,
        strokeOpacity: context.strokeOpacity,
        fillOpacity: context.fillOpacity,
        fill: context.fill ?? context.color,
      },
    ]);
  },
});

/** 内置 pattern provider 注册项 */
export const BUILTIN_PATTERNS: ReadonlyMap<string, PatternDefinition> = new Map([
  [linesPattern.name, linesPattern],
  [gridPattern.name, gridPattern],
  [dotsPattern.name, dotsPattern],
]);

/** 解析 pattern provider 注册表：内置项先注册，自定义项后注册并复用统一冲突诊断 */
export const resolvePatternRegistry = (
  patterns?: ReadonlyArray<PatternDefinition>,
): ReadonlyMap<string, PatternDefinition> =>
  createProviderRegistry({
    capability: 'pattern shape',
    builtins: BUILTIN_PATTERNS,
    custom: patterns,
    keyOf: definition => definition.name,
  });
