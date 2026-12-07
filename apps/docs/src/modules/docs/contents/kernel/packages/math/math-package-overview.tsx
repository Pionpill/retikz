import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { ModuleBlock, PackageBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { mathPackageOverviewI18n } from './math-package-overview.i18n';

/** Math 包结构总览图的语言参数 */
export type MathPackageOverviewProps = { lang?: Lang };

/** 用 PackageBlock 与 ModuleBlock 展示 @retikz/math 零依赖分层结构与代表导出 */
const MathPackageOverview: FC<MathPackageOverviewProps> = props => {
  const { lang = 'zh' } = props;
  const t = mathPackageOverviewI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={44} alignItems="start">
        <FlexLayoutItem>
          <PackageBlock
            id="pkg-math"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="@retikz/math"
            note="v0.5.0-beta.1"
            description={t.pkgDesc}
            sectionOrder={['modules', 'exports']}
            sectionTitles={{
              modules: t.modulesTitle,
              exports: t.exportsTitle,
            }}
            modules={[
              { id: 'math-prim', name: 'primitives', value: t.modPrimitives },
              { id: 'math-trans', name: 'transforms', value: t.modTransforms },
              { id: 'math-algo', name: 'algorithms', value: t.modAlgorithms },
              { id: 'math-const', name: 'constants', value: t.modConstants },
            ]}
            exports={[
              {
                name: 'Root',
                value: 'point, vector2, bounds, AffineMatrix, solveContourFillets, ...',
                direction: 'column',
              },
            ]}
          />
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={12}>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-prim"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="primitives"
                description={t.primDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Basics', value: 'point, vector2, bounds, rect' },
                  { name: 'Curves', value: 'Circle, Ellipse, normalizeAngleRange' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <ModuleBlock
                id="mod-algo"
                size={{ x: { kind: 'fixed', value: 260 } }}
                name="algorithms"
                description={t.algoDesc}
                hiddenSectionTitles={true}
                sectionFieldDirections={{ exports: 'column' }}
                exports={[
                  { name: 'Contours', value: 'buildContourCommands, solveContourFillets' },
                  { name: 'Sampling', value: 'intersectContourRay, curve arc-length' },
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'math-prim', anchor: 'out' }, '-|-', { id: 'mod-prim', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
      <Draw
        way={[{ id: 'math-algo', anchor: 'out' }, '-|-', { id: 'mod-algo', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [4, 3] }}
      />
    </Layout>
  );
};

export default MathPackageOverview;
