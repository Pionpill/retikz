import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { extensionPackageOverviewI18n } from './extension-package-overview.i18n';

/** Extension 包结构总览图的语言参数 */
export type ExtensionPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/core 扩展协议、@retikz/extension 子模块与单模块导出 */
const ExtensionPackageOverview: FC<ExtensionPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = extensionPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={44} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            id="pkg-core"
            size={{ x: { kind: 'fixed', value: 240 } }}
            name="@retikz/core"
            description={t.coreDesc}
            exports={[
              { id: 'core-shape', name: 'Shape', value: t.coreShape },
              { id: 'core-arrow', name: 'Arrow', value: t.coreArrow },
              { id: 'core-clip', name: 'Clip', value: t.coreClip },
              { id: 'core-path', name: 'Path', value: t.corePath },
              { id: 'core-anim', name: 'Animation', value: t.coreAnim },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-extension"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="@retikz/extension"
            note="v0.1.0"
            description={t.extDesc}
            sectionOrder={['modules', 'exports', 'dependencies']}
            sectionTitles={{
              modules: t.extModulesTitle,
              exports: t.extExportsTitle,
              dependencies: t.extDepsTitle,
            }}
            modules={[
              { id: 'ext-shape', name: 'shape', value: t.modShape },
              { id: 'ext-arrow', name: 'arrow', value: t.modArrow },
              { id: 'ext-clip', name: 'clip', value: t.modClip },
              { id: 'ext-ribbon', name: 'ribbon', value: t.modRibbon },
              { id: 'ext-anim', name: 'animation', value: t.modAnim },
            ]}
            exports={[
              {
                id: 'ext-defs',
                name: 'Definitions',
                value: 'extension*Definitions, ribbonPathDefinition',
                direction: 'column',
              },
              {
                id: 'ext-presets',
                name: 'Presets',
                value: 'grow, pulse, spin, flash, wiggle, ...',
                direction: 'column',
              },
            ]}
            dependencies={['@retikz/core', '@retikz/math', '@retikz/foundation']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-ribbon"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="ribbon"
                description={t.ribbonDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Definition', value: 'ribbonPathDefinition' },
                  { name: 'Registry', value: 'defineRibbonWidthProfile, defineRibbonCap' },
                  { name: 'Schema', value: 'RibbonPathOptionsSchema' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-animation"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="animation"
                description={t.animDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Factories', value: 'grow, pulse, spin, flash, wiggle, ...' },
                  { name: 'Returns', value: 'IRAnimationTrack' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[
          { id: 'core-shape', anchor: 'out' },
          { id: 'ext-shape', anchor: 'in' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[
          { id: 'core-arrow', anchor: 'out' },
          { id: 'ext-arrow', anchor: 'in' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[
          { id: 'core-clip', anchor: 'out' },
          { id: 'ext-clip', anchor: 'in' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[
          { id: 'core-path', anchor: 'out' },
          { id: 'ext-ribbon', anchor: 'in' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[
          { id: 'core-anim', anchor: 'out' },
          { id: 'ext-anim', anchor: 'in' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'ext-ribbon', anchor: 'out' }, '-|-', { id: 'mod-ribbon', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'ext-anim', anchor: 'out' }, '-|-', { id: 'mod-animation', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default ExtensionPackageOverview;
