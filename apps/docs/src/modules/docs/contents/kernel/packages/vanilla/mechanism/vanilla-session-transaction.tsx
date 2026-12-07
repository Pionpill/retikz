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

import { vanillaSessionTransactionI18n } from './vanilla-session-transaction.i18n';

export type VanillaSessionTransactionProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 SceneRuntime 与 SceneView 的两阶段提交、失败回滚、订阅者异常隔离及宿主后置同步 */
const VanillaSessionTransaction: FC<VanillaSessionTransactionProps> = props => {
  const { lang = 'zh' } = props;
  const t = vanillaSessionTransactionI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      layout={{ direction: 'down' }}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="session-tx-root" kind="linear" direction="right" align="start" gap={24}>
        <FlowEntities items={[{ id: 'tx-mutate', role: 'activity', text: lines(t.mutate) }]} />
        <FlowLayout
          id="session-tx-grid"
          kind="grid"
          gap={{ row: 44, column: 24 }}
          placements={[
            ['tx-prepare', 'tx-publish', 'tx-host'],
            ['tx-rollback', 'tx-diagnostics', null],
          ]}
        >
          <FlowEntities
            items={[
              { id: 'tx-prepare', role: 'activity', text: lines(t.prepare), kind: LogicFigureEntityKind.Important },
              { id: 'tx-publish', role: 'activity', text: lines(t.publish), kind: LogicFigureEntityKind.Important },
              { id: 'tx-host', role: 'activity', text: lines(t.hostSync) },
              { id: 'tx-rollback', role: 'activity', text: lines(t.rollback), kind: LogicFigureEntityKind.Secondary },
              {
                id: 'tx-diagnostics',
                role: 'activity',
                text: lines(t.diagnostics),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'tx-mutate', target: 'tx-prepare' },
          {
            source: 'tx-prepare',
            target: 'tx-publish',
            label: { text: t.edgeSuccess, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: 'tx-publish',
            target: 'tx-host',
            label: { text: t.edgeHostSync, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'tx-prepare', side: 'bottom' },
            target: { id: 'tx-rollback', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.edgeFailure, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'tx-publish', side: 'bottom' },
            target: { id: 'tx-diagnostics', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.edgeSubError, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: 'tx-rollback',
            target: 'tx-diagnostics',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.edgeLogError, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default VanillaSessionTransaction;
