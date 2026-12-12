import type { IRChartPlotExtension, IRChartSource } from '@retikz/chart';
import type { InputChartCoordinate } from '@retikz/chart-vanilla';
import type { IRScene } from '@retikz/core';
import type { DataRecord } from '@retikz/data';
import type { PreparedPlotData } from '@retikz/plot';
import { collectPlotExtensionAuthoring, usePlotThemeDefinitions } from '@retikz/plot-react';
import { Layout } from '@retikz/react';
import type { InputEmbedAdapter } from '@retikz/vanilla';
import type { FC, ReactNode } from 'react';
import { createElement, useMemo } from 'react';

import type {
  ChartDataProps,
  ChartDataRuntimeProps,
  ChartDeclarationPath,
  ChartExtensionProps,
  ChartLayoutProps,
  ChartPanelProps,
  ChartThemeDefinitionsProps,
  CollectedChartDeclaration,
  CollectedChartDeclarations,
  InputEmbeddableChartComponent,
} from '../_shared';
import {
  assertChartExtensionChildren,
  mergeThemeDefinitions,
  prepareStandaloneChartDeclarations,
  useChartThemeDefinitions,
} from '../_shared';
import { RetikzChartReactError } from '../error';
import { mergeAmbientPlotThemeDefinitions, mergePlotRuntimeLowerOptions } from './helpers';

/**
 * 各具体图表 React 组件共用的根级属性
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 */
export type TypedChartCommonProps<TSource extends IRChartSource> = ChartPanelProps &
  ChartThemeDefinitionsProps &
  Pick<TSource, 'id' | 'background' | 'defaultChart' | 'dataExecution'> &
  ChartDataRuntimeProps &
  Readonly<{
    /** 宿主 Scene 的 Core 主题配置 */
    theme?: IRScene['theme'];
    /** 图表引用的数据源名称及可选字段模型 */
    data?: TSource['data'];
    /** 图表外层布局配置（宽高、内边距与槽位间距） */
    layout?: TSource['layout'];
    /** 图表根级坐标系选择，与 `<ChartCoordinate>` 子声明互斥 */
    coordinate?: InputChartCoordinate;
    /** 图表展示区域配置（标题、副标题、注释、来源），与对应展示子声明按槽位互斥 */
    presentation?: TSource['presentation'];
    /** 当前图表的配方配置（`chartType` 由组件身份确定），与对应配方子声明按槽位互斥 */
    recipe?: Partial<Omit<TSource['recipe'], 'chartType'>>;
    /** 显式补充的 Plot 级配置片段，与 `<ChartExtension>` 子声明互斥 */
    plotExtension?: TSource['plotExtension'];
    /** 声明式子组件（数据、布局、坐标系、展示文本、配方字段映射、属性、图元与 Plot 扩展） */
    children?: ReactNode;
  }>;

type InputChartFactory = Readonly<{
  rows?: Array<DataRecord>;
  preparedData?: PreparedPlotData;
  coordinate?: InputChartCoordinate;
  encodings: unknown;
  properties?: unknown;
  guides?: unknown;
  marks?: ReadonlyArray<unknown>;
}>;

type PlotExtensionAuthoringContext = Parameters<typeof collectPlotExtensionAuthoring>[1];

type TypedChartDeclarations<TInput extends InputChartFactory> = CollectedChartDeclarations &
  Readonly<{
    encodings?: CollectedChartDeclaration<TInput['encodings']>;
    properties?: CollectedChartDeclaration<NonNullable<TInput['properties']>>;
    marks?: ReadonlyArray<NonNullable<TInput['marks']>[number]>;
    presentation: Partial<Record<'title' | 'subtitle' | 'note' | 'source', unknown>>;
  }>;

type TypedChartRootRecipe<TInput extends InputChartFactory> = Readonly<{
  encodings?: TInput['encodings'];
  properties?: TInput['properties'];
  guides?: TInput['guides'];
  marks?: TInput['marks'];
}>;

const plotExtensionContextOf = (
  data: ChartDataProps,
  extension: IRChartPlotExtension | undefined,
  extensionPath: ChartDeclarationPath,
): PlotExtensionAuthoringContext => {
  const extensionPropPath = (path: ChartDeclarationPath, prop: string): ChartDeclarationPath => [
    ...path,
    'props',
    prop,
  ];

  return {
    data: { reference: data.reference ?? 'chart.data', ...(data.model === undefined ? {} : { model: data.model }) },
    ...(data.model === undefined ? {} : { model: data.model }),
    ...(extension?.scales === undefined
      ? {}
      : { scales: { value: extension.scales, path: extensionPropPath(extensionPath, 'scales') } }),
    ...(extension?.composition === undefined
      ? {}
      : { composition: { value: extension.composition, path: extensionPropPath(extensionPath, 'composition') } }),
    ...(extension?.guides === undefined
      ? {}
      : { guides: { value: extension.guides, path: extensionPropPath(extensionPath, 'guides') } }),
    ...(extension?.marks === undefined
      ? {}
      : { marks: { value: extension.marks, path: extensionPropPath(extensionPath, 'marks') } }),
    ...(extension?.transform === undefined ? {} : { dataTransforms: extension.transform }),
  };
};

const extensionPartsOf = (
  declaration: CollectedChartDeclaration<ChartExtensionProps> | undefined,
): Readonly<{
  children?: ReactNode;
  extension?: IRChartPlotExtension;
  path: ChartDeclarationPath;
}> => {
  if (declaration === undefined) return { path: ['children'] };

  const { children, ...extension } = declaration.props;

  return {
    ...(children === undefined ? {} : { children }),
    ...(Object.keys(extension).length === 0 ? {} : { extension }),
    path: declaration.path,
  };
};

const rootDeclarationConflictError = (slot: string, declaration: string): RetikzChartReactError =>
  new RetikzChartReactError(
    `chart react: ${slot} cannot be provided by both the concrete Chart root prop and ${declaration}`,
  );

const presentationOf = (
  rootPresentation: IRChartSource['presentation'] | undefined,
  declarationPresentation: TypedChartDeclarations<InputChartFactory>['presentation'],
): Partial<Record<'title' | 'subtitle' | 'note' | 'source', unknown>> => {
  const presentation: Partial<Record<'title' | 'subtitle' | 'note' | 'source', unknown>> = {};

  for (const slot of ['title', 'subtitle', 'note', 'source'] as const) {
    const hasRootSlot = rootPresentation !== undefined && Object.hasOwn(rootPresentation, slot);
    const hasDeclarationSlot = Object.hasOwn(declarationPresentation, slot);
    if (hasRootSlot && hasDeclarationSlot) {
      throw rootDeclarationConflictError(`presentation.${slot}`, `<Chart${slot[0].toUpperCase()}${slot.slice(1)}>`);
    }

    const value = hasRootSlot ? rootPresentation[slot] : declarationPresentation[slot];
    if (value !== undefined) presentation[slot] = value;
  }

  return presentation;
};

/**
 * 合并具体图表的 React 根属性与子声明，校验互斥槽位并组装对应的 Vanilla 输入对象
 * @template TProps 具体图表 React 组件接受的属性类型
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @template TInput 交给 Vanilla 工厂函数与嵌入适配器的领域输入类型
 * @param props 具体图表组件的根属性
 * @param declarations 从 `props.children` 收集到的全部子声明结果
 * @param encodingsDeclarationName 当前图表对应的字段映射声明组件名，用于缺失报错提示
 * @returns 规范化后交给 Vanilla 适配器的图表输入对象
 * @throws {RetikzChartReactError} 当同一槽位同时由根属性与子声明提供、缺少运行时数据或缺少必填字段映射时抛出
 */
export const createTypedChartInput = <
  TProps extends TypedChartCommonProps<TSource>,
  TSource extends IRChartSource,
  TInput extends InputChartFactory,
>(
  props: TProps,
  declarations: TypedChartDeclarations<TInput>,
  encodingsDeclarationName: string,
): TInput => {
  const assertEmbeddedChartLayout = (declaration: CollectedChartDeclaration<ChartLayoutProps> | undefined): void => {
    if (declaration === undefined) return;

    const unsupportedDimensions = (['width', 'height'] as const).filter(dimension =>
      Object.hasOwn(declaration.props, dimension),
    );
    if (unsupportedDimensions.length === 0) return;

    throw new RetikzChartReactError(
      `chart react: embedded Chart does not support ChartLayout ${unsupportedDimensions.join(', ')}; move host dimensions to the outer <Layout>`,
    );
  };

  const plotExtensionOf = (
    extension: IRChartPlotExtension | undefined,
    fragment: ReturnType<typeof collectPlotExtensionAuthoring>['fragment'] | undefined,
  ): IRChartPlotExtension | undefined => {
    if (fragment === undefined) return extension;

    const passive = {
      ...(extension?.defaultPlot === undefined ? {} : { defaultPlot: extension.defaultPlot }),
      ...(extension?.plotRules === undefined ? {} : { plotRules: extension.plotRules }),
      ...(extension?.meta === undefined ? {} : { meta: extension.meta }),
    };
    const combined = { ...passive, ...fragment };

    return Object.keys(combined).length === 0 ? undefined : combined;
  };

  const {
    id,
    background,
    defaultChart,
    theme,
    rows: rootRows,
    data: rootData,
    layout: rootLayout,
    coordinate: rootCoordinate,
    presentation: rootPresentation,
    recipe,
    plotExtension: rootPlotExtension,
    panel,
    chartThemeDefinitions,
    lowerOptions,
    preparedData,
    dataExecution,
  } = props;
  const rootRecipe = recipe as TypedChartRootRecipe<TInput> | undefined;
  const hasRootData =
    Object.hasOwn(props, 'rows') || Object.hasOwn(props, 'data') || Object.hasOwn(props, 'preparedData');
  const hasRootLayout = Object.hasOwn(props, 'layout');
  const hasRootCoordinate = Object.hasOwn(props, 'coordinate');
  const hasRootPlotExtension = Object.hasOwn(props, 'plotExtension');
  const hasRootEncodings = rootRecipe !== undefined && Object.hasOwn(rootRecipe, 'encodings');
  const hasRootProperties = rootRecipe !== undefined && Object.hasOwn(rootRecipe, 'properties');
  const hasRootMarks = rootRecipe !== undefined && Object.hasOwn(rootRecipe, 'marks');

  if (hasRootData && declarations.data !== undefined) {
    throw rootDeclarationConflictError('data', '<ChartData>');
  }

  if (hasRootLayout && declarations.layout !== undefined) {
    throw rootDeclarationConflictError('layout', '<ChartLayout>');
  }

  if (hasRootCoordinate && declarations.coordinate !== undefined) {
    throw rootDeclarationConflictError('coordinate', '<ChartCoordinate>');
  }

  if (hasRootPlotExtension && declarations.extension !== undefined) {
    throw rootDeclarationConflictError('plotExtension', '<ChartExtension>');
  }

  if (hasRootEncodings && declarations.encodings !== undefined) {
    throw rootDeclarationConflictError('recipe.encodings', 'the chartType encodings declaration');
  }

  if (hasRootProperties && declarations.properties !== undefined) {
    throw rootDeclarationConflictError('recipe.properties', 'the chartType properties declaration');
  }

  if (hasRootMarks && declarations.marks !== undefined) {
    throw rootDeclarationConflictError('recipe.marks', 'a chartType mark declaration');
  }

  assertEmbeddedChartLayout(declarations.layout);
  if (!hasRootData && declarations.data === undefined) {
    throw new RetikzChartReactError('chart react: ChartData must appear exactly once');
  }

  const rows = hasRootData ? rootRows : declarations.data?.props.rows;
  if (rows === undefined && preparedData === undefined) {
    throw new RetikzChartReactError(
      'chart react: runtime rows are required from the concrete Chart root or <ChartData>',
    );
  }

  const data = hasRootData
    ? {
        rows: rows ?? [],
        ...(rootData?.reference === undefined ? {} : { reference: rootData.reference }),
        ...(rootData?.model === undefined ? {} : { model: rootData.model }),
      }
    : declarations.data?.props;
  if (data === undefined) {
    throw new RetikzChartReactError(
      'chart react: runtime rows are required from the concrete Chart root or <ChartData>',
    );
  }

  const encodings = hasRootEncodings ? rootRecipe.encodings : declarations.encodings?.props;
  if (encodings === undefined) {
    if (!hasRootData && recipe === undefined) {
      throw new RetikzChartReactError(`chart react: ${encodingsDeclarationName} must appear exactly once`);
    }

    throw new RetikzChartReactError(
      'chart react: recipe encodings are required from the concrete Chart root or the chartType encodings declaration',
    );
  }

  const properties = hasRootProperties ? rootRecipe.properties : declarations.properties?.props;
  const guides = rootRecipe?.guides;
  const marks = hasRootMarks ? rootRecipe.marks : declarations.marks;
  const extensionParts = extensionPartsOf(declarations.extension);
  assertChartExtensionChildren(extensionParts.children);

  const plotAuthoring =
    declarations.extension !== undefined
      ? collectPlotExtensionAuthoring(
          extensionParts.children,
          plotExtensionContextOf(data, extensionParts.extension, extensionParts.path),
        )
      : undefined;
  const declaredPlotExtension = plotExtensionOf(extensionParts.extension, plotAuthoring?.fragment);
  const effectivePlotExtension = hasRootPlotExtension ? rootPlotExtension : declaredPlotExtension;
  const effectiveLowerOptions = mergePlotRuntimeLowerOptions(lowerOptions, plotAuthoring?.runtime ?? {});

  const presentation = presentationOf(rootPresentation, declarations.presentation);
  const effectiveLayout = hasRootLayout ? rootLayout : declarations.layout?.props.layout;
  const effectiveCoordinate = hasRootCoordinate ? rootCoordinate : declarations.coordinate?.props.coordinate;

  const input = {
    ...(preparedData === undefined ? { rows: data.rows } : { preparedData }),
    ...(dataExecution === undefined ? {} : { dataExecution }),
    ...(data.reference === undefined ? {} : { dataRef: data.reference }),
    ...(data.model === undefined ? {} : { dataModel: data.model }),
    ...(effectiveLayout === undefined ? {} : { layout: effectiveLayout }),
    ...(effectiveCoordinate === undefined ? {} : { coordinate: effectiveCoordinate }),
    ...(id === undefined ? {} : { id }),
    ...(background === undefined ? {} : { background }),
    ...(defaultChart === undefined ? {} : { defaultChart }),
    ...(theme === undefined ? {} : { theme }),
    ...(effectivePlotExtension === undefined ? {} : { plotExtension: effectivePlotExtension }),
    ...(panel === undefined ? {} : { panel }),
    ...(chartThemeDefinitions === undefined ? {} : { chartThemeDefinitions }),
    ...(effectiveLowerOptions === undefined ? {} : { lowerOptions: effectiveLowerOptions }),
    ...(presentation.title === undefined ? {} : { title: presentation.title }),
    ...(presentation.subtitle === undefined ? {} : { subtitle: presentation.subtitle }),
    ...(presentation.note === undefined ? {} : { note: presentation.note }),
    ...(presentation.source === undefined ? {} : { source: presentation.source }),
    encodings,
    ...(properties === undefined ? {} : { properties }),
    ...(guides === undefined ? {} : { guides }),
    ...(marks === undefined ? {} : { marks }),
  } as TInput;

  return input;
};

/**
 * 创建支持独立渲染与嵌入外层 `<Layout>` 的具体图表 React 组件
 * @template TProps 具体图表 React 组件接受的属性类型
 * @template TSource 当前 chartType 的精确 Chart Source IR 类型
 * @template TInput 交给 Vanilla 嵌入适配器的领域输入类型
 * @param displayName 组件的 `displayName`
 * @param createInput 将 React 属性与子声明转换为 Vanilla 输入的函数
 * @param adapter 当前图表对应的同步 `InputEmbed` 适配器
 * @returns 可独立渲染也可作为 Tier 2 嵌入节点的 React 图表组件
 */
export const createTypedChartComponent = <
  TProps extends TypedChartCommonProps<TSource>,
  TSource extends IRChartSource,
  TInput,
>(
  displayName: string,
  createInput: (props: TProps) => TInput,
  adapter: InputEmbedAdapter<TInput>,
): InputEmbeddableChartComponent<TProps, TInput, InputEmbedAdapter<TInput>> => {
  const Component: FC<TProps> = props => {
    const { children, layout, lowerOptions, chartThemeDefinitions } = props;
    const ambientThemeDefinitions = useChartThemeDefinitions();
    const ambientPlotThemeDefinitions = usePlotThemeDefinitions();
    const effectiveProps = useMemo<TProps>(() => {
      const effectiveThemeDefinitions = mergeThemeDefinitions(chartThemeDefinitions, ambientThemeDefinitions);
      const effectiveLowerOptions = mergeAmbientPlotThemeDefinitions(lowerOptions, ambientPlotThemeDefinitions);

      return {
        ...props,
        ...(effectiveThemeDefinitions === undefined ? {} : { chartThemeDefinitions: effectiveThemeDefinitions }),
        ...(effectiveLowerOptions === undefined ? {} : { lowerOptions: effectiveLowerOptions }),
      };
    }, [ambientPlotThemeDefinitions, ambientThemeDefinitions, chartThemeDefinitions, lowerOptions, props]);
    const standalone = prepareStandaloneChartDeclarations(children, layout);
    const embeddedProps = { ...effectiveProps, children: standalone.children } as TProps;

    return createElement(Layout, {
      theme: props.theme,
      ...standalone.host,
      children: createElement(Component, embeddedProps),
    });
  };

  const chart = Component as unknown as InputEmbeddableChartComponent<TProps, TInput, InputEmbedAdapter<TInput>>;
  chart.displayName = displayName;
  chart.isTier2Embeddable = true;
  chart.inputEmbedAdapter = adapter;
  chart.createInputEmbedProps = props => createInput(props as TProps);

  return chart;
};
