import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { nodeResolveI18n } from './node-resolve.i18n';

/** Node 声明解析 Block 流程图的语言 */
export type NodeResolveProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 resolveNode 的输入、子分派逻辑与规范化产物 */
const NodeResolve: FC<NodeResolveProps> = props => {
  const { lang = 'zh' } = props;
  const t = nodeResolveI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={44} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <TypeBlock
                id="nr-ir"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="IRNode"
                description={t.irDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'position?', type: 'IRNodePosition' },
                  { name: 'shape?', type: 'IRShapeValue' },
                  { name: 'boundary?', type: 'IRBoundary' },
                  { name: 'scale?', type: 'number | IRAxisScale' },
                  { name: 'layout?', type: 'IRNodeLayout' },
                  { name: 'text?', type: 'string | IRTextLine[]' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="nr-ctx"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="NodeResolveContext"
                description={t.ctxDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'scopeDefaults', type: 'MergedScopeDefaults' },
                  { name: 'mode', type: 'ThemeMode' },
                  { name: 'nodeDistance', type: 'number' },
                  { name: 'shapeRegistry', type: 'ProviderRegistry' },
                  { name: 'boundaryRegistry', type: 'ProviderRegistry' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="fn-resolve-node"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="resolveNode"
            description={t.rnDesc}
            sectionIds={{ returns: 'rn-ret-sec' }}
            sectionFieldDirections={{ body: 'column' }}
            params={[
              { id: 'rn-in', name: 'source', type: 'IRNode' },
              { id: 'rn-ctx', name: 'context', type: 'NodeResolveContext' },
            ]}
            body={[...t.rnBody]}
            returns="CanonicalNode"
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-shape"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="resolveNodeShape"
                description={t.shapeDesc}
                hiddenSectionTitles={true}
                params={[
                  { name: 'node', type: 'shape? / cornerRadius?' },
                  { name: 'context', type: 'shapeRegistry / scale' },
                ]}
                body={[...t.shapeBody]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="nr-canon"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="CanonicalNode"
                description={t.canonDesc}
                sectionTitles={{ attributes: 'Attributes (part)' }}
                attributes={[
                  { name: 'layout', type: 'CanonicalNodeLayout' },
                  { name: 'shape', type: 'CanonicalNodeShape' },
                  { name: 'boundary', type: 'CanonicalNodeBoundary' },
                  { name: 'style', type: 'CanonicalNodeStyle' },
                  { name: 'text?', type: 'CanonicalTextBlock' },
                  { name: 'labels', type: 'CanonicalNodeLabel[]' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'nr-ir', anchor: 'right' }, '-|-', { id: 'rn-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'nr-ctx', anchor: 'right' }, '-|-', { id: 'rn-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rn-shape', anchor: 'out' }, '-|-', { id: 'fn-shape', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rn-ret-sec', anchor: 'right' }, '-|-', { id: 'nr-canon', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default NodeResolve;
