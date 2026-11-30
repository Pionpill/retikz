import { resolveSceneTopology } from '@retikz/reconciler';
import type { ReconcilerResult } from '@retikz/reconciler';
import { renderToCanvas } from '@retikz/render/canvas-dom';
import { createRenderTarget, createBuiltinRenderer } from '@retikz/render/runtime';
import type { RenderTarget, RenderMode } from '@retikz/render/runtime';
import { expect } from 'vitest';

import { defineBenchmark } from '../../../../scripts/benchmarks/scenario';
import { compileFrame, freshFrame, frameCounts } from './_frames';
import { makeSceneInput, families } from './_workloads';
import type { Change, Family } from './_workloads';

const createHost = (backend: RenderMode) =>
  backend === 'svg' ? document.createElementNS('http://www.w3.org/2000/svg', 'svg') : document.createElement('canvas');
const targetFor = (host: ReturnType<typeof createHost>) =>
  createRenderTarget({
    ...(host instanceof SVGSVGElement
      ? ({ backend: 'svg', host, immutableOptions: { backend: 'svg', idPrefix: 'bench' } } as const)
      : ({
          backend: 'canvas',
          host,
          immutableOptions: { backend: 'canvas', idPrefix: 'bench', devicePixelRatio: 1 },
        } as const)),
    rendererFactory: createBuiltinRenderer,
    configuration: () => ({ animation: { snapshotAt: 100 }, canvas: { width: 900, height: 450 } }),
  });
const submit = (target: RenderTarget, frame: ReconcilerResult, previous?: ReconcilerResult) => {
  const prepared = target.target.prepare(
    previous && frame.compilation === previous.compilation
      ? { kind: 'patch', revision: frame.revision, baseRevision: previous.revision, patches: [] }
      : {
          kind: 'snapshot',
          revision: frame.revision,
          scene: frame.compilation.result.scene,
          identities: resolveSceneTopology(frame.compilation.provenance!, frame.revision).topology.map(
            ({ identity, semanticOwner }) => ({ identity, semanticOwner }),
          ),
        },
  );
  try {
    prepared.commit();
  } catch (error) {
    prepared.rollback();
    throw error;
  } finally {
    prepared.dispose();
  }
};
/** 在计时外保留完整 DOM 或位图；避免只检查更新目标而漏掉背景损坏 */
const picture = (host: ReturnType<typeof createHost>) => {
  if (host instanceof SVGSVGElement) {
    expect(host.querySelector('rect,ellipse,path,text')).not.toBeNull();
    return host.outerHTML;
  }
  const pixels = host.getContext('2d')!.getImageData(0, 0, host.width, host.height).data;
  expect(pixels.some((value, i) => i % 4 === 3 && value !== 0)).toBe(true);
  return pixels;
};
const samePicture = (a: ReturnType<typeof picture>, b: ReturnType<typeof picture>) =>
  typeof a === 'string' ? a === b : typeof b !== 'string' && a.length === b.length && a.every((v, i) => v === b[i]);

const scenario = (backend: RenderMode, family: Family, count: number, change?: Change) => {
  const mode = change ? '更新' : '全量';
  const reference = count === 10000;
  defineBenchmark(
    {
      id: [backend, mode, family, change ?? '首帧', count].join('/'),
      dimensions: [backend, mode, family, change ?? '首帧', String(count)],
    },
    () => {
      const a = compileFrame(makeSceneInput(family, count));
      const empty = change === '空提交';
      const b = change && !empty ? compileFrame(makeSceneInput(family, count, change)) : a;
      let host = createHost(backend);
      let target: RenderTarget | undefined;
      let previous: ReconcilerResult | undefined;
      let next: ReconcilerResult;
      let before: ReturnType<typeof picture> | undefined;
      let expected: ReturnType<typeof picture> | undefined;
      const cleanup = () => {
        target?.target.dispose?.();
        target = undefined;
        host.remove();
      };
      try {
        if (change) {
          document.body.append(host);
          target = targetFor(host);
          previous = freshFrame(a, 0);
          submit(target, previous);
          before = picture(host);
          if (empty) expected = before;
          else {
            const oracleHost = createHost(backend);
            document.body.append(oracleHost);
            const oracle = targetFor(oracleHost);
            try {
              submit(oracle, freshFrame(b, 0));
              expected = picture(oracleHost);
            } finally {
              oracle.target.dispose?.();
              oracleHost.remove();
            }
            expect(samePicture(before, expected), '更新必须可观察').toBe(false);
          }
        }
        if (!change && !reference && backend === 'canvas') {
          const canvas = document.createElement('canvas');
          canvas.width = 900;
          canvas.height = 450;
          document.body.append(canvas);
          try {
            renderToCanvas(canvas, a.compilation.result.scene, { devicePixelRatio: 1, time: 100 });
            expected = picture(canvas);
          } finally {
            canvas.remove();
          }
        }
        const counts = frameCounts(b);
        return {
          observations: {
            ...counts,
            subjects: count,
            changedSubjects: !change ? count : empty ? 0 : change === '10%改色' ? count / 10 : 1,
          },
          beforeEach: () => {
            if (!change) {
              cleanup();
              host = createHost(backend);
              document.body.append(host);
              next = freshFrame(a, 0);
              return;
            }
            if (previous!.revision === 1 && expected !== undefined)
              expect(samePicture(picture(host), expected)).toBe(true);
            next = empty
              ? { revision: previous!.revision + 1, compilation: previous!.compilation }
              : freshFrame(previous!.revision % 2 === 0 ? b : a, previous!.revision + 1);
          },
          run: () => {
            target ??= targetFor(host);
            submit(target, next, previous);
            previous = change ? next : undefined;
            return host;
          },
          verify: (output: typeof host) => {
            expect(target!.read().snapshot.revision).toBe(next.revision);
            expect(target!.read().snapshot.scene).toBe(next.compilation.result.scene);
            if (!change && output instanceof SVGSVGElement)
              expect(output.querySelectorAll('rect,ellipse,path,text').length).toBeGreaterThanOrEqual(counts.leaves);
            const result = picture(output);
            if (expected !== undefined)
              expect(samePicture(result, change && next.revision % 2 === 0 ? before! : expected)).toBe(true);
          },
          dispose: cleanup,
        };
      } catch (error) {
        cleanup();
        throw error;
      }
    },
    reference,
    600000,
  );
};
/** 两种后端注册同一矩阵；万级只观察背景扩容 */
export const registerHostBenchmarks = (backend: RenderMode, updates: boolean) => {
  for (const family of Object.keys(families) as Array<Family>) {
    const counts = family === '长路径' ? [1] : family === '矩形' ? [100, 1000, 10000] : [100, 1000];
    for (const count of counts) {
      if (!updates) {
        scenario(backend, family, count);
        continue;
      }
      for (const change of families[family]) {
        if (count !== 10000 || change === '移动' || change === '空提交') scenario(backend, family, count, change);
      }
    }
  }
};
