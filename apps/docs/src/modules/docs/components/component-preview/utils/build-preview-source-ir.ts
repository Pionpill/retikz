import type { IRChartSource } from '@retikz/chart';
import { CHART_NAMESPACE } from '@retikz/chart';
import { LineChart, SlopeChart } from '@retikz/chart-react/line';
import type { LineChartProps, SlopeChartProps } from '@retikz/chart-react/line';
import type {
  BubbleChartProps,
  ConnectedScatterChartProps,
  RangedDotChartProps,
  RegressionChartProps,
  ScatterChartProps,
  StripChartProps,
} from '@retikz/chart-react/point';
import {
  BubbleChart,
  ConnectedScatterChart,
  RangedDotChart,
  RegressionChart,
  ScatterChart,
  StripChart,
} from '@retikz/chart-react/point';
import type { IRLineChart, IRSlopeChart } from '@retikz/chart/line';
import type {
  IRBubbleChart,
  IRConnectedScatterChart,
  IRRangedDotChart,
  IRRegressionChart,
  IRScatterChart,
  IRStripChart,
} from '@retikz/chart/point';
import type { IRChild, IRScene, IRScope } from '@retikz/core';
import { branchDiagramEmbedKind, normalizeBranchDiagram } from '@retikz/diagram-vanilla/branch';
import type { InputBranchDiagram } from '@retikz/diagram-vanilla/branch';
import type { InputFlowDiagram } from '@retikz/diagram-vanilla/flow';
import { flowDiagramEmbedKind, normalizeFlowDiagram } from '@retikz/diagram-vanilla/flow';
import type { InputGraphChild, InputGraphMember } from '@retikz/graph-vanilla';
import {
  entityEmbedKind,
  graphEmbedKind,
  groupEmbedKind,
  normalizeEntity,
  normalizeGraph,
  normalizeGroup,
  normalizeRelation,
  relationEmbedKind,
} from '@retikz/graph-vanilla';
import type { AnyInputEmbed, InputEmbedAdapter, InputChild, InputScope, InputScene } from '@retikz/vanilla';
import { embed, normalizeNode, normalizePath, normalizeScene, scene } from '@retikz/vanilla';
import type { FC, ReactNode } from 'react';
import { Fragment, isValidElement } from 'react';

import { previewEmbedPropsOf } from './preview-embed';

type TypedChartSource =
  | IRSlopeChart
  | IRLineChart
  | IRScatterChart
  | IRBubbleChart
  | IRConnectedScatterChart
  | IRRangedDotChart
  | IRRegressionChart
  | IRStripChart;

type TypedChartComponent<TProps, TInput> = FC<TProps> & {
  inputEmbedAdapter: InputEmbedAdapter<TInput>;
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>) => TInput;
};

const GRAPH_DEFINITION_OPTION_KEYS = new Set([
  'diagramThemeDefinitions',
  'flowThemeDefinitions',
  'flowLayouts',
  'defaultFlowLayout',
  'entityRoles',
  'entityKinds',
  'entityPredicates',
  'relationRoles',
  'relationKinds',
  'relationPredicates',
  'graphThemeDefinitions',
]);

const sourcePropsOf = (props: unknown): Record<string, unknown> =>
  Object.fromEntries(
    Object.entries(props as Readonly<Record<string, unknown>>).filter(
      ([key]) => !GRAPH_DEFINITION_OPTION_KEYS.has(key),
    ),
  );

const graphInputChildrenOf = (value: unknown): ReadonlyArray<InputGraphChild> | undefined => {
  if (typeof value !== 'object' || value === null || !('children' in value)) return undefined;
  const children = (value as Readonly<{ children?: unknown }>).children;
  return Array.isArray(children) ? (children as ReadonlyArray<InputGraphChild>) : undefined;
};

const graphChildrenOf = (value: IRChild | undefined): ReadonlyArray<IRChild> | undefined => {
  if (value === undefined || !('namespace' in value) || !('children' in value)) {
    return undefined;
  }

  return value.children as ReadonlyArray<IRChild>;
};

const isInputGraphEmbed = (child: InputGraphChild): child is AnyInputEmbed =>
  !('namespace' in child) && child.type === 'embed';

const sourceCoreChildOf = (
  input: Exclude<InputChild, AnyInputEmbed>,
  runtime: IRChild | undefined,
  chartSources: ReadonlyArray<TypedChartSource>,
  chartIndex: { value: number },
): IRChild => {
  if ('namespace' in input) return input;
  if (input.type === 'coordinate') return input;
  if (input.type === 'node') {
    return normalizeNode(input);
  }

  if (input.type === 'scope') {
    const scopeInput: InputScope = input;
    const { children, authoring: _authoring, ...scope } = scopeInput;
    void _authoring;
    const runtimeChildren = runtime?.type === 'scope' && Array.isArray(runtime.children) ? runtime.children : undefined;

    return {
      ...scope,
      children: children.map((child, index) =>
        sourceChildOf(child, runtimeChildren?.[index], chartSources, chartIndex),
      ),
    };
  }

  if ('way' in input && input.way !== undefined) return normalizePath(input);
  if (input.children !== undefined) return normalizePath({ ...input, children: input.children });
  return input;
};

const sourceGraphChildrenOf = (
  children: ReadonlyArray<InputGraphChild> | undefined,
  runtime: IRChild | undefined,
  chartSources: ReadonlyArray<TypedChartSource>,
  chartIndex: { value: number },
): ReadonlyArray<IRChild> | undefined => {
  if (children === undefined) return undefined;
  const runtimeChildren = graphChildrenOf(runtime);
  return children.map((child, index) => sourceGraphChildOf(child, runtimeChildren?.[index], chartSources, chartIndex));
};

const sourceGraphMemberOf = (
  input: InputGraphMember,
  runtime: IRChild | undefined,
  chartSources: ReadonlyArray<TypedChartSource>,
  chartIndex: { value: number },
): IRChild => {
  switch (input.type) {
    case 'graph': {
      const children = sourceGraphChildrenOf(input.children, runtime, chartSources, chartIndex);
      return normalizeGraph({ ...input, ...(children === undefined ? {} : { children }) });
    }
    case 'group': {
      const children = sourceGraphChildrenOf(input.children, runtime, chartSources, chartIndex);
      return normalizeGroup({ ...input, ...(children === undefined ? {} : { children }) });
    }
    case 'entity':
      return normalizeEntity(input);
    case 'relation':
      return normalizeRelation(input);
  }
};

const sourceGraphEmbedOf = (
  input: AnyInputEmbed,
  runtime: IRChild | undefined,
  chartSources: ReadonlyArray<TypedChartSource>,
  chartIndex: { value: number },
): IRChild | undefined => {
  const props = sourcePropsOf(input.props);

  switch (input.adapter.kind) {
    case branchDiagramEmbedKind:
      return normalizeBranchDiagram(props as InputBranchDiagram);
    case flowDiagramEmbedKind:
      return normalizeFlowDiagram(props as InputFlowDiagram);
    case graphEmbedKind:
      return sourceGraphMemberOf(
        { ...props, type: 'graph', children: graphInputChildrenOf(props) },
        runtime,
        chartSources,
        chartIndex,
      );
    case groupEmbedKind:
      return sourceGraphMemberOf(
        { ...props, type: 'group', children: graphInputChildrenOf(props) },
        runtime,
        chartSources,
        chartIndex,
      );
    case entityEmbedKind:
      return sourceGraphMemberOf({ ...props, type: 'entity' } as InputGraphMember, runtime, chartSources, chartIndex);
    case relationEmbedKind:
      return sourceGraphMemberOf({ ...props, type: 'relation' } as InputGraphMember, runtime, chartSources, chartIndex);
    default:
      return undefined;
  }
};

const sourceGraphChildOf = (
  input: InputGraphChild,
  runtime: IRChild | undefined,
  chartSources: ReadonlyArray<TypedChartSource>,
  chartIndex: { value: number },
): IRChild => {
  if (isInputGraphEmbed(input)) {
    if (
      [
        SlopeChart,
        LineChart,
        ScatterChart,
        BubbleChart,
        ConnectedScatterChart,
        RangedDotChart,
        RegressionChart,
        StripChart,
      ].some(component => input.adapter.kind === component.inputEmbedAdapter.kind)
    ) {
      const source = chartSources.at(chartIndex.value);
      chartIndex.value += 1;
      return source ?? runtime ?? (input as unknown as IRChild);
    }

    if (input.adapter.kind === 'standard.block') return normalizeScene(scene({ children: [input] })).ir.children[0];
    return sourceGraphEmbedOf(input, runtime, chartSources, chartIndex) ?? runtime ?? (input as unknown as IRChild);
  }

  if ('namespace' in input) return input;
  if (input.type === 'graph' || input.type === 'group' || input.type === 'entity' || input.type === 'relation') {
    return sourceGraphMemberOf(input, runtime, chartSources, chartIndex);
  }

  return sourceCoreChildOf(input, runtime, chartSources, chartIndex);
};

const sourceChildOf = (
  input: InputChild,
  runtime: IRChild | undefined,
  chartSources: ReadonlyArray<TypedChartSource>,
  chartIndex: { value: number },
): IRChild => sourceGraphChildOf(input, runtime, chartSources, chartIndex);

/** 从 typed Chart React component 的同一 Vanilla bridge 读取精简 Source IR */
const typedChartSourceOf = <TProps, TInput>(
  component: TypedChartComponent<TProps, TInput>,
  props: TProps,
): TypedChartSource => {
  const input = component.createInputEmbedProps(
    previewEmbedPropsOf(component, props as Readonly<Record<string, unknown>>),
  );
  const result = normalizeScene(scene({ children: [embed({ adapter: component.inputEmbedAdapter, props: input })] }));
  let node = result.ir.children[0];

  while (node.type === 'scope') node = (node as IRScope).children[0];
  if (!isPreviewChartSource(node)) throw new Error('Chart adapter must produce Chart Source IR');

  return node;
};

const sourceOf = (value: ReactNode): TypedChartSource | undefined => {
  if (!isValidElement(value)) return undefined;
  if (value.type === ScatterChart) {
    return typedChartSourceOf(ScatterChart, value.props as ScatterChartProps);
  }

  if (value.type === BubbleChart) {
    return typedChartSourceOf(BubbleChart, value.props as BubbleChartProps);
  }

  if (value.type === SlopeChart) return typedChartSourceOf(SlopeChart, value.props as SlopeChartProps);
  if (value.type === LineChart) return typedChartSourceOf(LineChart, value.props as LineChartProps);
  if (value.type === ConnectedScatterChart) {
    return typedChartSourceOf(ConnectedScatterChart, value.props as ConnectedScatterChartProps);
  }

  if (value.type === RangedDotChart) {
    return typedChartSourceOf(RangedDotChart, value.props as RangedDotChartProps);
  }

  if (value.type === RegressionChart) {
    return typedChartSourceOf(RegressionChart, value.props as RegressionChartProps);
  }

  if (value.type === StripChart) {
    return typedChartSourceOf(StripChart, value.props as StripChartProps);
  }

  return undefined;
};

/** 从 docs 执行的 React authoring tree 收集精确 typed Chart Source IR */
export const collectPreviewChartSources = (node: ReactNode): Array<TypedChartSource> => {
  const sources: Array<TypedChartSource> = [];

  const visit = (value: ReactNode): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }

    const source = sourceOf(value);
    if (source !== undefined) {
      sources.push(source);
      return;
    }

    if (!isValidElement(value)) return;
    if (value.type === Fragment) {
      visit(value.props.children as ReactNode);
      return;
    }

    visit(value.props.children as ReactNode);
  };

  visit(node);

  return sources;
};

/** 从文档预览的作者输入派生高层 Source IR，运行时包无需携带展示 sidecar */
export const buildPreviewSourceIR = (
  input: InputScene,
  runtime: IRScene,
  chartSources: ReadonlyArray<TypedChartSource>,
): IRScene => {
  const inputChildren = input.children;
  if (inputChildren.length !== runtime.children.length) return runtime;

  const chartIndex = { value: 0 };

  return {
    ...runtime,
    children: runtime.children.map((child, index) =>
      sourceChildOf(inputChildren[index], child, chartSources, chartIndex),
    ),
  };
};

/** Narrow chart source guard for callers that need to inspect the Source IR union */
export const isPreviewChartSource = (value: IRChild): value is TypedChartSource =>
  'namespace' in value && value.namespace === CHART_NAMESPACE && (value.type === 'point' || value.type === 'line');

export type PreviewChartSource = IRChartSource;
