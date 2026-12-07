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

import { occurrenceEvolutionFlowI18n } from './occurrence-evolution-flow.i18n';

/** 三层 Occurrence 演进流程图的显示语言 */
export type OccurrenceEvolutionFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 CompileOccurrenceLocator → CompileSceneOccurrence → SceneOccurrence 的三层转换链路 */
const OccurrenceEvolutionFlow: FC<OccurrenceEvolutionFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = occurrenceEvolutionFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="occurrence-evolution-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities
          items={[{ id: 'locator', role: 'activity', text: lines(t.locator), kind: LogicFigureEntityKind.Important }]}
        />

        <FlowLayout
          id="capture-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['tracker-in']}
        >
          <FlowEntities items={[{ id: 'capture', role: 'activity', text: lines(t.capture) }]} />
          <FlowEntities
            items={[
              { id: 'tracker-in', role: 'activity', text: lines(t.trackerIn), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'compile-occ', role: 'activity', text: lines(t.compileOcc), kind: LogicFigureEntityKind.Important },
          ]}
        />

        <FlowLayout
          id="resolve-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['rev-in']}
        >
          <FlowEntities items={[{ id: 'resolve-topo', role: 'activity', text: lines(t.resolveTopo) }]} />
          <FlowEntities
            items={[{ id: 'rev-in', role: 'activity', text: lines(t.revIn), kind: LogicFigureEntityKind.Secondary }]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'scene-occ', role: 'activity', text: lines(t.sceneOcc), kind: LogicFigureEntityKind.Important },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'locator', target: 'capture' },
          { source: 'capture', target: 'compile-occ' },
          { source: 'compile-occ', target: 'resolve-topo' },
          { source: 'resolve-topo', target: 'scene-occ' },
          {
            source: 'tracker-in',
            target: 'capture',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: 'rev-in',
            target: 'resolve-topo',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default OccurrenceEvolutionFlow;
