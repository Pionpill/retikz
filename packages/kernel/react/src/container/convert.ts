import type { ElementHandlers } from '@retikz/render/hydration';
import type { AnyInputEmbed, AnyInputEmbedAdapter, InputChild, InputScene } from '@retikz/vanilla';
import { embed } from '@retikz/vanilla';
import type { ReactNode, ReactElement } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import { convertCoordinateProps } from '../components/Coordinate';
import type { CoordinateProps } from '../components/Coordinate';
import { convertNodeProps } from '../components/node';
import type { NodeProps } from '../components/node';
import { convertPathProps } from '../components/path';
import type { PathProps } from '../components/path';
import { convertScopeProps } from '../components/Scope';
import type { ScopeProps } from '../components/Scope';
import { RetikzReactError, RetikzReactErrorCode } from '../error';
import { KernelDisplayName, createInputEmbedProps, getDisplayName, resolveInputEmbedAdapter } from '../shared';
import { collectElementHandlers } from './hydration';

/** 局部 JSX 收集时为匿名嵌入分配稳定 identity 的选项 */
export type InputSceneCreationOptions = Readonly<{
  /** 父嵌入提供的身份前缀，避免局部收集器之间的匿名 id 冲突 */
  embedIdPrefix?: string;
}>;

/** 判断一个函数 type 是否为 React class 组件 */
const isClassComponent = (type: unknown): boolean =>
  typeof type === 'function' &&
  (type as { prototype?: { isReactComponent?: unknown } }).prototype?.isReactComponent !== undefined;

/** 取得 React 元素用于诊断的可读名称 */
const componentLabel = (element: ReactElement): string => {
  const displayName = getDisplayName(element);
  if (displayName !== undefined) return displayName;
  if (typeof element.type === 'function') return element.type.name;
  return typeof element.type === 'symbol' ? String(element.type) : 'Unknown';
};

/** React JSX traversal 期间共享的 Tier 2 bridge */
type ReactSceneTraversalState = {
  embedIdPrefix?: string;
  handlers?: Map<string, ElementHandlers>;
  nextAnonymousEmbedIndex: number;
};

/** 将 React 元素组装为匹配其静态 Vanilla adapter 的 InputEmbed */
const inputEmbedFromElement = (
  element: ReactElement,
  adapter: AnyInputEmbedAdapter,
  context: ReactSceneTraversalState,
): AnyInputEmbed => {
  const props = element.props as Record<string, unknown>;
  const explicitId = typeof props.id === 'string' && props.id.length > 0 ? props.id : undefined;
  const id =
    explicitId ??
    `${context.embedIdPrefix ?? '__retikz-react-embed'}:${adapter.kind}:${context.nextAnonymousEmbedIndex++}`;
  const authoredProps = createInputEmbedProps(element.type, props, { id, kind: adapter.kind });
  return embed({
    adapter,
    id,
    props: authoredProps as never,
    ...(props.authoring === undefined ? {} : { authoring: props.authoring }),
  });
};

/** 收集 JSX child 为 Vanilla Input，不解析 Core authoring grammar */
const collectInputSceneChildren = (children: ReactNode, context: ReactSceneTraversalState): InputScene['children'] => {
  const output: Array<InputChild> = [];
  const visit = (nodes: ReactNode): void =>
    Children.forEach(nodes, child => {
      if (!isValidElement(child)) return;
      if (child.type === Fragment) {
        visit((child.props as { children?: ReactNode }).children);
        return;
      }

      const displayName = getDisplayName(child);
      // Draw 的事件由展开后的 Path 收集
      if (context.handlers && displayName !== KernelDisplayName.Draw)
        collectElementHandlers(context.handlers, child.props as Record<string, unknown>);

      // React 的 key 不出现在 props 中；有显式 key 时交给同级声明匹配
      const append = (
        input: ReturnType<
          typeof convertNodeProps | typeof convertPathProps | typeof convertScopeProps | typeof convertCoordinateProps
        >,
      ) => {
        output.push(child.key === null ? input : { ...input, key: String(child.key) });
      };
      switch (displayName) {
        case KernelDisplayName.Node:
          append(convertNodeProps(child.props as NodeProps));
          return;
        case KernelDisplayName.Path:
          append(convertPathProps(child.props as PathProps));
          return;
        case KernelDisplayName.Coordinate:
          append(convertCoordinateProps(child.props as CoordinateProps));
          return;
        case KernelDisplayName.Scope: {
          const props = child.props as ScopeProps;
          append(convertScopeProps(props, collectInputSceneChildren(props.children, context)));
          return;
        }
      }

      if (typeof child.type === 'function') {
        if (isClassComponent(child.type)) {
          throw new RetikzReactError(
            RetikzReactErrorCode.Kernel,
            `[retikz] <Layout> children 含类组件 <${componentLabel(child)}>。Kernel / Sugar 组件必须是函数组件`,
          );
        }

        const adapter = resolveInputEmbedAdapter(child.type);
        if (adapter !== null) {
          output.push(inputEmbedFromElement(child, adapter, context));
          return;
        }

        visit((child.type as (props: unknown) => ReactNode)(child.props));

        return;
      }

      if (__DEV__) {
        console.warn(
          `[retikz] <Layout> children 含无法识别的元素 <${componentLabel(child)}>，已忽略。只有 Kernel、Sugar 与 React.Fragment 会被转换为 Input`,
        );
      }
    });
  visit(children);

  return output;
};

/** 收集 JSX children 为唯一 Vanilla InputScene */
export const convertReactToInputScene = (children: ReactNode, options: InputSceneCreationOptions = {}): InputScene => {
  const context: ReactSceneTraversalState = {
    ...(options.embedIdPrefix === undefined ? {} : { embedIdPrefix: options.embedIdPrefix }),
    nextAnonymousEmbedIndex: 0,
  };
  return { type: 'scene', children: collectInputSceneChildren(children, context) };
};

/** 一次展开 JSX，同时收集场景输入和留在宿主侧的事件 */
export const collectLayoutInput = (children: ReactNode) => {
  const handlers = new Map<string, ElementHandlers>();
  const scene: InputScene = {
    type: 'scene',
    children: collectInputSceneChildren(children, { handlers, nextAnonymousEmbedIndex: 0 }),
  };
  return { scene, handlers: Object.fromEntries(handlers) };
};
