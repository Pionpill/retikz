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

import { polygonNodeFlowI18n } from './polygon-node-flow.i18n';

/** 多边形内容外接与轮廓消费流程图的语言 */
export type PolygonNodeFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示多边形 Node 从内容内框计算外接半径、应用圆角并同时服务绘制与边界求交的过程 */
const PolygonNodeFlow: FC<PolygonNodeFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = polygonNodeFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="polygon-stages" kind="linear" direction="right" align="center">
        <FlowEntities items={[{ id: 'inner-box', role: 'activity', text: lines(t.innerBox) }]} />

        <FlowLayout
          id="fit-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['shape-params']}
        >
          <FlowEntities
            items={[
              { id: 'fit', role: 'activity', text: lines(t.fit) },
              {
                id: 'shape-params',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.shapeParams),
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="contour-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['rounding']}
        >
          <FlowEntities
            items={[
              { id: 'contour', role: 'activity', kind: LogicFigureEntityKind.Important, text: lines(t.contour) },
              {
                id: 'rounding',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.rounding),
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="polygon-outputs" kind="linear" direction="down" gap={16} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'scene-path', role: 'activity', text: lines(t.scenePath) },
              { id: 'boundary-hit', role: 'activity', text: lines(t.boundaryHit) },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'inner-box', target: 'fit' },
          {
            source: 'shape-params',
            target: 'fit',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'fit', target: 'contour' },
          {
            source: 'rounding',
            target: 'contour',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'contour', target: 'scene-path', label: t.emit },
          { source: 'contour', target: 'boundary-hit', label: t.intersect },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PolygonNodeFlow;
