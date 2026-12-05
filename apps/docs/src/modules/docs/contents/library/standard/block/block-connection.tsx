import { Entity, Graph, Relation } from '@retikz/graph-react';
import {
  Block,
  BlockTitle,
  BlockHeader,
  BlockDescription,
  BlockField,
  BlockSection,
} from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import { createGraphPreviewSource } from '@/modules/docs/preview';

import { blockConnectionI18n } from './block-connection.i18n';

/** boundary 覆盖 Surface padding */
const surfaceBoundary = { type: 'rectangle', params: { fit: 'tight', gap: 8.5 } } as const;

/** 固定当前 Block 高度的垂直中点 */
const blockCenterY = 57.6;

/** 连接示例语言 */
export type BlockConnectionProps = { lang?: Lang };

/** Relation 分别连接 Block 整体与具体 Section host */
const Demo: FC<BlockConnectionProps> = props => {
  const { lang = 'zh' } = props;
  return (
    <Graph>
      <Block id="user" size={{ x: { kind: 'fixed', value: 240 } }}>
        <BlockHeader>
          <BlockTitle text="User" />
          <BlockDescription text={blockConnectionI18n[lang].description} />
        </BlockHeader>
        <BlockSection id="user.fields" title={blockConnectionI18n[lang].fields}>
          <BlockField id="email" label="email" value="string" />
        </BlockSection>
      </Block>
      <Entity id="caller" role="activity" position={[-150, blockCenterY]}>
        {blockConnectionI18n[lang].caller}
      </Entity>
      <Entity id="validator" role="activity" position={[430, blockCenterY]}>
        {blockConnectionI18n[lang].validator}
      </Entity>
      <Relation
        role="dependency"
        source={{ id: 'caller', anchor: 'right' }}
        target={{ id: 'user', anchor: 'left', boundary: surfaceBoundary }}
        way={[{ id: 'caller', anchor: 'right' }, '-|-', { id: 'user', anchor: 'left', boundary: surfaceBoundary }]}
      />
      <Relation
        role="dependency"
        source={{ id: 'validator', anchor: 'left' }}
        target={{ id: 'email', anchor: 'out' }}
        way={[{ id: 'validator', anchor: 'left' }, '-|-', { id: 'email', anchor: 'out' }]}
      />
    </Graph>
  );
};

export const previewSource = createGraphPreviewSource(() => Demo({}));

export default Demo;
