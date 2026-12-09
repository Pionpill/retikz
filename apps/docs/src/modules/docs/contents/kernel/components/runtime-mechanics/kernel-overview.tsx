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

import { kernelOverviewI18n } from './kernel-overview.i18n';

/** 内核跨包协作总览图的显示语言 */
export type KernelOverviewProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示宿主适配层、Reconciler 与 Core 计算层、Scene 快照及 Render 层的跨包协作 */
const KernelOverview: FC<KernelOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = kernelOverviewI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="kernel-overview" kind="linear" direction="right" gap={22} align="center">
        <FlowEntities items={[{ id: 'host', role: 'activity', text: lines(t.host) }]} />

        <FlowLayout
          id="compute-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['base']}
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
                  {
                    id: 'reconciler',
                    role: 'activity',
                    text: lines(t.reconciler),
                    kind: LogicFigureEntityKind.Important,
                  },
                  {
                    id: 'core',
                    role: 'activity',
                    text: lines(t.core),
                    kind: LogicFigureEntityKind.Important,
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>

          <FlowEntities
            items={[
              {
                id: 'base',
                role: 'activity',
                text: lines(t.base),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'scene', role: 'activity', text: lines(t.scene) }]} />

        <FlowEntities
          items={[
            {
              id: 'render',
              role: 'activity',
              text: lines(t.render),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'host', target: 'compute-group' },
          {
            source: { id: 'base', side: 'top' },
            target: { id: 'compute-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'compute-group', target: 'scene' },
          { source: 'scene', target: 'render' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default KernelOverview;
