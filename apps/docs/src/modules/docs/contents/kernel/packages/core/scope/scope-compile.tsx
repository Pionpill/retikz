import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { scopeCompileI18n } from './scope-compile.i18n';

/** Scope 编译求值 Block 流程图的语言 */
export type ScopeCompileProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 compileScope 的上下文、layoutScope/emitScope 子块与输出 */
const ScopeCompile: FC<ScopeCompileProps> = props => {
  const { lang = 'zh' } = props;
  const t = scopeCompileI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={30} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={8}>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-canon"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="CanonicalScope"
                description={t.canonDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'envelope', type: 'CanonicalScopeEnvelope' },
                  { name: 'transform', type: 'CanonicalScopeTransform' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-ctx"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="ScopeCompileContext"
                description={t.ctxDesc}
                sectionTitles={{ attributes: 'Attributes (part)', methods: 'Methods (part)' }}
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'positionContext', type: 'PositionTargetEvaluateContext' },
                  { name: 'layouts', type: 'CompiledReferenceGeometry[]' },
                ]}
                methods={['registerClip(clip) => string', 'registerClipPath(path) => string']}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-prep"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="PreparedScopeCompilation"
                description={t.prepDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'layout?', type: 'PreparedScopeLayout' },
                  { name: 'emit?', type: 'PreparedScopeEmit' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-compile-scope"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="compileScope"
                description={t.csDesc}
                sectionFieldDirections={{ body: 'column' }}
                params={[
                  { id: 'sc-in', name: 'canon', type: 'CanonicalScope' },
                  { id: 'sc-ctx-in', name: 'context', type: 'ScopeCompileContext' },
                  { id: 'sc-prep-in', name: 'prepared?', type: 'PreparedScopeCompilation' },
                ]}
                body={[...t.csBody]}
                returns="CompiledScope"
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="sc-out"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="CompiledScope"
                description={t.outDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'shape / boundary', type: 'Envelope Capabilities' },
                  { name: 'layout', type: 'PreparedScopeLayout & { overall }' },
                  { name: 'emit', type: 'PreparedScopeEmit & { overall }' },
                  { name: 'zIndex?', type: 'number' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={10}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-layout"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="layoutScope"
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
                name="emitScope"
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
        way={[{ id: 'sc-canon', anchor: 'right' }, '-|-', { id: 'sc-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'sc-ctx', anchor: 'right' }, '-|-', { id: 'sc-ctx-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'sc-prep', anchor: 'right' }, '-|-', { id: 'sc-prep-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'sc-layout', anchor: 'out' }, '-|-', { id: 'fn-layout', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'sc-emit', anchor: 'out' }, '-|-', { id: 'fn-emit', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[
          { id: 'fn-compile-scope', anchor: 'bottom' },
          { id: 'sc-out', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default ScopeCompile;
