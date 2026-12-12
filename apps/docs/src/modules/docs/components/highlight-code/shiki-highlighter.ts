import { bundledLanguages, bundledThemes, createOnigurumaEngine } from 'shiki';
import { createHighlighterCore } from 'shiki/core';
import type { LanguageRegistration, ThemedToken } from 'shiki/types';

export type HighlightTheme = 'light' | 'dark';

export type TokenizeHighlightCodeInput = {
  /** 代码原文 */
  code: string;
  /** 围栏或源码文件声明的语言 */
  lang: string;
  /** 当前站点明暗主题 */
  theme: HighlightTheme;
};

type HighlightLanguage = 'javascript' | 'typescript' | 'tsx' | 'json' | 'bash' | 'tree' | 'text';

/** 只为树状结构中的行尾说明着色，其余字符保持纯文本 */
const TreeLanguage = {
  name: 'tree',
  scopeName: 'source.retikz-tree',
  patterns: [{ name: 'comment.line.number-sign.retikz-tree', match: '(?<= {2})#.*$' }],
  repository: {},
} satisfies LanguageRegistration;

const LANGUAGE_ALIASES: Readonly<Record<string, HighlightLanguage>> = {
  js: 'javascript',
  javascript: 'javascript',
  ts: 'typescript',
  typescript: 'typescript',
  tsx: 'tsx',
  json: 'json',
  bash: 'bash',
  shell: 'bash',
  sh: 'bash',
  tree: 'tree',
  text: 'text',
  plaintext: 'text',
  txt: 'text',
};

const THEME_NAMES = {
  light: 'one-light',
  dark: 'dark-plus',
} as const;

const highlighterPromise = createHighlighterCore({
  langs: [
    bundledLanguages.javascript,
    bundledLanguages.typescript,
    bundledLanguages.tsx,
    bundledLanguages.json,
    bundledLanguages.bash,
    TreeLanguage,
  ],
  themes: [bundledThemes[THEME_NAMES.light], bundledThemes[THEME_NAMES.dark]],
  engine: createOnigurumaEngine(import('shiki/wasm')),
});

/** 将外部语言名收敛到站点已加载的 Shiki grammar */
export const resolveHighlightLanguage = (lang: string): HighlightLanguage =>
  LANGUAGE_ALIASES[lang.trim().toLowerCase()] ?? 'text';

/** 使用共享 Shiki 实例把代码转换为可逐行渲染的 token */
export const tokenizeHighlightCode = async (input: TokenizeHighlightCodeInput): Promise<Array<Array<ThemedToken>>> => {
  const { code, lang, theme } = input;
  const highlighter = await highlighterPromise;

  return highlighter.codeToTokensBase(code, {
    lang: resolveHighlightLanguage(lang),
    theme: THEME_NAMES[theme],
  });
};
