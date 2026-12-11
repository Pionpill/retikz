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

import { surfaceLoweringI18n } from './surface-lowering.i18n';

export type SurfaceLoweringProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** Surface 从 IR 探测唯一 child 并下沉为 Core Scope 的流程 */
const SurfaceLowering: FC<SurfaceLoweringProps> = props => {
  const { lang = 'zh' } = props;
  const t = surfaceLoweringI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="surface-lowering" kind="linear" direction="right" align="center">
        <FlowEntities
          items={[
            { id: 'ir', role: 'activity', text: lines(t.ir) },
            { id: 'probe', role: 'activity', text: lines(t.probe) },
          ]}
        />
        <FlowLayout id="replay-col" kind="linear" direction="down" align="center" gap={14} excludeFromBounds={['clip']}>
          <FlowEntities
            items={[
              { id: 'replay', role: 'activity', text: lines(t.replay), kind: LogicFigureEntityKind.Important },
              { id: 'clip', role: 'activity', text: lines(t.clip), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
        <FlowEntities items={[{ id: 'output', role: 'activity', text: lines(t.output) }]} />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'ir', target: 'probe' },
          { source: 'probe', target: 'replay' },
          {
            source: { id: 'clip', side: 'top' },
            target: { id: 'replay', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'replay', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default SurfaceLowering;
