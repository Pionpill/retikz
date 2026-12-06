import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { traversalDispatchI18n } from './traversal-dispatch.i18n';

/** 遍历与元素组装分发 Block 图的语言 */
export type TraversalDispatchProps = { lang?: Lang };

/** 用 FunctionBlock 与 TypeBlock 展示 compileElement 到 Scope 与三类叶子组装器的分发契约 */
const TraversalDispatch: FC<TraversalDispatchProps> = props => {
  const { lang = 'zh' } = props;
  const t = traversalDispatchI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <FunctionBlock
            id="td-exec"
            size={{ x: { kind: 'fixed', value: 254 } }}
            name="compileElement"
            description={t.execDesc}
            sectionFieldDirections={{ body: 'column' }}
            params={[
              { name: 'child', type: 'IRChild' },
              { name: 'frame', type: 'SubtreeCompileRuntime' },
            ]}
            body={[...t.execBody]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={10}>
            <FlexLayoutItem>
              <FunctionBlock
                id="td-scope"
                size={{ x: { kind: 'fixed', value: 284 } }}
                name="visitScope"
                description={t.scopeDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                body={[...t.scopeBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="td-node"
                size={{ x: { kind: 'fixed', value: 284 } }}
                name="visitNode → assembleNode"
                description={t.nodeDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                body={[...t.nodeBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="td-coord"
                size={{ x: { kind: 'fixed', value: 284 } }}
                name="visitCoordinate"
                description={t.coordDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                body={[...t.coordBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="td-path"
                size={{ x: { kind: 'fixed', value: 284 } }}
                name="queuePathChild"
                description={t.pathDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                body={[...t.pathBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="td-state"
            size={{ x: { kind: 'fixed', value: 244 } }}
            name="SubtreeCompileState"
            description={t.stateDesc}
            hiddenSectionTitles
            attributes={[
              { name: 'primitives', type: 'InternalScenePrimitive[]' },
              { name: 'geometries', type: 'CompiledReferenceGeometry[]' },
              { name: 'paths', type: 'PendingPathEmission[]' },
              { name: 'publications', type: 'CompiledReferenceGeometry[]' },
              { name: 'bounds / allocations', type: 'LayoutBoundsContribution[]' },
              { name: 'alignmentGuides / artifacts', type: 'Guides & Artifacts' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'td-b-scope', anchor: 'out' }, '-|-', { id: 'td-scope', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'td-b-node', anchor: 'out' }, '-|-', { id: 'td-node', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'td-b-coord', anchor: 'out' }, '-|-', { id: 'td-coord', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'td-b-path', anchor: 'out' }, '-|-', { id: 'td-path', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'td-scope', anchor: 'right' }, '-|-', { id: 'td-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'td-node', anchor: 'right' }, '-|-', { id: 'td-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'td-coord', anchor: 'right' }, '-|-', { id: 'td-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'td-path', anchor: 'right' }, '-|-', { id: 'td-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default TraversalDispatch;
