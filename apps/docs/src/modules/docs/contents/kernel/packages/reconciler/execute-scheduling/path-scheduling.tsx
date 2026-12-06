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

import { pathSchedulingI18n } from './path-scheduling.i18n';

/** 调度图的显示语言 */
export type PathSchedulingProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示路径占位、几何登记、原位回填与整图收尾的执行顺序 */
const PathScheduling: FC<PathSchedulingProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathSchedulingI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-scheduling" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities items={[{ id: 'visit', role: 'activity', text: lines(t.visit) }]} />

        <FlowGroup
          id="pass-group"
          caption={{
            side: 'top',
            title: { text: t.passGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="pass-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'queue', role: 'activity', text: lines(t.queue), kind: LogicFigureEntityKind.Important },
                { id: 'nodes', role: 'activity', text: lines(t.nodes) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowLayout
          id="fill-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['ns-stack']}
        >
          <FlowEntities
            items={[
              { id: 'fill', role: 'activity', text: lines(t.fill), kind: LogicFigureEntityKind.Important },
              { id: 'ns-stack', role: 'activity', text: lines(t.nsStack), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'scene', role: 'activity', text: lines(t.scene) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'visit', target: 'pass-group' },
          { source: 'queue', target: 'nodes' },
          { source: 'pass-group', target: 'fill' },
          {
            source: { id: 'ns-stack', side: 'top' },
            target: { id: 'fill', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'fill', target: 'scene' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathScheduling;
