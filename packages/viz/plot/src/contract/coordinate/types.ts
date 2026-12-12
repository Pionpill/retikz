import type { Position } from '@retikz/math';

import type { BuiltinPlotCoordinate, CoordinateConnection, PolarInterpolation } from '../../schemas';
import type { PositionScale } from '../scale';
import type { Cell, CellGeometry } from './cell';

/**
 * 坐标系位置角色：mark 按 frame.roles 序从 encoding 取对应通道值喂 projectRoles
 * @description 内置坐标系使用 x / y；自定义 CoordinateDefinition 可声明任意非空字符串角色。
 *   schema 只保留 JSON 形状，角色是否被坐标系支持由 definition.roles 在 lowering 阶段校验
 */
export type DimensionRole = string;

/** 坐标单元投影选项 */
export type CellProjectionOptions = {
  /** 默认沿坐标几何连接；straight 直接连接投影后的角点 */
  connection?: CoordinateConnection;
};

/**
 * 运行时坐标帧能力契约
 * @description 内置坐标系与自定义注册坐标系均满足此接口；内置帧可附带专属字段并由类型守卫收窄。
 *   编译阶段构造一次，供图元、引导组件与定位器共享；遇到非有限输入时投影返回 `null`
 */
export type CoordinateFrame = {
  /**
   * 是否支持绘图区背景、边框和区域锚点
   * @default true
   */
  supportsPlotArea?: boolean;
  /** 坐标系注册类型标识（内置如 `cartesian2D`，自定义为其注册的 `type`） */
  type: string;
  /** 位置角色顺序，决定从编码提取并传入 `projectRoles` 的参数顺序 */
  roles: ReadonlyArray<DimensionRole>;
  /** 二维通道投影便捷方法，委托 `projectRoles`；不适用时返回 `null` */
  project: (primaryValue: unknown, secondaryValue: unknown) => Position | null;
  /** 按 `roles` 顺序将原始角色值投影为屏幕坐标；遇到非有限值时返回 `null` */
  projectRoles: (values: ReadonlyArray<unknown>) => Position | null;
  /** 原始角色值经各角色位置比例尺映射；支持角色空间位置调整时必须提供 */
  mapRoles?: (values: ReadonlyArray<unknown>) => ReadonlyArray<number> | null;
  /** 已映射角色值投影为屏幕坐标；支持角色空间位置调整时必须提供 */
  projectMappedRoles?: (values: ReadonlyArray<number>) => Position | null;
  /** 角色空间边界约束所需的坐标边界度量；未提供时不支持要求自动约束的位置调整 */
  placementBoundary?: {
    /** 判断该角色是否循环闭合；循环角色不产生首尾边界接缝 */
    isCyclic: (role: DimensionRole) => boolean;
    /** 计算指定目标上该角色正向的屏幕单位法向量 */
    unitNormal: (role: DimensionRole, mappedRoles: ReadonlyArray<number>) => readonly [number, number] | null;
    /** 将屏幕图元外缘尺寸换算为该角色比例尺输出单位；无法保证约束时返回 `null` */
    glyphExtentInRoleUnits: (
      role: DimensionRole,
      mappedRoles: ReadonlyArray<number>,
      screenExtent: number,
    ) => number | null;
  };
  /**
   * 各角色的位置比例尺（可选），供引导组件绘制坐标轴
   * @description 沿该角色刻度并将其他角色锚定在定义域起点进行采样；省略表示该坐标系不绘制坐标轴
   */
  roleScales?: Partial<Record<DimensionRole, PositionScale>>;
  /**
   * 映射后角色参数递增时的屏幕切向量，与 `mapRoles`、`projectMappedRoles` 同源
   * @description 返回有限非零向量，奇点或尖点返回 `null`；显式节点定向要求提供此能力
   */
  tangentAt?: (role: DimensionRole, mappedRoles: ReadonlyArray<number>) => Position | null;
  /**
   * 将正交单元投影为可绘制几何形态（可选），提供后才支持区间类图元
   * @description 曲线或自定义坐标帧可借助 `densifyCellContour` 密采样为轮廓；未提供时区间类图元将报错
   */
  projectCell?: (cell: Cell, options?: CellProjectionOptions) => CellGeometry;
  /** 沿坐标几何连接两个已映射角色端点；无法投影时返回 `null` */
  projectSegment?: (from: ReadonlyArray<number>, to: ReadonlyArray<number>) => Array<Position> | null;
};

/**
 * 二维极坐标运行时坐标帧
 * @description 将 `x` 解释为角向、`y` 解释为径向，经比例尺映射为 `[theta, radius]` 后再投影到屏幕坐标，供图元、引导组件与定位器共用
 */
export type PolarCoordinateFrame = {
  /** 判别字段：2D 极坐标 */
  type: typeof BuiltinPlotCoordinate.Polar2D;
  /** 位置角色顺序（[angle, radius]）；mark 按此顺序取 encoding 通道值 */
  roles: ReadonlyArray<DimensionRole>;
  /** 圆心（屏幕坐标） */
  center: Position;
  /** 内半径（user units，环图内半径；0 = 实心） */
  innerRadius: number;
  /** 外半径（user units，可用外半径） */
  outerRadius: number;
  /** 角向起始角（度，角向 range 起点） */
  startAngle: number;
  /** 角向终止角（度，角向 range 终点） */
  endAngle: number;
  /** 固定半径边界与插值敏感 mark 共用的已解析连接空间 */
  interpolation: PolarInterpolation;
  /** 固定半径 chord 边界使用的有序角向结构骨架，单位为度 */
  angularSkeleton: ReadonlyArray<number>;
  /** angle 位置 scale（range = [startAngle, endAngle] 度） */
  primary: PositionScale;
  /** radius 位置 scale（range = [innerRadius, outerRadius]） */
  secondary: PositionScale;
  /** 按通用 coordinate contract 暴露各 role 的位置 scale */
  roleScales: Partial<Record<DimensionRole, PositionScale>>;
  /** 将 `[theta, radius]` 投影为屏幕坐标；任一输入非有限时返回 `null` */
  project: (primaryValue: unknown, secondaryValue: unknown) => Position | null;
  /** 按 `roles` 顺序传入角色值并投影为屏幕坐标 */
  projectRoles: (values: ReadonlyArray<unknown>) => Position | null;
  /** 将原始角色值映射为 `[thetaDeg, radius]` */
  mapRoles: (values: ReadonlyArray<unknown>) => ReadonlyArray<number> | null;
  /** 将已映射的 `[thetaDeg, radius]` 投影为屏幕坐标 */
  projectMappedRoles: (values: ReadonlyArray<number>) => Position | null;
  /** 极坐标系的角色空间边界约束度量 */
  placementBoundary: NonNullable<CoordinateFrame['placementBoundary']>;
  /** 映射后角色递增时的屏幕切向量 */
  tangentAt?: CoordinateFrame['tangentAt'];
  /** 将已映射的极坐标对（角度为度，半径为用户坐标单位）换算为屏幕坐标 */
  projectPolar: (thetaDeg: number, radius: number) => Position | null;
  /** 沿极坐标几何连接两个已映射位置 */
  projectSegment?: CoordinateFrame['projectSegment'];
  /** 将正交单元投影为环形扇区或直弦轮廓；`options` 仅影响本次投影 */
  projectCell: (
    cell: Cell,
    options?: CellProjectionOptions & { interpolation?: PolarInterpolation; pull?: number },
  ) => CellGeometry;
};

/** 具备 cell 几何投影能力的运行时坐标帧 */
export type CellProjectableCoordinate = CoordinateFrame & {
  /** 将各角色的尺度输出区间投影为可绘制单元几何 */
  projectCell: (cell: Cell, options?: CellProjectionOptions) => CellGeometry;
};
