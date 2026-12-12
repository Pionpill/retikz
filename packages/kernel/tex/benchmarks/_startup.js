import { createServer } from 'vite';

// 每个样本独占模块缓存和 MathJax 全局 handler 列表。Vite 加载本包、进程启动与验算均不计时。
const server = await createServer({
  configFile: false,
  logLevel: 'error',
  server: { middlewareMode: true, watch: null, ws: false, hmr: false },
  optimizeDeps: { noDiscovery: true },
});
try {
  const { createMathJaxEngine } = await server.ssrLoadModule('/src/mathjax/engine.ts');
  if (process.argv[2] === 'warm') await createMathJaxEngine();
  const start = performance.now();
  const engine = await createMathJaxEngine();
  const elapsed = performance.now() - start;
  const svg = engine.convert('x', { display: false });
  if (!svg.includes('<path') || svg.includes('data-mml-node="merror"')) throw new Error('MathJax 未生成有效字形');
  process.stdout.write(String(elapsed));
} finally {
  await server.close();
}
