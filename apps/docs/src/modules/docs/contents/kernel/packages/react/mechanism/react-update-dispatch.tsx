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

import { reactUpdateDispatchI18n } from './react-update-dispatch.i18n';

export type ReactUpdateDispatchProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Layout 客户端更新如何在重建会话、仅刷新目标、增量批次与全量替换之间分流 */
const ReactUpdateDispatch: FC<ReactUpdateDispatchProps> = props => {
  const { lang = 'zh' } = props;
  const t = reactUpdateDispatchI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="react-update-root" kind="linear" direction="right" gap={28} align="center">
        <FlowEntities items={[{ id: 'upd-trigger', role: 'activity', text: lines(t.trigger) }]} />

        <FlowLayout
          id="upd-branch-col"
          kind="linear"
          direction="down"
          gap={22}
          align="center"
          excludeFromBounds={['upd-rebuild', 'upd-target']}
        >
          <FlowEntities
            items={[
              {
                id: 'upd-rebuild',
                role: 'activity',
                text: lines(t.rebuild),
                kind: LogicFigureEntityKind.Secondary,
              },
              {
                id: 'upd-batch',
                role: 'activity',
                text: lines(t.batchDiff),
                kind: LogicFigureEntityKind.Important,
              },
              {
                id: 'upd-target',
                role: 'activity',
                text: lines(t.targetOnly),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="upd-exec-col" kind="linear" direction="down" gap={16} itemWidth="match-largest">
          <FlowEntities
            items={[
              {
                id: 'upd-inc',
                role: 'activity',
                text: lines(t.incremental),
                kind: LogicFigureEntityKind.Important,
              },
              {
                id: 'upd-replace',
                role: 'activity',
                text: lines(t.fullReplace),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'upd-commit', role: 'activity', text: lines(t.commitOrKeep) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'upd-trigger', side: 'top' },
            target: { id: 'upd-rebuild', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.edgeHostChanged, position: 0.65, side: 'center', interrupt: true },
          },
          {
            source: 'upd-trigger',
            target: 'upd-batch',
            label: { text: t.edgeInputChanged, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'upd-trigger', side: 'bottom' },
            target: { id: 'upd-target', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.edgeConfigOnly, position: 0.65, side: 'center', interrupt: true },
          },
          {
            source: { id: 'upd-batch', side: 'right' },
            target: { id: 'upd-inc', side: 'left' },
            routing: { kind: 'orthogonal' },
            label: { text: t.edgePatched, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'upd-batch', side: 'right' },
            target: { id: 'upd-replace', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: 'orthogonal' },
            label: { text: t.edgeFallback, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'upd-inc', side: 'right' },
            target: { id: 'upd-commit', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
          {
            source: { id: 'upd-replace', side: 'right' },
            target: { id: 'upd-commit', side: 'left' },
            routing: { kind: 'orthogonal' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ReactUpdateDispatch;
