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

import { nodePlaceFlowI18n } from './node-place-flow.i18n';

/** placeNode 双空间锚点对齐流程图的语言 */
export type NodePlaceFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 placeNode 的非锚点直通路径与锚点定位双空间投影逆变换流程 */
const NodePlaceFlow: FC<NodePlaceFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodePlaceFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="node-place-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="place-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['non-anchor']}
        >
          <FlowEntities
            items={[
              {
                id: 'non-anchor',
                role: 'activity',
                text: lines(t.nonAnchor),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="anchor-group"
            caption={{
              side: 'top',
              title: { text: t.anchorGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="anchor-steps" kind="linear" direction="right" gap={14} align="center">
              <FlowEntities
                items={[
                  { id: 'target', role: 'activity', text: lines(t.target) },
                  {
                    id: 'project',
                    role: 'activity',
                    text: lines(t.project),
                    kind: LogicFigureEntityKind.Important,
                  },
                  {
                    id: 'invert',
                    role: 'activity',
                    text: lines(t.invert),
                    kind: LogicFigureEntityKind.Important,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'entry', side: 'top' },
            target: { id: 'non-anchor', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'anchor-group' },
          { source: 'target', target: 'project' },
          { source: 'project', target: 'invert' },
          {
            source: { id: 'non-anchor', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'anchor-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default NodePlaceFlow;
