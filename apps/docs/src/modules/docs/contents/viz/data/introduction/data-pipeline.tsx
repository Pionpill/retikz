import { FlowEntities, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import {
  LogicFigureEntityKind,
  logicFigureGraphProps,
  LogicFigureRelationKind,
  logicFigureRelationKinds,
} from '@/modules/docs/components/logic-figure';

import { dataPipelineI18n } from './data-pipeline.i18n';

/** 简介页数据流转图的语言参数 */
export type DataPipelineProps = Readonly<{ lang?: Lang }>;

/** 展示 `@retikz/data` 的行处理主流程、规则与扩展汇入以及独立比例尺路径 */
const Demo: FC<DataPipelineProps> = props => {
  const { lang = 'zh' } = props;
  const i18n = dataPipelineI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      layout={{ direction: 'down', nodeGap: 20 }}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="data-pipeline-root" kind="linear" direction="down" align="center" gap={32}>
        <FlowLayout id="side-inputs" kind="linear" direction="right" align="center">
          <FlowEntities
            items={[
              {
                id: 'rules',
                text: [
                  { text: i18n.rules.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.rules.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'state',
                kind: LogicFigureEntityKind.ImportantData,
              },
              {
                id: 'extensions',
                text: [
                  { text: i18n.extensions.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.extensions.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'participant',
                kind: LogicFigureEntityKind.Secondary,
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="main-pipeline" kind="linear" direction="right" align="center">
          <FlowEntities
            items={[
              {
                id: 'raw',
                text: [
                  { text: i18n.raw.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.raw.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'resource',
              },
              {
                id: 'prepare',
                text: [
                  { text: i18n.prepare.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.prepare.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
              },
              {
                id: 'result',
                text: [
                  { text: i18n.result.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.result.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'state',
                kind: LogicFigureEntityKind.ImportantData,
              },
              {
                id: 'consumers',
                text: [
                  { text: i18n.consumers.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.consumers.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'participant',
              },
            ]}
          />
        </FlowLayout>

        <FlowLayout id="scale-path" kind="linear" direction="right" align="center">
          <FlowEntities
            items={[
              {
                id: 'scalar',
                text: [
                  { text: i18n.scalar.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.scalar.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'resource',
                kind: LogicFigureEntityKind.Secondary,
              },
              {
                id: 'scale',
                text: [
                  { text: i18n.scale.title, font: { size: 14, weight: 'bold' } },
                  { text: i18n.scale.detail, fill: 'gray', font: { size: 12 } },
                ],
                role: 'activity',
                kind: LogicFigureEntityKind.Important,
              },
            ]}
          />
        </FlowLayout>
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'raw', target: 'prepare', label: i18n.input },
          { source: 'prepare', target: 'result', label: i18n.output },
          { source: 'result', target: 'consumers', label: i18n.handoff },
          {
            source: 'rules',
            target: 'prepare',
            label: i18n.declare,
            role: 'dependency',
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: 'orthogonal' },
          },
          {
            source: 'extensions',
            target: 'prepare',
            label: i18n.extend,
            role: 'dependency',
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: 'orthogonal' },
          },
          { source: 'scalar', target: 'scale', label: i18n.map },
          {
            source: 'scale',
            target: 'consumers',
            label: i18n.handoff,
            role: 'dependency',
            kind: LogicFigureRelationKind.Secondary,
            routing: { kind: 'orthogonal' },
          },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default Demo;
