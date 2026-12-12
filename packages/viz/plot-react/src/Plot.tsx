import type {
  FieldSourcePathMap,
  ExternalDatasets,
  DataRecord,
  IRDataModel,
  IRDataTransformDeclaration,
} from '@retikz/data';
import type { AssertEqual, RequireExactlyOne } from '@retikz/foundation';
import { readPreparedPlotLineage, preparePlotLineageData } from '@retikz/plot';
import type {
  IRPlot,
  PlotsLoweringOptions,
  PlotHostLineageMetadata,
  PlotLineageOptions,
  PlotLineageRun,
  PreparedPlotData,
} from '@retikz/plot';
import type {
  InputPlotCoordinate,
  InputPlotEmbed,
  InputPlotPanel,
  MarkTransformShortcutDefinition,
} from '@retikz/plot-vanilla';
import { plotInputEmbedAdapter } from '@retikz/plot-vanilla';
import type { LayoutProps } from '@retikz/react';
import { Layout } from '@retikz/react';
import type { FC, ReactNode } from 'react';
import { useMemo } from 'react';

import { PlotDisplayName } from './display-name';
import { RetikzPlotReactError } from './error';
import { resolvePlotAuthoring } from './plot-runtime';
import { usePlotThemeDefinitions } from './theme-context';

/** <Plot> 作为 Layout 子面板时可直接承接的 Scope 输入 */
export type PlotPanelProps = InputPlotPanel;

type PlotLayoutHostProps = Pick<LayoutProps, 'className' | 'style' | 'renderer'> &
  Pick<NonNullable<LayoutProps['compile']>, 'themeDefinitions'>;

/** React `<Plot>` 暴露的运行时图元血缘属性 */
export type PlotLineageProps = {
  /** 图元血缘采集开关与配置 */
  lineage?: false | PlotLineageOptions;
  /** 宿主侧查询、AI 或权限元数据 */
  hostLineageMetadata?: PlotHostLineageMetadata;
  /** 渲染成功后接收图元血缘产物的回调 */
  onLineage?: (lineage: PlotLineageRun) => void;
};

type PlotStandaloneProps = PlotLayoutHostProps & PlotLineageProps;

/** Plot standalone 入口消费且 embedded 不支持的字段 */
const PLOT_STANDALONE_PROP_KEYS = [
  'className',
  'style',
  'renderer',
  'themeDefinitions',
  'lineage',
  'hostLineageMetadata',
  'onLineage',
] as const satisfies ReadonlyArray<keyof PlotStandaloneProps>;

type PlotStandalonePropKeysCheck = AssertEqual<(typeof PLOT_STANDALONE_PROP_KEYS)[number], keyof PlotStandaloneProps>;

const plotStandalonePropKeysCheck: PlotStandalonePropKeysCheck = true;
void plotStandalonePropKeysCheck;

/** `<Plot>` 两条入口共享的展示属性与下沉选项 */
export type PlotCommonProps = PlotStandaloneProps &
  PlotPanelProps &
  Pick<IRPlot, 'width' | 'height'> &
  PlotsLoweringOptions & {
    /** 根级数据执行配置；`spec` 已声明时不能重复提供 */
    dataExecution?: IRPlot['dataExecution'];
  };

/** Plot 级主题覆盖属性 */
export type PlotThemeProps = {
  /** Plot 视觉默认值的稀疏覆盖 */
  defaultPlot?: IRPlot['defaultPlot'];
  /** 按坐标轴维度应用的有序样式覆盖规则 */
  plotRules?: IRPlot['plotRules'];
};

/** 传入已完成 `IRPlot` 规范时的 `<Plot>` 属性 */
export type PlotIRProps = PlotCommonProps &
  PlotThemeProps &
  RequireExactlyOne<{
    /** 按数据引用名索引的外部行数据集，与 `preparedData` 互斥 */
    datasets: ExternalDatasets;
    /** 与当前 `spec` 匹配的已完成数据计算结果，与 `datasets` 互斥 */
    preparedData: PreparedPlotData;
  }> & {
    /** 完整的 `IRPlot` 根节点 */
    spec: IRPlot;
    /** 互斥占位字段，`spec` 入口禁止同时传入 `children` */
    children?: never;
  };

/** 使用 React 组合 DSL 编写 Plot 时的 `<Plot>` 属性 */
export type PlotDslProps = PlotCommonProps &
  PlotThemeProps & {
    /** 互斥占位字段，组合 DSL 入口禁止同时传入 `spec` */
    spec?: never;
    /** 面板身份标识，兼作嵌入式 DSL 的默认数据集引用名 */
    id?: string;
    /** 嵌入式 DSL 使用的显式数据集引用名 */
    dataRef?: string;
    /** 运行时数据行 */
    rows: Array<DataRecord>;
    /** 互斥占位字段，行数据 DSL 入口不接受 `preparedData` */
    preparedData?: never;
    /** 图元、比例尺、坐标轴、图例与组合布局等 React 子声明 */
    children: ReactNode;
    /** 字段名与字段类型模型 */
    model?: IRDataModel;
    /** 逻辑字段到物理数据路径的映射 */
    fieldMap?: FieldSourcePathMap;
    /** 坐标系输入 */
    coordinate?: InputPlotCoordinate;
    /** Plot 组合布局输入 */
    composition?: IRPlot['composition'];
    /** 装配在子声明之前执行的根级数据变换 */
    dataTransforms?: Array<IRDataTransformDeclaration>;
    /** 将特定图元形态转换为根级数据变换的简写扩展 */
    markTransformShortcuts?: Array<MarkTransformShortcutDefinition>;
  };

/** `<Plot>` 组件属性，`spec` 入口与组合 DSL 入口二选一 */
export type PlotProps = PlotIRProps | PlotDslProps;

/** 从 React 面板 props 组装 Plot Vanilla Input 的 Scope 部分 */
const createPlotPanelInput = (props: PlotPanelProps): InputPlotPanel | undefined => {
  const { position, transforms, zIndex, clip, theme } = props;
  if (
    position === undefined &&
    transforms === undefined &&
    zIndex === undefined &&
    clip === undefined &&
    theme === undefined
  ) {
    return undefined;
  }

  return {
    ...(position === undefined ? {} : { position }),
    ...(transforms === undefined ? {} : { transforms }),
    ...(zIndex === undefined ? {} : { zIndex }),
    ...(clip === undefined ? {} : { clip }),
    ...(theme === undefined ? {} : { theme }),
  };
};

/** 将 React Plot props 收敛为由 Plot Vanilla adapter 消费的 Input */
const createPlotInput = (props: Readonly<Record<string, unknown>>): InputPlotEmbed => {
  const plotProps = props as PlotProps;
  const unsupportedStandaloneProps = PLOT_STANDALONE_PROP_KEYS.filter(key => Object.hasOwn(plotProps, key));
  if (unsupportedStandaloneProps.length > 0) {
    throw new RetikzPlotReactError(
      `plot react: embedded Plot does not support standalone props: ${unsupportedStandaloneProps.join(', ')}; move Layout host props to the outer <Layout> and remove standalone lineage props`,
    );
  }

  const authored = resolvePlotAuthoring(plotProps, { embedded: true });
  const panel = createPlotPanelInput(plotProps);

  return {
    ...authored,
    ...(panel === undefined ? {} : { panel }),
  };
};

type InputEmbeddablePlotComponent = FC<PlotProps> & {
  isTier2Embeddable: true;
  inputEmbedAdapter: typeof plotInputEmbedAdapter;
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>) => InputPlotEmbed;
  displayName?: string;
};

/** Plot React 组件 */
const PlotContent: FC<InputPlotEmbed> = () => null;

const EmbeddablePlotContent = Object.assign(PlotContent, {
  isTier2Embeddable: true as const,
  inputEmbedAdapter: plotInputEmbedAdapter,
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>) => props,
});

const DEFAULT_LINEAGE: PlotLineageOptions = {};

const PlotComponent: FC<PlotProps> = props => {
  const { className, style, renderer, themeDefinitions, onLineage, definitions, lineage, hostLineageMetadata } = props;
  const ambientPlotThemeDefinitions = usePlotThemeDefinitions();
  const effectiveProps = useMemo(() => {
    if (ambientPlotThemeDefinitions === undefined) return props;
    const explicit = definitions?.plotThemeDefinitions;
    return {
      ...props,
      definitions: {
        ...definitions,
        plotThemeDefinitions:
          explicit === undefined ? ambientPlotThemeDefinitions : [...ambientPlotThemeDefinitions, ...explicit],
      },
    };
  }, [ambientPlotThemeDefinitions, definitions, props]);
  const authored = useMemo(() => resolvePlotAuthoring(effectiveProps), [effectiveProps]);
  const panel = createPlotPanelInput(effectiveProps);
  const request = onLineage && lineage !== false ? (lineage ?? DEFAULT_LINEAGE) : undefined;
  const prepared = useMemo(() => {
    if (authored.preparedData !== undefined) return authored.preparedData;
    if (request === undefined || request.data?.sink !== undefined) return undefined;
    return preparePlotLineageData(authored.spec, authored.datasets, authored.lowerOptions, request.data ?? {});
  }, [authored, request]);
  const notifyLineage = useMemo(() => {
    if (request === undefined || onLineage === undefined) return undefined;
    // 宿主可重复发布同一作者输入的成功帧，同一观察者仅交付一次该请求的溯源
    let delivered = false;
    return () => {
      if (delivered) return;
      delivered = true;
      const data =
        prepared ??
        preparePlotLineageData(authored.spec, authored.datasets ?? {}, authored.lowerOptions, request.data ?? {});
      onLineage(readPreparedPlotLineage(authored.spec, data, { lineage: request, hostLineageMetadata }));
    };
  }, [request, onLineage, prepared, authored, hostLineageMetadata]);
  const content: InputPlotEmbed =
    prepared === undefined
      ? authored
      : { spec: authored.spec, lowerOptions: authored.lowerOptions, preparedData: prepared };

  return (
    <Layout
      className={className}
      style={style}
      renderer={renderer}
      compile={{ themeDefinitions }}
      onCompileResult={notifyLineage}
    >
      <EmbeddablePlotContent {...content} {...(panel === undefined ? {} : { panel })} />
    </Layout>
  );
};

/** Plot React 绘图组件，支持独立渲染或嵌入 `<Layout>` 场景 */
export const Plot = PlotComponent as InputEmbeddablePlotComponent;

Plot.displayName = PlotDisplayName.Plot;
Plot.isTier2Embeddable = true;
Plot.inputEmbedAdapter = plotInputEmbedAdapter;
Plot.createInputEmbedProps = createPlotInput;
