import path from 'node:path';

import { translateCliApiReference } from './cli.en';
import { createApiReferenceMdx, writeApiReferenceMdx } from './tex';

const docsRoot = path.resolve(import.meta.dirname, '../..');

const repositoryRoot = path.resolve(docsRoot, '../..');

const packageRoot = path.resolve(repositoryRoot, 'packages/_tooling/cli');

const config = {
  packageName: '@retikz/cli',
  packageDirectory: 'packages/_tooling/cli',
  tsconfigPath: path.resolve(packageRoot, 'tsconfig.json'),
  entries: [
    {
      title: { zh: '`@retikz/cli`', en: '`@retikz/cli`' },
      source: path.resolve(packageRoot, 'src/index.ts'),
    },
  ],
  translate: translateCliApiReference,
} as const;

/** 生成 @retikz/cli 的 API Reference MDX */
export const createCliApiReferenceMdx = async (lang: 'zh' | 'en'): Promise<string> =>
  createApiReferenceMdx(config, lang);

/** 写出 @retikz/cli 的双语 API Reference MDX include */
export const writeCliApiReferenceMdx = async (outputDirectory: string): Promise<void> =>
  writeApiReferenceMdx(config, outputDirectory, 'kernel/packages/cli');
