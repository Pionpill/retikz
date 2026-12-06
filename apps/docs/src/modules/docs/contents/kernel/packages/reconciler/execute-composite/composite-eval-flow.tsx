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

import { compositeEvalFlowI18n } from './composite-eval-flow.i18n';

/** 复合组件求值流程图的语言 */
export type CompositeEvalFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示复合组件绑定、回调、可选测量/隔离试算、原子预检与最终提交主链 */
const CompositeEvalFlow: FC<CompositeEvalFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeEvalFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-eval-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities items={[{ id: 'bind', role: 'activity', text: lines(t.bind) }]} />

        <FlowLayout
          id="callback-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['probe-group']}
        >
          <FlowEntities
            items={[
              { id: 'callback', role: 'activity', text: lines(t.callback), kind: LogicFigureEntityKind.Important },
            ]}
          />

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
                  { id: 'measure', role: 'activity', text: lines(t.measure), kind: LogicFigureEntityKind.Secondary },
                  { id: 'probe', role: 'activity', text: lines(t.probe), kind: LogicFigureEntityKind.Secondary },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'preflight', role: 'activity', text: lines(t.preflight), kind: LogicFigureEntityKind.Important },
            { id: 'commit', role: 'activity', text: lines(t.commit) },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'bind', target: 'callback' },
          { source: 'callback', target: 'preflight' },
          { source: 'preflight', target: 'commit' },
          {
            source: { id: 'callback', side: 'bottom' },
            target: { id: 'probe-group', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'probe-group', side: 'right' },
            target: { id: 'preflight', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeEvalFlow;
