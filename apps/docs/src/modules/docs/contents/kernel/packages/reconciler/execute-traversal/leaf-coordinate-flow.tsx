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

import { leafCoordinateFlowI18n } from './leaf-coordinate-flow.i18n';

/** Coordinate 叶子组装流程图的显示语言 */
export type LeafCoordinateFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Coordinate 从读取 runtime 计算局部坐标、投影全局点到回填名称帧与几何通道的轻量流程 */
const LeafCoordinateFlow: FC<LeafCoordinateFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = leafCoordinateFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="leaf-coordinate-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout
          id="coord-resolve-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['coord-rt']}
        >
          <FlowEntities items={[{ id: 'resolve', role: 'activity', text: lines(t.resolve) }]} />
          <FlowEntities
            items={[{ id: 'coord-rt', role: 'activity', text: lines(t.rtRead), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'project', role: 'activity', text: lines(t.project), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowGroup
          id="coord-assemble-group"
          caption={{
            side: 'top',
            title: { text: t.assembleGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="coord-assemble-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'write-ns', role: 'activity', text: lines(t.writeNs), kind: LogicFigureEntityKind.Important },
                { id: 'write-geo', role: 'activity', text: lines(t.writeGeo) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'resolve', target: 'project' },
          { source: 'project', target: 'coord-assemble-group' },
          {
            source: 'coord-rt',
            target: 'resolve',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default LeafCoordinateFlow;
