import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';

/** 图例标题标记组件 `LegendTitle` 的属性配置 */
export type LegendTitleProps = Readonly<{
  /** 表示图例标题的单个可转换 React 绘图元素 */
  children: ReactNode;
}>;

/** 离散图例项标记组件 `LegendItem` 的属性配置 */
export type LegendItemProps = Readonly<{
  /** 条目在当前图例内稳定且唯一的非空标识，映射到标准图例项的 `key` 字段 */
  itemKey: string;
  /** 直观展示该条目样式的单个可转换 React 绘图元素 */
  sample: ReactNode;
  /** 紧随视觉样本显示的单个可选说明标签绘图元素 */
  children?: ReactNode;
}>;

/** 连续色带样本标记组件 `LegendRamp` 的属性配置 */
export type LegendRampProps = Readonly<{
  /** 呈现连续渐变或标尺样式的单个可转换 React 绘图元素 */
  children: ReactNode;
}>;

/** 连续图例刻度标记组件 `LegendTick` 的属性配置 */
export type LegendTickProps = Readonly<{
  /** 刻度在当前图例内稳定且唯一的非空标识，映射到标准图例刻度的 `key` 字段 */
  tickKey: string;
  /** 刻度沿连续样本主轴的归一化位置（范围 `0` 到 `1`），需按声明顺序非递减 */
  offset: number;
  /** 标注该刻度含义的单个可选说明标签绘图元素 */
  children?: ReactNode;
}>;

/**
 * 声明图例标题的语义标记组件，必须作为 `Legend` 的直接子元素使用（允许包裹在 `Fragment` 内）
 * @description 每个 `Legend` 至多包含一个 `LegendTitle`，独立渲染时会抛出 `RetikzStandardError`
 */
export const LegendTitle: FC<LegendTitleProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'LegendTitle must be used as a direct child of Legend.',
    details: { component: 'LegendTitle' },
  });
};

LegendTitle.displayName = StandardDisplayName.LegendTitle;

/**
 * 声明单个离散图例项的语义标记组件，仅可作为离散条目形态 `Legend` 的直接子元素使用（允许包裹在 `Fragment` 内）
 * @description 独立渲染或在非离散形态 `Legend` 中使用时会抛出 `RetikzStandardError`
 */
export const LegendItem: FC<LegendItemProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'LegendItem must be used as a direct child of Legend.',
    details: { component: 'LegendItem' },
  });
};

LegendItem.displayName = StandardDisplayName.LegendItem;

/**
 * 声明连续色带视觉样本的语义标记组件，仅可作为连续色带形态 `Legend` 的直接子元素使用（允许包裹在 `Fragment` 内）
 * @description 每个连续色带形态 `Legend` 必须且只能包含一个 `LegendRamp`，独立渲染时会抛出 `RetikzStandardError`
 */
export const LegendRamp: FC<LegendRampProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'LegendRamp must be used as a direct child of Legend.',
    details: { component: 'LegendRamp' },
  });
};

LegendRamp.displayName = StandardDisplayName.LegendRamp;

/**
 * 声明连续色带刻度的语义标记组件，仅可作为连续色带形态 `Legend` 的直接子元素使用（允许包裹在 `Fragment` 内）
 * @description 独立渲染或在非连续形态 `Legend` 中使用时会抛出 `RetikzStandardError`
 */
export const LegendTick: FC<LegendTickProps> = () => {
  throw new RetikzStandardError({
    code: RetikzStandardErrorCode.AuthoringInvalid,
    message: 'LegendTick must be used as a direct child of Legend.',
    details: { component: 'LegendTick' },
  });
};

LegendTick.displayName = StandardDisplayName.LegendTick;
