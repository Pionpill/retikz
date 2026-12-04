import { Draw, Layout, Node } from '@retikz/react';
import { Map } from '@retikz/standard-react/collection';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { registryMapI18n } from './registry-map.i18n';

/** 注册表键结构图的语言 */
export type RegistryMapProps = { lang?: Lang };

/** 对比普通能力的单级键 Map 与 Composite 的两级嵌套 Map */
const RegistryMap: FC<RegistryMapProps> = props => {
  const { lang = 'zh' } = props;
  const t = registryMapI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <Map
        position={[0, 0]}
        label={{ text: t.singleTitle }}
        entries={[
          { key: { content: 'rectangle' }, value: { content: 'ShapeDefinition (built-in)' } },
          { key: { content: 'ellipse' }, value: { content: 'ShapeDefinition (built-in)' } },
          {
            key: { id: 'reg-cloud-key', content: 'cloud' },
            value: { id: 'reg-cloud', content: 'ShapeDefinition (custom)', style: { fill: 'dodgerblue' } },
          },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 84 } },
          value: { layout: { width: 172 } },
        }}
      />
      <Node
        id="ir-s"
        position={[128, 148]}
        text={t.irSingle}
        style={{ font: { size: 12 }, stroke: 'darkorange', fill: 'darkorange', opacity: { fill: 0.08 } }}
        layout={{ padding: { x: 10, y: 6 } }}
      />

      <Map
        position={[332, 0]}
        label={{ text: t.compTitle }}
        entries={[
          { key: { content: 'standard' }, value: { content: 'Map<type, Def>' } },
          { key: { id: 'ns-ex-key', content: 'example' }, value: { id: 'ns-ex', content: 'Map<type, Def>' } },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 84 } },
          value: { layout: { width: 120 } },
        }}
      />
      <Map
        position={[596, 30]}
        label={{ text: 'namespace: "example"' }}
        entries={[
          {
            key: { id: 'reg-pair-key', content: 'pair' },
            value: { id: 'reg-pair', content: 'CompositeDefinition', style: { fill: 'dodgerblue' } },
          },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 64 } },
          value: { layout: { width: 152 } },
        }}
      />
      <Node
        id="ir-c"
        position={[560, 148]}
        text={t.irComp}
        style={{ font: { size: 12 }, stroke: 'darkorange', fill: 'darkorange', opacity: { fill: 0.08 } }}
        layout={{ padding: { x: 10, y: 6 } }}
      />

      <Draw way={['ir-s.top', '|-|', 'reg-cloud-key.bottom']} arrow="->" />
      <Draw way={['ns-ex.right', 'reg-pair-key.left']} arrow="->" />
      <Draw way={['ir-c.top', '|-|', 'ns-ex-key.bottom']} arrow="->" />
    </Layout>
  );
};

export default RegistryMap;
