import { FlexLayout, FlexLayoutItem } from '@retikz/layout-react';
import { Draw, Layout } from '@retikz/react';
import { FunctionBlock, TypeBlock } from '@retikz/standard-react/block';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { coordinateResolveI18n } from './coordinate-resolve.i18n';

/** Coordinate 声明解析 Block 流程图的语言 */
export type CoordinateResolveProps = { lang?: Lang };

/** 用 TypeBlock 与 FunctionBlock 展示 resolveCoordinate 的输入、伪代码逻辑与返回值 */
const CoordinateResolve: FC<CoordinateResolveProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateResolveI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      <FlexLayout direction="row" gap={56} alignItems="start">
        <FlexLayoutItem>
          <FlexLayout direction="column" gap={16}>
            <FlexLayoutItem>
              <TypeBlock
                id="ir-coord"
                size={{ x: { kind: 'fixed', value: 250 } }}
                name="IRCoordinate"
                description={t.irDesc}
                hiddenSectionTitles
                attributes={[
                  { name: 'id', type: 'string' },
                  {
                    name: 'position',
                    type: 'IRPosition\n| IRPolarPosition\n| IRAtPosition\n| IROffsetPosition\n| IRBetweenPosition',
                  },
                ]}
              />
            </FlexLayoutItem>
            <FlexLayoutItem>
              <TypeBlock
                id="pos-ctx"
                size={{ x: { kind: 'fixed', value: 250 } }}
                name="PositionResolveContext"
                description={t.ctxDesc}
                hiddenSectionTitles
                attributes={[{ name: 'nodeDistance', type: 'number' }]}
              />
            </FlexLayoutItem>
          </FlexLayout>
        </FlexLayoutItem>

        <FlexLayoutItem>
          <FunctionBlock
            id="fn-resolve-coord"
            size={{ x: { kind: 'fixed', value: 300 } }}
            name="resolveCoordinate"
            description={t.rcDesc}
            sectionTitles={{ body: 'Body (pseudo)' }}
            sectionFootnotes={{ body: t.rcBodyFootnote }}
            params={[
              { id: 'rc-in', name: 'input', type: 'IRCoordinate' },
              { id: 'rc-ctx', name: 'context', type: 'PositionResolveContext' },
            ]}
            body={[...t.rcBody]}
            returns={{
              fields: [
                { name: 'id', type: 'string' },
                { id: 'rc-ret-pos', name: 'position', type: 'CanonicalPosition' },
              ],
            }}
          />
        </FlexLayoutItem>

        <FlexLayoutItem alignSelf="end">
          <TypeBlock
            id="canon-pos"
            size={{ x: { kind: 'fixed', value: 230 } }}
            name="CanonicalPosition"
            description={t.canonPosDesc}
            hiddenSectionTitles
            attributes={[
              'IRPosition',
              '| CanonicalPolarPosition',
              '| CanonicalOffsetPosition',
              '| CanonicalBetweenPosition',
              '| Required<IRAtPosition>',
            ]}
          />
        </FlexLayoutItem>
      </FlexLayout>

      <Draw
        way={[{ id: 'ir-coord', anchor: 'right' }, '-|-', { id: 'rc-in', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
      <Draw
        way={[{ id: 'pos-ctx', anchor: 'right' }, '-|-', { id: 'rc-ctx', anchor: 'in' }]}
        arrow="->"
        style={{ stroke: 'gray', dashPattern: [5, 3] }}
      />
      <Draw
        way={[{ id: 'rc-ret-pos', anchor: 'out' }, '-|-', { id: 'canon-pos', anchor: 'left' }]}
        arrow="->"
        style={{ stroke: 'gray' }}
      />
    </Layout>
  );
};

export default CoordinateResolve;
