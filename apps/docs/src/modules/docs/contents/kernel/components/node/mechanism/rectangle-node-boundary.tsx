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

import { rectangleNodeBoundaryI18n } from './rectangle-node-boundary.i18n';

/** 矩形节点边界流程图的语言 */
export type RectangleNodeBoundaryProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示矩形 Node 从内容内框与可选圆角生成可见轮廓和连接几何的过程 */
const RectangleNodeBoundary: FC<RectangleNodeBoundaryProps> = props => {
  const { lang = 'zh' } = props;
  const t = rectangleNodeBoundaryI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="rectangle-stages" kind="linear" direction="right" align="center">
        <FlowEntities items={[{ id: 'inner-box', role: 'activity', text: lines(t.innerBox) }]} />

        <FlowLayout
          id="shape-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['corner-radius']}
        >
          <FlowEntities
            items={[
              {
                id: 'rect-shape',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.rectShape),
              },
              {
                id: 'corner-radius',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.cornerRadius),
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="rectangle-outputs" kind="linear" direction="down" gap={16} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'visible-outline', role: 'activity', text: lines(t.visibleOutline) },
              { id: 'connection-geometry', role: 'activity', text: lines(t.connectionGeometry) },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'inner-box', target: 'rect-shape' },
          {
            source: 'corner-radius',
            target: 'rect-shape',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'rect-shape', target: 'visible-outline', label: t.emit },
          { source: 'rect-shape', target: 'connection-geometry', label: t.resolve },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default RectangleNodeBoundary;
