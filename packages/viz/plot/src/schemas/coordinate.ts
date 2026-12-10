import { JsonValueSchema, NonBlankStringSchema } from '@retikz/foundation';
import type { ValueOf } from '@retikz/foundation';
import { discriminatedUnion, enum as zodEnum, literal, looseObject, number, strictObject, union } from 'zod';
import type { infer as ZodInfer, input as ZodInput } from 'zod';

/**
 * 坐标系类型关键字（暴露给用户；成员值即 IR 判别串，裸字面量 `'cartesian2D'` 同样可用）
 * @description discriminated union 判别字段，成员里写 z.literal(BuiltinPlotCoordinate.x)（不用 z.enum）；命名按空间几何 + 维度
 */
export const BuiltinPlotCoordinate = {
  /** 2D 笛卡尔空间（x 水平 / y 垂直） */
  Cartesian2D: 'cartesian2D',
  /** 2D 极坐标空间（angle 角向 / radius 径向；默认 x→angle、y→radius） */
  Polar2D: 'polar2D',
  /** 1D 笛卡尔直线（单维落一条轴线，另一屏幕维塌缩到固定基线；rug / timeline） */
  Cartesian1D: 'cartesian1D',
  /** 1D 极坐标圆周（单角向维落固定半径圆周；周期 / 循环数据） */
  Polar1D: 'polar1D',
} as const;

/**
 * Polar2D 相邻位置的连接空间
 * @description polar 先在角度/半径输出空间插值再投影；chord 先投影顶点再以屏幕直线连接
 */
export const PolarInterpolation = {
  /** 极坐标输出空间连续插值 */
  Polar: 'polar',
  /** 屏幕空间顶点直连 */
  Chord: 'chord',
} as const;

/**
 * cartesian1D 轴向关键字（暴露给用户；裸字面量 `'horizontal'` 同样可用）
 * @description 决定一维直线沿哪个屏幕轴铺：horizontal 沿 x（基线在底）、vertical 沿 y（基线在左）；省略默认 horizontal（lowering 给）
 */
export const Cartesian1DOrientation = {
  /** 水平：数据沿 x 轴线，塌缩维基线在底边 */
  Horizontal: 'horizontal',
  /** 垂直：数据沿 y 轴线，塌缩维基线在左边 */
  Vertical: 'vertical',
} as const;

/** 内置坐标系 type 集：供自定义 coordinate operation 排除内置判别串 */
export const BUILTIN_COORDINATE_TYPES = new Set<string>(Object.values(BuiltinPlotCoordinate));

/** 坐标系类型 */
export type BuiltinPlotCoordinate = ValueOf<typeof BuiltinPlotCoordinate>;

/** Polar2D 相邻位置的连接空间 */
export type PolarInterpolation = ValueOf<typeof PolarInterpolation>;

/** 几何连接遵循坐标空间或投影后直连 */
export const CoordinateConnection = { Coordinate: 'coordinate', Straight: 'straight' } as const;
export type CoordinateConnection = ValueOf<typeof CoordinateConnection>;

/** 校验二维笛卡尔坐标系及其 x、y 位置比例尺绑定 */
export const Cartesian2DSchema = strictObject({
  type: literal(BuiltinPlotCoordinate.Cartesian2D).describe(
    'Discriminator: 2D cartesian space, x horizontal / y vertical',
  ),
  x: NonBlankStringSchema.optional().describe(
    'Scale name for the x (horizontal) channel; omit to derive a default scale from the bound field type',
  ),
  y: NonBlankStringSchema.optional().describe(
    'Scale name for the y (vertical) channel; omit to derive a default scale from the bound field type',
  ),
}).describe('2D cartesian coordinate system; owns the positional scale bindings for x and y');

/** 校验二维极坐标系的角度、半径比例尺与角度范围、内半径几何 */
export const Polar2DSchema = strictObject({
  type: literal(BuiltinPlotCoordinate.Polar2D).describe(
    'Discriminator: 2D polar space, angle around the center / radius outward',
  ),
  angle: NonBlankStringSchema.optional().describe(
    'Scale name for the angle role; omit to derive from the bound field type. Its range is set to [startAngle, endAngle] degrees at lowering',
  ),
  radius: NonBlankStringSchema.optional().describe(
    'Scale name for the radius role; omit to derive from the bound field type. Its range is set to [innerRadius, outerRadius] units at lowering',
  ),
  startAngle: number()
    .default(0)
    .describe(
      "Angular range start in degrees; 0 = +x (3 o'clock), sweeping toward +y under screen y-down, matching core polar",
    ),
  endAngle: number().default(360).describe('Angular range end in degrees; defaults to a full 360-degree circle'),
  innerRadius: number()
    .min(0)
    .lt(1)
    .default(0)
    .describe('Donut hole radius as a fraction of the outer radius, 0..1 exclusive; 0 = solid disk (no hole)'),
  interpolation: zodEnum(PolarInterpolation)
    .optional()
    .describe(
      'Connection space for fixed-radius boundaries and interpolation-sensitive marks; omit to infer polar for continuous angular scales and chord for discrete angular scales',
    ),
}).describe(
  '2D polar coordinate system; owns the angle / radius scale bindings and the angular sweep / inner-radius geometry',
);

/** 校验沿直线排列的一维坐标系，另一屏幕轴固定在基线上 */
export const Cartesian1DSchema = strictObject({
  type: literal(BuiltinPlotCoordinate.Cartesian1D).describe(
    'Discriminator: 1D cartesian line; one position dimension, the other screen axis collapses to a fixed baseline',
  ),
  x: NonBlankStringSchema.optional().describe(
    'Scale name for the single position dimension; omit to derive a default scale from the bound field type. Scale-agnostic — supports linear / log / sqrt / time / band',
  ),
  orientation: zodEnum(Cartesian1DOrientation)
    .optional()
    .describe(
      'Axis orientation — horizontal lays the line along x (baseline at the bottom edge), vertical along y (baseline at the left edge); omit = horizontal (default applied during lowering)',
    ),
}).describe(
  '1D cartesian coordinate system: a single position dimension on a straight line (rug / timeline / 1D strip); the collapsed screen axis is pinned to a fixed baseline',
);

/** 校验将单个角度维度投影到固定半径圆周的一维极坐标系 */
export const Polar1DSchema = strictObject({
  type: literal(BuiltinPlotCoordinate.Polar1D).describe(
    'Discriminator: 1D polar circle; one angular position dimension on a fixed-radius circle (cyclic / periodic data)',
  ),
  angle: NonBlankStringSchema.optional().describe(
    'Scale name for the single angular dimension; omit to derive from the bound field type. Its range is set to [startAngle, endAngle] degrees at lowering. Reuses the polar x→angle alias',
  ),
  radius: number()
    .gt(0)
    .max(1)
    .optional()
    .describe(
      'Circle radius as a fraction of the available radius, 0 < r ≤ 1; omit = 1 (outer circle, default applied during lowering)',
    ),
  startAngle: number()
    .optional()
    .describe(
      "Angular range start in degrees; omit = 0 (default applied during lowering). 0 = +x (3 o'clock), sweeping toward +y under screen y-down, matching core polar",
    ),
  endAngle: number()
    .optional()
    .describe('Angular range end in degrees; omit = 360 (full circle, default applied during lowering)'),
}).describe(
  '1D polar coordinate system: a single angular dimension mapped onto a fixed-radius circle (clock face / weekday wheel / periodic rug); reuses the polar angular projection',
);

const RESERVED_CUSTOM_COORDINATE_TYPES = new Set<string>([...BUILTIN_COORDINATE_TYPES, 'custom']);

const CustomCoordinateObjectSchema = looseObject({
  type: NonBlankStringSchema.refine(type => !RESERVED_CUSTOM_COORDINATE_TYPES.has(type), {
    message: 'custom coordinate type must not collide with a built-in or reserved coordinate type',
  }).describe(
    'Discriminator: custom coordinate operation type; must be a non-blank, non-built-in identifier registered through options.definitions.coordinates',
  ),
});

/** 校验自定义坐标操作的开放配置，具体约束由匹配的运行时定义处理 */
export const CustomCoordinateSchema = CustomCoordinateObjectSchema.catchall(JsonValueSchema).describe(
  'Custom coordinate operation: type is any non-built-in identifier; its config is validated at lowering time against the matching CoordinateDefinition supplied via options.definitions.coordinates. Position roles come from the definition, not the operation.',
);

/** 校验内置一维、二维笛卡尔或极坐标配置 */
export const CoordinateSchema = discriminatedUnion('type', [
  Cartesian2DSchema,
  Polar2DSchema,
  Cartesian1DSchema,
  Polar1DSchema,
]).describe('Built-in coordinate-system union: cartesian2D | polar2D | cartesian1D | polar1D');

/** 校验内置坐标配置或运行时定义支持的自定义坐标操作 */
export const CoordinateOperationSchema = union([CoordinateSchema, CustomCoordinateSchema]).describe(
  'Coordinate operation union: built-in coordinate configs plus custom type open config operations validated by a runtime CoordinateDefinition',
);

/** cartesian1D 轴向 */
export type Cartesian1DOrientationType = ValueOf<typeof Cartesian1DOrientation>;

/** 内置坐标系（cartesian2D | polar2D | cartesian1D | polar1D） */
export type IRPlotCoordinate = ZodInput<typeof CoordinateSchema>;

/** 自定义坐标系 operation（投影由运行时 CoordinateDefinition 提供） */
export type IRPlotCustomCoordinate = ZodInfer<typeof CustomCoordinateSchema>;

/** 坐标系 operation（内置 ∪ 自定义 type 开放配置） */
export type IRPlotCoordinateOperation = IRPlotCoordinate | IRPlotCustomCoordinate;

/** 一维直线坐标系（cartesian1D） */
export type IRPlotCartesian1DCoordinate = ZodInfer<typeof Cartesian1DSchema>;

/** 一维圆周坐标系（polar1D） */
export type IRPlotPolar1DCoordinate = ZodInfer<typeof Polar1DSchema>;

/** 二维极坐标系（polar2D） */
export type IRPlotPolar2DCoordinate = ZodInput<typeof Polar2DSchema>;
