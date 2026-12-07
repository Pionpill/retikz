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

import { ribbonCompileFlowI18n } from './ribbon-compile-flow.i18n';

/** Ribbon 编译流程图的语言参数 */
export type RibbonCompileFlowProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 Ribbon 从 Path 解析、选项归一化、双模式轮廓构建到统一输出与绘制的横向主链 */
const RibbonCompileFlow: FC<RibbonCompileFlowProps> = props => {
  const { lang = 'zh' } = props;
  const t = ribbonCompileFlowI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="ribbon-compile" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[
            { id: 'parse', role: 'activity', text: lines(t.parse) },
            { id: 'options', role: 'activity', text: lines(t.options) },
          ]}
        />
        <FlowLayout
          id="ribbon-mode-column"
          kind="linear"
          direction="down"
          gap={18}
          align="center"
          excludeFromBounds={['host']}
        >
          <FlowGroup
            id="ribbon-modes"
            caption={{
              side: 'top',
              title: { text: t.groupCaption, textColor: 'gray', font: { size: 12, weight: 'normal' } },
            }}
            border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
            padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
            cornerRadius={6}
          >
            <FlowLayout id="ribbon-mode-branches" kind="linear" direction="down" gap={12} itemWidth="match-largest">
              <FlowEntities
                items={[
                  {
                    id: 'centerline',
                    role: 'activity',
                    kind: LogicFigureEntityKind.Important,
                    text: lines(t.centerline),
                  },
                  {
                    id: 'boundary',
                    role: 'activity',
                    kind: LogicFigureEntityKind.Important,
                    text: lines(t.boundary),
                  },
                ]}
              />
            </FlowLayout>
          </FlowGroup>
          <FlowEntities
            items={[{ id: 'host', role: 'activity', kind: LogicFigureEntityKind.Secondary, text: lines(t.host) }]}
          />
        </FlowLayout>
        <FlowEntities
          items={[
            { id: 'wrap', role: 'activity', text: lines(t.wrap) },
            { id: 'render', role: 'activity', text: lines(t.render) },
          ]}
        />
      </FlowLayout>
      <FlowRelations
        items={[
          { source: 'parse', target: 'options' },
          { source: 'options', target: 'ribbon-modes' },
          {
            source: { id: 'host', side: 'top' },
            target: { id: 'ribbon-modes', side: 'bottom' },
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'ribbon-modes', target: 'wrap' },
          { source: 'wrap', target: 'render' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default RibbonCompileFlow;
