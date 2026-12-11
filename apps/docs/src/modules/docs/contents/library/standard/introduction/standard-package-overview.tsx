import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { standardPackageOverviewI18n } from './standard-package-overview.i18n';

/** Standard 包结构总览图的语言参数 */
export type StandardPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/standard 的上游依赖、四个子入口与代表子模块 */
const StandardPackageOverview: FC<StandardPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = standardPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={40} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-core"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/core"
                description={t.coreDesc}
                hiddenSectionTitles={true}
                exports={[
                  { id: 'core-composite', name: 'Composite', value: t.coreComposite },
                  { id: 'core-primitives', name: 'Primitives', value: t.corePrimitives },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-layout"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/layout"
                description={t.layoutDesc}
                hiddenSectionTitles={true}
                exports={[{ id: 'layout-containers', name: 'Layout', value: t.layoutFlexGrid }]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-extension"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/extension"
                description={t.extDesc}
                hiddenSectionTitles={true}
                exports={[{ id: 'ext-clip', name: 'Clip', value: t.extClip }]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-standard"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="@retikz/standard"
            note="v0.1.0"
            description={t.stdDesc}
            sectionOrder={['entries', 'exports', 'dependencies']}
            sectionTitles={{
              entries: t.stdEntriesTitle,
              exports: t.stdExportsTitle,
              dependencies: t.stdDepsTitle,
            }}
            entries={[
              { id: 'std-shape', name: '/shape', value: t.entryShape, direction: 'column' },
              { id: 'std-block', name: '/block', value: t.entryBlock, direction: 'column' },
              { id: 'std-collection', name: '/collection', value: t.entryCollection, direction: 'column' },
              { id: 'std-presentation', name: '/presentation', value: t.entryPresentation, direction: 'column' },
            ]}
            exports={[
              { name: 'Contracts', value: t.expContracts, direction: 'column' },
              { name: 'Shared by', value: t.expProtocols, direction: 'column' },
            ]}
            dependencies={['@retikz/core', '@retikz/layout', '@retikz/extension', '@retikz/math']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-block"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="block"
                description={t.blockDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Base', value: 'Block, BlockSection, BlockField' },
                  { name: 'Entities', value: 'Object, Type, Class, Instance, Function, Logic, Package, Module' },
                  { name: 'Extension', value: 'defineCodeBlock, CodeBlockPropsSchema' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-collection"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="collection"
                description={t.collectionDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Cell-based', value: 'Array, Map, Matrix, Stack, Queue, Chain' },
                  { name: 'Node-based', value: 'Tree' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'pkg-core', anchor: 'right' }, '-|-', { id: 'pkg-standard', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'layout-containers', anchor: 'out' }, '-|-', { id: 'std-block', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'ext-clip', anchor: 'out' }, '-|-', { id: 'std-presentation', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'std-block', anchor: 'out' }, '-|-', { id: 'mod-block', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'std-collection', anchor: 'out' }, '-|-', { id: 'mod-collection', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default StandardPackageOverview;
