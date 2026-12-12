import type { IRGraphRelationRouteStep } from '@retikz/graph';
import type { InputRelation } from '@retikz/graph-vanilla';
import { relationInputEmbedAdapter } from '@retikz/graph-vanilla';
import type { ReactInputEmbedContext } from '@retikz/react';
import type { WayDSL } from '@retikz/vanilla';
import type { FC, ReactNode } from 'react';

import { GraphDisplayName } from '../display-name';
import type { GraphEmbeddableComponent } from '../embeddable-component';
import { collectRelationInput } from './authoring';

/** `<Relation>` 组件属性；路由可通过 `route`、`way` 或 JSX `<Step>` 子节点三选一声明，全部省略时直连起止端点 */
export type RelationProps = Omit<InputRelation, 'type' | 'route' | 'way'> &
  (
    | { route: Array<IRGraphRelationRouteStep>; way?: never; children?: never }
    | { way: WayDSL; route?: never; children?: never }
    | { children?: ReactNode; route?: never; way?: never }
  );

const createRelationInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) =>
  collectRelationInput(props as RelationProps, context.id);

const RelationComponent: FC<RelationProps> = () => null;

/** 在 React 中声明一条 Graph 语义关系，支持通过 `route`、`way` 或 `<Step>` 子节点自定义路径 */
export const Relation = RelationComponent as GraphEmbeddableComponent<RelationProps>;

Relation.displayName = GraphDisplayName.Relation;
Relation.isTier2Embeddable = true;
Relation.inputEmbedAdapter = relationInputEmbedAdapter;
Relation.createInputEmbedProps = createRelationInput;
