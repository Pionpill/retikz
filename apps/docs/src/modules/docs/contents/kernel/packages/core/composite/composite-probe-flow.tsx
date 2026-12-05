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

import { compositeProbeFlowI18n } from './composite-probe-flow.i18n';

/** Composite 隔离试算与重放流程图的语言 */
export type CompositeProbeFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Composite 的 measureChild/layoutChild 隔离试算、resolvePathTargets 查询与 replay/createScope 落地 */
const CompositeProbeFlow: FC<CompositeProbeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeProbeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-probe-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="probe-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['fail-raise']}
        >
          <FlowGroup
            id="probe-group"
            caption={{
              side: 'top',
              title: { text: t.probeGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="probe-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'measure', role: 'activity', text: lines(t.measure) },
                  {
                    id: 'layout',
                    role: 'activity',
                    text: lines(t.layout),
                    kind: LogicFigureEntityKind.Important,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'fail-raise',
                role: 'activity',
                text: lines(t.failRaise),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="probed-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['query-targets']}
        >
          <FlowEntities
            items={[
              {
                id: 'query-targets',
                role: 'activity',
                text: lines(t.queryTargets),
                kind: LogicFigureEntityKind.Secondary,
              },
              {
                id: 'probed',
                role: 'activity',
                text: lines(t.probed),
                kind: LogicFigureEntityKind.Important,
                layout: { margin: { left: 10, right: 10 } },
              },
            ]}
          />
        </FlowLayout>

        <FlowGroup
          id="commit-group"
          caption={{
            side: 'top',
            title: { text: t.commitGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="commit-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                {
                  id: 'replay',
                  role: 'activity',
                  text: lines(t.replay),
                  kind: LogicFigureEntityKind.Important,
                },
                { id: 'create-scope', role: 'activity', text: lines(t.createScope) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'entry', target: 'probe-group' },
          {
            source: { id: 'fail-raise', side: 'top' },
            target: { id: 'probe-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'probe-group', target: 'probed' },
          {
            source: { id: 'probed', side: 'top' },
            target: { id: 'query-targets', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'probed', target: 'commit-group' },
          { source: 'commit-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeProbeFlow;
