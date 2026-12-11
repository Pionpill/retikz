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

import { participationFlowI18n } from './participation-flow.i18n';

/** OverlayLayout 尺寸参与流程图的语言参数 */
export type ParticipationFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 OverlayLayout 中 include 子项参与容器定尺寸、exclude 子项旁路直接进入最终放置的双规则流程 */
const ParticipationFlow: FC<ParticipationFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = participationFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout kind="linear" id="overlay-participation-flow" direction="right" align="center">
        <FlowEntities items={[{ id: 'measure-all', role: 'activity', text: lines(t.measureAll) }]} />

        <FlowLayout
          kind="linear"
          id="sizing-col"
          direction="down"
          gap={20}
          align="center"
          excludeFromBounds={['exclude-bypass']}
        >
          <FlowLayout kind="linear" id="sizing-row" direction="right" align="center">
            <FlowEntities
              items={[
                {
                  id: 'filter-contributions',
                  role: 'activity',
                  kind: LogicFigureEntityKind.Important,
                  text: lines(t.filterContributions),
                },
              ]}
            />

            <FlowLayout
              kind="linear"
              id="container-col"
              direction="down"
              gap={18}
              align="center"
              excludeFromBounds={['size-policy']}
            >
              <FlowEntities
                items={[
                  {
                    id: 'size-policy',
                    role: 'activity',
                    kind: LogicFigureEntityKind.Secondary,
                    text: lines(t.sizePolicy),
                  },
                  { id: 'resolve-container', role: 'activity', text: lines(t.resolveContainer) },
                ]}
              />
            </FlowLayout>
          </FlowLayout>

          <FlowEntities
            items={[
              {
                id: 'exclude-bypass',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.excludeBypass),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'place-all', role: 'activity', text: lines(t.placeAll) }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'measure-all', target: 'filter-contributions' },
          { source: 'filter-contributions', target: 'resolve-container' },
          { source: 'resolve-container', target: 'place-all' },
          {
            source: { id: 'size-policy', side: 'bottom' },
            target: { id: 'resolve-container', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'measure-all', side: 'bottom' },
            target: { id: 'exclude-bypass', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'exclude-bypass', side: 'right' },
            target: { id: 'place-all', side: 'bottom' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ParticipationFlow;
