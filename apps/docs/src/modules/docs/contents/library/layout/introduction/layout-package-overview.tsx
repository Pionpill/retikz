import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { layoutPackageOverviewI18n } from './layout-package-overview.i18n';

/** Layout 包结构总览图的语言参数 */
export type LayoutPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 展示 @retikz/core 上游契约、@retikz/layout 核心模块与双宿主适配器 */
const LayoutPackageOverview: FC<LayoutPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = layoutPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            id="pkg-core"
            size={{ x: { kind: 'fixed', value: 265 } }}
            name="@retikz/core"
            description={t.coreDesc}
            exports={[
              { id: 'core-composite', name: 'Composites', value: t.coreComposite, direction: 'column' },
              { id: 'core-probe', name: 'Probe', value: t.coreProbe, direction: 'column' },
              { id: 'core-replay', name: 'Replay', value: t.coreReplay, direction: 'column' },
              { id: 'core-ir', name: 'IR', value: t.coreIr, direction: 'column' },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-layout"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="@retikz/layout"
            note="v0.1.0"
            description={t.layoutDesc}
            sectionOrder={['modules', 'exports', 'dependencies']}
            sectionTitles={{
              modules: t.modulesTitle,
              exports: t.exportsTitle,
              dependencies: t.depsTitle,
            }}
            modules={[
              { id: 'layout-flex', name: 'flex', value: t.modFlex },
              { id: 'layout-grid', name: 'grid', value: t.modGrid },
              { id: 'layout-overlay', name: 'overlay', value: t.modOverlay },
              { id: 'layout-guides', name: 'guides', value: t.modGuides },
              { id: 'layout-errors', name: 'errors', value: t.modErrors },
            ]}
            exports={[
              {
                id: 'layout-defs',
                name: 'Definitions',
                value: 'flexLayoutDefinition, gridLayoutDefinition, overlayLayoutDefinition',
                direction: 'column',
              },
              {
                id: 'layout-schemas',
                name: 'Schemas',
                value: 'FlexLayoutSchema, GridLayoutSchema, OverlayLayoutSchema',
                direction: 'column',
              },
              {
                id: 'layout-guides-api',
                name: 'Guides',
                value: 'layoutGuides, createLayoutGuides',
                direction: 'column',
              },
            ]}
            dependencies={['@retikz/core', '@retikz/math', '@retikz/foundation']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-layout-react"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="@retikz/layout-react"
                description={t.reactDesc}
                hiddenSectionTitles={true}
                exports={[
                  { name: 'Containers', value: 'FlexLayout, GridLayout, OverlayLayout', direction: 'column' },
                  { name: 'Items', value: 'FlexLayoutItem, GridLayoutItem, OverlayLayoutItem', direction: 'column' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-layout-vanilla"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="@retikz/layout-vanilla"
                description={t.vanillaDesc}
                hiddenSectionTitles={true}
                exports={[
                  { name: 'Factories', value: 'flexLayout, gridLayout, overlayLayout', direction: 'column' },
                  { name: 'Adapters', value: '*InputEmbedAdapter', direction: 'column' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'core-composite', anchor: 'out' }, '-|-', { id: 'layout-flex', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'core-probe', anchor: 'out' }, '-|-', { id: 'layout-grid', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'core-replay', anchor: 'out' }, '-|-', { id: 'layout-overlay', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'core-ir', anchor: 'out' }, '-|-', { id: 'layout-guides', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'layout-defs', anchor: 'out' }, '-|-', { id: 'pkg-layout-react', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'layout-defs', anchor: 'out' }, '-|-', { id: 'pkg-layout-vanilla', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default LayoutPackageOverview;
