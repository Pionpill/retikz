import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ClassBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { transformComposerI18n } from './transform-composer.i18n';

/** ScopeTransformComposer Block 图的显示语言 */
export type TransformComposerDiagramProps = { lang?: Lang };

/** 用 ClassBlock 与 TypeBlock 展示 ScopeTransformComposer 的两级缓存、投影方法与 ComposedScopeTransform 结构 */
const TransformComposerDiagram: FC<TransformComposerDiagramProps> = props => {
  const { lang = 'zh' } = props;
  const t = transformComposerI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={32} alignItems="start">
        <FlexLayoutItem>
          <ClassBlock
            id="tc-cls"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="ScopeTransformComposer"
            description={t.composerDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { id: 'tc-f-cache', name: 'transformCache', type: 'WeakMap<Chain, ComposedScopeTransform>' },
              { name: 'insertions', type: 'WeakMap<Chain, WeakMap<Chain, Map<number, Chain>>>' },
            ]}
            methods={[
              { id: 'tc-m-resolve', name: 'resolve', params: ['chain'], returns: 'ComposedScopeTransform' },
              { name: 'insert', params: ['chain', 'index', 'transforms'], returns: 'Chain' },
              { name: 'append', params: ['chain', 'transforms'], returns: 'Chain' },
              { name: 'apply', params: ['point', 'chain'], returns: 'IRPosition' },
              { name: 'inverse', params: ['point', 'chain'], returns: 'IRPosition' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <TypeBlock
            id="tc-composed"
            size={{ x: { kind: 'fixed', value: 280 } }}
            name="ComposedScopeTransform"
            description={t.composedDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'chain', type: 'ReadonlyArray<Transform>' },
              { name: 'forward', type: 'AffineMatrix' },
              { name: 'inverse', type: 'AffineMatrix | null' },
              { name: 'canApplyForwardMatrix', type: 'boolean' },
              { name: 'canApplyInverseMatrix', type: 'boolean' },
              { name: 'rotation', type: 'number' },
              { name: 'scaleX / scaleY', type: 'number' },
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'tc-f-cache', anchor: 'out' }, '-|-', { id: 'tc-composed', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default TransformComposerDiagram;
