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

import { weaveReuseFlowI18n } from './weave-reuse-flow.i18n';

/** Weave 三层复用漏斗流程图的语言 */
export type WeaveReuseFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 input/resolve 上下文比对、canon/引用整体短路与 Prepared* 局部切片三级复用漏斗 */
const WeaveReuseFlow: FC<WeaveReuseFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = weaveReuseFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="weave-reuse-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="layer1-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['resolve']}
        >
          <FlowEntities
            items={[
              { id: 'resolve', role: 'activity', text: lines(t.resolve) },
              { id: 'layer1', role: 'activity', text: lines(t.layer1), kind: LogicFigureEntityKind.Important },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="layer2-col"
          kind="linear"
          direction="down"
          gap={14}
          align="center"
          excludeFromBounds={['full-reuse']}
        >
          <FlowEntities
            items={[
              { id: 'layer2', role: 'activity', text: lines(t.layer2), kind: LogicFigureEntityKind.Important },
              { id: 'full-reuse', role: 'activity', text: lines(t.fullReuse), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'layer3', role: 'activity', text: lines(t.layer3), kind: LogicFigureEntityKind.Important },
            { id: 'compile', role: 'activity', text: lines(t.compile) },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'entry', target: 'layer1' },
          {
            source: 'layer1',
            target: 'layer2',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: { id: 'layer1', side: 'top' }, target: { id: 'resolve', side: 'bottom' } },
          {
            source: { id: 'resolve', side: 'right' },
            target: { id: 'layer2', side: 'top' },
            routing: { kind: '-|' },
          },
          {
            source: { id: 'layer2', side: 'bottom' },
            target: { id: 'full-reuse', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'layer2', target: 'layer3' },
          { source: 'layer3', target: 'compile' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default WeaveReuseFlow;
