import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { sceneLoweringI18n } from './scene-lowering.i18n';

/** 从 Composite 到渲染输出的逐层收敛转换图的语言 */
export type SceneLoweringProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Composite → Core 基础元素 → ScenePrimitive → 渲染后端的逐层转换关系 */
const SceneLowering: FC<SceneLoweringProps> = props => {
  const { lang = 'zh' } = props;
  const t = sceneLoweringI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout
        id="scene-lowering"
        kind="grid"
        gap={{ row: 20, column: 36 }}
        placements={[['composite', 'core', 'primitive', 'render']]}
      >
        <FlowEntities
          items={[
            { id: 'composite', role: 'activity', text: lines(t.composite) },
            { id: 'core', role: 'activity', text: lines(t.core) },
            { id: 'primitive', role: 'activity', text: lines(t.primitive), kind: LogicFigureEntityKind.Important },
            { id: 'render', role: 'activity', text: lines(t.render) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'composite', target: 'core', label: t.lower },
          { source: 'core', target: 'primitive', label: t.compile },
          { source: 'primitive', target: 'render', label: t.draw },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default SceneLowering;
