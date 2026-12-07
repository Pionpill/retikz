import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { vanillaPackageOverviewI18n } from './vanilla-package-overview.i18n';

/** Vanilla 包结构总览图的语言参数 */
export type VanillaPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/vanilla 上游依赖、双入口与三层子模块 */
const VanillaPackageOverview: FC<VanillaPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = vanillaPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-core"
                size={{ x: { kind: 'fixed', value: 220 } }}
                name="@retikz/core"
                description={t.coreDesc}
                exports={[{ id: 'core-ir', name: 'IR', value: t.coreIr }]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-reconciler"
                size={{ x: { kind: 'fixed', value: 220 } }}
                name="@retikz/reconciler"
                description={t.recDesc}
                exports={[{ id: 'rec-session', name: 'Session', value: t.recSession }]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-render"
                size={{ x: { kind: 'fixed', value: 220 } }}
                name="@retikz/render"
                description={t.renderDesc}
                exports={[
                  { id: 'render-svg', name: 'SVG', value: t.renderSvg },
                  { id: 'render-target', name: 'Target', value: t.renderTarget },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-vanilla"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="@retikz/vanilla"
            note="v0.5.0-beta.1"
            description={t.vanDesc}
            sectionOrder={['entries', 'modules', 'dependencies']}
            sectionTitles={{
              entries: t.entriesTitle,
              modules: t.modulesTitle,
              dependencies: t.depsTitle,
            }}
            entries={[
              { name: '.', value: t.entryRoot },
              { name: './dom', value: t.entryDom },
            ]}
            modules={[
              { id: 'van-norm', name: 'normalize', value: t.modNormalize },
              { id: 'van-rt', name: 'runtime', value: t.modRuntime },
              { id: 'van-dom', name: 'dom', value: t.modDom },
            ]}
            dependencies={['@retikz/core', '@retikz/reconciler', '@retikz/render', '@retikz/foundation']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-norm"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="normalize"
                description={t.normDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Factories', value: 'scene, node, path, scope, embed' },
                  { name: 'Parsers', value: 'normalizeScene, parseWay, parseTargetSugar' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-dom"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="dom (./dom)"
                description={t.domDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Mount', value: 'mountSceneView, SceneView' },
                  { name: 'Target', value: 'createDomRenderTarget, MountOptions' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'core-ir', anchor: 'out' }, '-|-', { id: 'van-norm', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'rec-session', anchor: 'out' }, '-|-', { id: 'van-rt', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'render-svg', anchor: 'out' }, '-|-', { id: 'van-rt', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'render-target', anchor: 'out' }, '-|-', { id: 'van-dom', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'van-norm', anchor: 'out' }, '-|-', { id: 'mod-norm', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'van-dom', anchor: 'out' }, '-|-', { id: 'mod-dom', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default VanillaPackageOverview;
