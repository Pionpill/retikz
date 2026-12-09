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

import { scopeCoordinateProjectionI18n } from './scope-coordinate-projection.i18n';

/** 坐标换算流程的语言 */
export type ScopeCoordinateProjectionProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示画布坐标经 toLocal 换算为局部坐标、叠加 Scope 偏移后再经 toWorld 换回画布坐标 */
const ScopeCoordinateProjection: FC<ScopeCoordinateProjectionProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeCoordinateProjectionI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="coordinate-actions" kind="linear" direction="right" align="center">
        <FlowEntities items={[{ id: 'inverse', role: 'activity', text: lines(t.inverse) }]} />

        <FlowLayout
          id="offset-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['local-offset']}
        >
          <FlowEntities
            items={[
              {
                id: 'add',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.add),
              },
              {
                id: 'local-offset',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.offset),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities items={[{ id: 'forward', role: 'activity', text: lines(t.forward) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'inverse', target: 'add' },
          { source: 'add', target: 'forward' },
          {
            source: 'local-offset',
            target: 'add',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeCoordinateProjection;
