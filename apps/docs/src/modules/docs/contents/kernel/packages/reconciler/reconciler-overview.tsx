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

import { reconcilerOverviewI18n } from './reconciler-overview.i18n';

/** Reconciler 三层协作总览流程图的语言 */
export type ReconcilerOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Reconciler 执行层、Weave 增量层与 SceneReconciler 会话如何协作 Core 与输出目标 */
const ReconcilerOverview: FC<ReconcilerOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = reconcilerOverviewI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="reconciler-overview" kind="linear" direction="right" gap={22} align="center">
        <FlowEntities
          items={[
            {
              id: 'ir',
              role: 'activity',
              text: lines(t.ir),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout
          id="compute-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['core']}
        >
          <FlowGroup
            id="compute-group"
            caption={{
              side: 'top',
              title: { text: t.execGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="compute-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'exec', role: 'activity', text: lines(t.exec) },
                  { id: 'weave', role: 'activity', text: lines(t.weave) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[
              {
                id: 'core',
                role: 'activity',
                text: lines(t.core),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'session',
              role: 'activity',
              text: lines(t.session),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout id="out-col" kind="linear" direction="down" gap={12} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'snapshot', role: 'activity', text: lines(t.snapshot) },
              {
                id: 'target',
                role: 'activity',
                text: lines(t.target),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'ir', target: 'compute-group' },
          {
            source: { id: 'compute-group', side: 'bottom' },
            target: { id: 'core', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'compute-group', target: 'session' },
          { source: 'session', target: 'snapshot', routing: { kind: '|-' } },
          {
            source: 'session',
            target: 'target',
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ReconcilerOverview;
