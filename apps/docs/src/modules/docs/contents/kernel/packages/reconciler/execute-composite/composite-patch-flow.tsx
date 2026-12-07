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

import { compositePatchFlowI18n } from './composite-patch-flow.i18n';

/** patches 顺序修补流程图的显示语言 */
export type CompositePatchFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示复合组件 patches 资格检查、按序定位与修补、失败整批中止及后续常规依赖检查流程 */
const CompositePatchFlow: FC<CompositePatchFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositePatchFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-patch-flow" kind="linear" direction="right" gap={22} align="center">
        <FlowEntities items={[{ id: 'guard', role: 'activity', text: lines(t.guard) }]} />

        <FlowLayout
          id="patch-apply-col"
          kind="linear"
          direction="down"
          gap={28}
          align="center"
          excludeFromBounds={['abort']}
        >
          <FlowGroup
            id="apply-group"
            caption={{
              side: 'top',
              title: { text: t.applyGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="apply-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'locate', role: 'activity', text: lines(t.locate), kind: LogicFigureEntityKind.Important },
                  { id: 'mutate', role: 'activity', text: lines(t.mutate) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[{ id: 'abort', role: 'activity', text: lines(t.abort), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'recheck', role: 'activity', text: lines(t.recheck), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'guard', target: 'apply-group' },
          { source: 'locate', target: 'mutate' },
          { source: 'apply-group', target: 'recheck' },
          {
            source: 'apply-group',
            target: 'abort',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.abortLabel, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositePatchFlow;
