import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { foundationPackageOverviewI18n } from './foundation-package-overview.i18n';

/** Foundation 包结构总览图的语言参数 */
export type FoundationPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/foundation 模块结构与代表导出（无上游 @retikz 包依赖） */
const FoundationPackageOverview: FC<FoundationPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = foundationPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={44} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            id="pkg-foundation"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="@retikz/foundation"
            note="v0.5.0-beta.1"
            description={t.pkgDesc}
            sectionOrder={['modules', 'exports', 'dependencies']}
            sectionTitles={{
              modules: t.modulesTitle,
              exports: t.exportsTitle,
              dependencies: t.depsTitle,
            }}
            modules={[
              { id: 'fnd-types', name: 'types', value: t.modTypes },
              { id: 'fnd-data', name: 'json', value: t.modData },
              { id: 'fnd-utils', name: 'utils', value: t.modUtils },
              { id: 'fnd-error', name: 'error', value: t.modError },
            ]}
            exports={[
              {
                name: 'Root',
                value: 'RetikzError, cloneAndFreezeJson, PropertyPath, ...',
                direction: 'column',
              },
            ]}
            dependencies={['zod']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-data"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="json / schema"
                description={t.dataDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Snapshots', value: 'cloneAndFreezeJson, jsonStructuralEquals' },
                  { name: 'Paths', value: 'PropertyPath, readPropertyPath, ...' },
                  { name: 'Schemas', value: 'JsonValueSchema, createOpenStringSchema' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-error"
                size={{ x: { kind: 'fixed', value: 270 } }}
                name="error / assert"
                description={t.errorDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Errors', value: 'RetikzError, RetikzFoundationError, isRetikzError' },
                  { name: 'Guards', value: 'assertNonEmptyString, assertPositiveNumber' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'fnd-data', anchor: 'out' }, '-|-', { id: 'mod-data', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'fnd-error', anchor: 'out' }, '-|-', { id: 'mod-error', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default FoundationPackageOverview;
