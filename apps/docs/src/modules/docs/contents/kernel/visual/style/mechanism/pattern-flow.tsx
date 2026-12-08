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

import { flowI18n } from './pattern-flow.i18n';

/** 流程图的语言参数 */
export type VisualFlowProps = Readonly<{ lang?: Lang }>;

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示图案从规格解析、注册表查表生成重复单元到去重入资源表与后端渲染的过程 */
const VisualFlow: FC<VisualFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = flowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="pattern-pipeline" kind="linear" direction="right" align="center">
        <FlowEntities items={[{ id: 'spec', role: 'activity', text: lines(t.spec) }]} />

        <FlowLayout
          id="emit-col"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['registry']}
        >
          <FlowEntities
            items={[
              { id: 'emit', role: 'activity', kind: LogicFigureEntityKind.Important, text: lines(t.emit) },
              { id: 'registry', role: 'activity', kind: LogicFigureEntityKind.Secondary, text: lines(t.registry) },
            ]}
          />
        </FlowLayout>

        <FlowEntities
          items={[
            { id: 'resource', role: 'activity', text: lines(t.resource) },
            { id: 'render', role: 'activity', text: lines(t.render) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'spec', target: 'emit' },
          {
            source: 'registry',
            target: 'emit',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'emit', target: 'resource' },
          { source: 'resource', target: 'render' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default VisualFlow;
