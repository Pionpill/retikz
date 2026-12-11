import type { FlowDiagramOptions } from '@retikz/diagram-vanilla/flow';
import { flowDiagramInputEmbedAdapter } from '@retikz/diagram-vanilla/flow';
import type { ReactInputEmbedContext } from '@retikz/react';
import { Layout } from '@retikz/react';
import type { AnyInputEmbedAdapter } from '@retikz/vanilla';
import type { FC } from 'react';
import { useId, useMemo } from 'react';

import { DiagramDisplayName } from '../display-name';
import type { FlowDiagramProps } from './authoring';
import { collectFlowDiagramInput, createFlowDiagramInput, flowDiagramLayoutHostPropsOf } from './authoring';

export type { FlowDiagramLayoutHostProps, FlowDiagramProps } from './authoring';

type FlowEmbeddableComponent<TProps> = FC<TProps> & {
  isTier2Embeddable: true;
  inputEmbedAdapter: AnyInputEmbedAdapter;
  createInputEmbedProps: (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => unknown;
};

type FlowRuntimeEmbedProps = Readonly<{
  /** React 嵌入节点的实例标识 */
  id: string;
  input: FlowDiagramOptions;
}>;

/** 供 `<FlowDiagram>` 独立渲染模式在内部 `<Layout>` 中挂载的私有嵌入标记 */
const FlowRuntimeEmbed = (() => null) as unknown as FlowEmbeddableComponent<FlowRuntimeEmbedProps>;

FlowRuntimeEmbed.displayName = DiagramDisplayName.FlowRuntimeEmbed;
FlowRuntimeEmbed.isTier2Embeddable = true;
FlowRuntimeEmbed.inputEmbedAdapter = flowDiagramInputEmbedAdapter;
FlowRuntimeEmbed.createInputEmbedProps = props => (props as FlowRuntimeEmbedProps).input;

const FlowDiagramComponent: FC<FlowDiagramProps> = props => {
  const generatedId = useId();
  const input = useMemo(() => collectFlowDiagramInput(props, false), [props]);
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
  } = flowDiagramLayoutHostPropsOf(props);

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
      <FlowRuntimeEmbed id={input.id ?? generatedId} input={input} />
    </Layout>
  );
};

/**
 * 流程图根组件，支持独立渲染与嵌入外层 `<Layout>` 两种模式
 *
 * @description 通过声明式子组件组织实体、分组、固定排列容器与根级关系；嵌入外层 `<Layout>` 时，需将 `width`、`renderer` 等宿主属性移至外层 `<Layout>`，否则抛出 `RetikzDiagramReactError`
 */
export const FlowDiagram = FlowDiagramComponent as FlowEmbeddableComponent<FlowDiagramProps>;

FlowDiagram.displayName = DiagramDisplayName.FlowDiagram;
FlowDiagram.isTier2Embeddable = true;
FlowDiagram.inputEmbedAdapter = flowDiagramInputEmbedAdapter;
FlowDiagram.createInputEmbedProps = createFlowDiagramInput;
