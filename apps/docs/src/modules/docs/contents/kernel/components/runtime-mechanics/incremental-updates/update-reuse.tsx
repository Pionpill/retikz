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

import { updateReuseI18n } from './update-reuse.i18n';

/** 依赖传播与缓存复用对照图的显示语言 */
export type UpdateReuseProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 对照纯样式变化与几何位移两种更新下，依赖传播与缓存复用的范围差异 */
const UpdateReuse: FC<UpdateReuseProps> = props => {
  const { lang = 'zh' } = props;
  const t = updateReuseI18n[lang];

  return (
    <PreviewFlowDiagram
      {...logicFigureGraphProps()}
      relationKinds={logicFigureRelationKinds}
      style={{ maxWidth: '100%', height: 'auto' }}
    >
      <FlowLayout id="update-reuse" kind="linear" direction="down" gap={16} containerWidth="match-largest">
        <FlowGroup
          id="style-case"
          caption={{
            side: 'top',
            title: { text: t.styleGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="style-row" kind="linear" direction="right" gap={24} itemWidth="fill">
            <FlowEntities
              items={[
                { id: 'style-a', role: 'activity', text: lines(t.nodeADirty), kind: LogicFigureEntityKind.Important },
                {
                  id: 'style-path',
                  role: 'activity',
                  text: lines(t.pathReused),
                  kind: LogicFigureEntityKind.Secondary,
                },
                {
                  id: 'style-b',
                  role: 'activity',
                  text: lines(t.nodeBReused),
                  kind: LogicFigureEntityKind.Secondary,
                },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowGroup
          id="move-case"
          caption={{
            side: 'top',
            title: { text: t.moveGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="move-row" kind="linear" direction="right" gap={24} itemWidth="fill">
            <FlowEntities
              items={[
                { id: 'move-a', role: 'activity', text: lines(t.nodeADirty), kind: LogicFigureEntityKind.Important },
                {
                  id: 'move-path',
                  role: 'activity',
                  text: lines(t.pathDirty),
                  kind: LogicFigureEntityKind.Important,
                },
                {
                  id: 'move-b',
                  role: 'activity',
                  text: lines(t.nodeBReused),
                  kind: LogicFigureEntityKind.Secondary,
                },
              ]}
            />
          </FlowLayout>
        </FlowGroup>
      </FlowLayout>

      <FlowRelations
        items={[
          {
            source: 'style-a',
            target: 'style-path',
            role: BuiltinRelationRole.Dependency,
            kind: LogicFigureRelationKind.Secondary,
          },
          { source: 'move-a', target: 'move-path' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default UpdateReuse;
