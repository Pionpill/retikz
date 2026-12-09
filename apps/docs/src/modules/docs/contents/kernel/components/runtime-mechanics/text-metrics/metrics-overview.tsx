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

import { metricsOverviewI18n } from './metrics-overview.i18n';

/** 文字度量跨包链路图的显示语言 */
export type MetricsOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示文本声明经三级测量回退、Core 布局锁定坐标后交由 Render 直接绘制的链路 */
const MetricsOverview: FC<MetricsOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = metricsOverviewI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="metrics-overview" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities items={[{ id: 'input', role: 'activity', text: lines(t.input) }]} />

        <FlowLayout
          id="measure-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['fallback-group']}
        >
          <FlowEntities
            items={[
              {
                id: 'measurer',
                role: 'activity',
                text: lines(t.measurer),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />

          <FlowGroup
            id="fallback-group"
            caption={{
              side: 'top',
              title: { text: t.fallbackGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="fallback-items" kind="linear" direction="down" gap={8} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'explicit', role: 'activity', text: lines(t.explicit), kind: LogicFigureEntityKind.Secondary },
                  { id: 'canvas', role: 'activity', text: lines(t.canvas), kind: LogicFigureEntityKind.Secondary },
                  { id: 'fallback', role: 'activity', text: lines(t.fallback), kind: LogicFigureEntityKind.Secondary },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>

        <FlowEntities items={[{ id: 'core', role: 'activity', text: lines(t.core) }]} />

        <FlowEntities
          items={[
            {
              id: 'scene',
              role: 'activity',
              text: lines(t.scene),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowEntities items={[{ id: 'render', role: 'activity', text: lines(t.render) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'input', target: 'measurer' },
          {
            source: { id: 'fallback-group', side: 'top' },
            target: { id: 'measurer', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'measurer', target: 'core' },
          { source: 'core', target: 'scene' },
          { source: 'scene', target: 'render' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default MetricsOverview;
