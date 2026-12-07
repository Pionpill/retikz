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

import { sessionLifecycleFlowI18n } from './session-lifecycle-flow.i18n';

/** SceneReconciler 会话五态状态机流程图的语言 */
export type SessionLifecycleFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Idle、Preparing、Committing 主循环与 Broken、Disposed 终态流转 */
const SessionLifecycleFlow: FC<SessionLifecycleFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = sessionLifecycleFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="session-lifecycle-flow" kind="linear" direction="right" gap={28} align="center">
        <FlowEntities
          items={[{ id: 'idle', role: 'activity', text: lines(t.idle), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowLayout id="mid-col" kind="linear" direction="down" gap={18} align="center" itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'preparing', role: 'activity', text: lines(t.preparing) },
              { id: 'committing', role: 'activity', text: lines(t.committing), kind: LogicFigureEntityKind.Important },
              { id: 'disposed', role: 'activity', text: lines(t.disposed), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'broken', role: 'activity', text: lines(t.broken), kind: LogicFigureEntityKind.Secondary }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: { id: 'idle', side: 'top' }, target: { id: 'preparing', side: 'left' }, routing: { kind: '|-' } },
          { source: 'preparing', target: 'committing' },
          { source: 'committing', target: 'idle' },
          {
            source: 'committing',
            target: 'broken',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'idle', side: 'bottom' },
            target: { id: 'disposed', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          {
            source: { id: 'broken', side: 'bottom' },
            target: { id: 'disposed', side: 'right' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default SessionLifecycleFlow;
