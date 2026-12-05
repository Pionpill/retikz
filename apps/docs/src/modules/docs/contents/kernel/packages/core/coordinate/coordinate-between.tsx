import { Coordinate, Draw, Layout, Node, Scope } from '@retikz/react';
import type { FC } from 'react';

import type { Lang } from '@/i18n';

import { coordinateBetweenI18n } from './coordinate-between.i18n';

/** evaluateBetweenWorld 几何示意图的语言 */
export type CoordinateBetweenProps = { lang?: Lang };

/** 展示 between 在世界空间求两端点并线性插值，再经 toLocal 投影到当前 Scope 局部空间的过程 */
const CoordinateBetween: FC<CoordinateBetweenProps> = props => {
  const { lang = 'zh' } = props;
  const t = coordinateBetweenI18n[lang];

  return (
    <Layout style={{ maxWidth: '100%', height: 'auto' }}>
      {/* 左区：世界空间两端点求值与 lerp 插值 */}
      <Scope id="world-panel">
        <Node
          id="world-box"
          position={[198, 102]}
          shape={{ type: 'rectangle', params: { cornerRadius: 6 } }}
          layout={{ minimumSize: { width: 396, height: 204 }, padding: 0, margin: 0 }}
          style={{ fill: 'none', stroke: 'gray', dashPattern: [5, 3], strokeWidth: 1 }}
        />
        <Node
          position={[198, 18]}
          text={t.worldTitle}
          style={{ fill: 'none', stroke: 'none', textColor: 'gray', font: { size: 12 } }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />

        <Node
          id="node-a"
          position={[56, 82]}
          text="A"
          layout={{ minimumSize: { width: 52, height: 34 } }}
          style={{ font: { size: 13, weight: 600 } }}
        />
        <Node
          id="node-b"
          position={[340, 150]}
          text="B"
          layout={{ minimumSize: { width: 52, height: 34 } }}
          style={{ font: { size: 13, weight: 600 } }}
        />

        <Coordinate id="pt-start" position={{ of: 'node-a', direction: 'right', distance: 26 }} />
        <Coordinate id="pt-end" position={{ of: 'node-b', direction: 'left', distance: 26 }} />
        <Coordinate id="pt-mid" position={{ between: [{ id: 'pt-start' }, { id: 'pt-end' }], fraction: 0.5 }} />

        {/* 世界插值辅助连线 */}
        <Draw
          way={[{ id: 'pt-start' }, { id: 'pt-end' }]}
          style={{ stroke: 'gray', dashPattern: [1, 4], lineCap: 'round', strokeWidth: 1.5 }}
        />

        {/* start / end 端点圆点与标注 */}
        <Node
          position={{ of: 'pt-start', offset: [0, 0] }}
          shape="circle"
          layout={{ minimumSize: 8, padding: 0, margin: 0 }}
          style={{ fill: 'dodgerblue', stroke: 'none' }}
        />
        <Node
          position={{ of: 'pt-start', offset: [34, -24] }}
          text={t.startLabel}
          style={{ fill: 'none', stroke: 'none', textColor: 'dodgerblue', font: { size: 11 } }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />

        <Node
          position={{ of: 'pt-end', offset: [0, 0] }}
          shape="circle"
          layout={{ minimumSize: 8, padding: 0, margin: 0 }}
          style={{ fill: 'dodgerblue', stroke: 'none' }}
        />
        <Node
          position={{ of: 'pt-end', offset: [-32, 24] }}
          text={t.endLabel}
          style={{ fill: 'none', stroke: 'none', textColor: 'dodgerblue', font: { size: 11 } }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />

        {/* 世界插值中点 */}
        <Node
          position={{ of: 'pt-mid', offset: [0, 0] }}
          shape="circle"
          layout={{ minimumSize: 10, padding: 0, margin: 0 }}
          style={{ fill: 'darkorange', stroke: 'none' }}
        />
        <Node
          position={{ of: 'pt-mid', offset: [8, -28] }}
          text={[
            { text: t.worldPt, font: { size: 12, weight: 600 }, fill: 'darkorange' },
            { text: t.lerpNote, font: { size: 11 }, fill: 'gray' },
          ]}
          style={{ fill: 'none', stroke: 'none' }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />
      </Scope>

      {/* 右区：当前 Scope 局部坐标系投影结果 */}
      <Scope id="local-panel" position={[484, 0]}>
        <Node
          id="local-box"
          position={[124, 102]}
          shape={{ type: 'rectangle', params: { cornerRadius: 6 } }}
          layout={{ minimumSize: { width: 248, height: 204 }, padding: 0, margin: 0 }}
          style={{ fill: 'none', stroke: 'dodgerblue', strokeWidth: 1 }}
        />
        <Node
          position={[124, 18]}
          text={t.localTitle}
          style={{ fill: 'none', stroke: 'none', textColor: 'dodgerblue', font: { size: 12 } }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />

        {/* 局部坐标轴 */}
        <Draw
          way={[
            [34, 52],
            [212, 52],
          ]}
          arrow="->"
          style={{ stroke: 'gray', strokeWidth: 1 }}
        />
        <Draw
          way={[
            [34, 52],
            [34, 178],
          ]}
          arrow="->"
          style={{ stroke: 'gray', strokeWidth: 1 }}
        />
        <Node
          position={[222, 52]}
          text="x"
          style={{ fill: 'none', stroke: 'none', textColor: 'gray', font: { size: 11 } }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />
        <Node
          position={[34, 188]}
          text="y"
          style={{ fill: 'none', stroke: 'none', textColor: 'gray', font: { size: 11 } }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />
        <Node
          position={[22, 42]}
          text="[0, 0]"
          style={{ fill: 'none', stroke: 'none', textColor: 'gray', font: { size: 10 } }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />

        {/* 投影后的局部点与垂线 */}
        <Coordinate id="pt-local" position={[134, 112]} />
        <Draw
          way={[
            [134, 52],
            [134, 112],
            [34, 112],
          ]}
          style={{ stroke: 'gray', dashPattern: [1, 4], lineCap: 'round', strokeWidth: 1 }}
        />
        <Node
          position={{ of: 'pt-local', offset: [0, 0] }}
          shape="circle"
          layout={{ minimumSize: 10, padding: 0, margin: 0 }}
          style={{ fill: 'dodgerblue', stroke: 'none' }}
        />
        <Node
          position={[136, 146]}
          text={[
            { text: t.localPt, font: { size: 12, weight: 600 }, fill: 'dodgerblue' },
            { text: t.localNote, font: { size: 11 }, fill: 'gray' },
          ]}
          style={{ fill: 'none', stroke: 'none' }}
          layout={{ padding: 0, margin: 0, minimumSize: 0 }}
        />
      </Scope>

      {/* 中间投影箭头：worldBox -> localBox */}
      <Draw
        way={[
          { id: 'world-box', anchor: 'right' },
          { id: 'local-box', anchor: 'left' },
        ]}
        arrow="->"
        label={{ text: t.toLocalLabel, position: 'midway', side: 'top', distance: 6, font: { size: 12 } }}
        style={{ stroke: 'gray', strokeWidth: 1.5 }}
      />
    </Layout>
  );
};

export default CoordinateBetween;
