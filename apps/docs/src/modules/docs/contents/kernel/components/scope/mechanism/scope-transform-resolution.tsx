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

import { scopeTransformResolutionI18n } from './scope-transform-resolution.i18n';

/** 变换与定位流程的语言 */
export type ScopeTransformResolutionProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示直接中心与固有包络中心两条 pivot 来源汇入自身变换，再推导最终平移 */
const ScopeTransformResolution: FC<ScopeTransformResolutionProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeTransformResolutionI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="transform-stages" kind="linear" direction="right" align="center">
        <FlowLayout id="pivot-options" kind="linear" direction="down" gap={16} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'known', role: 'activity', text: lines(t.known) },
              {
                id: 'bounds',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.bounds),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'own', role: 'activity', text: lines(t.own) },
            {
              id: 'position',
              role: 'activity',
              kind: LogicFigureEntityKind.Important,
              text: lines(t.position),
            },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'known', target: 'own' },
          {
            source: 'bounds',
            target: 'own',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'own', target: 'position' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeTransformResolution;
