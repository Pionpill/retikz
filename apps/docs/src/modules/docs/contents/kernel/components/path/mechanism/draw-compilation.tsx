import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { drawCompilationI18n } from './draw-compilation.i18n';

/** 绘制编译链流程图的语言 */
export type DrawCompilationProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Draw/way 与 Step 归一为 Source IR、解析几何并输出 Scene 图元的编译主链 */
const DrawCompilation: FC<DrawCompilationProps> = props => {
  const { lang = 'zh' } = props;
  const t = drawCompilationI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="draw-compilation" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'input', role: 'activity', text: lines(t.input) },
            { id: 'normalize', role: 'activity', text: lines(t.normalize) },
            { id: 'geometry', role: 'activity', kind: LogicFigureEntityKind.Important, text: lines(t.geometry) },
            { id: 'output', role: 'activity', text: lines(t.output) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'input', target: 'normalize' },
          { source: 'normalize', target: 'geometry' },
          { source: 'geometry', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default DrawCompilation;
