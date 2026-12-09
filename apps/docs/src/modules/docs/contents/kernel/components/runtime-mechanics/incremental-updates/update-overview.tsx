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

import { updateOverviewI18n } from './update-overview.i18n';

/** 三条更新路径分流图的显示语言 */
export type UpdateOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示宿主更新按变化类型分流到刷新目标、局部批次或完整替换，并汇入原子提交 */
const UpdateOverview: FC<UpdateOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = updateOverviewI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="update-overview" kind="linear" direction="right" gap={32} align="center">
        <FlowEntities items={[{ id: 'trigger', role: 'activity', text: lines(t.trigger) }]} />

        <FlowLayout id="paths" kind="linear" direction="down" gap={14} itemWidth="match-largest">
          <FlowEntities
            items={[
              {
                id: 'target-only',
                role: 'activity',
                text: lines(t.targetOnly),
                kind: LogicFigureEntityKind.Secondary,
              },
              {
                id: 'batch',
                role: 'activity',
                text: lines(t.batch),
                kind: LogicFigureEntityKind.Important,
              },
              {
                id: 'replace',
                role: 'activity',
                text: lines(t.replace),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'commit',
              role: 'activity',
              text: lines(t.commit),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: 'trigger',
            target: 'target-only',
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'trigger', target: 'batch' },
          { source: 'trigger', target: 'replace', routing: { kind: '|-' } },
          {
            source: 'target-only',
            target: 'commit',
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'batch', target: 'commit' },
          { source: 'replace', target: 'commit', routing: { kind: '-|' } },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default UpdateOverview;
