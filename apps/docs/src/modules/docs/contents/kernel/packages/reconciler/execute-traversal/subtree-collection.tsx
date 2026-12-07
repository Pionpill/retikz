import { FlowEntities, FlowGroup, FlowLayout, FlowRelations } from '@retikz/diagram-react/flow';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { PreviewFlowDiagram } from '@/modules/docs/components/component-preview/theme';
import { LogicFigureEntityKind, logicFigureGraphProps } from '@/modules/docs/components/logic-figure';

import { subtreeCollectionI18n } from './subtree-collection.i18n';

/** SubtreeCompileState 收集流程图的显示语言 */
export type SubtreeCollectionProps = { lang?: Lang };

const lines = (pair: readonly [string, string]) => [
  { text: pair[0], font: { size: 13 } },
  { text: pair[1], font: { size: 11 }, fill: 'gray' },
];

/** 展示 SubtreeCompileState 从空帧初始化、三类子项分流写入到收尾回填与交付的完整收集流程 */
const SubtreeCollection: FC<SubtreeCollectionProps> = props => {
  const { lang = 'zh' } = props;
  const t = subtreeCollectionI18n[lang];

  return (
    <PreviewFlowDiagram {...logicFigureGraphProps()} style={{ maxWidth: '100%', height: 'auto' }}>
      <FlowLayout id="subtree-collection" kind="linear" direction="right" gap={20} align="center">
        <FlowEntities
          items={[{ id: 'init', role: 'activity', text: lines(t.init), kind: LogicFigureEntityKind.Secondary }]}
        />

        <FlowGroup
          id="collect-group"
          caption={{
            side: 'top',
            title: { text: t.collectGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="collect-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                { id: 'write-leaf', role: 'activity', text: lines(t.writeLeaf) },
                {
                  id: 'write-path',
                  role: 'activity',
                  text: lines(t.writePath),
                  kind: LogicFigureEntityKind.Important,
                },
                { id: 'write-nested', role: 'activity', text: lines(t.writeNested) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowGroup
          id="finalize-group"
          caption={{
            side: 'top',
            title: { text: t.finalizeGroup, textColor: 'gray', font: { size: 12, weight: 'normal' } },
          }}
          border={{ stroke: 'lightgray', dashPattern: [4, 3] }}
          padding={{ top: 8, right: 12, bottom: 10, left: 12 }}
          cornerRadius={6}
        >
          <FlowLayout id="finalize-items" kind="linear" direction="down" gap={10} itemWidth="match-largest">
            <FlowEntities
              items={[
                {
                  id: 'flush-paths',
                  role: 'activity',
                  text: lines(t.flushPaths),
                  kind: LogicFigureEntityKind.Important,
                },
                { id: 'merge-out', role: 'activity', text: lines(t.mergeOut) },
              ]}
            />
          </FlowLayout>
        </FlowGroup>

        <FlowEntities
          items={[{ id: 'deliver', role: 'activity', text: lines(t.deliver), kind: LogicFigureEntityKind.Important }]}
        />
      </FlowLayout>

      <FlowRelations
        items={[
          { source: 'init', target: 'collect-group' },
          { source: 'collect-group', target: 'finalize-group' },
          { source: 'flush-paths', target: 'merge-out' },
          { source: 'finalize-group', target: 'deliver' },
        ]}
      />
    </PreviewFlowDiagram>
  );
};

export default SubtreeCollection;
