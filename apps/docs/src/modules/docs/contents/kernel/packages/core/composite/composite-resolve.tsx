import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { compositeResolveI18n } from './composite-resolve.i18n';

/** Composite 绑定与声明解析 Block 流程图的语言 */
export type CompositeResolveProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 bindComposite / resolveComposite 的查表与载荷校验 */
const CompositeResolve: FC<CompositeResolveProps> = props => {
  const { lang = 'zh' } = props;
  const t = compositeResolveI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={32} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="cr-ir"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="IRComposite"
                description={t.irDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'namespace', type: 'string' },
                  { name: 'type', type: 'string' },
                  { name: 'key?', type: 'string' },
                  { name: 'id?', type: 'string' },
                  { name: '[field]', type: 'JsonValue' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="cr-reg"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="CompositeRegistry"
                description={t.regDesc}
                hiddenSectionTitles
                definition={'ReadonlyMap<string,\n  ReadonlyMap<string,\n    AnyCompositeDefinition>>'}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="fn-resolve-comp"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="bindComposite / resolveComposite"
            description={t.rcDesc}
            sectionIds={{ returns: 'cr-ret-sec' }}
            sectionTitles={{ params: 'Params (part)' }}
            sectionFieldDirections={{ body: 'column' }}
            params={[
              { id: 'cr-in', name: 'source', type: 'IRComposite' },
              { id: 'cr-reg-in', name: 'composites', type: 'CompositeRegistry' },
            ]}
            body={[...t.rcBody]}
            returns="CompositeResolution"
          />
        </FlexLayoutItem>

        <FlexLayoutItem alignSelf="end">
          <TypeBlock
            id="cr-out"
            size={{ x: { kind: 'fixed', value: 270 } }}
            name="CompositeResolution"
            description={t.outDesc}
            sectionTitles={{ attributes: 'Attributes (part)', methods: 'Methods' }}
            attributes={[
              { name: 'kind', type: "'compile'" },
              { name: 'key', type: 'string' },
              { name: 'ir', type: 'unknown' },
              { name: 'schema', type: 'ZodType' },
              { name: 'artifactSchema?', type: 'ZodType<JsonValue>' },
            ]}
            methods={['compile(ir, context, memo?) => CompositeEvaluationResult']}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'cr-ir', anchor: 'right' }, '-|-', { id: 'cr-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cr-reg', anchor: 'right' }, '-|-', { id: 'cr-reg-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'cr-ret-sec', anchor: 'right' }, '-|-', { id: 'cr-out', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default CompositeResolve;
