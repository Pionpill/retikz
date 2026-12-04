// @vitest-environment jsdom
import { convertReactToInputScene, Layout, Node } from '@retikz/react';
import { Axes, Frame, FrameTitle, Grid, Legend, LegendItem } from '@retikz/standard-react/presentation';
import {
  createGrid,
  gridDefinition,
  gridProvider,
  LegendContentKind,
  legendProvider,
} from '@retikz/standard/presentation';
import { normalizeScene } from '@retikz/vanilla';
import type { ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

const mountedMarkup = (node: ReactNode): string => {
  const container = document.createElement('div');
  const root = createRoot(container);
  try {
    flushSync(() => root.render(node));
    return container.innerHTML;
  } finally {
    root.unmount();
  }
};

describe('Standard React 定义加载', () => {
  it('保持 JSX 组件通过其静态适配器进行自注册', () => {
    expect(() =>
      renderToStaticMarkup(
        <Layout width={120} height={80}>
          <Grid bounds={{ start: [0, 0], end: [20, 20] }} line={{ spacing: 10 }} />
          <Axes x={{ extent: 20 }} y={{ extent: 20 }} />
          <Frame id="contract">
            <FrameTitle text="Contract" />
            <Node position={[0, 0]} text="Body" />
          </Frame>
          <Legend kind={LegendContentKind.Items}>
            <LegendItem itemKey="node" sample={<Node position={[0, 0]} text="N" />} />
          </Legend>
        </Layout>,
      ),
    ).not.toThrow();
  });

  it('通过 Legend Vanilla 适配器转发嵌套的第 2 层功能加载', () => {
    const legend = (
      <Legend kind={LegendContentKind.Items}>
        <LegendItem itemKey="grid" sample={<Grid bounds={{ start: [0, 0], end: [20, 20] }} line={{ spacing: 10 }} />} />
      </Legend>
    );

    expect(() =>
      renderToStaticMarkup(
        <Layout width={120} height={80}>
          {legend}
        </Layout>,
      ),
    ).not.toThrow();
    expect(() =>
      renderToStaticMarkup(
        <Layout compile={{ composites: [gridDefinition] }} width={120} height={80}>
          {legend}
        </Layout>,
      ),
    ).not.toThrow();

    const input = convertReactToInputScene(legend);
    const normalized = normalizeScene(input);

    expect(normalized.contributions[0]).toEqual({
      roots: [legendProvider.key, gridProvider.key],
      providers: [legendProvider, gridProvider],
    });
  });

  it('编译具有显式定义的直接 Standard IR', () => {
    const ir = {
      type: 'scene' as const,
      version: 1 as const,
      children: [createGrid({ bounds: { start: [0, 0], end: [20, 20] }, line: { spacing: 10 } })],
    };

    const svg = mountedMarkup(<Layout ir={ir} compile={{ composites: [gridDefinition] }} width={120} height={80} />);

    expect(svg).toContain('<path');
  });

  it('对相同显式定义对象进行去重，并拒绝同一键上的不同对象', () => {
    expect(() =>
      renderToStaticMarkup(
        <Layout compile={{ composites: [gridDefinition] }} width={120} height={80}>
          <Grid bounds={{ start: [0, 0], end: [20, 20] }} line={{ spacing: 10 }} />
        </Layout>,
      ),
    ).not.toThrow();
    expect(() =>
      renderToStaticMarkup(
        <Layout compile={{ composites: [{ ...gridDefinition }] }} width={120} height={80}>
          <Grid bounds={{ start: [0, 0], end: [20, 20] }} line={{ spacing: 10 }} />
        </Layout>,
      ),
    ).toThrow(/definition conflict.*standard\.grid/i);
  });
});
