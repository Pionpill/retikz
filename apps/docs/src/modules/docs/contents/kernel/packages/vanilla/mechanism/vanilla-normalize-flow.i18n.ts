import type { Lang } from '@/i18n';

type Pair = readonly [string, string];

type VanillaNormalizeFlowI18n = Readonly<{
  input: Pair;
  dispatch: Pair;
  builtinBranch: Pair;
  embedBranch: Pair;
  irOutput: Pair;
  bindingsOutput: Pair;
  bindStep: Pair;
  edgeBuiltin: string;
  edgeEmbed: string;
}>;

export const vanillaNormalizeFlowI18n: Record<Lang, VanillaNormalizeFlowI18n> = {
  zh: {
    input: ['InputScene', '顶层场景与子节点'],
    dispatch: ['normalizeChild()', '单遍遍历与路径追踪'],
    builtinBranch: ['Node / Path / Scope', '展开 way 并写时复制'],
    embedBranch: ['InputEmbed', 'adapter.lower & slots'],
    irOutput: ['Core IRScene', 'JSON 树与 authoringSites'],
    bindingsOutput: ['嵌入绑定', 'contributions & runtimeInputs'],
    bindStep: ['bindInputCompileOptions()', '合并依赖与实例输入'],
    edgeBuiltin: '内置图元',
    edgeEmbed: 'Tier 2',
  },
  en: {
    input: ['InputScene', 'Root scene & children'],
    dispatch: ['normalizeChild()', 'Single-pass traversal'],
    builtinBranch: ['Node / Path / Scope', 'Expand way & copy-on-write'],
    embedBranch: ['InputEmbed', 'adapter.lower & slots'],
    irOutput: ['Core IRScene', 'JSON tree & authoringSites'],
    bindingsOutput: ['Embed bindings', 'contributions & runtimeInputs'],
    bindStep: ['bindInputCompileOptions()', 'Resolve deps & runtime inputs'],
    edgeBuiltin: 'Built-ins',
    edgeEmbed: 'Tier 2',
  },
};
