import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { workspaceOutputsI18n } from './workspace-outputs.i18n';

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示工作区三类产物（连接面缓存、资源表、诊断）各自在编译中的去向 */
const WorkspaceOutputs: FC<{ lang?: Lang }> = props => {
  const { lang = 'zh' } = props;
  const t = workspaceOutputsI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="workspace-outputs" kind="linear" direction="right" gap={28} align="center">
        <FlowGroup
          id="ws-group"
          caption={{
            side: 'top',
            title: { text: t.wsGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="ws-sources" kind="linear" direction="down" gap={12} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'boundary', role: 'activity', text: lines(t.boundary) },
                { id: 'resources', role: 'activity', text: lines(t.resources) },
                { id: 'warnings', role: 'activity', text: lines(t.warnings) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowLayout id="ws-targets" kind="linear" direction="down" gap={12} itemWidth="match-largest">
          <FlowEntities
            items={[
              { id: 'point', role: 'activity', text: lines(t.point), kind: LogicFigureEntityKind.Secondary },
              { id: 'scene', role: 'activity', text: lines(t.scene), kind: LogicFigureEntityKind.Important },
              { id: 'snapshot', role: 'activity', text: lines(t.snapshot), kind: LogicFigureEntityKind.Secondary },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'boundary', target: 'point' },
          { source: 'resources', target: 'scene' },
          { source: 'warnings', target: 'snapshot' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default WorkspaceOutputs;
