import type { IRCirclePathStep, IREllipsePathStep, IRStepLabel } from '@retikz/core';
import { pickDefined } from '@retikz/foundation';
import type {
  InputArcStep,
  InputAxisLineStep,
  InputBendStep,
  InputCubicStep,
  InputCurveStep,
  InputFoldStep,
  InputLineStep,
  InputMoveStep,
  InputRectangleStep,
  InputSmoothStep,
  InputStep,
  InputTarget,
} from '@retikz/vanilla';
import type { FC, ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import { KernelDisplayName, getDisplayName } from '../../shared';
import type { StepLabelProps } from './StepLabel';

/** 可用 StepLabel 子元素声明步骤标签 */
type StepLabelChildren = {
  /** 通过 `<StepLabel>` 子元素声明步骤标注 */
  children?: ReactNode;
};

/** 对每个输入分支独立移除 JSX 已表达的 type，保留 fold 的 via 与 fraction 关联 */
type StepFields<TStep extends InputStep> = TStep extends InputStep ? Omit<TStep, 'type'> : never;

/** 移动步骤属性：移动当前位置但不绘制路径 */
export type MoveStepProps = StepFields<InputMoveStep>;

/** 直线步骤属性：从当前位置到目标点绘制直线 */
export type LineStepProps = Omit<InputLineStep, 'type' | 'kind'> &
  Partial<Pick<InputLineStep, 'kind'>> &
  StepLabelChildren;

/** 单轴直线步骤属性：将目标投影到当前局部坐标系的水平或垂直轴并绘制单段直线 */
export type AxisLineStepProps = StepFields<InputAxisLineStep> & StepLabelChildren;

/**
 * 折线步骤属性：两段或三段正交折线
 * @description `-|` / `|-` 使用一个转折点；`-|-` / `|-|` 使用两个转折点，并可用归一化 `fraction` 调整中间段位置
 */
export type FoldStepProps = StepFields<InputFoldStep> & StepLabelChildren;

/** 闭合步骤属性：将当前子路径闭合回最近一次移动起点 */
export type CycleStepProps = StepFields<Extract<InputStep, { kind: 'cycle' }>>;

/** 二次贝塞尔步骤属性：使用单个控制点绘制二次贝塞尔曲线 */
export type CurveStepProps = StepFields<InputCurveStep> & StepLabelChildren;

/** 三次贝塞尔步骤属性：使用两个控制点绘制三次贝塞尔曲线 */
export type CubicStepProps = StepFields<InputCubicStep> & StepLabelChildren;

/**
 * 弯曲步骤属性：按方向与角度自动计算三次贝塞尔控制点
 * @description 支持对称弯与非对称弯/自环两种模式；提供 `outAngle` 或 `inAngle` 时按出射/入射角优先计算，两者均省略时进入对称模式（`bendDirection` 默认 `'left'`、`bendAngle` 默认 `30`）；起点与终点重合时配合 `outAngle` / `inAngle` 可绘制自环
 */
export type BendStepProps = StepFields<InputBendStep> & StepLabelChildren;

/** 圆弧步骤属性：按起止角度绘制圆弧或椭圆弧段；圆心缺省时取当前位置，也可显式指定 */
export type ArcStepProps = StepFields<InputArcStep> & StepLabelChildren;

/** 整圆/圆弧路径步骤属性：以当前位置为圆心绘制圆；省略起止角度时绘制闭合整圆并停留在圆心，指定角度时绘制部分圆弧 */
export type CirclePathStepProps = StepFields<IRCirclePathStep> & StepLabelChildren;

/** 椭圆路径步骤属性：以当前位置为中心绘制椭圆；省略起止角度时绘制闭合整椭圆并停留在中心，指定角度时绘制部分椭圆弧 */
export type EllipsePathStepProps = StepFields<IREllipsePathStep> & StepLabelChildren;

/** 矩形路径步骤属性：由两个对角点定义的轴对齐矩形（支持圆角），编译为路径命令 */
export type RectangleStepProps = StepFields<InputRectangleStep>;

/**
 * 平滑曲线步骤属性：从当前位置出发依次穿过 `points` 生成平滑曲线
 * @description 当前位置作为隐式起点，编译时通过向心 Catmull-Rom 样条转换为连续三次贝塞尔段，最终停留在 `points` 末点；`tension` 默认为 `1`，小于 `1` 更贴近折线、大于 `1` 更饱满
 */
export type SmoothStepProps = Omit<InputSmoothStep, 'type' | 'points'> & {
  /** 当前位置之后依次穿过的目标点列表（顺序敏感）；仅有一个点时生成单段曲线 */
  points: ReadonlyArray<InputTarget>;
} & StepLabelChildren;

/**
 * 路径步骤属性
 * @description kind 决定可用字段；省略时首步为 move，后续为 line
 */
export type StepProps =
  | MoveStepProps
  | LineStepProps
  | AxisLineStepProps
  | FoldStepProps
  | CycleStepProps
  | CurveStepProps
  | CubicStepProps
  | BendStepProps
  | ArcStepProps
  | CirclePathStepProps
  | EllipsePathStepProps
  | RectangleStepProps
  | SmoothStepProps;

/**
 * 路径步骤
 * @description 声明移动、连线或闭合等路径动作
 */
export const Step: FC<StepProps> = () => null;
Step.displayName = KernelDisplayName.Step;

type StepLabelElementProps = Omit<StepLabelProps, 'children'> & { children?: unknown };
/** 从 `<StepLabel>` 子元素中读取首个标注 */
const readStepLabel = (children: ReactNode): IRStepLabel | undefined => {
  let result: IRStepLabel | undefined;

  const visit = (node: ReactNode): void => {
    Children.forEach(node, child => {
      if (!isValidElement(child)) return;
      if (child.type === Fragment) {
        visit((child.props as { children?: ReactNode }).children);
        return;
      }

      if (getDisplayName(child) !== KernelDisplayName.StepLabel) {
        if (typeof child.type === 'function') visit((child.type as (props: unknown) => ReactNode)(child.props));
        return;
      }

      const props = child.props as StepLabelElementProps;
      if (typeof props.children !== 'string') return;
      if (result !== undefined) {
        if (__DEV__) {
          console.warn('[retikz] <Step> 含多个 <StepLabel>，仅首个生效、其余被忽略');
        }

        return;
      }

      result = {
        text: props.children,
        ...pickDefined(props, ['position', 'side', 'sloped', 'interrupt']),
      };
    });
  };

  visit(children);

  return result;
};

/** 把一个 <Step> props 组装为 Vanilla InputStep，不解析 target */
export const convertStepProps = (props: StepProps, first: boolean): InputStep => {
  // 首步省略 kind 时只移动游标，不读取边标签
  if (props.kind === undefined && first) return { type: 'step', kind: 'move', to: props.to };

  let label = 'label' in props ? props.label : undefined;
  if (label === undefined && 'children' in props) label = readStepLabel(props.children);

  switch (props.kind) {
    case 'cycle':
      return { type: 'step', kind: 'cycle' };
    case 'move':
      return { type: 'step', kind: 'move', to: props.to };
    case undefined:
    case 'line':
      return { type: 'step', kind: 'line', to: props.to, ...(label === undefined ? {} : { label }) };
    case 'axis-line':
      return {
        type: 'step',
        kind: 'axis-line',
        axis: props.axis,
        to: props.to,
        ...(label === undefined ? {} : { label }),
      };
    case 'fold':
      return {
        type: 'step',
        kind: 'fold',
        via: props.via,
        ...(props.via === '-|-' || props.via === '|-|' ? pickDefined(props, ['fraction']) : {}),
        to: props.to,
        ...(label === undefined ? {} : { label }),
      };
    case 'curve':
      return {
        type: 'step',
        kind: 'curve',
        control: props.control,
        to: props.to,
        ...(label === undefined ? {} : { label }),
      };
    case 'cubic':
      return {
        type: 'step',
        kind: 'cubic',
        control1: props.control1,
        control2: props.control2,
        to: props.to,
        ...(label === undefined ? {} : { label }),
      };
    case 'bend':
      return {
        type: 'step',
        kind: 'bend',
        to: props.to,
        ...pickDefined(props, ['bendDirection', 'bendAngle', 'outAngle', 'inAngle', 'looseness']),
        ...(label === undefined ? {} : { label }),
      };
    case 'arc':
      return {
        type: 'step',
        kind: 'arc',
        startAngle: props.startAngle,
        endAngle: props.endAngle,
        radius: props.radius,
        ...pickDefined(props, ['center']),
        ...(label === undefined ? {} : { label }),
      };
    case 'circlePath':
      return {
        type: 'step',
        kind: 'circlePath',
        radius: props.radius,
        ...pickDefined(props, ['startAngle', 'endAngle', 'closed']),
        ...(label === undefined ? {} : { label }),
      };
    case 'ellipsePath':
      return {
        type: 'step',
        kind: 'ellipsePath',
        radius: props.radius,
        ...pickDefined(props, ['startAngle', 'endAngle', 'closed']),
        ...(label === undefined ? {} : { label }),
      };
    case 'rectangle':
      return {
        type: 'step',
        kind: 'rectangle',
        from: props.from,
        to: props.to,
        ...pickDefined(props, ['cornerRadius']),
      };
    case 'smooth':
      return {
        type: 'step',
        kind: 'smooth',
        points: props.points,
        ...pickDefined(props, ['tension']),
        ...(label === undefined ? {} : { label }),
      };
  }
};
