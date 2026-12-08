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

import { drawAnatomyI18n } from './draw-anatomy.i18n';

/** 绘制关系图的语言 */
export type DrawAnatomyProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Draw/way 与 Step 汇入统一 Path，以及随路径附着的箭头、标记与标签 */
const DrawAnatomy: FC<DrawAnatomyProps> = props => {
  const { lang = 'zh' } = props;
  const t = drawAnatomyI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="draw-anatomy" kind="linear" direction="right" align="center">
        <FlowLayout id="path-entries" kind="linear" direction="down" gap={16} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'draw', role: 'activity', text: lines(t.draw) },
              { id: 'step', role: 'activity', text: lines(t.step) },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'path', role: 'activity', kind: LogicFigureEntityKind.Important, text: lines(t.path) }]}
        />

        <FlowLayout id="path-attachments" kind="linear" direction="down" gap={12} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'arrow', role: 'activity', kind: LogicFigureEntityKind.Secondary, text: lines(t.arrow) },
              { id: 'mark', role: 'activity', kind: LogicFigureEntityKind.Secondary, text: lines(t.mark) },
              { id: 'label', role: 'activity', kind: LogicFigureEntityKind.Secondary, text: lines(t.label) },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'draw', target: 'path', label: t.expand },
          { source: 'step', target: 'path' },
          {
            source: 'path',
            target: 'arrow',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'path',
            target: 'mark',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'path',
            target: 'label',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default DrawAnatomy;
