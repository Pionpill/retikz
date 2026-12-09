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

import { compositionOverviewI18n } from './composition-overview.i18n';

/** 三层组合汇聚流程图的显示语言 */
export type CompositionOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 JSX 封装、Sugar 语法糖与 Tier 2 Composite 如何汇入 Reconciler 与 Core 编译管线 */
const CompositionOverview: FC<CompositionOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositionOverviewI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composition-overview" kind="linear" direction="right" gap={22} align="center">
        <FlowGroup
          id="levels-group"
          caption={{
            side: 'top',
            title: { text: t.levelsGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="levels" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'jsx', role: 'activity', text: lines(t.jsx) },
                { id: 'sugar', role: 'activity', text: lines(t.sugar) },
                {
                  id: 'composite',
                  role: 'activity',
                  text: lines(t.composite),
                  kind: LogicFigureEntityKind.Important,
                },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowLayout
          id="reconciler-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['registry']}
        >
          <FlowEntities
            items={[
              {
                id: 'reconciler',
                role: 'activity',
                text: lines(t.reconciler),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
          <FlowEntities
            items={[
              {
                id: 'registry',
                role: 'activity',
                text: lines(t.registry),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'core', role: 'activity', text: lines(t.core) }]} />

        <FlowEntities items={[{ id: 'scene', role: 'activity', text: lines(t.scene) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'levels-group', target: 'reconciler' },
          {
            source: { id: 'registry', side: 'top' },
            target: { id: 'reconciler', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'reconciler', target: 'core' },
          { source: 'core', target: 'scene' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositionOverview;
