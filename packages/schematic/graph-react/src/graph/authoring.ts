import type { IRTextBlock } from '@retikz/core';
import { mergeProperties } from '@retikz/foundation';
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

/** Graph standalone 模式承接的 Layout 宿主属性，style 由 Graph 绘图契约拥有 */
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

/** Graph standalone-only Layout props 的完整字段表 */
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

/** 按 own-property 语义提取 Graph standalone Layout 宿主属性 */
export const graphLayoutHostPropsOf = (props: GraphLayoutHostProps): GraphLayoutHostProps => {
  const output: GraphLayoutHostProps = {};

  for (const key of graphLayoutHostPropKeys) {
    if (Object.hasOwn(props, key)) Object.assign(output, { [key]: props[key] });
  }

  return output;
};

/** Graph JSX children 的通用 Kernel authoring 收集结果 */
type GraphChildCollection = Readonly<{
  /** 按作者顺序收集的 Vanilla 图形输入 */
  children: ReadonlyArray<InputChild>;
}>;

/** 递归访问 Fragment 展开的直接声明节点 */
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

/** 读取 Core authoring 同样支持的函数组件包装 */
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

/** 单次展开并校验 Entity 的 Core Node-compatible 文本 authoring */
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

/** 将 Entity 文本 children 交给 Core React Node authoring 读取 */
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

/** 将 Entity React props 组装为对应 Vanilla embed props */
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
    ...mergeProperties([input], { shouldOverride: value => value !== undefined }),
    role: input.role,
    ...(authoredText === undefined ? (text === undefined ? {} : { text }) : { text: authoredText }),
  };
};

/** 单次展开并校验 Relation JSX children 中的 Core Step */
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

/** 通过 Core React 与 Vanilla 共用 grammar 把 Step children 归一为 route */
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

/** 将 Relation React props 组装为对应 Vanilla embed props */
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
    ...mergeProperties([input], { shouldOverride: value => value !== undefined }),
    role: input.role,
    source: input.source,
    target: input.target,
    ...(authoredRoute !== undefined
      ? { route: authoredRoute }
      : route !== undefined
        ? { route }
        : way !== undefined
          ? { way }
          : {}),
  };
};

/** 通过 Core React 通用 traversal 收集 Graph children */
export const collectGraphChildren = (children: ReactNode, embedIdPrefix: string): GraphChildCollection => {
  const input = convertReactToInputScene(children, { embedIdPrefix });
  return {
    children: input.children,
  };
};

/** 将 Group React children 与 props 组装为唯一 Vanilla Input */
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
