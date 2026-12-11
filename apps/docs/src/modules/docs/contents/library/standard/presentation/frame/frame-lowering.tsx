import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { frameLoweringI18n } from './frame-lowering.i18n';

export type FrameLoweringProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Frame 从 Standard JSON IR 下沉为 Core 图元的流程 */
const FrameLowering: FC<FrameLoweringProps> = props => {
  const { lang = 'zh' } = props;
  const labels = frameLoweringI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="lowering-flow" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'ir', role: 'activity', text: lines(labels[0]) },
            { id: 'definition', role: 'activity', text: lines(labels[1]) },
            { id: 'lowering', role: 'activity', text: lines(labels[2]), kind: LogicFigureEntityKind.Important },
            { id: 'core-ir', role: 'activity', text: lines(labels[3]) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'definition' },
          { source: 'definition', target: 'lowering' },
          { source: 'lowering', target: 'core-ir' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default FrameLowering;
