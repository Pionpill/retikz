import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { compositeCompileI18n } from './composite-compile.i18n';

/** Composite 双向编译协议 Block 流程图的语言 */
export type CompositeCompileProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 definition.compile 的双向协议上下文与返回联合 */
const CompositeCompile: FC<CompositeCompileProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeCompileI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={32} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="cc-res"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="CompositeResolution"
                description={t.resDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'ir', type: 'unknown' },
                  { name: 'key', type: 'string' },
                  { name: 'schema', type: 'ZodType' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="cc-ctx"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="CompositeCompileContext"
                description={t.ctxDesc}
                sectionTitles={{ attributes: 'Attributes (part)', methods: 'Methods (part)' }}
                attributes={[
                  { name: 'proposal', type: 'LayoutProposal' },
                  { name: 'evaluation', type: 'CompositeEvaluation' },
                  { name: 'canPatch', type: 'boolean' },
                ]}
                methods={[
                  'measureChild(child, proposal, axis) => MeasurementProbe',
                  'layoutChild(child, proposal) => LayoutChildProbe',
                  'replay(result, wrapper?) => CompositeCompileChild',
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={14}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-compile-comp"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="definition.compile"
                description={t.ccDesc}
                sectionFieldDirections={{ body: 'column' }}
                params={[
                  { id: 'cc-ir-in', name: 'ir', type: 'unknown' },
                  { id: 'cc-ctx-in', name: 'context', type: 'CompositeCompileContext' },
                  { id: 'cc-memo-in', name: 'memo?', type: 'object' },
                ]}
                body={[...t.ccBody]}
                returns="CompositeEvaluationResult"
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="cc-out"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="CompositeEvaluationResult"
                description={t.outDesc}
                hiddenSectionTitles
                attributes={[
                  'CompositeContributionResult',
                  '| (CompositeCompileResult & { children })',
                  '| (CompositeCompileResult & { patches })',
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-measure"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="context.measureChild"
                description={t.measureDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'args', type: 'child / proposal / axis' }]}
                body={[...t.measureBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-layout"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="context.layoutChild"
                description={t.layoutDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'args', type: 'child / proposal' }]}
                body={[...t.layoutBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-replay"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="context.replay"
                description={t.replayDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ body: 'column' }}
                params={[{ name: 'args', type: 'result / wrapper?' }]}
                body={[...t.replayBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'cc-res', anchor: 'right' }, '-|-', { id: 'cc-ir-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cc-ctx', anchor: 'right' }, '-|-', { id: 'cc-ctx-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'cc-measure', anchor: 'out' }, '-|-', { id: 'fn-measure', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'cc-layout', anchor: 'out' }, '-|-', { id: 'fn-layout', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'cc-replay', anchor: 'out' }, '-|-', { id: 'fn-replay', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[
          { id: 'fn-compile-comp', anchor: 'bottom' },
          { id: 'cc-out', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default CompositeCompile;
