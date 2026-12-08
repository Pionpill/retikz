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

import { textContrastFlowI18n } from './text-contrast-flow.i18n';

/** 自动对比色判定流程图的语言 */
export type TextContrastFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 NodeTextColor.Contrast 根据最终背景填充判定黑白对比色或回退 currentColor 的分支 */
const TextContrastFlow: FC<TextContrastFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = textContrastFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="contrast-stages" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'fill', role: 'activity', text: lines(t.fill) },
            { id: 'decide', role: 'activity', kind: LogicFigureEntityKind.Important, text: lines(t.decide) },
          ]}
        />

        <FlowLayout
          id="contrast-outcomes"
          kind="linear"
          direction="down"
          gap={18}
          itemWidth="match-largest"
          excludeFromBounds={['fallback']}
        >
          <FlowEntities
            items={[
              { id: 'contrast', role: 'activity', text: lines(t.contrast) },
              { id: 'fallback', role: 'activity', kind: LogicFigureEntityKind.Secondary, text: lines(t.fallback) },
            ]}
          />
        </FlowLayout>
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'fill', target: 'decide' },
          { source: 'decide', target: 'contrast', label: t.yes },
          {
            source: 'decide',
            target: 'fallback',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
            label: { text: t.no, position: 0.72 },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default TextContrastFlow;
