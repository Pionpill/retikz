import { createFlexLayout, createGridLayout, createOverlayLayout } from '@retikz/layout';
import { compileFlexLayout, compileGridLayout, compileOverlayLayout } from '@retikz/layout/compose';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';
import { containerContext, counters, observeContext } from './_context';

const variants = [
  ['F1/single', '单行'],
  ['F2/wrap', '换行'],
  ['F3/fit', '响应叶子·原宽'],
  ['F3/shrink', '响应叶子·收缩'],
  ['G1/explicit', '显式占格'],
  ['G1/auto', '自动占格'],
  ['O1/known', '定位·已知双轴'],
  ['O1/intrinsic', '定位·查询高度'],
] as const;
const fixed = (value: number) => ({ kind: 'fixed' as const, value });

for (const count of [16, 128])
  for (const [id, label] of variants) {
    defineBenchmark({ id: id + '/n=' + count, dimensions: ['容器排版', label, String(count)] }, () => {
      const responsive = id.startsWith('F3');
      const grid = id.startsWith('G1');
      const overlay = id.startsWith('O1');
      const columns = grid || id === 'F2/wrap' ? 8 : count;
      const width = id === 'F3/shrink' ? 8 : 16;
      const height = id === 'F3/shrink' ? 16 : 8;
      const gap = grid || overlay || responsive ? 0 : 2;
      const expected = Array.from({ length: count }, (_, index) => ({
        x: (index % columns) * (width + gap),
        y: Math.floor(index / columns) * (height + gap),
        width,
        height,
      }));
      const children = expected.map((_, index) => ({
        key: 'leaf-' + index,
        child: { type: 'scope' as const, children: [] },
      }));
      const size = {
        x: fixed(columns * width + (columns - 1) * gap),
        y: fixed((count / columns) * height + (count / columns - 1) * gap),
      };
      const context = containerContext(count, responsive);
      type Context = typeof context;
      function workload() {
        if (grid) {
          const node = createGridLayout({
            size,
            columns: Array.from({ length: 8 }, () => fixed(width)),
            rows: Array.from({ length: count / 8 }, () => fixed(height)),
            children: children.map((item, i) => ({
              ...item,
              kind: 'grid',
              ...(id === 'G1/explicit'
                ? { column: { start: i % 8, span: 1 }, row: { start: Math.floor(i / 8), span: 1 } }
                : {}),
            })),
          });
          return (ctx: Context) => compileGridLayout(node, ctx);
        }
        if (overlay) {
          const node = createOverlayLayout({
            size,
            children: children.map((item, i) => ({
              ...item,
              kind: 'overlay',
              placement: {
                kind: 'positioned',
                at: { x: expected[i].x, y: 0 },
                anchor: { x: 0, y: 0 },
                width,
                ...(id === 'O1/known' ? { height } : {}),
              },
            })),
          });
          return (ctx: Context) => compileOverlayLayout(node, ctx);
        }
        const node = createFlexLayout({
          size,
          direction: 'row',
          wrap: id === 'F2/wrap' ? 'wrap' : 'nowrap',
          gap,
          alignItems: 'start',
          alignContent: 'start',
          children: children.map(item => ({
            ...item,
            kind: 'flex',
            ...(responsive ? {} : { basis: width, shrink: 0 }),
          })),
        });
        return (ctx: Context) => compileFlexLayout(node, ctx);
      }
      const compile = workload();
      const observations = counters();
      const observed = { ...observeContext(context, observations), evaluation: context.evaluation };
      compile(observed);
      expect(observations.replay).toBe(count);
      return {
        observations,
        run: () => compile(context),
        verify: result => {
          expect(result.artifact?.items.map(item => item.allocationBounds)).toEqual(expected);
          expect(result.artifact?.items.map(item => item.key)).toEqual(children.map(item => item.key));
          if (result.artifact && 'lines' in result.artifact)
            expect(result.artifact.lines).toHaveLength(count / columns);
        },
      };
    });
  }
