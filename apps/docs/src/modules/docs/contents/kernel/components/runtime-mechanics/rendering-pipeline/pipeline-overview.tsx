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

import { pipelineOverviewI18n } from './pipeline-overview.i18n';

/** 渲染链路总览图的显示语言 */
export type PipelineOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示从作者输入经规范化、Reconciler 与 Core 编译到 Render 输出的跨包主链 */
const PipelineOverview: FC<PipelineOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = pipelineOverviewI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="pipeline-overview" kind="linear" direction="right" gap={20} align="center">
        <FlowGroup
          id="input-group"
          caption={{
            side: 'top',
            title: { text: t.inputGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="input-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'react', role: 'activity', text: lines(t.react) },
                { id: 'vanilla', role: 'activity', text: lines(t.vanilla) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities
          items={[
            {
              id: 'normalize',
              role: 'activity',
              text: lines(t.normalize),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout
          id="compute-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['config']}
        >
          <FlowGroup
            id="compute-group"
            caption={{
              side: 'top',
              title: { text: t.computeGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="compute-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'reconciler', role: 'activity', text: lines(t.reconciler) },
                  { id: 'core', role: 'activity', text: lines(t.core) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[
              {
                id: 'config',
                role: 'activity',
                text: lines(t.config),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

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

        <FlowGroup
          id="render-group"
          caption={{
            side: 'top',
            title: { text: t.renderGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="render-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'draw', role: 'activity', text: lines(t.draw) },
                {
                  id: 'hydrate',
                  role: 'activity',
                  text: lines(t.hydrate),
                  kind: LogicFigureEntityKind.Secondary,
                },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'input-group', target: 'normalize' },
          { source: 'normalize', target: 'compute-group' },
          {
            source: { id: 'config', side: 'top' },
            target: { id: 'compute-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'compute-group', target: 'scene' },
          { source: 'scene', target: 'render-group' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PipelineOverview;
