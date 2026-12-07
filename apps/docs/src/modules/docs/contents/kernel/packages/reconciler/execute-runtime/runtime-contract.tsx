import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { runtimeContractI18n } from './runtime-contract.i18n';

/** 运行环境分层契约 Block 图的语言 */
export type RuntimeContractProps = { lang?: Lang };

/** 用 TypeBlock 展示 CompileRuntime 到 Shared/Execution Context 与三组 CompileState 的分层契约 */
const RuntimeContract: FC<RuntimeContractProps> = props => {
  const { lang = 'zh' } = props;
  const t = runtimeContractI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={28} alignItems="start">
        <FlexLayoutItem>
          <TypeBlock
            id="rc-root"
            size={{ x: { kind: 'fixed', value: 214 } }}
            name="CompileRuntime"
            description={t.rtDesc}
            hiddenSectionTitles
            attributes={[
              { id: 'rc-f-ctx', name: 'context', type: 'CompileContext' },
              { id: 'rc-f-state', name: 'state', type: 'CompileState' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="rc-shared"
                size={{ x: { kind: 'fixed', value: 268 } }}
                name="SharedCompileContext"
                description={t.sharedDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'registries', type: 'CompileContextRegistries' },
                  { name: 'host', type: '{ measureText, lowerTex? }' },
                  { name: 'layout', type: '{ round, distances, rootFontSize }' },
                  { name: 'limits', type: '{ maxComposite/ClipDepth }' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="rc-exec-ctx"
                size={{ x: { kind: 'fixed', value: 268 } }}
                name="ExecutionCompileContext"
                description={t.execCtxDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'theme', type: 'CanonicalTheme' },
                  { name: 'compositeInputs', type: 'CompositeInputScope' },
                  { name: 'padding?', type: 'CompileOptions["padding"]' },
                  { name: 'deferPathTargets?', type: '(prepare) => void' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="rc-state"
                size={{ x: { kind: 'fixed', value: 268 } }}
                name="CompileState"
                description={t.stateDesc}
                hiddenSectionTitles
                attributes={[
                  { id: 'rc-s-exec', name: 'execution', type: 'ExecutionCompileState' },
                  { id: 'rc-s-ws', name: 'workspace', type: 'WorkspaceCompileState' },
                  { id: 'rc-s-comp', name: 'composite', type: 'CompositeCompileState' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="rc-exec-state"
                size={{ x: { kind: 'fixed', value: 274 } }}
                name="ExecutionCompileState"
                description={t.execStateDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'namespaceStack', type: 'NamespaceStack' },
                  { name: 'scopeTransformComposer', type: 'ScopeTransformComposer' },
                  { name: 'provenanceTracker?', type: 'CompileProvenanceTracker' },
                  { name: 'withWarningOccurrence', type: '(loc, fn) => T' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="rc-ws"
                size={{ x: { kind: 'fixed', value: 274 } }}
                name="WorkspaceCompileState"
                description={t.wsDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'boundaryStore', type: 'BoundaryStore' },
                  { name: 'paintRegistry / clipRegistry', type: 'Resource Registries' },
                  { name: 'diagnosticCollector', type: 'CompileDiagnosticCollector' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="rc-comp"
                size={{ x: { kind: 'fixed', value: 274 } }}
                name="CompositeCompileState"
                description={t.compDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'measurements', type: 'LRU Map (≤ 4096)' },
                  { name: 'layoutResults / replayTransactions', type: 'WeakMap Credentials' },
                  { name: 'outputChildren / failures', type: 'WeakMap Handles' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'rc-f-ctx', anchor: 'out' }, '-|-', { id: 'rc-shared', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'rc-f-ctx', anchor: 'out' }, '-|-', { id: 'rc-exec-ctx', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'rc-f-state', anchor: 'out' }, '-|-', { id: 'rc-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rc-s-exec', anchor: 'out' }, '-|-', { id: 'rc-exec-state', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rc-s-ws', anchor: 'out' }, '-|-', { id: 'rc-ws', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rc-s-comp', anchor: 'out' }, '-|-', { id: 'rc-comp', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
    </Layout>
  );
};

export default RuntimeContract;
