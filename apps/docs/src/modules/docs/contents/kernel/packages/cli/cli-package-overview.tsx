import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { cliPackageOverviewI18n } from './cli-package-overview.i18n';

/** CLI 包结构总览图的语言参数 */
export type CliPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/cli 上游内核依赖、双入口与核心模块 */
const CliPackageOverview: FC<CliPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = cliPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            id="pkg-kernel"
            size={{ x: { kind: 'fixed', value: 235 } }}
            name="@retikz/kernel"
            description={t.kernelDesc}
            exports={[
              { id: 'dep-core', name: 'core', value: t.kernelCore },
              { id: 'dep-reconciler', name: 'reconciler', value: t.kernelReconciler },
              { id: 'dep-render', name: 'render', value: t.kernelRender },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-cli"
            size={{ x: { kind: 'fixed', value: 295 } }}
            name="@retikz/cli"
            note="v0.1.0-alpha.0"
            description={t.cliDesc}
            sectionOrder={['entries', 'modules', 'dependencies']}
            sectionTitles={{
              entries: t.entriesTitle,
              modules: t.modulesTitle,
              dependencies: t.depsTitle,
            }}
            entries={[
              { name: 'bin: retikz', value: t.entryBin },
              { name: '.', value: t.entryRoot },
            ]}
            modules={[
              { id: 'cli-run', name: 'run', value: t.modRun },
              { id: 'cli-doctor', name: 'doctor', value: t.modDoctor },
              { id: 'cli-registry', name: 'registry', value: t.modRegistry },
              { id: 'cli-prepare', name: 'prepare', value: t.modPrepare },
              { id: 'cli-render', name: 'render', value: t.modRender },
            ]}
            dependencies={[
              '@retikz/core',
              '@retikz/foundation',
              '@retikz/reconciler',
              '@retikz/render',
              '@napi-rs/canvas (optional)',
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-cmd"
                size={{ x: { kind: 'fixed', value: 265 } }}
                name="CLI (retikz)"
                description={t.cmdDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Commands', value: 'doctor, schema, validate, render' },
                  { name: 'Protocol', value: '--json receipt (v1), exit codes 0-5' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-api"
                size={{ x: { kind: 'fixed', value: 265 } }}
                name="Node API (.)"
                description={t.apiDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Pipeline', value: 'prepareDiagram, renderPrepared, renderSvg, renderPng' },
                  { name: 'Discovery', value: 'describeSchema, RetikzCliError' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'dep-core', anchor: 'out' }, '-|-', { id: 'cli-registry', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'dep-reconciler', anchor: 'out' }, '-|-', { id: 'cli-prepare', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'dep-render', anchor: 'out' }, '-|-', { id: 'cli-render', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cli-run', anchor: 'out' }, '-|-', { id: 'mod-cmd', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'cli-render', anchor: 'out' }, '-|-', { id: 'mod-api', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default CliPackageOverview;
