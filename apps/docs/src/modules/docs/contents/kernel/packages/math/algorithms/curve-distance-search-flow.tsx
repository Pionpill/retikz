import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram as FlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { curveDistanceSearchFlowI18n } from './curve-distance-search-flow.i18n';

/** 展示如何按目标距离二分反查曲线参数 */
export type CurveDistanceSearchFlowI18nFigureProps = Readonly<{ lang?: Lang }>;

const Demo: FC<CurveDistanceSearchFlowI18nFigureProps> = props => {
  const { lang = 'zh' } = props;
  const i18n = curveDistanceSearchFlowI18n[lang];

  return (
    <FlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout kind="linear" id="distance-search" direction="right" align="center">
        <FlowLayout kind="linear" id="search-state" direction="down" align="center" gap={60}>
          <FlowEntities
            items={[
              {
                id: 'range',
                text: i18n.label1,
                role: 'activity',
              },
            ]}
          />
          <FlowEntities
            items={[{ id: 'midpoint', text: i18n.label2, role: 'activity', kind: LogicFigureEntityKind.Important }]}
          />
        </FlowLayout>
        <FlowEntities
          items={[{ id: 'length', text: i18n.label3, role: 'activity', kind: LogicFigureEntityKind.Important }]}
        />
        <FlowEntities items={[{ id: 'compare', text: i18n.label4, role: 'gateway' }]} />
        <FlowEntities items={[{ id: 'result', text: i18n.label5, role: 'activity' }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'range', target: 'midpoint' },
          { source: 'midpoint', target: 'length', routing: { kind: '-|' } },
          { source: 'length', target: 'compare' },
          {
            source: 'compare',
            target: 'range',
            label: { text: i18n.label7, position: 0.55 },
            routing: { kind: '|-' },
          },
          { source: 'compare', target: 'result', label: i18n.label6 },
        ]}
      />
    </FlowDiagram>
  );
};

export default Demo;
