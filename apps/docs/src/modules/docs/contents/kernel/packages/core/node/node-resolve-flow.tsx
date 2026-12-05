import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import { BuiltinRelationRole } from '@retikz/graph';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import {
  LogicFigureEntityKind,
  LogicFigureRelationKind,
  logicFigureGraphProps,
  logicFigureRelationKinds,
} from '@/modules/docs/components/logic-figure';

import { nodeResolveFlowI18n } from './node-resolve-flow.i18n';

/** resolveNode 概念流程图的语言 */
export type NodeResolveFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 resolveNode 五步概念主链、各步外部来源依赖与三个 Node 专属重点步骤 */
const NodeResolveFlow: FC<NodeResolveFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeResolveFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="node-resolve-flow" kind="linear" direction="right" gap={16} align="center">
        <FlowLayout
          id="col-style"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-theme']}
        >
          <FlowEntities
            items={[
              { id: 'src-theme', role: 'activity', text: lines(t.srcTheme), kind: LogicFigureEntityKind.Secondary },
              { id: 'style', role: 'activity', text: lines(t.styleColor), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-expand"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-defaults']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-defaults',
                role: 'activity',
                text: lines(t.srcDefaults),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'expand', role: 'activity', text: lines(t.expandCheck) },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-bind"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-registries']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-registries',
                role: 'activity',
                text: lines(t.srcRegistries),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'bind', role: 'activity', text: lines(t.bindCapability), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="col-content"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['src-resources']}
        >
          <FlowEntities
            items={[
              {
                id: 'src-resources',
                role: 'activity',
                text: lines(t.srcResources),
                kind: LogicFigureEntityKind.Secondary,
              },
              { id: 'content', role: 'activity', text: lines(t.paintContent) },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'scale', role: 'activity', text: lines(t.scaleFinalize), kind: LogicFigureEntityKind.Important },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'src-theme', side: 'bottom' },
            target: { id: 'style', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-defaults', side: 'bottom' },
            target: { id: 'expand', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-registries', side: 'bottom' },
            target: { id: 'bind', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'src-resources', side: 'bottom' },
            target: { id: 'content', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'style', target: 'expand' },
          { source: 'expand', target: 'bind' },
          { source: 'bind', target: 'content' },
          { source: 'content', target: 'scale' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodeResolveFlow;
