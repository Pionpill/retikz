import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ObjectBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { occurrenceFigureI18n } from './occurrence-figure.i18n';

/** 图示语言参数 */
export type OccurrenceFigureProps = { lang?: Lang };

/** 用 ObjectBlock 展示嵌套容器在同一次编译中各自保留局部 key 空间，并按独立 occurrence 发布产物 */
const OccurrenceFigure: FC<OccurrenceFigureProps> = props => {
  const { lang = 'zh' } = props;
  const t = occurrenceFigureI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="center">
        <FlexLayoutItem>
          <ObjectBlock
            id="occ-outer"
            size={{ x: { kind: 'fixed', value: 200 } }}
            name="Outer FlexLayout"
            description={t.outerDesc}
            hiddenSectionTitles
            sectionFieldDirections={{ attributes: 'column' }}
            attributes={[
              { id: 'occ-slot-0', name: 'children[0]', value: t.slot0Val },
              { id: 'occ-slot-1', name: 'children[1]', value: t.slot1Val },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16}>
            <FlexLayoutItem>
              <FlexLayout direction="row" gap={72} alignItems="center">
                <FlexLayoutItem>
                  <ObjectBlock
                    id="occ-inner-1"
                    size={{ x: { kind: 'fixed', value: 210 } }}
                    name={t.inner1Name}
                    description={t.inner1Desc}
                    hiddenSectionTitles
                    attributes={[{ id: 'occ-inner-1-item', name: 'item', value: "key: 'item'" }]}
                  />
                </FlexLayoutItem>
                <FlexLayoutItem>
                  <ObjectBlock
                    id="occ-art-1"
                    size={{ x: { kind: 'fixed', value: 230 } }}
                    name="FlexLayoutArtifact"
                    description={t.art1Desc}
                    hiddenSectionTitles
                    sectionFieldDirections={{ attributes: 'column' }}
                    attributes={[
                      { name: 'occurrence', value: t.occ1 },
                      { name: 'items[0].key', value: "'item'" },
                    ]}
                  />
                </FlexLayoutItem>
              </FlexLayout>
            </FlexLayoutItem>

            <FlexLayoutItem>
              <FlexLayout direction="row" gap={72} alignItems="center">
                <FlexLayoutItem>
                  <ObjectBlock
                    id="occ-inner-2"
                    size={{ x: { kind: 'fixed', value: 210 } }}
                    name={t.inner2Name}
                    description={t.inner2Desc}
                    hiddenSectionTitles
                    attributes={[{ id: 'occ-inner-2-item', name: 'item', value: "key: 'item'" }]}
                  />
                </FlexLayoutItem>
                <FlexLayoutItem>
                  <ObjectBlock
                    id="occ-art-2"
                    size={{ x: { kind: 'fixed', value: 230 } }}
                    name="FlexLayoutArtifact"
                    description={t.art2Desc}
                    hiddenSectionTitles
                    sectionFieldDirections={{ attributes: 'column' }}
                    attributes={[
                      { name: 'occurrence', value: t.occ2 },
                      { name: 'items[0].key', value: "'item'" },
                    ]}
                  />
                </FlexLayoutItem>
              </FlexLayout>
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'occ-slot-0', anchor: 'out' }, '-|-', { id: 'occ-inner-1', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'occ-slot-1', anchor: 'out' }, '-|-', { id: 'occ-inner-2', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[
          { id: 'occ-inner-1', anchor: 'right' },
          { id: 'occ-art-1', anchor: 'left' },
        ]}
        arrow="->"
        label={{ text: t.publish, position: 'midway', side: 'above', style: { font: { size: 12 }, textColor: 'gray' } }}
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[
          { id: 'occ-inner-2', anchor: 'right' },
          { id: 'occ-art-2', anchor: 'left' },
        ]}
        arrow="->"
        label={{ text: t.publish, position: 'midway', side: 'above', style: { font: { size: 12 }, textColor: 'gray' } }}
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default OccurrenceFigure;
