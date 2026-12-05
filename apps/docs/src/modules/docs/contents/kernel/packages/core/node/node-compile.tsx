import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { nodeCompileI18n } from './node-compile.i18n';

/** Node 编译求值 Block 流程图的语言 */
export type NodeCompileProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 compileNode 的上下文、Prepared 切片、layoutNode/emitNode 与输出 */
const NodeCompile: FC<NodeCompileProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeCompileI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={30} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={8}>
            <FlexLayoutItem>
              <TypeBlock
                id="nc-canon"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="CanonicalNode"
                description={t.canonDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'layout', type: 'CanonicalNodeLayout' },
                  { name: 'shape', type: 'CanonicalNodeShape' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="nc-ctx"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="NodeCompileContext"
                description={t.ctxDesc}
                sectionTitles={{ attributes: 'Attributes (part)', methods: 'Methods (part)' }}
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'positionContext', type: 'PositionTargetEvaluateContext' },
                  { name: 'allocationWidthProposal?', type: 'LayoutAxisProposal' },
                ]}
                methods={[
                  'measureText(text: string, font: TextFont) => TextMetrics',
                  'registerPaint(paint?: InputPaintResolution) => PaintValue | undefined',
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="nc-prep"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="PreparedNodeCompilation"
                description={t.prepDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'layout?', type: 'PreparedNodeLayout' },
                  { name: 'emit?', type: 'PreparedNodeEmit' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-compile-node"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="compileNode"
                description={t.cnDesc}
                sectionFieldDirections={{ body: 'column' }}
                params={[
                  { id: 'nc-in', name: 'canon', type: 'CanonicalNode' },
                  { id: 'nc-ctx-in', name: 'context', type: 'NodeCompileContext' },
                  { id: 'nc-prep-in', name: 'prepared?', type: 'PreparedNodeCompilation' },
                ]}
                body={[...t.cnBody]}
                returns="CompiledNode"
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="nc-out"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="CompiledNode"
                description={t.outDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'shape', type: 'CanonicalNodeShape' },
                  { name: 'boundary', type: 'CanonicalNodeBoundary' },
                  { name: 'layout', type: 'PreparedNodeLayout' },
                  { name: 'emit', type: 'PreparedNodeEmit' },
                  { name: 'alignmentGuides?', type: 'LayoutAlignmentGuide[]' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-layout"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="layoutNode"
                description={t.layoutDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'input', type: 'canon / ctx / prepared?' }]}
                body={[...t.layoutBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-emit"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="emitNode"
                description={t.emitDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'input', type: 'canon / layout / prep?' }]}
                body={[...t.emitBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'nc-canon', anchor: 'right' }, '-|-', { id: 'nc-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'nc-ctx', anchor: 'right' }, '-|-', { id: 'nc-ctx-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'nc-prep', anchor: 'right' }, '-|-', { id: 'nc-prep-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'nc-layout', anchor: 'out' }, '-|-', { id: 'fn-layout', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'nc-emit', anchor: 'out' }, '-|-', { id: 'fn-emit', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[
          { id: 'fn-compile-node', anchor: 'bottom' },
          { id: 'nc-out', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default NodeCompile;
