import type { ReactInputEmbedContext } from '@retikz/react';
import type { InputLegend } from '@retikz/standard-vanilla/presentation';
import { legendInputEmbedAdapter } from '@retikz/standard-vanilla/presentation';
import type { InputLegendConfig } from '@retikz/standard/presentation';
import { LegendContentKind } from '@retikz/standard/presentation';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';
import { convertLegendItemsChildren, convertLegendRampChildren } from './convert-children';

type InputLegendItemsContentConfig = Extract<InputLegendConfig['content'], { kind: 'items' }>;

type InputLegendRampContentConfig = Extract<InputLegendConfig['content'], { kind: 'ramp' }>;

type LegendSharedProps = Omit<InputLegendConfig, 'title' | 'content'>;

/**
 * 离散条目形态 `Legend` 的属性配置
 * @description 当 `kind` 取 `LegendContentKind.Items` 时生效，支持配置条目排列方向、折行策略、行列间距以及样本与标签之间的间距和对齐方式；图例标题与各离散条目通过 `children` 中的 `LegendTitle`、`LegendItem` 标记组件声明
 */
export type LegendItemsFormProps = LegendSharedProps &
  Omit<InputLegendItemsContentConfig, 'kind' | 'items'> &
  Readonly<{
    /** 指定当前图例采用离散条目形态 */
    kind: typeof LegendContentKind.Items;
    /** 可选的单个 `LegendTitle` 与按声明顺序排列的若干 `LegendItem` 标记组件（允许用 `Fragment` 分组） */
    children?: ReactNode;
  }>;

/**
 * 连续色带形态 `Legend` 的属性配置
 * @description 当 `kind` 取 `LegendContentKind.Ramp` 时生效，支持配置连续样本主轴方向以及样本与刻度标签区域的间距；图例标题、唯一连续样本与各刻度通过 `children` 中的 `LegendTitle`、`LegendRamp`、`LegendTick` 标记组件声明
 */
export type LegendRampFormProps = LegendSharedProps &
  Omit<InputLegendRampContentConfig, 'kind' | 'sample' | 'ticks'> &
  Readonly<{
    /** 指定当前图例采用连续色带形态 */
    kind: typeof LegendContentKind.Ramp;
    /** 可选的单个 `LegendTitle`、必填且唯一的 `LegendRamp` 以及按声明顺序排列的若干 `LegendTick` 标记组件（允许用 `Fragment` 分组） */
    children?: ReactNode;
  }>;

/** 图例组件 `Legend` 的属性配置联合类型，按 `kind` 判别离散条目形态（`LegendItemsFormProps`）与连续色带形态（`LegendRampFormProps`） */
export type LegendProps = LegendItemsFormProps | LegendRampFormProps;

/**
 * 将离散条目形态的 `Legend` 属性与子标记组件转换为标准库图例输入结构
 * @param props 离散条目形态的图例属性
 * @param context 当前嵌入节点的场景收集上下文
 * @returns 包含标准 `InputLegend` 对象的封装结果
 */
const createItemsLegend = (props: LegendItemsFormProps, context: ReactInputEmbedContext) => {
  const { kind, children, direction, wrap, gap, sampleGap, sampleAlign, ...legend } = props;
  const converted = convertLegendItemsChildren(children, context);

  return {
    input: {
      ...legend,
      ...(converted.title === undefined ? {} : { title: converted.title }),
      content: {
        kind,
        items: converted.items,
        ...(direction === undefined ? {} : { direction }),
        ...(wrap === undefined ? {} : { wrap }),
        ...(gap === undefined ? {} : { gap }),
        ...(sampleGap === undefined ? {} : { sampleGap }),
        ...(sampleAlign === undefined ? {} : { sampleAlign }),
      },
    } satisfies InputLegend,
  };
};

/**
 * 将连续色带形态的 `Legend` 属性与子标记组件转换为标准库图例输入结构
 * @param props 连续色带形态的图例属性
 * @param context 当前嵌入节点的场景收集上下文
 * @returns 包含标准 `InputLegend` 对象的封装结果
 */
const createRampLegend = (props: LegendRampFormProps, context: ReactInputEmbedContext) => {
  const { kind, children, direction, sampleGap, ...legend } = props;
  const converted = convertLegendRampChildren(children, context);

  return {
    input: {
      ...legend,
      ...(converted.title === undefined ? {} : { title: converted.title }),
      content: {
        kind,
        sample: converted.sample,
        ticks: converted.ticks,
        ...(direction === undefined ? {} : { direction }),
        ...(sampleGap === undefined ? {} : { sampleGap }),
      },
    } satisfies InputLegend,
  };
};

/**
 * 按 `kind` 分发收集 `Legend` 的子标记组件并组装为标准库图例输入结构
 * @param props `Legend` 元素上声明的原始属性对象
 * @param context 当前嵌入节点的场景收集上下文
 * @returns 可交由 `legendInputEmbedAdapter` 降级的 `InputLegend` 数据
 */
const createLegendInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const collected =
    (props as LegendProps).kind === LegendContentKind.Items
      ? createItemsLegend(props as LegendItemsFormProps, context)
      : createRampLegend(props as LegendRampFormProps, context);
  return collected.input;
};

const LegendComponent: FC<LegendProps> = () => null;

/**
 * 绘制结构化图例的声明式无头组件，对应 `@retikz/standard/presentation` 的 `legend` 复合图元
 * @description 通过 `kind` 显式区分两种互斥形态：
 * - 离散条目形态（`LegendContentKind.Items`）：在 `children` 中组合可选的单个 `LegendTitle` 与若干 `LegendItem`
 * - 连续色带形态（`LegendContentKind.Ramp`）：在 `children` 中组合可选的单个 `LegendTitle`、必填且唯一的 `LegendRamp` 与若干 `LegendTick`
 */
export const Legend = LegendComponent as StandardEmbeddableComponent<LegendProps>;

Legend.displayName = StandardDisplayName.Legend;
Legend.isTier2Embeddable = true;
Legend.inputEmbedAdapter = legendInputEmbedAdapter;
Legend.createInputEmbedProps = createLegendInput;
