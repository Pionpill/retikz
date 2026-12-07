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

import { texReactLifecycleI18n } from './tex-react-lifecycle.i18n';

export type TexReactLifecycleProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 useLowerTex 的配置门控、模块级共享池挂接与 ready / error 双分支流转 */
const TexReactLifecycle: FC<TexReactLifecycleProps> = props => {
  const { lang = 'zh' } = props;
  const t = texReactLifecycleI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="react-lifecycle-flow" kind="linear" direction="right" gap={44} align="center">
        <FlowEntities items={[{ id: 'hook-start', role: 'activity', text: lines(t.hookStart) }]} />

        <FlowLayout
          id="lookup-col"
          kind="linear"
          direction="down"
          gap={34}
          align="center"
          excludeFromBounds={['engine-pool']}
        >
          <FlowEntities
            items={[
              { id: 'hook-lookup', role: 'activity', text: lines(t.lookup), kind: LogicFigureEntityKind.Important },
              { id: 'engine-pool', role: 'activity', text: lines(t.poolEntry), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="outcome-col" kind="linear" direction="down" gap={22} align="start" itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'state-ready', role: 'activity', text: lines(t.ready), kind: LogicFigureEntityKind.Important },
              { id: 'state-error', role: 'activity', text: lines(t.error), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'hook-start', target: 'hook-lookup' },
          {
            source: { id: 'engine-pool', side: 'top' },
            target: { id: 'hook-lookup', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            label: { text: t.edgeShared, position: 'midway', side: 'center', interrupt: true },
          },
          {
            source: { id: 'hook-lookup', side: 'top' },
            target: { id: 'state-ready', side: 'left' },
            routing: { kind: '|-' },
            label: { text: t.edgeReady, position: 0.72, side: 'top' },
          },
          {
            source: { id: 'hook-lookup', side: 'right' },
            target: { id: 'state-error', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: 'orthogonal' },
            label: { text: t.edgeError, position: 'midway', side: 'center', interrupt: true },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default TexReactLifecycle;
