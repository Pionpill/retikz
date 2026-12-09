import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import type { Plugin } from 'vite';

import type { IndexedPage, SearchIndex } from '../src/modules/docs/components/docs-search/search-index';
import { expandIncludeMarkers } from '../src/modules/docs/lib/expand-include-markers';
import { parseDocSource } from '../src/modules/docs/lib/frontmatter';

const extractIndexedPage = (raw: string): IndexedPage => {
  const { frontmatter, body } = parseDocSource(raw);

  const headings: Array<string> = [];

  for (const headingMatch of body.matchAll(/^#{2,3}\s+(.+)$/gm)) {
    headings.push(headingMatch[1].trim());
  }

  const inlineCodes: Array<string> = [];

  for (const inlineMatch of body.matchAll(/`([^`\n]+)`/g)) {
    inlineCodes.push(inlineMatch[1].trim());
  }

  return { description: frontmatter.description, headings, inlineCodes };
};

const moduleId = 'virtual:docs-search-index';
const resolvedId = '\0' + moduleId;

/** 将双语正文和 include 在 Vite 侧投影为单个按需加载的搜索模块。 */
export const searchIndexPlugin = (docsRoot: string): Plugin => {
  const contents = path.join(docsRoot, 'src/modules/docs/contents');
  return {
    name: 'docs-search-index',
    resolveId(id) {
      if (id === moduleId) return resolvedId;
    },
    async load(id) {
      if (id !== resolvedId) return;
      const index: SearchIndex = {};
      const files = await readdir(contents, { recursive: true });
      for (const file of files.sort()) {
        const relative = file.split(path.sep).join('/');
        const match = /^(.+)\/index\.(zh|en)\.mdx$/.exec(relative);
        if (!match) continue;
        const lang = match[2] === 'zh' ? 'zh' : 'en';
        const read = (filename: string) => {
          const absolute = path.join(contents, filename);
          this.addWatchFile(absolute);
          return readFile(absolute, 'utf8');
        };
        const source = await expandIncludeMarkers(await read(file), name =>
          read(path.posix.join(path.posix.dirname(name), '_includes', path.posix.basename(name) + '.' + lang + '.mdx')),
        );
        const entry = (index['/' + match[1]] ??= {});
        entry[lang] = extractIndexedPage(source);
      }
      return { code: 'export default ' + JSON.stringify(index), map: { mappings: '' } };
    },
    hotUpdate({ file, modules }) {
      if (!file.endsWith('.mdx') || !path.resolve(file).startsWith(contents + path.sep)) return;
      const indexModule = this.environment.moduleGraph.getModuleById(resolvedId);
      if (indexModule) return [...new Set([...modules, indexModule])];
    },
  };
};
