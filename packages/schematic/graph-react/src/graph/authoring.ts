import type { IRTextBlock } from '@retikz/core';
import type { IRGraphRelationRouteStep } from '@retikz/graph';
import type { EntityOptions, GroupOptions, RelationOptions } from '@retikz/graph-vanilla';
import type { LayoutProps } from '@retikz/react';
import { convertReactToInputScene, Node, Path, Step, Text } from '@retikz/react';
import type { CompileOptions } from '@retikz/reconciler';
import type { InputChild } from '@retikz/vanilla';
import { normalizePath } from '@retikz/vanilla';
import type { ReactElement, ReactNode } from 'react';
import { Children, createElement, Fragment, isValidElement } from 'react';

import { RetikzGraphReactError, RetikzGraphReactErrorCode } from '../errors';
import type { EntityProps } from './Entity';
import type { GroupProps } from './Group';
import type { RelationProps } from './Relation';

/** `<Graph>` 独立渲染模式承接的 `<Layout>` 宿主与编译属性；`style` 归属 Graph 自身绘图样式 */
export type GraphLayoutHostProps = Pick<
  LayoutProps & CompileOptions,
  | 'authoring'
  | 'handlers'
  | 'reconciler'
  | 'onDiagnostic'
  | 'width'
  | 'height'
  | 'viewBox'
  | 'className'
  | 'renderer'
  | 'animate'
  | 'snapshotAt'
  | 'animationRef'
  | 'idPrefix'
  | 'nodeDistance'
  | 'fontSize'
  | 'shapes'
  | 'boundaries'
  | 'clips'
  | 'arrows'
  | 'patterns'
  | 'paths'
  | 'composites'
  | 'themeDefinitions'
  | 'lowerTex'
  | 'onArtifacts'
  | 'onCompileResult'
>;

/** 仅在 `<Graph>` 独立渲染模式允许传入的宿主属性键名清单 */
export const graphLayoutHostPropKeys = [
  'authoring',
  'handlers',
  'reconciler',
  'onDiagnostic',
  'width',
  'height',
  'viewBox',
  'className',
  'renderer',
  'animate',
  'snapshotAt',
  'animationRef',

  'idPrefix',
  'nodeDistance',
  'fontSize',
  'shapes',
  'boundaries',
  'clips',
  'arrows',
  'patterns',
  'paths',
  'composites',
  'themeDefinitions',
  'lowerTex',
  'onArtifacts',
  'onCompileResult',
] as const satisfies ReadonlyArray<keyof GraphLayoutHostProps>;

type AssertEqual<TLeft, TRight> =
  (<T>() => T extends TLeft ? 1 : 2) extends <T>() => T extends TRight ? 1 : 2 ? true : false;

type GraphLayoutHostPropKeysCheck = AssertEqual<(typeof graphLayoutHostPropKeys)[number], keyof GraphLayoutHostProps>;

const graphLayoutHostPropKeysCheck: GraphLayoutHostPropKeysCheck = true;
void graphLayoutHostPropKeysCheck;

/**
 * 从组件属性中按自身属性提取 `<Graph>` 独立渲染所需的 `<Layout>` 宿主属性
 *
 * @param props 包含宿主属性的对象
 * @returns 仅保留显式传入宿主属性的新对象
 */
export const graphLayoutHostPropsOf = (props: GraphLayoutHostProps): GraphLayoutHostProps => {
  const output: GraphLayoutHostProps = {};

  for (const key of graphLayoutHostPropKeys) {
    if (Object.hasOwn(props, key)) Object.assign(output, { [key]: props[key] });
  }

  return output;
};

/** 收集 Graph JSX 子元素后的 Vanilla 输入列表 */
type GraphChildCollection = Readonly<{
  /** 按声明顺序收集得到的 Vanilla 子元素输入 */
  children: ReadonlyArray<InputChild>;
}>;

/** 递归展开 `Fragment` 并忽略空值与布尔值，逐一访问实际子节点 */
const visitTransparentChildren = (children: ReactNode, visit: (child: ReactNode) => void): void => {
  Children.forEach(children, child => {
    if (child === null || child === undefined || typeof child === 'boolean') return;
    if (isValidElement(child) && child.type === Fragment) {
      visitTransparentChildren((child.props as { children?: ReactNode }).children, visit);
      return;
    }

    visit(child);
  });
};

/** 展开普通函数组件包装并返回其子元素，拒绝类组件与 Tier 2 嵌入组件 */
const renderFunctionElement = (element: ReactElement, label: string): ReactNode => {
  const component = element.type as {
    (props: unknown): ReactNode;
    prototype?: { isReactComponent?: unknown };
    isTier2Embeddable?: boolean;
  };
  if (component.prototype?.isReactComponent !== undefined || component.isTier2Embeddable === true) {
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.EntityChildInvalid,
      message: `${label} does not accept class or Tier 2 embeddable component wrappers.`,
      details: { label },
    });
  }

  try {
    return component(element.props);
  } catch (cause) {
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.EntityChildInvalid,
      message: `${label} function-component wrapper could not be evaluated.`,
      details: { label },
      cause,
    });
  }
};

/** 展开并校验 `<Entity>` 的 JSX 子节点，仅允许字符串、数字、`Fragment` 与 Core `<Text>` */
const collectEntityTextNodes = (children: ReactNode): Array<ReactNode> => {
  const nodes: Array<ReactNode> = [];
  visitTransparentChildren(children, child => {
    if (typeof child === 'string' || typeof child === 'number') {
      nodes.push(child);
      return;
    }

    if (isValidElement(child) && child.type === Text) {
      nodes.push(child);
      return;
    }

    if (
      isValidElement(child) &&
      typeof child.type === 'function' &&
      child.type !== Node &&
      child.type !== Path &&
      child.type !== Step
    ) {
      nodes.push(...collectEntityTextNodes(renderFunctionElement(child, 'Entity')));
      return;
    }

    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.EntityChildInvalid,
      message: 'Entity children accept only strings, numbers, Fragment, or Core Text.',
      details: { label: 'Entity', expectedType: 'Node-compatible text' },
    });
  });

  return nodes;
};

/** 复用 Core React `<Node>` 的文本收集逻辑，将 `<Entity>` 子节点转换为 `IRTextBlock` */
const entityTextOf = (children: ReactNode, embedIdPrefix: string): IRTextBlock | undefined => {
  const textNodes = collectEntityTextNodes(children);
  const input = convertReactToInputScene(createElement(Node, { position: [0, 0] }, textNodes), {
    embedIdPrefix,
  });
  const child = input.children.at(0);
  if (child?.type !== 'node' || 'namespace' in child) {
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.EntityChildInvalid,
      message: 'Entity text authoring must normalize to one Core Node text value.',
      details: { label: 'Entity', expectedType: 'Node-compatible text' },
    });
  }

  return child.text;
};

/**
 * 将 `<Entity>` 的 JSX 属性与文本子节点收集为 `EntityOptions`
 *
 * @param props `<Entity>` 组件属性
 * @param embedIdPrefix 为内部转换生成的嵌入标识前缀
 * @returns 对应的 Vanilla `EntityOptions` 对象
 * @throws {RetikzGraphReactError} 子节点非合法文本时抛出 `GRAPH_REACT_ENTITY_CHILD_INVALID`；同时传入 `text` 与 JSX 文本子节点时抛出 `GRAPH_REACT_ENTITY_INPUT_INVALID`
 */
export const collectEntityInput = (props: EntityProps, embedIdPrefix: string): EntityOptions => {
  const { children, text, ...input } = props;
  const authoredText = children === undefined ? undefined : entityTextOf(children, embedIdPrefix);
  if (authoredText !== undefined && text !== undefined) {
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.EntityInputInvalid,
      message: 'Entity cannot combine text with JSX text children.',
      details: { label: 'Entity', reason: 'text-and-children' },
    });
  }

  return {
    ...input,
    ...(authoredText === undefined ? (text === undefined ? {} : { text }) : { text: authoredText }),
  };
};

/** 展开并校验 `<Relation>` 的 JSX 子节点，仅允许 Core `<Step>` 声明 */
const collectRelationStepNodes = (children: ReactNode): Array<ReactNode> => {
  const nodes: Array<ReactNode> = [];
  visitTransparentChildren(children, child => {
    if (isValidElement(child) && child.type === Step) {
      nodes.push(child);
      return;
    }

    if (
      isValidElement(child) &&
      typeof child.type === 'function' &&
      child.type !== Node &&
      child.type !== Path &&
      child.type !== Text
    ) {
      nodes.push(...collectRelationStepNodes(renderFunctionElement(child, 'Relation')));
      return;
    }

    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.RelationInputInvalid,
      message: 'Relation children accept only Core Step declarations.',
      details: { label: 'Relation', expectedType: 'Step' },
    });
  });

  return nodes;
};

/** 复用 Core React `<Path>` 与 Vanilla 归一化逻辑，将 `<Step>` 子节点转换为关系 `route` 步骤序列 */
const relationRouteOf = (children: ReactNode, embedIdPrefix: string): Array<IRGraphRelationRouteStep> | undefined => {
  const stepNodes = collectRelationStepNodes(children);
  const input = convertReactToInputScene(createElement(Path, null, stepNodes), { embedIdPrefix });
  const child = input.children.at(0);
  if (child === undefined || 'namespace' in child || child.type !== 'path') {
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.RelationInputInvalid,
      message: 'Relation Step declarations must normalize to one Core Path.',
      details: { label: 'Relation', expectedType: 'Path' },
    });
  }

  if (child.children === undefined || child.children.length === 0) return undefined;

  const route = normalizePath({ type: 'path', children: child.children }).children;

  const index = route.findIndex(step => 'label' in step);
  if (index >= 0)
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.RelationInputInvalid,
      message: `Relation route[${index}].label is not supported; declare labels on the Relation.`,
      details: { label: `route[${index}].label` },
    });
  return route.length === 0 ? undefined : route;
};

/**
 * 将 `<Relation>` 的 JSX 属性与 `<Step>` 子节点收集为 `RelationOptions`
 *
 * @param props `<Relation>` 组件属性
 * @param embedIdPrefix 为内部转换生成的嵌入标识前缀
 * @returns 对应的 Vanilla `RelationOptions` 对象
 * @throws {RetikzGraphReactError} 子节点非 `<Step>`、步骤内携带标签或与 `route`/`way` 混用时抛出 `GRAPH_REACT_RELATION_INPUT_INVALID`
 */
export const collectRelationInput = (props: RelationProps, embedIdPrefix: string): RelationOptions => {
  const { children, route, way, ...input } = props;
  const authoredRoute = children === undefined ? undefined : relationRouteOf(children, embedIdPrefix);
  if (authoredRoute !== undefined && (route !== undefined || way !== undefined)) {
    throw new RetikzGraphReactError({
      code: RetikzGraphReactErrorCode.RelationInputInvalid,
      message: 'Relation cannot combine route or way with JSX Step children.',
      details: { label: 'Relation', reason: 'route-or-way-and-children' },
    });
  }

  return {
    ...input,
    ...(authoredRoute !== undefined
      ? { route: authoredRoute }
      : route !== undefined
        ? { route }
        : way !== undefined
          ? { way }
          : {}),
  };
};

/**
 * 复用 `@retikz/react` 通用收集器遍历 Graph 或 Group 下的混合 JSX 子元素
 *
 * @param children React 子元素树
 * @param embedIdPrefix 为嵌套嵌入节点分配的标识前缀
 * @returns 包含有序 Vanilla 子元素列表的收集结果
 */
export const collectGraphChildren = (children: ReactNode, embedIdPrefix: string): GraphChildCollection => {
  const input = convertReactToInputScene(children, { embedIdPrefix });
  return {
    children: input.children,
  };
};

/**
 * 将 `<Group>` 的 JSX 属性与子节点收集为 Vanilla `GroupOptions`
 *
 * @param props `<Group>` 组件属性
 * @param embedIdPrefix 为嵌套嵌入节点分配的标识前缀
 * @returns 包含组装后 `GroupOptions` 的包装对象
 */
export const collectGroupInput = (props: GroupProps, embedIdPrefix: string): Readonly<{ input: GroupOptions }> => {
  const { children, ...input } = props;
  const collected = collectGraphChildren(children, embedIdPrefix);

  return {
    input: {
      ...input,
      ...(collected.children.length === 0 ? {} : { children: collected.children }),
    },
  };
};
