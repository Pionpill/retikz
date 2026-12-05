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

import { compositeCompileFlowI18n } from './composite-compile-flow.i18n';

/** Composite 双向编译协议概念流程图的语言 */
export type CompositeCompileFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Composite 的双求值模式、隔离试算、children/patches 输出与 preflight 原子提交 */
const CompositeCompileFlow: FC<CompositeCompileFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeCompileFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="composite-compile-flow" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="middle-paths"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['contrib']}
        >
          <FlowEntities
            items={[
              {
                id: 'contrib',
                role: 'activity',
                text: lines(t.contrib),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowLayout id="layout-row" kind="linear" direction="right" gap={16} align="center">
            <FlowLayout
              id="probe-col"
              kind="linear"
              direction="down"
              gap={14}
              align="center"
              excludeFromBounds={['runtime']}
            >
              <FlowEntities
                items={[
                  { id: 'probe', role: 'activity', text: lines(t.probe) },
                  { id: 'runtime', role: 'activity', text: lines(t.runtime), kind: LogicFigureEntityKind.Secondary },
                ]}
              />
            </FlowLayout>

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
              <FlowLayout id="emit-lanes" kind="linear" direction="down" gap={10} itemWidth="match-largest">
                <FlowEntities
                  items={[
                    {
                      id: 'children-out',
                      role: 'activity',
                      text: lines(t.childrenOut),
                      kind: LogicFigureEntityKind.Important,
                    },
                    {
                      id: 'patches-out',
                      role: 'activity',
                      text: lines(t.patchesOut),
                      kind: LogicFigureEntityKind.Important,
                    },
                  ]}
                />
              </FlowLayout>
            </FlowGroup>

            <FlowEntities items={[{ id: 'preflight', role: 'activity', text: lines(t.preflight) }]} />
          </FlowLayout>
        </FlowLayout>

        <FlowEntities items={[{ id: 'output', role: 'activity', text: lines(t.output) }]} />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: { id: 'entry', side: 'top' }, target: { id: 'contrib', side: 'left' }, routing: { kind: '|-' } },
          { source: 'entry', target: 'probe' },
          {
            source: { id: 'runtime', side: 'top' },
            target: { id: 'probe', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'probe', target: 'emit-group' },
          { source: 'emit-group', target: 'preflight' },
          { source: { id: 'contrib', side: 'right' }, target: { id: 'output', side: 'top' }, routing: { kind: '-|' } },
          { source: 'preflight', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CompositeCompileFlow;
