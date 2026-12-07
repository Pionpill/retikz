import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { compositeStateI18n } from './composite-state.i18n';

/** 复合求值会话状态与重放契约 Block 图的语言 */
export type CompositeStateProps = { lang?: Lang };

/** 用 ClassBlock、TypeBlock 与 FunctionBlock 展示 CompositeCompileState、CompositeReplayTransaction 与 preflight/commit 契约 */
const CompositeState: FC<CompositeStateProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeStateI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="center">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={24}>
            <FlexLayoutItem>
              <ClassBlock
                id="cs-state"
                size={{ x: { kind: 'fixed', value: 330 } }}
                name="CompositeCompileState"
                description={t.stateDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'measurements', type: 'Map<string, LayoutContribution>' },
                  { id: 'cs-f-lr', name: 'layoutResults', type: 'WeakMap<object, LayoutEntry>' },
                  { id: 'cs-f-rt', name: 'replayTransactions', type: 'WeakMap<object, ReplayTx>' },
                  { id: 'cs-f-oc', name: 'outputChildren', type: 'WeakMap<object, OutputEntry>' },
                  { name: 'failures', type: 'WeakMap<object, ProbeFailure>' },
                ]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <TypeBlock
                id="cs-tx"
                size={{ x: { kind: 'fixed', value: 330 } }}
                name="CompositeReplayTransaction"
                description={t.txDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'owner / used', type: 'CompositeCompileOwner / boolean' },
                  { name: 'primitives / zIndices', type: 'ScenePrimitive[] / number[]' },
                  { name: 'namespaceChanges', type: 'NamespaceFrameChange[]' },
                  { name: 'resources / warnings', type: 'SceneResources / Warning[]' },
                  { name: 'defaults / theme / materialize?', type: 'Inheritance / (ctx) => Tx' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={28}>
            <FlexLayoutItem>
              <FunctionBlock
                id="cs-pre"
                size={{ x: { kind: 'fixed', value: 290 } }}
                name="preflightCompositeOutputs"
                description={t.preDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                body={[...t.preBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <FunctionBlock
                id="cs-commit"
                size={{ x: { kind: 'fixed', value: 290 } }}
                name="commitCompositeReplay"
                description={t.commitDesc}
                hiddenSectionTitles
                sectionFieldDirections={{ body: 'column' }}
                body={[...t.commitBody]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[
          { id: 'cs-state', anchor: 'bottom' },
          { id: 'cs-tx', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cs-state', anchor: 'right' }, '-|-', { id: 'cs-pre', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'cs-tx', anchor: 'right' }, '-|-', { id: 'cs-commit', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[
          { id: 'cs-pre', anchor: 'bottom' },
          { id: 'cs-commit', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default CompositeState;
