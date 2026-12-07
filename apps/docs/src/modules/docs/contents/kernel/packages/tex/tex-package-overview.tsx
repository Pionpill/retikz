import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { texPackageOverviewI18n } from './tex-package-overview.i18n';

/** TeX 包结构总览图的语言参数 */
export type TexPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/tex 上游契约、双入口结构与代表子模块 */
const TexPackageOverview: FC<TexPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = texPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={36} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            id="pkg-core"
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="@retikz/core"
            description={t.coreDesc}
            exports={[
              { id: 'core-lowered', name: 'Output', value: t.coreLowered },
              { id: 'core-lowerer', name: 'Lowerer', value: t.coreLowerer },
              { id: 'core-seg', name: 'Segment', value: t.coreMathSeg },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <PackageBlock
            id="pkg-tex"
            size={{ x: { kind: 'fixed', value: 290 } }}
            name="@retikz/tex"
            note="v0.5.0-beta.1"
            description={t.texDesc}
            sectionOrder={['entries', 'modules', 'dependencies']}
            sectionTitles={{
              entries: t.entriesTitle,
              modules: t.modulesTitle,
              dependencies: t.depsTitle,
            }}
            entries={[
              { name: '.', value: t.entryRoot },
              { name: './react', value: t.entryReact },
            ]}
            modules={[
              { id: 'tex-mathjax', name: 'mathjax', value: t.modMathjax },
              { id: 'tex-svg', name: 'svg', value: t.modSvg },
              { id: 'tex-lower', name: 'lower', value: t.modLower },
              { id: 'tex-react', name: 'react', value: t.modReact },
            ]}
            dependencies={['@retikz/core', '@retikz/foundation', '@retikz/math', 'mathjax-full (peer)', 'react (peer)']}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-lower"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="mathjax / lower"
                description={t.lowerDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Factories', value: 'createMathJaxLowerTex, createMathJaxEngine' },
                  { name: 'Adapter', value: 'createLowerTex, MathJaxSvgEngine' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-react"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="react (./react)"
                description={t.reactDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Hook', value: 'useLowerTex' },
                  { name: 'State', value: 'MathJaxLowerTexState' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'core-lowerer', anchor: 'out' }, '-|-', { id: 'tex-lower', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'core-lowered', anchor: 'out' }, '-|-', { id: 'tex-svg', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'tex-lower', anchor: 'out' }, '-|-', { id: 'mod-lower', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'tex-react', anchor: 'out' }, '-|-', { id: 'mod-react', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default TexPackageOverview;
