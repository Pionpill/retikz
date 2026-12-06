import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { subtreeStateI18n } from './subtree-state.i18n';

/** SubtreeCompileState Block 图的显示语言 */
export type SubtreeStateDiagramProps = { lang?: Lang };

/** 用 TypeBlock 展示 SubtreeCompileState 的八条输出通道及其经 finish() 汇聚后的 SubtreeCompilation 契约 */
const SubtreeStateDiagram: FC<SubtreeStateDiagramProps> = props => {
  const { lang = 'zh' } = props;
  const t = subtreeStateI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            id="ss-state"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="SubtreeCompileState"
            description={t.stateDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { id: 'ss-s-prim', name: 'primitives', type: 'InternalScenePrimitive[]' },
              { id: 'ss-s-paths', name: 'paths', type: 'PendingPathEmission[]' },
              { id: 'ss-s-geo', name: 'geometries', type: 'CompiledReferenceGeometry[]' },
              { name: 'publications', type: 'CompiledReferenceGeometry[]' },
              { id: 'ss-s-bounds', name: 'bounds', type: 'LayoutBoundsContribution[]' },
              { id: 'ss-s-alloc', name: 'allocations', type: 'LayoutBoundsContribution[]' },
              { id: 'ss-s-guides', name: 'alignmentGuides', type: 'LayoutAlignmentGuide[]' },
              { id: 'ss-s-art', name: 'artifacts', type: 'CompositeArtifact[]' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="ss-comp"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="SubtreeCompilation"
            description={t.compDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { id: 'ss-c-prim', name: 'primitives', type: 'ScenePrimitive[]' },
              { name: 'primitiveZIndices', type: '(number | undefined)[]' },
              { id: 'ss-c-geo', name: 'geometries', type: 'CompiledReferenceGeometry[]' },
              { id: 'ss-c-vb', name: 'visualBounds', type: 'AxisAlignedBounds | undefined' },
              { id: 'ss-c-bounds', name: 'bounds', type: 'LayoutBoundsContribution[]' },
              {
                id: 'ss-c-layout',
                name: 'layout',
                type: '{\n  contribution?, allocations,\n  alignmentGuides?\n}',
              },
              { id: 'ss-c-art', name: 'artifacts', type: 'CompositeArtifact[]' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'ss-s-prim', anchor: 'out' }, '-|-', { id: 'ss-c-prim', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ss-s-paths', anchor: 'out' }, '-|-', { id: 'ss-c-prim', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'ss-s-geo', anchor: 'out' }, '-|-', { id: 'ss-c-geo', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ss-s-bounds', anchor: 'out' }, '-|-', { id: 'ss-c-vb', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ss-s-alloc', anchor: 'out' }, '-|-', { id: 'ss-c-layout', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ss-s-guides', anchor: 'out' }, '-|-', { id: 'ss-c-layout', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'ss-s-art', anchor: 'out' }, '-|-', { id: 'ss-c-art', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default SubtreeStateDiagram;
