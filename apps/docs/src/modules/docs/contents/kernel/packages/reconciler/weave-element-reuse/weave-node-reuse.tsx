import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { weaveNodeReuseI18n } from './weave-node-reuse.i18n';

/** Node 阶段复用契约 Block 图的语言 */
export type WeaveNodeReuseProps = { lang?: Lang };

/** 用 FunctionBlock 与 TypeBlock 展示 executeWeaveNode、compileWeaveNode 与 PreparedNodeCompilation 契约 */
const WeaveNodeReuse: FC<WeaveNodeReuseProps> = props => {
  const { lang = 'zh' } = props;
  const t = weaveNodeReuseI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={26} alignItems="start">
        <FlexLayoutItem>
          <FunctionBlock
            id="wnr-exec"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name="executeWeaveNode"
            description={t.execDesc}
            sectionFieldDirections={{ params: 'column', body: 'column' }}
            params={[
              { name: 'child', type: 'IRNode' },
              { name: 'context', type: 'SubtreeCompileContext' },
              { name: 'previous', optional: true, type: 'WeaveStages<WeaveNodeState>' },
            ]}
            body={[...t.execBody]}
            returns="{ resolve, compile, referenceReads, reused }"
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="wnr-comp"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name="compileWeaveNode"
            description={t.compDesc}
            sectionFieldDirections={{ body: 'column' }}
            params={[
              { name: 'canon', type: 'CanonicalNode' },
              { name: 'previous?', type: '{ canon, compiled }' },
            ]}
            body={[...t.compBody]}
            returns="CompiledNode"
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="wnr-prep"
            size={{ x: { kind: 'fixed', value: 260 } }}
            name="PreparedNodeCompilation"
            description={t.prepDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'layout?.content', type: 'MeasuredContent' },
              { name: 'layout?.frame', type: 'MeasuredFrame' },
              { name: 'layout?.placement', type: 'NodePlacement' },
              { name: 'layout?.labels', type: 'PreparedLabelLayout[]' },
              { name: 'emit?.frame', type: 'ScenePrimitive[]' },
              { name: 'emit?.content', type: 'ScenePrimitive[]' },
              { name: 'emit?.labels', type: 'PreparedLabelEmit[]' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'wnr-call', anchor: 'out' }, '-|-', { id: 'wnr-comp', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'wnr-comp', anchor: 'right' }, '-|-', { id: 'wnr-prep', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default WeaveNodeReuse;
