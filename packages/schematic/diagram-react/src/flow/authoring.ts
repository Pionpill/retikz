import type {
  FlowDiagramOptions,
  InputFlowDiagram,
  InputFlowEntity,
  InputFlowGroup,
  InputFlowLayout,
  InputFlowRelation,
} from '@retikz/diagram-vanilla/flow';
import type { FlowDiagramDefinitionOptions } from '@retikz/diagram/flow';
import type { LayoutProps, ReactInputEmbedContext } from '@retikz/react';
import type { CompileOptions } from '@retikz/reconciler';
import type { FC, ReactElement, ReactNode } from 'react';
import { Children, Fragment, isValidElement } from 'react';

import { RetikzDiagramReactError, RetikzDiagramReactErrorCode } from '..';
import type { FlowEntitiesProps, FlowEntityItem } from './FlowEntities';
import type { FlowRelationItem, FlowRelationsProps } from './FlowRelations';

/** `<FlowDiagram>` 独立渲染模式承接的 `<Layout>` 宿主与编译属性 */
export type FlowDiagramLayoutHostProps = Pick<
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

/** 仅在 `<FlowDiagram>` 独立渲染模式允许传入的宿主属性键名清单 */
const flowDiagramLayoutHostPropKeys = [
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
] as const satisfies ReadonlyArray<keyof FlowDiagramLayoutHostProps>;

type AssertEqual<TLeft, TRight> =
  (<TCandidate>() => TCandidate extends TLeft ? 1 : 2) extends <TCandidate>() => TCandidate extends TRight ? 1 : 2
    ? true
    : false;

type FlowDiagramLayoutHostPropKeysCheck = AssertEqual<
  (typeof flowDiagramLayoutHostPropKeys)[number],
  keyof FlowDiagramLayoutHostProps
>;

const flowDiagramLayoutHostPropKeysCheck: FlowDiagramLayoutHostPropKeysCheck = true;
void flowDiagramLayoutHostPropKeysCheck;

/**
 * 从组件属性中按自身属性提取 `<FlowDiagram>` 独立渲染所需的 `<Layout>` 宿主属性
 *
 * @param props 包含宿主属性的对象
 * @returns 仅保留显式传入宿主属性的新对象
 */
export const flowDiagramLayoutHostPropsOf = (props: FlowDiagramLayoutHostProps): FlowDiagramLayoutHostProps => {
  const output: FlowDiagramLayoutHostProps = {};

  for (const key of flowDiagramLayoutHostPropKeys) {
    if (Object.hasOwn(props, key)) Object.assign(output, { [key]: props[key] });
  }

  return output;
};

/** Flow JSX 声明标记组件的种类标识 */
type FlowMarkerKind = 'entity' | 'entities' | 'group' | 'layout' | 'relation' | 'relations';

/**
 * 专用于 `<FlowDiagram>` JSX 树静态收集的声明标记组件类型
 *
 * @template TProps 标记组件接收的属性类型
 */
export type FlowMarkerComponent<TProps> = FC<TProps> & {
  /** 供收集器识别该声明标记语义类别的静态字段 */
  flowMarkerKind: FlowMarkerKind;
};

type FlowGroupMarkerProps<TGroup extends InputFlowGroup = InputFlowGroup> = TGroup extends InputFlowGroup
  ? Omit<TGroup, 'children'>
  : never;

type FlowLayoutMarkerProps<TLayout extends InputFlowLayout = InputFlowLayout> = TLayout extends InputFlowLayout
  ? Omit<TLayout, 'children'>
  : never;

const markerKindOf = (element: ReactElement): FlowMarkerKind | undefined => {
  if (typeof element.type !== 'function') return undefined;
  return (element.type as Partial<FlowMarkerComponent<unknown>>).flowMarkerKind;
};

const invalidChild = (label: string, child: ReactNode, reason: string): never => {
  const childLabelOf = (receivedChild: ReactNode): string => {
    if (!isValidElement(receivedChild)) return typeof receivedChild;
    if (typeof receivedChild.type === 'string') return receivedChild.type;
    if (typeof receivedChild.type === 'function') {
      const component = receivedChild.type as { displayName?: string; name?: string };
      return component.displayName ?? component.name ?? 'anonymous';
    }

    return 'unknown';
  };

  const received = childLabelOf(child);
  throw new RetikzDiagramReactError({
    code: RetikzDiagramReactErrorCode.FlowChildInvalid,
    message: `${label} received unsupported child '${received}'.`,
    details: { label, reason, received: [received] },
  });
};

/** 同一容器下单项与批量声明标记的完整清单互斥状态 */
type FlowCollectionMarkerState = {
  hasDeclaration: boolean;
  hasCompleteDeclaration: boolean;
};

/** 登记同类声明标记；标记为 `complete` 的批量清单与同容器内的其他同类声明互斥 */
const registerFlowCollectionMarker = (
  state: FlowCollectionMarkerState,
  isComplete: boolean,
  label: string,
  child: ReactNode,
  reason: 'complete-entities-conflict' | 'complete-relations-conflict',
): void => {
  if (state.hasCompleteDeclaration || (isComplete && state.hasDeclaration)) invalidChild(label, child, reason);
  state.hasDeclaration = true;
  if (isComplete) state.hasCompleteDeclaration = true;
};

/** 将 `<FlowEntities>` 单项（字符串简写或完整对象）展开为 `InputFlowEntity` */
const flowEntityInputOf = (entityItem: FlowEntityItem): InputFlowEntity =>
  typeof entityItem === 'string' ? { id: entityItem, text: entityItem } : entityItem;

/** 将 `<FlowRelations>` 单项（起止元组简写或完整对象）展开为 `InputFlowRelation` */
const flowRelationInputOf = (relationItem: FlowRelationItem): InputFlowRelation => {
  // 判断单项是否为 `[source, target]` 简写元组
  const isFlowRelationTuple = (item: FlowRelationItem): item is readonly [string, string] => Array.isArray(item);

  return isFlowRelationTuple(relationItem) ? { source: relationItem[0], target: relationItem[1] } : relationItem;
};

const collectFlowElements = (
  children: ReactNode,
  label: string,
  allowRelations: boolean,
): Readonly<{
  entities: Array<InputFlowEntity>;
  groups: Array<InputFlowGroup>;
  layouts: Array<InputFlowLayout>;
  children: Array<string>;
  relations: Array<InputFlowRelation>;
}> => {
  const entities: Array<InputFlowEntity> = [];
  const groups: Array<InputFlowGroup> = [];
  const layouts: Array<InputFlowLayout> = [];
  const childIds: Array<string> = [];
  const relations: Array<InputFlowRelation> = [];
  const entityMarkerState: FlowCollectionMarkerState = {
    hasDeclaration: false,
    hasCompleteDeclaration: false,
  };
  const relationMarkerState: FlowCollectionMarkerState = {
    hasDeclaration: false,
    hasCompleteDeclaration: false,
  };

  const visit = (nodes: ReactNode): void => {
    Children.forEach(nodes, child => {
      if (child === null || child === undefined || typeof child === 'boolean') return;
      if (!isValidElement(child)) return invalidChild(label, child, 'non-element-child');
      if (child.type === Fragment) {
        visit((child.props as Readonly<{ children?: ReactNode }>).children);
        return;
      }

      switch (markerKindOf(child)) {
        case 'entity': {
          registerFlowCollectionMarker(entityMarkerState, false, label, child, 'complete-entities-conflict');
          const entity = child.props as InputFlowEntity;
          entities.push(entity);
          childIds.push(entity.id);
          return;
        }
        case 'entities': {
          const { items, complete = false } = child.props as FlowEntitiesProps;
          registerFlowCollectionMarker(entityMarkerState, complete, label, child, 'complete-entities-conflict');

          for (const entityItem of items) {
            const entity = flowEntityInputOf(entityItem);
            entities.push(entity);
            childIds.push(entity.id);
          }

          return;
        }
        case 'group': {
          const { children: groupChildren, ...group } = child.props as FlowGroupMarkerProps &
            Readonly<{ children?: ReactNode }>;
          const collected = collectFlowElements(groupChildren, 'FlowGroup', false);
          groups.push({ ...group, children: collected.children }, ...collected.groups);
          layouts.push(...collected.layouts);
          entities.push(...collected.entities);
          childIds.push(group.id);
          return;
        }
        case 'layout': {
          const { children: layoutChildren, ...layout } = child.props as FlowLayoutMarkerProps &
            Readonly<{ children?: ReactNode }>;
          const collected = collectFlowElements(layoutChildren, 'FlowLayout', false);
          layouts.push({ ...layout, children: collected.children }, ...collected.layouts);
          groups.push(...collected.groups);
          entities.push(...collected.entities);
          childIds.push(layout.id);
          return;
        }
        case 'relation': {
          if (!allowRelations) invalidChild(label, child, 'relation-outside-root');
          registerFlowCollectionMarker(relationMarkerState, false, label, child, 'complete-relations-conflict');
          relations.push(child.props as InputFlowRelation);
          return;
        }
        case 'relations': {
          if (!allowRelations) invalidChild(label, child, 'relation-outside-root');
          const { items, complete = false } = child.props as FlowRelationsProps;
          registerFlowCollectionMarker(relationMarkerState, complete, label, child, 'complete-relations-conflict');
          relations.push(...items.map(flowRelationInputOf));
          return;
        }
        default:
          invalidChild(label, child, 'unknown-flow-marker');
      }
    });
  };

  visit(children);

  return { entities, groups, layouts, relations, children: childIds };
};

/** `<FlowDiagram>` 组件属性，支持独立渲染时的 `<Layout>` 宿主属性与自定义扩展定义 */
export type FlowDiagramProps = Omit<InputFlowDiagram, 'entities' | 'groups' | 'layouts' | 'children' | 'relations'> &
  FlowDiagramDefinitionOptions &
  FlowDiagramLayoutHostProps &
  Readonly<{
    /** 流程图根级声明节点（`<FlowEntity>`、`<FlowEntities>`、`<FlowGroup>`、`<FlowLayout>`、`<FlowRelation>`、`<FlowRelations>` 及 `Fragment`） */
    children?: ReactNode;
  }>;

/**
 * 递归收集 `<FlowDiagram>` 的 JSX 属性与声明标记子节点，组装为 Vanilla `FlowDiagramOptions`
 *
 * @param props `<FlowDiagram>` 组件属性
 * @param rejectHostProps 嵌入模式为 `true`，此时传入独立 `<Layout>` 宿主属性将抛出错误
 * @returns 对应的 Vanilla `FlowDiagramOptions` 对象
 * @throws {RetikzDiagramReactError} 嵌入模式传入宿主属性时抛出 `DIAGRAM_REACT_FLOW_HOST_PROPS_INVALID`；包含非法子节点、关系嵌套在容器内或 `complete` 清单冲突时抛出 `DIAGRAM_REACT_FLOW_CHILD_INVALID`
 */
export const collectFlowDiagramInput = (props: FlowDiagramProps, rejectHostProps: boolean): FlowDiagramOptions => {
  const unsupported = rejectHostProps ? flowDiagramLayoutHostPropKeys.filter(key => Object.hasOwn(props, key)) : [];
  if (rejectHostProps && unsupported.length > 0) {
    throw new RetikzDiagramReactError({
      code: RetikzDiagramReactErrorCode.FlowHostPropsInvalid,
      message: `embedded FlowDiagram does not support standalone Layout props: ${unsupported.join(', ')}; move them to the outer <Layout>`,
      details: { label: 'FlowDiagram', reason: 'standalone-host-props-in-embedded-mode', received: unsupported },
    });
  }

  const { children, authoring: _authoring, ...input } = props;
  void _authoring;
  for (const key of flowDiagramLayoutHostPropKeys) Reflect.deleteProperty(input, key);

  const collected = collectFlowElements(children, 'FlowDiagram', true);

  return {
    ...input,
    entities: collected.entities,
    ...(collected.groups.length === 0 ? {} : { groups: collected.groups }),
    ...(collected.layouts.length === 0 ? {} : { layouts: collected.layouts }),
    ...(collected.relations.length === 0 ? {} : { relations: collected.relations }),
    children: collected.children,
  };
};

/**
 * 将嵌入在 `<Layout>` 内的 `<FlowDiagram>` 属性转换为 Vanilla 嵌入配置
 *
 * @param props 收集到的组件属性对象
 * @param _context React 嵌入收集上下文
 * @returns 对应的 `FlowDiagramOptions`
 * @throws {RetikzDiagramReactError} 传入独立宿主属性或非法子节点时抛出对应错误码
 */
export const createFlowDiagramInput = (
  props: Readonly<Record<string, unknown>>,
  _context: ReactInputEmbedContext,
): FlowDiagramOptions => {
  void _context;
  return collectFlowDiagramInput(props, true);
};
