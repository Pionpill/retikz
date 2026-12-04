import { Draw, Layout } from '@retikz/react';
import { Map } from '@retikz/standard-react/collection';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { artifactLayersI18n } from './artifact-layers.i18n';

/** 元素编译产物双层分桶图的语言 */
export type ArtifactLayersProps = { lang?: Lang };

/** 以 CompiledNode 为例展示 layout（外观无关）与 emit（外观相关）的双层产物与 overall 短路 */
const ArtifactLayers: FC<ArtifactLayersProps> = props => {
  const { lang = 'zh' } = props;
  const t = artifactLayersI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <Map
        position={[0, 86]}
        label={{ text: t.rootTitle }}
        entries={[
          { key: { content: 'shape / boundary' }, value: { content: t.shapeVal } },
          {
            key: { content: 'layout', style: { fill: 'dodgerblue' } },
            value: { id: 'root-layout', content: t.layoutVal, style: { fill: 'dodgerblue' } },
          },
          {
            key: { content: 'emit', style: { fill: 'darkorange' } },
            value: { id: 'root-emit', content: t.emitVal, style: { fill: 'darkorange' } },
          },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 112 } },
          value: { layout: { width: 204 } },
        }}
      />
      <Map
        position={[376, 0]}
        label={{ text: t.layoutTitle }}
        entries={[
          { key: { content: 'content' }, value: { content: t.contentVal } },
          { key: { content: 'shape' }, value: { content: t.shapeLayoutVal } },
          { key: { id: 'layout-anchor', content: 'placement' }, value: { content: t.placementVal } },
          { key: { content: 'labels' }, value: { content: t.labelsLayoutVal } },
          {
            key: { content: 'overall', style: { fill: 'dodgerblue' } },
            value: { content: t.layoutOverallVal, style: { fill: 'dodgerblue' } },
          },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 108 } },
          value: { layout: { width: 232 } },
        }}
      />
      <Map
        position={[376, 188]}
        label={{ text: t.emitTitle }}
        entries={[
          { key: { content: 'shape / content' }, value: { content: t.partsEmitVal } },
          { key: { id: 'emit-anchor', content: 'labels' }, value: { content: t.labelsEmitVal } },
          {
            key: { content: 'overall', style: { fill: 'darkorange' } },
            value: { content: t.emitOverallVal, style: { fill: 'darkorange' } },
          },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 108 } },
          value: { layout: { width: 232 } },
        }}
      />
      <Draw way={['root-layout.right', '-|-', 'layout-anchor.left']} arrow="->" />
      <Draw way={['root-emit.right', '-|-', 'emit-anchor.left']} arrow="->" />
    </Layout>
  );
};

export default ArtifactLayers;
