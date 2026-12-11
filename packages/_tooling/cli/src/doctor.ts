import { installedPackage, supportedPackageNames } from './core/registry.js';

/** 仅 doctor 探测原生 peer，按 render 包自身的解析位置加载 */
export const inspectRuntime = async () => {
  const { measurer } = await import('./core/text-measure.js');
  let nativeCanvas = false;
  try {
    const { renderSceneToImage } = await import('@retikz/render/canvas-node');
    await renderSceneToImage(
      {
        primitives: [],
        layout: { x: 0, y: 0, width: 1, height: 1 },
        resources: { paints: [], clips: [] },
        animations: [],
      },
      { width: 1, height: 1 },
    );
    nativeCanvas = true;
  } catch {
    // 缺包或本机二进制不能加载，不影响 SVG
  }

  const names = ['@retikz/cli', '@retikz/core', '@retikz/reconciler', '@retikz/render'];
  return {
    node: process.version,
    versions: Object.fromEntries(names.map(name => [name, installedPackage(name).version])),
    packages: supportedPackageNames(),
    formats: nativeCanvas ? ['svg', 'png'] : ['svg'],
    measurer,
    nativeCanvas,
    png: nativeCanvas,
  };
};
