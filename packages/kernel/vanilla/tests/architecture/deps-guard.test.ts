import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

/*
 * @retikz/vanilla 架构守卫（node 环境）
 * @description 钉死三条不可越界：仅依赖 core/render（无 react）、不复制 Scene→SVG 内核、
 *   作 SSR 门面必须「导入不触 DOM」（无 document 的 Node 下 import + renderToSvg 不炸）
 */
const here = path.dirname(fileURLToPath(import.meta.url));

const pkg = JSON.parse(readFileSync(path.resolve(here, '../../package.json'), 'utf8'));

const readSrc = (f: string) => readFileSync(path.resolve(here, '../../src', f), 'utf8');

describe('@retikz/vanilla 架构守卫', () => {
  it('no-react-dep：运行时依赖仅 foundation/core/render/reconciler，无 react', () => {
    const deps = Object.keys(pkg.dependencies ?? {}).sort();

    expect(deps).toEqual(['@retikz/core', '@retikz/foundation', '@retikz/reconciler', '@retikz/render']);
    expect(JSON.stringify(pkg)).not.toContain('@retikz/react');
    expect(pkg.dependencies).not.toHaveProperty('react');
  });

  it('no-renderer-core-duplication：DOM 挂载与 SVG 字符串输出均委托给 Render', () => {
    const mountSrc = readSrc('dom/mount.ts');
    const viewSrc = readSrc('dom/view.ts');
    const targetSrc = readSrc('dom/target.ts');
    const strSrc = readSrc('runtime/svg.ts');

    expect(mountSrc).toMatch(/new SceneView(?:<RendererHost>)?\(/);
    expect(viewSrc).toContain('createDomRenderTarget(');
    expect(targetSrc).toMatch(/from ['"]@retikz\/render\/runtime['"]/);
    expect(targetSrc).toContain('createRenderTarget(');
    expect(strSrc).toMatch(/from ['"]@retikz\/render\/svg['"]/);

    // 不在 vanilla 复制 prim→attrs（stroke-width 这类呈现属性映射是 svg 的活）
    expect(mountSrc + viewSrc + targetSrc + strSrc).not.toMatch(/['"]stroke-width['"]/);
  });

  it('participant-stays-private：根 processing 与 DOM materializer 不把 transaction participant 暴露为公共扩展点', () => {
    const root =
      readSrc('index.ts') +
      readSrc('normalize/scene/types.ts') +
      readSrc('runtime/layers.ts') +
      readSrc('dom/index.ts');

    expect(root).not.toMatch(/ProcessingTransactionParticipant|createDomProcessingController|updateParticipant/);
  });

  it('ssr-import-no-dom：无 document 的 Node 下 import + renderToSvg 不炸', async () => {
    expect(typeof document).toBe('undefined'); // 确认在无 DOM 的 node 环境

    const mod = await import('../../src/index');

    expect(typeof mod.renderToSvg).toBe('function');
    expect('mountSceneView' in mod).toBe(false);

    const scene = {
      resources: { paints: [], clips: [] },
      animations: [],
      layout: { x: 0, y: 0, width: 10, height: 10 },
      primitives: [],
    };

    expect(() => mod.renderToSvg(scene as never)).not.toThrow();
  }, 15_000);
});
