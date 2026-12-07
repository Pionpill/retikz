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

import { scopeGroupEmitI18n } from './scope-group-emit.i18n';

/** 分组发射与空分组省略流程图的显示语言 */
export type ScopeGroupEmitProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Scope 发布阶段的空分组省略判定、动画绑定、GroupPrimitive 发射与可见边界投影 */
const ScopeGroupEmit: FC<ScopeGroupEmitProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeGroupEmitI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-group-emit" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout id="check-col" kind="linear" direction="down" gap={38} align="center" excludeFromBounds={['prune']}>
          <FlowEntities
            items={[
              {
                id: 'check',
                role: 'activity',
                text: lines(t.check),
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
          <FlowEntities
            items={[
              {
                id: 'prune',
                role: 'activity',
                text: lines(t.prune),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'bind-anim', role: 'activity', text: lines(t.bindAnim) },
            {
              id: 'emit-group',
              role: 'activity',
              text: lines(t.emitGroup),
              kind: LogicFigureEntityKind.Important,
            },
            { id: 'bounds', role: 'activity', text: lines(t.bounds) },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'check', target: 'bind-anim' },
          { source: 'bind-anim', target: 'emit-group' },
          { source: 'emit-group', target: 'bounds' },
          {
            source: 'check',
            target: 'prune',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.pruneLabel },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeGroupEmit;
