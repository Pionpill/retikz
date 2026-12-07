import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { corePackageOverviewI18n } from './core-package-overview.i18n';

/** Core 包结构总览图的语言参数 */
export type CorePackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/core 上游依赖、核心分层与代表子模块 */
const CorePackageOverview: FC<CorePackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = corePackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-foundation"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/foundation"
                description={t.fndDesc}
                exports={[
                  { id: 'fnd-error', name: 'Error', value: t.fndError },
                  { id: 'fnd-schema', name: 'Schema', value: t.fndSchema },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <PackageBlock
                id="pkg-math"
                size={{ x: { kind: 'fixed', value: 230 } }}
                name="@retikz/math"
                description={t.mathDesc}
                exports={[
                  { id: 'math-geom', name: 'Geom', value: t.mathGeom },
                  { id: 'math-algo', name: 'Algo', value: t.mathAlgo },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-core"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="@retikz/core"
            note="v0.5.0-beta.1"
            description={t.coreDesc}
            sectionOrder={['modules', 'exports', 'dependencies']}
            sectionTitles={{
              modules: t.modulesTitle,
              exports: t.exportsTitle,
              dependencies: t.depsTitle,
            }}
            modules={[
              { id: 'core-schemas', name: 'schemas', value: t.modSchemas },
              { id: 'core-contract', name: 'contract', value: t.modContract },
              { id: 'core-providers', name: 'providers', value: t.modProviders },
              { id: 'core-resolve', name: 'resolve', value: t.modResolve },
              { id: 'core-compile', name: 'compile', value: t.modCompile },
            ]}
            exports={[
              {
                name: 'Contracts',
                value: 'IRScene, Scene, *Schema, define*, TexLowerer, ...',
                direction: 'column',
              },
            ]}
            dependencies={['@retikz/foundation', '@retikz/math', 'zod']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-contract"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="contract / providers"
                description={t.contractDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Definitions', value: 'defineShape, defineArrow, definePath, ...' },
                  { name: 'Composites', value: 'defineComposite, resolveCoreProviderDependencies' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-compile"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="resolve / compile"
                description={t.compileDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Stages', value: 'resolveNode/Path, compileNode/Path' },
                  { name: 'Output', value: 'Scene, PathPrimitive, TextPrimitive' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'fnd-schema', anchor: 'out' }, '-|-', { id: 'core-schemas', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'math-geom', anchor: 'out' }, '-|-', { id: 'core-resolve', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'math-algo', anchor: 'out' }, '-|-', { id: 'core-compile', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'core-contract', anchor: 'out' }, '-|-', { id: 'mod-contract', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'core-compile', anchor: 'out' }, '-|-', { id: 'mod-compile', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default CorePackageOverview;
