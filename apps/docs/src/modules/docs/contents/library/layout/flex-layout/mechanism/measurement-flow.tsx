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

import { measurementFlowI18n } from './measurement-flow.i18n';

/** 测量与冻结流程图的语言参数 */
export type MeasurementFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 FlexLayout 单向冻结主轴槽位后再进行精确重测与交叉轴放置的流程 */
const MeasurementFlow: FC<MeasurementFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = measurementFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="measurement-flow" kind="linear" direction="right" align="center">
        <FlowEntities items={[{ id: 'probe', role: 'activity', text: lines(t.probe) }]} />

        <FlowLayout
          id="freeze-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['flex-rules']}
        >
          <FlowEntities
            items={[
              {
                id: 'freeze',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.freeze),
              },
              {
                id: 'flex-rules',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.flexRules),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'exact', role: 'activity', text: lines(t.exact) }]} />

        <FlowLayout
          id="place-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['cross-metrics']}
        >
          <FlowEntities
            items={[
              { id: 'place', role: 'activity', text: lines(t.place) },
              {
                id: 'cross-metrics',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.crossMetrics),
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'probe', target: 'freeze' },
          {
            source: 'flex-rules',
            target: 'freeze',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'freeze', target: 'exact' },
          { source: 'exact', target: 'place' },
          {
            source: 'cross-metrics',
            target: 'place',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default MeasurementFlow;
