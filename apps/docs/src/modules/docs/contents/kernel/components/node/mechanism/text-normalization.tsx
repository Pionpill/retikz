import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { textNormalizationI18n } from './text-normalization.i18n';

/** 行归一化流程图的语言 */
export type TextNormalizationProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Node 正文输入从 text 或 JSX children 归一为统一 IRLine 契约的过程 */
const TextNormalization: FC<TextNormalizationProps> = props => {
  const { lang = 'zh' } = props;
  const t = textNormalizationI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="text-normalization" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'input', role: 'activity', text: lines(t.input) },
            { id: 'check', role: 'activity', text: lines(t.check) },
            { id: 'collect', role: 'activity', kind: LogicFigureEntityKind.Important, text: lines(t.collect) },
            { id: 'output', role: 'activity', text: lines(t.output) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'input', target: 'check' },
          { source: 'check', target: 'collect' },
          { source: 'collect', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default TextNormalization;
