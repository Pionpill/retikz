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

import { layoutViewboxResolutionI18n } from './layout-viewbox-resolution.i18n';

/** 显示尺寸推导流程图的语言 */
export type LayoutViewboxResolutionProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示视窗宽高比与单轴显式输入汇合推导出另一轴显示尺寸 */
const LayoutViewboxResolution: FC<LayoutViewboxResolutionProps> = props => {
  const { lang = 'zh' } = props;
  const t = layoutViewboxResolutionI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout kind="linear" id="viewport-sizing" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'selection', role: 'activity', text: lines(t.select) },
            { id: 'range', role: 'activity', text: lines(t.range) },
          ]}
        />

        <FlowLayout
          kind="linear"
          id="display-col"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['sizing']}
        >
          <FlowEntities
            items={[
              {
                id: 'display',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.display),
              },
              {
                id: 'sizing',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.sizing),
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'selection', target: 'range' },
          { source: 'range', target: 'display' },
          {
            source: 'sizing',
            target: 'display',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default LayoutViewboxResolution;
