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

import { pathBindTargetsI18n } from './path-bind-targets.i18n';

/** bindPathTargets 流程图的语言 */
export type PathBindTargetsProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 bindPathTargets 的缓存回写短路、相对目标展开、延迟游标边界与编码路径索引 */
const PathBindTargets: FC<PathBindTargetsProps> = props => {
  const { lang = 'zh' } = props;
  const t = pathBindTargetsI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="path-bind-targets" kind="linear" direction="right" gap={18} align="center">
        <FlowEntities items={[{ id: 'entry', role: 'activity', text: lines(t.entry) }]} />

        <FlowLayout
          id="bind-col"
          kind="linear"
          direction="down"
          gap={16}
          align="center"
          excludeFromBounds={['hit-targets', 'defer']}
        >
          <FlowEntities
            items={[
              {
                id: 'hit-targets',
                role: 'activity',
                text: lines(t.hitTargets),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
          <FlowGroup
            id="bind-group"
            caption={{
              side: 'top',
              title: { text: t.bindGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="bind-steps" kind="linear" direction="right" gap={14} align="center">
              <FlowEntities
                items={[
                  { id: 'rel', role: 'activity', text: lines(t.rel) },
                  {
                    id: 'resolve',
                    role: 'activity',
                    text: lines(t.resolve),
                    kind: LogicFigureEntityKind.Important,
                  },
                  { id: 'index', role: 'activity', text: lines(t.index) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              {
                id: 'defer',
                role: 'activity',
                text: lines(t.defer),
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'output', role: 'activity', text: lines(t.output), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'entry', side: 'top' },
            target: { id: 'hit-targets', side: 'left' },
            routing: { kind: '|-' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'entry', target: 'bind-group' },
          { source: 'rel', target: 'resolve' },
          { source: 'resolve', target: 'index' },
          {
            source: { id: 'defer', side: 'top' },
            target: { id: 'bind-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          {
            source: { id: 'hit-targets', side: 'right' },
            target: { id: 'output', side: 'top' },
            routing: { kind: '-|' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'bind-group', target: 'output' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default PathBindTargets;
