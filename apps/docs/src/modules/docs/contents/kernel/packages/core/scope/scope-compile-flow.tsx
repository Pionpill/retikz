import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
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

import { scopeCompileFlowI18n } from './scope-compile-flow.i18n';

/** compileScope 概念流程图的语言 */
export type ScopeCompileFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 compileScope 的 layout 三步切片、emit 裁剪与分组属性组装及 prepared 命中语义 */
const ScopeCompileFlow: FC<ScopeCompileFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeCompileFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="scope-compile-flow" kind="linear" direction="right" gap={20} align="center">
        <FlowLayout
          id="layout-column"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['prep-layout']}
        >
          <FlowGroup
            id="layout-group"
            caption={{
              side: 'top',
              title: { text: t.layoutGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="layout-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'l-prep', role: 'activity', text: lines(t.prep) },
                  { id: 'l-env', role: 'activity', text: lines(t.envelope) },
                  { id: 'l-place', role: 'activity', text: lines(t.placement) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'prep-layout',
                role: 'activity',
                text: lines(t.prepLayout),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'layout-overall',
              role: 'activity',
              text: lines(t.layoutOverall),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />

        <FlowLayout
          id="emit-column"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['prep-emit']}
        >
          <FlowGroup
            id="emit-group"
            caption={{
              side: 'top',
              title: { text: t.emitGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="emit-steps" kind="linear" direction="down" gap={10} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'e-clip', role: 'activity', text: lines(t.clip) },
                  { id: 'e-props', role: 'activity', text: lines(t.groupProps) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'prep-emit',
                role: 'activity',
                text: lines(t.prepEmit),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            {
              id: 'emit-overall',
              role: 'activity',
              text: lines(t.emitOverall),
              kind: LogicFigureEntityKind.Important,
            },
          ]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'l-prep', target: 'l-env' },
          { source: 'l-env', target: 'l-place' },
          {
            source: { id: 'prep-layout', side: 'top' },
            target: { id: 'layout-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'layout-group', target: 'layout-overall' },
          { source: 'layout-overall', target: 'emit-group' },
          { source: 'e-clip', target: 'e-props' },
          {
            source: { id: 'prep-emit', side: 'top' },
            target: { id: 'emit-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'emit-group', target: 'emit-overall' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default ScopeCompileFlow;
