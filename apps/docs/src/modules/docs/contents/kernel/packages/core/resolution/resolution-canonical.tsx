import { Draw, Layout } from '@retikz/react';
import { Map } from '@retikz/standard-react/collection';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { resolutionCanonicalI18n } from './resolution-canonical.i18n';

/** 声明解析数据结构对比图的语言 */
export type ResolutionCanonicalProps = { lang?: Lang };

/** 用真实键值快照对照 IRNode 经 resolveNode 变为 CanonicalNode 的关键字段变化 */
const ResolutionCanonical: FC<ResolutionCanonicalProps> = props => {
  const { lang = 'zh' } = props;
  const t = resolutionCanonicalI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <Map
        position={[0, 0]}
        label={{ text: t.inputTitle }}
        entries={[
          { key: { content: 'shape' }, value: { id: 'in-shape', content: "'rectangle'" } },
          { key: { content: 'style.fill' }, value: { id: 'in-fill', content: '0.12' } },
          { key: { content: 'style.shadow' }, value: { id: 'in-shadow', content: "'md'" } },
          { key: { content: 'style.strokeWidth' }, value: { id: 'in-sw', content: 'undefined' } },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 124 } },
          value: { layout: { width: 112 } },
        }}
      />
      <Map
        position={[0, 154]}
        label={{ text: t.scopeTitle }}
        entries={[
          { key: { content: 'style.color' }, value: { id: 'sc-color', content: "'#2563eb'" } },
          { key: { content: 'node.strokeWidth' }, value: { id: 'sc-sw', content: '2' } },
          { key: { content: 'theme.mode' }, value: { id: 'sc-mode', content: "'light'" } },
        ]}
        defaultCell={{
          layout: { height: 28 },
          style: { font: { size: 12 } },
          key: { layout: { width: 124 } },
          value: { layout: { width: 112 } },
        }}
      />
      <Map
        position={[430, 58]}
        label={{ text: t.outputTitle }}
        entries={[
          {
            key: { id: 'out-shape-key', content: 'shape' },
            value: { id: 'out-shape', content: '{ definition: rectangle, params }', style: { fill: 'dodgerblue' } },
          },
          {
            key: { id: 'out-fill-key', content: 'style.fill' },
            value: { id: 'out-fill', content: "'#e5ecfd' (0.12 × #2563eb)", style: { fill: 'darkorange' } },
          },
          {
            key: { id: 'out-shadow-key', content: 'style.shadow' },
            value: {
              id: 'out-shadow',
              content: '{ offsetX:0, offsetY:3, blur:6, … }',
              style: { fill: 'darkorange' },
            },
          },
          {
            key: { id: 'out-sw-key', content: 'style.strokeWidth' },
            value: { id: 'out-sw', content: '2 (inherited)' },
          },
        ]}
        defaultCell={{
          layout: { height: 30 },
          style: { font: { size: 12 } },
          key: { layout: { width: 124 } },
          value: { layout: { width: 230 } },
        }}
      />
      <Draw
        way={['in-fill.right', '-|-', 'out-fill-key.left']}
        label={{ text: t.arrow, side: 'top', font: { size: 12 }, position: 0.25 }}
        arrow="->"
      />
      <Draw way={['sc-color.right', '-|-', 'out-sw-key.left']} arrow="->" style={{ dashPattern: [5, 3] }} />
    </Layout>
  );
};

export default ResolutionCanonical;
