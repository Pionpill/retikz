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

import { coreLayersI18n } from './core-layers.i18n';

/** Core 源码分层图的语言 */
export type CoreLayersProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 @retikz/core 内部七个核心层的单向依赖方向与内置装配注入关系 */
const CoreLayers: FC<CoreLayersProps> = props => {
  const { lang = 'zh' } = props;
  const t = coreLayersI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="core-layers" kind="linear" direction="right" gap={26} align="center">
        <FlowGroup
          id="base-group"
          caption={{
            side: 'top',
            title: { text: t.baseGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="base-steps" kind="linear" direction="down" gap={12} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'error', role: 'activity', text: lines(t.error), kind: LogicFigureEntityKind.Secondary },
                { id: 'shared', role: 'activity', text: lines(t.shared), kind: LogicFigureEntityKind.Secondary },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowGroup
          id="contract-group"
          caption={{
            side: 'top',
            title: { text: t.contractGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="contract-steps" kind="linear" direction="down" gap={12} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'schemas', role: 'activity', text: lines(t.schemas), kind: LogicFigureEntityKind.Important },
                { id: 'contract', role: 'activity', text: lines(t.contract), kind: LogicFigureEntityKind.Important },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowLayout
          id="compile-col"
          kind="linear"
          direction="down"
          gap={24}
          align="center"
          excludeFromBounds={['providers']}
        >
          <FlowGroup
            id="compile-group"
            caption={{
              side: 'top',
              title: { text: t.compileGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="compile-steps" kind="linear" direction="down" gap={12} itemWidth="match-largest">
              <FlowEntities
                items={[
                  { id: 'resolve', role: 'activity', text: lines(t.resolve) },
                  { id: 'compile', role: 'activity', text: lines(t.compile) },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities items={[{ id: 'providers', role: 'activity', text: lines(t.providers) }]} />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'error', target: 'shared' },
          { source: 'base-group', target: 'contract-group' },
          { source: 'schemas', target: 'contract' },
          { source: 'contract-group', target: 'compile-group' },
          { source: 'resolve', target: 'compile' },
          {
            source: { id: 'contract-group', side: 'bottom' },
            target: { id: 'providers', side: 'left' },
            routing: { kind: '|-' },
          },
          {
            source: { id: 'providers', side: 'top' },
            target: { id: 'compile-group', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default CoreLayers;
