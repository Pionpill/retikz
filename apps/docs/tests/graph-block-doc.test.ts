import type { ScenePrimitive } from '@retikz/core';
import { resolveCoreProviderDependencies } from '@retikz/core';
import { expect, it } from 'vitest';

import { buildPreviewIR } from '../src/modules/docs/components/component-preview/utils';
import { buildVanillaPreview } from '../src/modules/docs/components/component-preview/vanilla-preview';
import BlockConnection from '../src/modules/docs/contents/library/standard/block/block-connection';
import CodeEntities from '../src/modules/docs/contents/library/standard/block/code-entities';
import { compileTestResult } from './helpers/compilation';

const primitivesOf = (primitives: ReadonlyArray<ScenePrimitive>): Array<ScenePrimitive> =>
  primitives.flatMap(primitive =>
    primitive.type === 'group' ? [primitive, ...primitivesOf(primitive.children)] : [primitive],
  );

it.each(['en', 'zh'] as const)('在 %s 文档中从 Standard 构建卡片并连线', lang => {
  const preview = buildPreviewIR(() => BlockConnection({ lang }));
  const vanilla = buildVanillaPreview(preview);
  expect(vanilla.code).toContain('@retikz/standard-vanilla/block');
  const providers = resolveCoreProviderDependencies({ contributions: preview.contributions });
  const result = compileTestResult(preview.ir, {
    ...providers,
    padding: 0,
    onWarn: warning => {
      throw new Error(warning.message);
    },
  });
  const primitives = primitivesOf(result.scene.primitives);
  expect(primitives.filter(item => item.type === 'path' && item.arrowEnd)).toHaveLength(2);
  expect(JSON.stringify(preview.ir)).toContain('"anchor":"out"');
});

it('代码示例的 IR、Vanilla 导入和 provider 均不依赖 Graph', () => {
  const preview = buildPreviewIR(() => CodeEntities({ lang: 'en' }));
  const vanilla = buildVanillaPreview(preview);
  expect(vanilla.code).toContain('@retikz/standard-vanilla/block');
  expect(vanilla.code).not.toContain('@retikz/graph');
  const providers = resolveCoreProviderDependencies({ contributions: preview.contributions });
  expect(providers.composites?.filter(definition => definition.namespace === 'graph')).toEqual([]);
  const { scene } = compileTestResult(preview.ir, providers);
  expect(JSON.stringify(scene.primitives)).toContain('UserStore');
});
