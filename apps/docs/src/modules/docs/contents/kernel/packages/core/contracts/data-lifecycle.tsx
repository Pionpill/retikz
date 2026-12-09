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

import { dataLifecycleI18n } from './data-lifecycle.i18n';

/** Core 四种数据形态演进图的语言 */
export type DataLifecycleProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 InputXxx -> IRXxx -> CanonicalXxx -> CompiledXxx 的演进链路与包边界 */
const DataLifecycle: FC<DataLifecycleProps> = props => {
  const { lang = 'zh' } = props;
  const t = dataLifecycleI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="data-lifecycle" kind="linear" direction="right" gap={44} align="center">
        <FlowLayout
          id="ingress-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['external']}
        >
          <FlowGroup
            id="authoring-group"
            caption={{
              side: 'top',
              title: { text: t.authoringGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="authoring-row" kind="linear" direction="right" align="center">
              <FlowEntities items={[{ id: 'input', role: 'activity', text: lines(t.input) }]} />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[
              { id: 'external', role: 'activity', text: lines(t.external), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>

        <FlowGroup
          id="core-group"
          caption={{
            side: 'top',
            title: { text: t.coreGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="core-row" kind="linear" direction="right" gap={52} align="center">
            <FlowEntities
              items={[
                { id: 'ir', role: 'activity', text: lines(t.ir), kind: LogicFigureEntityKind.Important },
                { id: 'canonical', role: 'activity', text: lines(t.canonical) },
                { id: 'compiled', role: 'activity', text: lines(t.compiled) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'input', target: 'ir', label: t.normalize },
          {
            source: { id: 'external', side: 'right' },
            target: { id: 'ir', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
            label: { text: t.validate, position: 0.36 },
          },
          { source: 'ir', target: 'canonical', label: t.resolve },
          { source: 'canonical', target: 'compiled', label: t.compile },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default DataLifecycle;
