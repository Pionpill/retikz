import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { coordinateCompileI18n } from './coordinate-compile.i18n';

/** Coordinate 编译求值 Block 流程图的语言 */
export type CoordinateCompileProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 compileCoordinate 的输入上下文、求值伪代码与编译产物 */
const CoordinateCompile: FC<CoordinateCompileProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateCompileI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={56} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16}>
            <FlexLayoutItem>
              <TypeBlock
                id="cc-canon"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="CanonicalCoordinate"
                description={t.canonDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'id', type: 'string' },
                  { name: 'position', type: 'CanonicalPosition' },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="cc-ctx"
                size={{ x: { kind: 'fixed', value: 280 } }}
                name="PositionEvaluateContext"
                description={t.ctxDesc}
                hiddenSectionTitles
                attributes={[{ name: 'nodeDistance', type: 'number' }]}
                methods={[
                  'lookupReference(id: string, kind?: ReferenceReadKind) => PositionReferenceView | undefined',
                  'toLocal(world: IRPosition) => IRPosition',
                  'toWorld(local: IRPosition) => IRPosition',
                  'evaluateBetweenWorld?(between: IRBetweenPosition) => IRPosition | null',
                ]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FlexLayout direction="column" gap={40} alignItems="center">
            <FlexLayoutItem>
              <FunctionBlock
                id="fn-compile-coord"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="compileCoordinate"
                description={t.ccDesc}
                sectionIds={{ returns: 'cc-ret-sec' }}
                sectionTitles={{ body: 'Body (pseudo)' }}
                sectionFootnotes={{ body: t.ccBodyFootnote }}
                params={[
                  { id: 'cc-in', name: 'canon', type: 'CanonicalCoordinate' },
                  { id: 'cc-ctx-in', name: 'context', type: 'PositionEvaluateContext' },
                ]}
                body={[...t.ccBody]}
                returns="CompiledCoordinate"
              />
            </FlexLayoutItem>

            <FlexLayoutItem>
              <TypeBlock
                id="cc-out"
                size={{ x: { kind: 'fixed', value: 300 } }}
                name="CompiledCoordinate"
                description={t.compiledDesc}
                hiddenSectionTitles
                attributes={[{ name: 'position', type: 'Position' }]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'cc-canon', anchor: 'right' }, '-|-', { id: 'cc-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'cc-ctx', anchor: 'right' }, '-|-', { id: 'cc-ctx-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[
          { id: 'cc-ret-sec', anchor: 'bottom' },
          { id: 'cc-out', anchor: 'top' },
        ]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default CoordinateCompile;
