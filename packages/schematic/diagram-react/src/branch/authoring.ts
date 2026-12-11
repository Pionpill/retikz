import type {
  BranchDiagramOptions,
  InputBranch,
  InputBranchDiagram,
  InputBranchNode,
} from '@retikz/diagram-vanilla/branch';
import type { BranchDiagramDefinitionOptions } from '@retikz/diagram/branch';
import type { LayoutProps, ReactInputEmbedContext } from '@retikz/react';
import type { CompileOptions } from '@retikz/reconciler';
import type { ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import { RetikzDiagramReactError, RetikzDiagramReactErrorCode } from '..';
import { Branch } from './Branch';
import { BranchNode } from './BranchNode';

/** `<BranchDiagram>` 独立渲染模式承接的 `<Layout>` 宿主与编译属性 */
export type BranchDiagramLayoutHostProps = Pick<
  LayoutProps & CompileOptions,
  | 'authoring'
  | 'handlers'
  | 'reconciler'
  | 'onDiagnostic'
  | 'width'
  | 'height'
  | 'viewBox'
  | 'className'
  | 'style'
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

/** 仅在 `<BranchDiagram>` 独立渲染模式允许传入的宿主属性键名清单 */
const branchDiagramLayoutHostPropKeys = [
  'authoring',
  'handlers',
  'reconciler',
  'onDiagnostic',
  'width',
  'height',
  'viewBox',
  'className',
  'style',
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
] as const satisfies ReadonlyArray<keyof BranchDiagramLayoutHostProps>;

type AssertEqual<TLeft, TRight> =
  (<T>() => T extends TLeft ? 1 : 2) extends <T>() => T extends TRight ? 1 : 2 ? true : false;

type BranchDiagramLayoutHostPropKeysCheck = AssertEqual<
  (typeof branchDiagramLayoutHostPropKeys)[number],
  keyof BranchDiagramLayoutHostProps
>;

const branchDiagramLayoutHostPropKeysCheck: BranchDiagramLayoutHostPropKeysCheck = true;
void branchDiagramLayoutHostPropKeysCheck;

/**
 * 从组件属性中按自身属性提取 `<BranchDiagram>` 独立渲染所需的 `<Layout>` 宿主属性
 *
 * @param props 包含宿主属性的对象
 * @returns 仅保留显式传入宿主属性的新对象
 */
export const branchDiagramLayoutHostPropsOf = (props: BranchDiagramLayoutHostProps): BranchDiagramLayoutHostProps => {
  const output: BranchDiagramLayoutHostProps = {};

  for (const key of branchDiagramLayoutHostPropKeys) {
    if (Object.hasOwn(props, key)) Object.assign(output, { [key]: props[key] });
  }

  return output;
};

/** `<BranchDiagram>` 组件属性，支持独立渲染时的 `<Layout>` 宿主属性与自定义扩展定义 */
export type BranchDiagramProps = Omit<InputBranchDiagram, 'nodes' | 'branches'> &
  BranchDiagramDefinitionOptions &
  BranchDiagramLayoutHostProps & {
    /** 平级排列的 `<BranchNode>` 与 `<Branch>` 声明（支持 `Fragment` 分组） */
    children?: ReactNode;
  };

/**
 * 收集 `<BranchDiagram>` 的 JSX 属性与平级 `<BranchNode>` / `<Branch>` 子节点，组装为 Vanilla `BranchDiagramOptions`
 *
 * @param props `<BranchDiagram>` 组件属性
 * @param rejectHostProps 嵌入模式为 `true`，此时传入独立 `<Layout>` 宿主属性将抛出错误
 * @returns 对应的 Vanilla `BranchDiagramOptions` 对象
 * @throws {RetikzDiagramReactError} 嵌入模式传入宿主属性时抛出 `DIAGRAM_REACT_BRANCH_HOST_PROPS_INVALID`；包含非法子节点时抛出 `DIAGRAM_REACT_BRANCH_CHILD_INVALID`
 */
export const collectBranchDiagramInput = (
  props: BranchDiagramProps,
  rejectHostProps: boolean,
): BranchDiagramOptions => {
  if (rejectHostProps && branchDiagramLayoutHostPropKeys.some(key => Object.hasOwn(props, key)))
    throw new RetikzDiagramReactError({
      code: RetikzDiagramReactErrorCode.BranchHostPropsInvalid,
      message: 'Embedded BranchDiagram host properties belong on the outer Layout.',
      details: { label: 'BranchDiagram', reason: 'invalid-authoring' },
    });

  const { children, authoring: _authoring, ...input } = props;
  void _authoring;
  for (const key of branchDiagramLayoutHostPropKeys) Reflect.deleteProperty(input, key);

  const nodes: Array<InputBranchNode> = [];
  const branches: Array<InputBranch> = [];
  const collect = (declarations: ReactNode): void =>
    Children.forEach(declarations, child => {
      if (child === null || child === undefined || typeof child === 'boolean') return;
      if (isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment)
        return collect(child.props.children);
      if (isValidElement<InputBranchNode>(child) && child.type === BranchNode) {
        nodes.push({ ...child.props });
        return;
      }

      if (isValidElement<InputBranch>(child) && child.type === Branch) {
        branches.push({ ...child.props });
        return;
      }

      throw new RetikzDiagramReactError({
        code: RetikzDiagramReactErrorCode.BranchChildInvalid,
        message: 'BranchDiagram only accepts flat BranchNode and Branch declarations.',
        details: { label: 'BranchDiagram', reason: 'invalid-authoring' },
      });
    });
  collect(children);

  return { ...input, nodes, branches };
};

/**
 * 将嵌入在 `<Layout>` 内的 `<BranchDiagram>` 属性转换为 Vanilla 嵌入配置
 *
 * @param props 收集到的组件属性对象
 * @param _context React 嵌入收集上下文
 * @returns 对应的 `BranchDiagramOptions`
 * @throws {RetikzDiagramReactError} 传入独立宿主属性或非法子节点时抛出对应错误码
 */
export const createBranchDiagramInput = (
  props: Readonly<Record<string, unknown>>,
  _context: ReactInputEmbedContext,
): BranchDiagramOptions => {
  void _context;
  return collectBranchDiagramInput(props, true);
};
