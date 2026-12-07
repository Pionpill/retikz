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

import { rootBlocksFlowI18n } from './root-blocks-flow.i18n';

/** 32 项根输出分块组装流程图的语言 */
export type RootBlocksFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 collectWeaveRootBlocks 按 32 项分块缓存并仅重建脏块的组装流程 */
const RootBlocksFlow: FC<RootBlocksFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = rootBlocksFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="root-blocks-flow" kind="linear" direction="right" gap={44} align="center">
        <FlowEntities items={[{ id: 'children', role: 'activity', text: lines(t.children) }]} />

        <FlowLayout id="blocks-col" kind="linear" direction="down" gap={16} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'block-0', role: 'activity', text: lines(t.block0), kind: LogicFigureEntityKind.Secondary },
              { id: 'block-1', role: 'activity', text: lines(t.block1), kind: LogicFigureEntityKind.Important },
              { id: 'block-2', role: 'activity', text: lines(t.block2), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'merge', role: 'activity', text: lines(t.merge) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'children', side: 'top' },
            target: { id: 'block-0', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.reuse, position: 0.72, side: 'center', interrupt: true },
          },
          {
            source: 'children',
            target: 'block-1',
            label: { text: t.rebuild, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'children', side: 'bottom' },
            target: { id: 'block-2', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.reuse, position: 0.72, side: 'center', interrupt: true },
          },
          {
            source: { id: 'block-0', side: 'right' },
            target: { id: 'merge', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
          { source: 'block-1', target: 'merge' },
          {
            source: { id: 'block-2', side: 'right' },
            target: { id: 'merge', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default RootBlocksFlow;
