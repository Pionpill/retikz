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

import { texConversionFlowI18n } from './tex-conversion-flow.i18n';

export type TexConversionFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 按单阶段主轴 + 正下方辅助来源展示 lowerMathJaxSvg 的四步降解管线 */
const TexConversionFlow: FC<TexConversionFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = texConversionFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="svg-lowering-flow" kind="linear" direction="right" gap={26} align="center">
        <FlowEntities items={[{ id: 'svg-xml', role: 'activity', text: lines(t.xml) }]} />

        <FlowLayout
          id="traverse-col"
          kind="linear"
          direction="down"
          gap={24}
          align="center"
          excludeFromBounds={['svg-defs']}
        >
          <FlowEntities
            items={[
              { id: 'svg-traverse', role: 'activity', text: lines(t.traverse) },
              { id: 'svg-defs', role: 'activity', text: lines(t.defs), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowLayout
          id="geometry-col"
          kind="linear"
          direction="down"
          gap={24}
          align="center"
          excludeFromBounds={['svg-paint']}
        >
          <FlowEntities
            items={[
              { id: 'svg-geometry', role: 'activity', text: lines(t.geometry), kind: LogicFigureEntityKind.Important },
              { id: 'svg-paint', role: 'activity', text: lines(t.paint), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'svg-output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'svg-xml', target: 'svg-traverse' },
          { source: 'svg-traverse', target: 'svg-geometry' },
          { source: 'svg-geometry', target: 'svg-output' },
          {
            source: { id: 'svg-defs', side: 'top' },
            target: { id: 'svg-traverse', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'svg-paint', side: 'top' },
            target: { id: 'svg-geometry', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default TexConversionFlow;
