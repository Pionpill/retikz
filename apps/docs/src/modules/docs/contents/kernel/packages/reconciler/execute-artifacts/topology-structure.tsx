import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ObjectBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { topologyStructureI18n } from './topology-structure.i18n';

/** Topology 输出结构示例 Block 图的显示语言 */
export type TopologyStructureProps = { lang?: Lang };

/** 用 ObjectBlock 展示 revision=3 时 { root, topology } 中具名节点 A 与匿名节点 [1] 的具体字段与父子引用关系 */
const TopologyStructure: FC<TopologyStructureProps> = props => {
  const { lang = 'zh' } = props;
  const t = topologyStructureI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={32} alignItems="center">
        <FlexLayoutItem>
          <ObjectBlock
            id="ts-res"
            size={{ x: { kind: 'fixed', value: 260 } }}
            name={t.resName}
            description={t.resDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { name: 'root', value: "['root']" },
              { id: 'ts-t0', name: 'topology[0]', value: t.t0Val },
              { id: 'ts-t1', name: 'topology[1]', value: t.t1Val },
              { id: 'ts-t2', name: 'topology[2]', value: t.t2Val },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={10}>
            <FlexLayoutItem>
              <ObjectBlock
                id="ts-c0"
                size={{ x: { kind: 'fixed', value: 420 } }}
                name={t.c0Name}
                description={t.c0Desc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'identity', value: "['root', 'node', 'A', 'emission', 'node:group', '0']" },
                  { name: 'parent', value: t.parentRoot },
                  { name: 'primitivePath', value: "['primitives', 0]" },
                ]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <ObjectBlock
                id="ts-c1"
                size={{ x: { kind: 'fixed', value: 420 } }}
                name={t.c1Name}
                description={t.c1Desc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'identity', value: "['root', 'node', 'A', 'emission', 'node:rect', '0']" },
                  { name: 'parent', value: t.parentGroup },
                  { name: 'primitivePath', value: "['primitives', 0, 'children', 0]" },
                ]}
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <ObjectBlock
                id="ts-c2"
                size={{ x: { kind: 'fixed', value: 420 } }}
                name={t.c2Name}
                description={t.c2Desc}
                hiddenSectionTitles
                sectionFieldDirections={{ attributes: 'column' }}
                attributes={[
                  { name: 'identity', value: "['root', 'candidate', '3', 'node', '1', 'emission', 'node:rect', '0']" },
                  { name: 'parent', value: t.parentRoot },
                  { name: 'primitivePath', value: "['primitives', 1]" },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'ts-t0', anchor: 'out' }, '-|-', { id: 'ts-c0', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ts-t1', anchor: 'out' }, '-|-', { id: 'ts-c1', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ts-t2', anchor: 'out' }, '-|-', { id: 'ts-c2', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default TopologyStructure;
