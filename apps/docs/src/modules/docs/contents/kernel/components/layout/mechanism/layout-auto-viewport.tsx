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

import { layoutAutoViewportI18n } from './layout-auto-viewport.i18n';

/** 自动视窗流程图的语言 */
export type LayoutAutoViewportProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示内容边界经 compile.padding 四边扩展生成自动视窗的主流程 */
const LayoutAutoViewport: FC<LayoutAutoViewportProps> = props => {
  const { lang = 'zh' } = props;
  const t = layoutAutoViewportI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout kind="linear" id="layout-auto-viewport" direction="right" align="center">
        <FlowEntities items={[{ id: 'bounds', role: 'activity', text: lines(t.bounds) }]} />

        <FlowLayout
          kind="linear"
          id="padding-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['padding-config']}
        >
          <FlowEntities
            items={[
              {
                id: 'padding',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.padding),
              },
              {
                id: 'padding-config',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.config),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'viewport', role: 'activity', text: lines(t.viewport) }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'bounds', target: 'padding' },
          { source: 'padding', target: 'viewport' },
          {
            source: 'padding-config',
            target: 'padding',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default LayoutAutoViewport;
