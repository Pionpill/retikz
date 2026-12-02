import { compile } from '@mdx-js/mdx';
import remarkGfm from 'remark-gfm';
import { describe, expect, it } from 'vitest';

import { createScopeApiReferenceMdx } from '../../scripts/api-reference/scope';

describe('Scope API 公开范围', () => {
  it('展开交叉类型与继承字段，保留共享契约并排除无关组件', async () => {
    const source = await createScopeApiReferenceMdx('en');
    const headings = [...source.matchAll(/^### (.+)$/gm)].map(match => match[1]);

    expect(headings).toEqual([
      'Scope / ScopeProps',
      'ScopeStyleProps',
      'scope / InputScope',
      'ScopeOptions',
      'IRScope',
      'IRScopeAnchorPosition',
      'IRScopeDefaults',
      'IRScopePosition',
      'IRScopePositionTarget',
      'IRScopeProps',
    ]);

    for (const owner of ['react', 'vanilla', 'core']) expect(source).toContain('## `@retikz/' + owner + '`');
    const input = source.split('### scope / InputScope\n')[1]?.split('\n### ')[0] ?? '';

    expect(input).toContain('`options` (Parameter)');
    expect(input).toContain('`children` (Parameter)');
    expect(input).toContain('| Returns |');
    expect(input).not.toContain('####');

    expect(source).toContain('<ApiValues name="ScopeBoundingShape" />');
    expect(source).toContain('export declare const Scope: FC<ScopeProps>;');
    expect(source).toContain('`position?`');
    expect(source).toContain('IRScopePosition');
    expect(source).toContain('HydrationEventProps');
    expect(source).toContain('`authoring?`');
    expect(input).toContain("IRScope['defaults']");
    expect(input).toContain('Named descendant defaults and their inheritance barrier.');
    expect(input).toContain('Local transforms on all children; the last item acts first.');
    expect(input).toContain(
      'Optional reference id for targeting the scope as a whole. Always registers in the parent namespace.',
    );
    expect(source).not.toContain('**id**: External paths and positions');

    for (const row of source.matchAll(/^\| `(?:readonly )?[^`]+` \| (`[^`]+`(?:<br \/>`[^`]+`)*) \|/gm)) {
      const typeText = row[1]?.replaceAll('\\|', '|').replaceAll('`', '');

      expect(typeText.length).toBeLessThanOrEqual(300);
    }

    expect(source).not.toMatch(/[\u3400-\u9fff]/u);
    await expect(compile(source, { remarkPlugins: [remarkGfm] })).resolves.toBeDefined();
  }, 30_000);
});
