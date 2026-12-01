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

/** Branch standalone-only Layout props 的完整字段表 */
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

/** 按 own-property 语义提取 Branch standalone Layout 宿主属性 */
export const branchDiagramLayoutHostPropsOf = (props: BranchDiagramLayoutHostProps): BranchDiagramLayoutHostProps => {
  const output: BranchDiagramLayoutHostProps = {};

  for (const key of branchDiagramLayoutHostPropKeys) {
    if (Object.hasOwn(props, key)) Object.assign(output, { [key]: props[key] });
  }

  return output;
};

/** Branch JSX 作者属性 */
export type BranchDiagramProps = Omit<InputBranchDiagram, 'nodes' | 'branches'> &
  BranchDiagramDefinitionOptions &
  BranchDiagramLayoutHostProps & {
    /** 平级节点与有序分支声明 */
    children?: ReactNode;
  };

/** 收集平级 Branch 声明并交给同一 Vanilla 输入 */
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

/** 通过同一 Vanilla adapter 调度嵌入式声明 */
export const createBranchDiagramInput = (
  props: Readonly<Record<string, unknown>>,
  _context: ReactInputEmbedContext,
): BranchDiagramOptions => {
  void _context;
  return collectBranchDiagramInput(props, true);
};
