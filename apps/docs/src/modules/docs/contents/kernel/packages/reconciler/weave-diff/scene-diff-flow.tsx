import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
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

import { sceneDiffFlowI18n } from './scene-diff-flow.i18n';

/** Weave 场景补丁差分流程图的语言 */
export type SceneDiffFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 WeaveSceneOutput 从 prepareRetained 快路径、collectRegion 到 LIS 通用差分产出 SceneCommit 的过程 */
const SceneDiffFlow: FC<SceneDiffFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = sceneDiffFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scene-diff-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities items={[{ id: 'changed', role: 'activity', text: lines(t.changed) }]} />

        <FlowGroup
          id="tier-group"
          caption={{
            side: 'top',
            title: { text: t.tierGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="tier-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'retained', role: 'activity', text: lines(t.retained), kind: LogicFigureEntityKind.Secondary },
                { id: 'region', role: 'activity', text: lines(t.region), kind: LogicFigureEntityKind.Secondary },
                { id: 'collect', role: 'activity', text: lines(t.collect), kind: LogicFigureEntityKind.Important },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities
          items={[
            { id: 'lis', role: 'activity', text: lines(t.lis), kind: LogicFigureEntityKind.Important },
            { id: 'commit', role: 'activity', text: lines(t.commit) },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'changed', side: 'top' },
            target: { id: 'retained', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          {
            source: 'changed',
            target: 'region',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'changed', side: 'bottom' },
            target: { id: 'collect', side: 'left' },
            routing: { kind: '|-' },
          },
          {
            source: { id: 'retained', side: 'right' },
            target: { id: 'commit', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
          {
            source: 'region',
            target: 'lis',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'collect', side: 'right' },
            target: { id: 'lis', side: 'bottom' },
            routing: { kind: '-|' },
          },
          { source: 'lis', target: 'commit' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default SceneDiffFlow;
