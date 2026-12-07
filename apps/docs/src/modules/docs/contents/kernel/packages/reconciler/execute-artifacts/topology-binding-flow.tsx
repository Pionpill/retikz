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

import { topologyBindingFlowI18n } from './topology-binding-flow.i18n';

/** 拓扑身份绑定流程图的显示语言 */
export type TopologyBindingFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示版本无关 ownerPath 模板如何经 resolveSceneTopology 绑定为跨版本 SceneIdentity */
const TopologyBindingFlow: FC<TopologyBindingFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = topologyBindingFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="topology-binding-flow" kind="linear" direction="right" gap={22} align="center">
        <FlowGroup
          id="template-group"
          caption={{
            side: 'top',
            title: { text: t.templateGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="template-kinds" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'named', role: 'activity', text: lines(t.named) },
                { id: 'candidate', role: 'activity', text: lines(t.candidate) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowLayout
          id="resolver-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['revision']}
        >
          <FlowEntities
            items={[
              { id: 'resolver', role: 'activity', text: lines(t.resolver), kind: LogicFigureEntityKind.Important },
              { id: 'revision', role: 'activity', text: lines(t.revision), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'topology', role: 'activity', text: lines(t.topology), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'template-group', target: 'resolver' },
          {
            source: { id: 'revision', side: 'top' },
            target: { id: 'resolver', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'resolver', target: 'topology' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default TopologyBindingFlow;
