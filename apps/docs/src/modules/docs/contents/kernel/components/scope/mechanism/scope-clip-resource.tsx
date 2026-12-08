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

import { scopeClipResourceI18n } from './scope-clip-resource.i18n';

/** 裁剪流程图的语言 */
export type ScopeClipResourceProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示裁剪声明经统一注册表 lower 为路径，去重登记资源并挂接到 Scene 分组 */
const ScopeClipResource: FC<ScopeClipResourceProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeClipResourceI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="clip-stages" kind="linear" direction="right" align="center">
        <FlowEntities items={[{ id: 'schema', role: 'activity', text: lines(t.schema) }]} />

        <FlowLayout
          id="lower-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['registry']}
        >
          <FlowEntities
            items={[
              {
                id: 'lower',
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
                text: lines(t.lower),
              },
              {
                id: 'registry',
                role: 'activity',
                kind: LogicFigureEntityKind.Secondary,
                text: lines(t.registry),
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'store', role: 'activity', text: lines(t.store) },
            { id: 'assemble', role: 'activity', text: lines(t.assemble) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'schema', target: 'lower' },
          {
            source: 'registry',
            target: 'lower',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'lower', target: 'store' },
          { source: 'store', target: 'assemble' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeClipResource;
