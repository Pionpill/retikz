import type { IRPlotPathStep } from '@retikz/plot';
import type {
  InputPlotDatumLabel,
  InputPlotIntervalMark,
  InputPlotPathMark,
  InputPlotPointMark,
} from '@retikz/plot-vanilla';
import type { FC, ReactNode } from 'react';

type ReactPathChildren<TMark> = TMark extends { children: Array<IRPlotPathStep> }
  ? Omit<TMark, 'children'> & { children: ReactNode }
  : TMark;

/** PathMark 组件的 React 作者属性 */
export type PathMarkProps = ReactPathChildren<InputPlotPathMark>;

/** PlotPathStep 组件的 React 作者属性 */
export type PlotPathStepProps = IRPlotPathStep;

/** PointMark 组件的 React 作者属性 */
export type PointMarkProps = InputPlotPointMark;

/** IntervalMark 组件的 React 作者属性 */
export type IntervalMarkProps = InputPlotIntervalMark;

/** 数据标签声明的 React 作者属性 */
export type DatumLabelProps = InputPlotDatumLabel;

/** 声明数据绑定路径步骤，由 PathMark 收集后统一交给 Vanilla */
export const PlotPathStep: FC<PlotPathStepProps> = () => null;

/** 折线图层声明组件 */
export const PathMark: FC<PathMarkProps> = () => null;

/** 散点或文本图层声明组件 */
export const PointMark: FC<PointMarkProps> = () => null;

/** 区间图层声明组件 */
export const IntervalMark: FC<IntervalMarkProps> = () => null;
