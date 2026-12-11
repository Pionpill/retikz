import { layoutGuides } from '@retikz/layout';
import {
  FlexLayout,
  FlexLayoutItem,
  GridLayout,
  GridLayoutItem,
  OverlayLayout,
  OverlayLayoutItem,
} from '@retikz/layout-react';
import { Layout, Node } from '@retikz/react';
import type { FC } from 'react';

import type { Lang } from '@/i18n';
import type { PreviewSourceConfig } from '@/modules/docs/preview';

import { layoutNestedI18n } from './layout-nested.i18n';

/** 组合排版示例的语言参数 */
export type LayoutNestedProps = { lang?: Lang };

/** 展示三种布局容器可作为普通 IRChild 递归组合 */
const renderNestedLayout = (lang: Lang = 'zh') => {
  const t = layoutNestedI18n[lang];

  return (
    <Layout>
      <FlexLayout
        guides={{ draw: layoutGuides, scope: 'subtree' }}
        size={{ x: { kind: 'fixed', value: 430 }, y: { kind: 'fixed', value: 190 } }}
        direction="column"
        padding={12}
        gap={10}
      >
        <FlexLayoutItem itemKey="header" shrink={0}>
          <Node text={t.header} style={{ fill: '#e0f2fe', stroke: '#0284c7' }} />
        </FlexLayoutItem>
        <FlexLayoutItem itemKey="body" grow={1} min={90}>
          <GridLayout
            columns={[
              { kind: 'fraction', factor: 1 },
              { kind: 'fraction', factor: 1 },
            ]}
            columnGap={10}
          >
            <GridLayoutItem itemKey="left">
              <Node text={t.gridCell} style={{ fill: '#dcfce7', stroke: '#16a34a' }} />
            </GridLayoutItem>
            <GridLayoutItem itemKey="right">
              <OverlayLayout size={{ y: { kind: 'fixed', value: 86 } }}>
                <OverlayLayoutItem itemKey="base">
                  <Node
                    text={t.overlay}
                    style={{ fill: '#f3e8ff', stroke: '#9333ea' }}
                    layout={{ minimumSize: { width: 150, height: 64 } }}
                  />
                </OverlayLayoutItem>
                <OverlayLayoutItem
                  itemKey="badge"
                  placement={{ kind: 'positioned', at: { x: 142, y: 4 }, anchor: { x: 1, y: 0 } }}
                  sizeParticipation="exclude"
                  zIndex={1}
                >
                  <Node
                    text="3"
                    shape="circle"
                    style={{ fill: '#fee2e2', stroke: '#dc2626' }}
                    layout={{ minimumSize: 26 }}
                  />
                </OverlayLayoutItem>
              </OverlayLayout>
            </GridLayoutItem>
          </GridLayout>
        </FlexLayoutItem>
      </FlexLayout>
    </Layout>
  );
};

/** 展示三种布局容器可作为普通 IRChild 递归组合 */
const LayoutNested: FC<LayoutNestedProps> = props => renderNestedLayout(props.lang);

/** canonical IR 只保存布局输入 */
export const previewSource = {
  deriveIR: false,
  canonicalRender: lang => renderNestedLayout(lang),
} satisfies PreviewSourceConfig;

export default LayoutNested;
