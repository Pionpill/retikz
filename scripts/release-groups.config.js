export const releaseGroups = {
  cli: { domain: 'tooling', kind: 'feature', packages: ['@retikz/cli'] },
  extension: {
    domain: 'library',
    kind: 'feature',
    packages: ['@retikz/extension'],
  },
  layout: {
    domain: 'library',
    kind: 'feature',
    packages: ['@retikz/layout', '@retikz/layout-react', '@retikz/layout-vanilla'],
  },
  standard: {
    domain: 'library',
    kind: 'feature',
    packages: ['@retikz/standard', '@retikz/standard-react', '@retikz/standard-vanilla'],
  },
  graph: {
    domain: 'schematic',
    kind: 'foundation',
    packages: ['@retikz/graph', '@retikz/graph-react', '@retikz/graph-vanilla'],
  },
  diagram: {
    domain: 'schematic',
    kind: 'feature',
    packages: ['@retikz/diagram', '@retikz/diagram-react', '@retikz/diagram-vanilla'],
  },
  kernel: {
    domain: 'kernel',
    kind: 'foundation',
    packages: [
      '@retikz/foundation',
      '@retikz/math',
      '@retikz/core',
      '@retikz/reconciler',
      '@retikz/render',
      '@retikz/vanilla',
      '@retikz/react',
      '@retikz/tex',
    ],
  },
  data: {
    domain: 'viz',
    kind: 'foundation',
    packages: ['@retikz/data'],
  },
  plot: {
    domain: 'viz',
    kind: 'feature',
    packages: ['@retikz/plot', '@retikz/plot-react', '@retikz/plot-vanilla'],
  },
  chart: {
    domain: 'viz',
    kind: 'feature',
    dependsOn: ['plot'],
    packages: ['@retikz/chart', '@retikz/chart-react', '@retikz/chart-vanilla'],
  },
  table: {
    domain: 'viz',
    kind: 'feature',
    packages: ['@retikz/table', '@retikz/table-react', '@retikz/table-vanilla'],
  },
};
