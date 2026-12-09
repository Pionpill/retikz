import type { Lang } from '@/i18n';

/** 一页 mdx 抽取出的可索引字段。 */
export type IndexedPage = {
  description: string;
  headings: ReadonlyArray<string>;
  inlineCodes: ReadonlyArray<string>;
};

export type SearchIndex = Partial<Record<string, Partial<Record<Lang, IndexedPage>>>>;

/** 首次打开搜索时只下载索引字段，不加载正文模块。 */
export const loadSearchIndex = async (): Promise<SearchIndex> => (await import('virtual:docs-search-index')).default;
