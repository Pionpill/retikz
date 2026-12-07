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

import { compositeInstanceFlowI18n } from './composite-instance-flow.i18n';

/** Composite 实例级状态复用与整块贡献重放流程图的语言 */
export type CompositeInstanceFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Composite 两段式整块贡献重放（retained）及未命中时回落 executeComposite 继承实例状态的完整主链 */
const CompositeInstanceFlow: FC<CompositeInstanceFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeInstanceFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-instance-flow" kind="linear" direction="right" gap={32} align="center">
        <FlowEntities
          items={[
            { id: 'entry', role: 'activity', text: lines(t.entry) },
            {
              id: 'check-prepare',
              role: 'activity',
              text: lines(t.checkPrepare),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout id="right-rows" kind="linear" direction="down" gap={24} align="start">
          <FlowLayout id="top-row" kind="linear" direction="right" gap={48} align="center">
            <FlowEntities
              items={[
                {
                  id: 'check-output',
                  role: 'activity',
                  text: lines(t.checkOutput),
                  kind: LogicFigureEntityKind.Important,
                },
                {
                  id: 'replay',
                  role: 'activity',
                  text: lines(t.replay),
                  kind: LogicFigureEntityKind.Secondary,
                },
              ]}
            />
          </FlowLayout>

          <FlowLayout id="bottom-row" kind="linear" direction="right" gap={48} align="center">
            <FlowEntities items={[{ id: 'exec', role: 'activity', text: lines(t.exec) }]} />

            <FlowGroup
              id="state-group"
              caption={{
                side: 'top',
                title: { text: t.stateGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
              }}
              border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
              padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
              cornerRadius={6}
            >
              <FlowLayout id="state-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                <FlowEntities
                  items={[
                    { id: 'inherit', role: 'activity', text: lines(t.inherit), kind: LogicFigureEntityKind.Secondary },
                    { id: 'reset', role: 'activity', text: lines(t.reset) },
                  ]}
                />
              </FlowLayout>
            </FlowGroup>
          </FlowLayout>
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'entry', target: 'check-prepare' },
          {
            source: { id: 'check-prepare', side: 'top' },
            target: { id: 'check-output', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.pass, position: 0.72, side: 'center', interrupt: true },
          },
          {
            source: { id: 'check-prepare', side: 'bottom' },
            target: { id: 'exec', side: 'left' },
            routing: { kind: '|-' },
            label: { text: t.dirtyOrMiss, position: 0.72, side: 'center', interrupt: true },
          },
          {
            source: { id: 'check-output', side: 'right' },
            target: { id: 'replay', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.hit, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'check-output', side: 'bottom' },
            target: { id: 'exec', side: 'top' },
            label: { text: t.miss, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'exec', side: 'right' },
            target: { id: 'state-group', side: 'left' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeInstanceFlow;
