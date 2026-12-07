import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { reactPackageOverviewI18n } from './react-package-overview.i18n';

/** React 包结构总览图的语言参数 */
export type ReactPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/react 上游依赖、根入口与三层子模块 */
const ReactPackageOverview: FC<ReactPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = reactPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-vanilla"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/vanilla"
                description={t.vanDesc}
                exports={[
                  { id: 'van-input', name: 'Input', value: t.vanInput },
                  { id: 'van-runtime', name: 'Runtime', value: t.vanRuntime },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-reconciler"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/reconciler"
                description={t.recDesc}
                exports={[{ id: 'rec-batch', name: 'Batch', value: t.recBatch }]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-render"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/render"
                description={t.renderDesc}
                exports={[
                  { id: 'render-rt', name: 'Runtime', value: t.renderRuntime },
                  { id: 'render-hyd', name: 'Hydration', value: t.renderHydration },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-react"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="@retikz/react"
            note="v0.5.0-beta.1"
            description={t.reactDesc}
            sectionOrder={['entries', 'modules', 'dependencies']}
            sectionTitles={{
              entries: t.entriesTitle,
              modules: t.modulesTitle,
              dependencies: t.depsTitle,
            }}
            entries={[{ name: '.', value: t.entryRoot }]}
            modules={[
              { id: 'react-comp', name: 'components', value: t.modComponents },
              { id: 'react-cont', name: 'container', value: t.modContainer },
              { id: 'react-shared', name: 'shared', value: t.modShared },
            ]}
            dependencies={[
              '@retikz/vanilla',
              '@retikz/core',
              '@retikz/reconciler',
              '@retikz/render',
              '@retikz/foundation',
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-comp"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="components"
                description={t.compDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Kernel', value: 'Node, Path, Step, Scope, Coordinate' },
                  { name: 'Sugar / Sub', value: 'Draw, Text, NodeLabel, PathLabel, StepLabel' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-cont"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="container"
                description={t.containerDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Host', value: 'Layout, convertReactToInputScene' },
                  { name: 'Contexts', value: 'Theme / RendererMode / AnimationMode' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'van-input', anchor: 'out' }, '-|-', { id: 'react-comp', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'van-runtime', anchor: 'out' }, '-|-', { id: 'react-cont', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'rec-batch', anchor: 'out' }, '-|-', { id: 'react-cont', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'render-rt', anchor: 'out' }, '-|-', { id: 'react-cont', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'render-hyd', anchor: 'out' }, '-|-', { id: 'react-shared', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'react-comp', anchor: 'out' }, '-|-', { id: 'mod-comp', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'react-cont', anchor: 'out' }, '-|-', { id: 'mod-cont', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default ReactPackageOverview;
