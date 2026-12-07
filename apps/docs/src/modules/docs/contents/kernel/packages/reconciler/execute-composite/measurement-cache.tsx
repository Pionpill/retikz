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

import { measurementCacheI18n } from './measurement-cache.i18n';

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示同一测量请求命中 LRU 短路与未命中隔离试算写回的两条路径 */
const MeasurementCache: FC<{ lang?: Lang }> = props => {
  const { lang = 'zh' } = props;
  const t = measurementCacheI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="measurement-cache" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities items={[{ id: 'request', role: 'activity', text: lines(t.request) }]} />

        <FlowLayout id="cache-paths" kind="linear" direction="down" gap={16} align="center" excludeFromBounds={['hit']}>
          <FlowEntities
            items={[{ id: 'hit', role: 'activity', text: lines(t.hit), kind: LogicFigureEntityKind.Secondary }]}
          />

          <FlowGroup
            id="miss-group"
            caption={{
              side: 'top',
              title: { text: t.missGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="miss-steps" kind="linear" direction="right" gap={14} align="center">
              <FlowEntities
                items={[
                  { id: 'probe', role: 'activity', text: lines(t.probe) },
                  { id: 'write', role: 'activity', text: lines(t.write), kind: LogicFigureEntityKind.Important },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
        </FlowLayout>

        <FlowEntities
          items={[{ id: 'result', role: 'activity', text: lines(t.result), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: { id: 'request', side: 'top' },
            target: { id: 'hit', side: 'left' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '|-' },
          },
          {
            source: { id: 'hit', side: 'right' },
            target: { id: 'result', side: 'top' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: '-|' },
          },
          { source: 'request', target: 'miss-group' },
          { source: 'probe', target: 'write' },
          { source: 'miss-group', target: 'result' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default MeasurementCache;
