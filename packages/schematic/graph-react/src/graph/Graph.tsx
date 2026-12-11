import type { GraphDefinitionOptions } from '@retikz/graph';
import type { GraphOptions, InputGraph } from '@retikz/graph-vanilla';
import { graphInputEmbedAdapter } from '@retikz/graph-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import { Layout } from '@retikz/react';
import type { FC, ReactNode } from 'react';
import { useId, useMemo } from 'react';

import { GraphDisplayName } from '../display-name';
import type { GraphEmbeddableComponent } from '../embeddable-component';
import { RetikzGraphReactError, RetikzGraphReactErrorCode } from '../errors';
import { useGraphThemeDefinitions } from '../theme-context';
import type { GraphLayoutHostProps } from './authoring';
import { collectGraphChildren, graphLayoutHostPropKeys, graphLayoutHostPropsOf } from './authoring';

export type { GraphLayoutHostProps } from './authoring';

/** `<Graph>` 组件属性，支持独立渲染时的 `<Layout>` 宿主属性与自定义 Graph 扩展定义 */
export type GraphProps = Omit<InputGraph, 'children'> &
  GraphDefinitionOptions &
  GraphLayoutHostProps &
  Readonly<{
    /** Graph 作用域内按声明顺序排列的 Core 或 Tier 2 子元素 */
    children?: ReactNode;
  }>;

type GraphInputCollection = Readonly<{
  input: GraphOptions;
}>;

/** 将 `<Graph>` 的 JSX 属性与子节点组装为 Vanilla `GraphOptions`，嵌入模式下禁止传入独立宿主属性 */
const collectGraphInput = (props: GraphProps, embedId: string, rejectHostProps: boolean): GraphInputCollection => {
  const unsupported = rejectHostProps ? graphLayoutHostPropKeys.filter(key => Object.hasOwn(props, key)) : [];
  if (rejectHostProps && unsupported.length > 0) {
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.GraphHostPropsInvalid,
      message: `embedded Graph does not support standalone Layout props: ${unsupported.join(', ')}; move them to the outer <Layout>`,
      details: { label: 'Graph', reason: 'standalone-host-props-in-embedded-mode' },
    });
  }

  const { children, authoring: _authoring, ...input } = props;
  void _authoring;
  for (const key of graphLayoutHostPropKeys) Reflect.deleteProperty(input, key);

  const collected = collectGraphChildren(children, embedId);

  return {
    input: {
      ...input,
      ...(collected.children.length === 0 ? {} : { children: collected.children }),
    },
  };
};

/** 将嵌入在 `<Layout>` 内的 `<Graph>` 属性转换为 Vanilla 嵌入配置 */
const createGraphInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const collected = collectGraphInput(props, context.id, true);
  return collected.input;
};

type GraphRuntimeEmbedProps = Readonly<{
  input: GraphOptions;
}>;

/** 供 `<Graph>` 独立渲染模式在内部 `<Layout>` 中挂载的私有嵌入标记 */
const GraphRuntimeEmbed = (() => null) as unknown as GraphEmbeddableComponent<GraphRuntimeEmbedProps>;

GraphRuntimeEmbed.displayName = GraphDisplayName.GraphRuntimeEmbed;
GraphRuntimeEmbed.isTier2Embeddable = true;
GraphRuntimeEmbed.inputEmbedAdapter = graphInputEmbedAdapter;
GraphRuntimeEmbed.createInputEmbedProps = props => {
  const { input } = props as GraphRuntimeEmbedProps;
  return input;
};

const GraphComponent: FC<GraphProps> = props => {
  const generatedId = useId();
  const ambientGraphThemeDefinitions = useGraphThemeDefinitions();
  const collected = useMemo(() => {
    const result = collectGraphInput(props, props.id ?? generatedId, false);
    if (ambientGraphThemeDefinitions === undefined) return result;

    return {
      ...result,
      input: {
        ...result.input,
        graphThemeDefinitions:
          result.input.graphThemeDefinitions === undefined
            ? ambientGraphThemeDefinitions
            : [...ambientGraphThemeDefinitions, ...result.input.graphThemeDefinitions],
      },
    };
  }, [ambientGraphThemeDefinitions, generatedId, props]);
  const {
    nodeDistance,
    fontSize,
    lowerTex,
    shapes,
    boundaries,
    clips,
    arrows,
    patterns,
    paths,
    composites,
    themeDefinitions,
    ...hostProps
  } = graphLayoutHostPropsOf(props);

  return (
    <Layout
      {...hostProps}
      compile={{
        nodeDistance,
        fontSize,
        lowerTex,
        shapes,
        boundaries,
        clips,
        arrows,
        patterns,
        paths,
        composites,
        themeDefinitions,
      }}
    >
      <GraphRuntimeEmbed input={collected.input} />
    </Layout>
  );
};

/**
 * Graph 根组件，支持独立渲染与嵌入外层 `<Layout>` 两种模式
 *
 * @description 独立使用时自动创建 `<Layout>` 并合并 `<GraphThemeProvider>` 注入的主题定义；作为 `<Layout>` 子节点嵌入时，需将 `width`、`renderer` 等宿主属性移至外层 `<Layout>`，否则抛出 `RetikzGraphReactError`
 */
export const Graph = GraphComponent as GraphEmbeddableComponent<GraphProps>;

Graph.displayName = GraphDisplayName.Graph;
Graph.isTier2Embeddable = true;
Graph.inputEmbedAdapter = graphInputEmbedAdapter;
Graph.createInputEmbedProps = createGraphInput;
