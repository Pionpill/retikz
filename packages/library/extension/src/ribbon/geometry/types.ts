import type {
  PathDefinitionConfig,
  IRPosition,
  PathDefinitionCompileContext,
  InputPathLabel,
  InputPathBoundaryLabel,
  CompiledPathAppearance,
  ScenePrimitive,
} from '@retikz/core';
import type { CurveSegmentSample, Vector2 } from '@retikz/math';

import type { IRRibbonPath } from '../path-schema';
import type { CanonicalRibbonOptions } from '../resolve';

/** 合并路径基础配置与已补全默认值的带状路径选项后的编译输入 */
export type RibbonLike = Omit<PathDefinitionConfig<IRRibbonPath>, 'kindOptions' | 'label'> & CanonicalRibbonOptions;

/** 支持按参数或弧长采样的单段中心线几何模型 */
export type RibbonSegment = {
  /** 按 0 到 1 之间的局部曲线参数采样位置与单位切向量 */
  sampleAt: (t: number) => CurveSegmentSample;
  /** 按距当前线段起点的弧长采样位置与单位切向量 */
  sampleAtDistance: (distance: number) => CurveSegmentSample;
  /** 当前中心线段的近似弧长 */
  length: number;
};

/** 从路径命令序列提取出的单段带状路径中心线输入 */
export type InputRibbonSegment =
  | {
      /** 线段类型为直线段 */
      kind: 'line';
      /** 直线段的起点坐标 */
      from: IRPosition;
      /** 直线段的终点坐标 */
      to: IRPosition;
    }
  | {
      /** 线段类型为二次贝塞尔曲线 */
      kind: 'quad';
      /** 二次贝塞尔曲线的起点坐标 */
      from: IRPosition;
      /** 二次贝塞尔曲线的控制点坐标 */
      control: IRPosition;
      /** 二次贝塞尔曲线的终点坐标 */
      to: IRPosition;
    }
  | {
      /** 线段类型为三次贝塞尔曲线 */
      kind: 'cubic';
      /** 三次贝塞尔曲线的起点坐标 */
      from: IRPosition;
      /** 靠近起点的第一个控制点坐标 */
      control1: IRPosition;
      /** 靠近终点的第二个控制点坐标 */
      control2: IRPosition;
      /** 三次贝塞尔曲线的终点坐标 */
      to: IRPosition;
    }
  | {
      /** 线段类型为圆弧 */
      kind: 'arc';
      /** 圆弧的圆心坐标 */
      center: IRPosition;
      /** 圆弧半径 */
      radius: number;
      /** 圆弧起始角度，单位为度 */
      startAngle: number;
      /** 圆弧终止角度，单位为度 */
      endAngle: number;
      /** 圆弧的终点坐标 */
      to: IRPosition;
    }
  | {
      /** 线段类型为椭圆弧 */
      kind: 'ellipseArc';
      /** 椭圆弧的中心坐标 */
      center: IRPosition;
      /** 椭圆弧水平半轴长度 */
      radiusX: number;
      /** 椭圆弧垂直半轴长度 */
      radiusY: number;
      /** 椭圆弧起始角度，单位为度 */
      startAngle: number;
      /** 椭圆弧终止角度，单位为度 */
      endAngle: number;
      /** 椭圆弧的终点坐标 */
      to: IRPosition;
    };

/** 带状路径在中心线某一采样点处的横截面几何信息 */
export type RibbonCrossSection = {
  /** 经坐标取整后的中心线采样点 */
  center: IRPosition;
  /** 当前对齐方式下横截面左侧的边界点 */
  left: IRPosition;
  /** 当前对齐方式下横截面右侧的边界点 */
  right: IRPosition;
  /** 中心线在采样点处的单位切向量 */
  tangent: Vector2;
  /** 沿横截面由右侧指向左侧的单位轴向量 */
  axis: Vector2;
  /** 当前横截面的完整带宽 */
  width: number;
};

/** 编译带状路径几何与标签时由宿主编译器提供的运行时服务与样式上下文 */
export type RibbonEmitOptions = Readonly<{
  /** 已解析的宿主路径填充、描边与视觉效果配置 */
  appearance: CompiledPathAppearance;
  /** 用于统一输出坐标精度的取整函数 */
  round: (value: number) => number;
  /** 将路径子节点物化为渲染后端无关路径命令的服务 */
  materializePath: PathDefinitionCompileContext['materializePath'];
  /** 根据采样位置与偏移生成沿路径宿主标签图元的服务 */
  emitHostLabels: (input: InputPathLabel) => ReadonlyArray<ScenePrimitive>;
  /** 补全宿主标签默认配置与继承属性的服务 */
  resolveHostLabel: PathDefinitionCompileContext['resolveHostLabel'];
  /** 生成起终点端帽外侧边界标签图元的服务 */
  emitBoundaryLabels: (input: ReadonlyArray<InputPathBoundaryLabel>) => ReadonlyArray<ScenePrimitive>;
}>;
