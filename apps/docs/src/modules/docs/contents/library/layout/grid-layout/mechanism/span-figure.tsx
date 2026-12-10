import { Draw, Layout, Node } from '@retikz/react';
import { Rectangle } from '@retikz/standard-react/shape';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { spanFigureI18n } from './span-figure.i18n';

/** 跨列槽位示意图的语言参数 */
export type SpanFigureProps = Readonly<{ lang?: Lang }>;

/**
 * 1.8× 视觉等比尺度（100 : 12 : 140 = 252），让 12 单位间距带与文字标注清晰可读，
 * 同时保持几何比例与真实数值严格一致。
 */
const X0 = 64;
const COL0_W = 180;
const GAP_W = 22;
const COL1_W = 252;
const TOTAL_W = COL0_W + GAP_W + COL1_W; // 454

const X_COL0_END = X0 + COL0_W;
const X_COL1_START = X_COL0_END + GAP_W;
const X_END = X0 + TOTAL_W;

const RULER_TOP_Y = 26;
const GUIDE_TOP_Y = 42;
const ROW0_Y = 58;
const ROW0_H = 66;
const RULER_MID_Y = 148;
const ROW1_Y = 178;
const ROW1_H = 48;
const GUIDE_BOTTOM_Y = 238;
const NOTE_Y = 262;

/** 展示跨两列槽位如何包含内部间距，同时保持下一行两条列轨道独立 */
const SpanFigure: FC<SpanFigureProps> = props => {
  const { lang = 'zh' } = props;
  const t = spanFigureI18n[lang];

  return (
    <Layout viewBox={{ x: 0, y: 0, width: 540, height: 282 }} style={{ maxWidth: '100%', height: 'auto' }}>
      {/* 中间 columnGap = 12 的贯穿浅灰带 */}
      <Rectangle
        corner1={[X_COL0_END, GUIDE_TOP_Y]}
        width={GAP_W}
        height={GUIDE_BOTTOM_Y - GUIDE_TOP_Y}
        style={{ stroke: 'none', fill: 'rgba(128, 128, 128, 0.12)' }}
      />

      {/* 四条贯穿两行的列轨道边界参考线（gray dotted） */}
      {[X0, X_COL0_END, X_COL1_START, X_END].map(x => (
        <Draw
          key={x}
          way={[
            [x, GUIDE_TOP_Y],
            [x, GUIDE_BOTTOM_Y],
          ]}
          style={{ stroke: 'rgba(128, 128, 128, 0.65)', dashPattern: [1, 4], lineCap: 'round' }}
        />
      ))}

      {/* 顶部三段尺寸标尺：列 0 (100) / gap (12) / 列 1 (140) */}
      <Draw
        way={[
          [X0, RULER_TOP_Y],
          [X_COL0_END, RULER_TOP_Y],
        ]}
        arrow="<->"
        style={{ stroke: 'gray' }}
      />
      <Node
        position={[X0 + COL0_W / 2, RULER_TOP_Y - 12]}
        text={t.col0Dim}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'gray' }}
      />

      <Node
        position={[X_COL0_END + GAP_W / 2, RULER_TOP_Y - 12]}
        text={t.gapDim}
        style={{ stroke: 'none', fill: 'none', font: { size: 11 }, textColor: 'gray' }}
      />
      <Draw
        way={[
          [X_COL0_END + GAP_W / 2, RULER_TOP_Y - 2],
          [X_COL0_END + GAP_W / 2, GUIDE_TOP_Y],
        ]}
        style={{ stroke: 'rgba(128, 128, 128, 0.65)' }}
      />

      <Draw
        way={[
          [X_COL1_START, RULER_TOP_Y],
          [X_END, RULER_TOP_Y],
        ]}
        arrow="<->"
        style={{ stroke: 'gray' }}
      />
      <Node
        position={[X_COL1_START + COL1_W / 2, RULER_TOP_Y - 12]}
        text={t.col1Dim}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'gray' }}
      />

      {/* Row 0：跨两列连续槽位 + 内部居中子图形（体现槽位、外边距与真实占用分离） */}
      <Node
        position={[28, ROW0_Y + ROW0_H / 2]}
        text={t.row0}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'gray' }}
      />
      <Rectangle
        corner1={[X0, ROW0_Y]}
        width={TOTAL_W}
        height={ROW0_H}
        cornerRadius={6}
        style={{ stroke: 'dodgerblue', fill: 'rgba(30, 144, 255, 0.08)', dashPattern: [4, 3] }}
      />
      <Node
        position={[X0 + TOTAL_W / 2, ROW0_Y + 14]}
        text={t.spanSlot}
        style={{ stroke: 'none', fill: 'none', font: { size: 11 }, textColor: 'dodgerblue' }}
      />
      <Node
        position={[X0 + TOTAL_W / 2, ROW0_Y + 42]}
        text={t.spanChild}
        cornerRadius={4}
        layout={{ minimumSize: { width: 176, height: 28 } }}
        style={{ stroke: 'dodgerblue', fill: 'rgba(30, 144, 255, 0.16)', font: { size: 13 } }}
      />

      {/* Row 0 下方连续槽位总宽标尺：100 + 12 + 140 = 252 */}
      <Draw
        way={[
          [X0, RULER_MID_Y],
          [X_END, RULER_MID_Y],
        ]}
        arrow="<->"
        style={{ stroke: 'dodgerblue' }}
      />
      <Node
        position={[X0 + TOTAL_W / 2, RULER_MID_Y + 14]}
        text={t.spanTotal}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'dodgerblue' }}
      />

      {/* Row 1：两条仍保持独立的列槽位 */}
      <Node
        position={[28, ROW1_Y + ROW1_H / 2]}
        text={t.row1}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'gray' }}
      />
      <Rectangle
        corner1={[X0, ROW1_Y]}
        width={COL0_W}
        height={ROW1_H}
        cornerRadius={6}
        style={{ stroke: 'gray', fill: 'rgba(128, 128, 128, 0.08)', dashPattern: [4, 3] }}
      />
      <Node
        position={[X0 + COL0_W / 2, ROW1_Y + ROW1_H / 2]}
        text={t.cell0}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'gray' }}
      />

      <Rectangle
        corner1={[X_COL1_START, ROW1_Y]}
        width={COL1_W}
        height={ROW1_H}
        cornerRadius={6}
        style={{ stroke: 'darkorange', fill: 'rgba(255, 140, 0, 0.08)', dashPattern: [4, 3] }}
      />
      <Node
        position={[X_COL1_START + COL1_W / 2, ROW1_Y + ROW1_H / 2]}
        text={t.cell1}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'darkorange' }}
      />

      {/* 底部精炼图注 */}
      <Node
        position={[X0 + TOTAL_W / 2, NOTE_Y]}
        text={t.note}
        style={{ stroke: 'none', fill: 'none', font: { size: 12 }, textColor: 'gray' }}
      />
    </Layout>
  );
};

export default SpanFigure;
