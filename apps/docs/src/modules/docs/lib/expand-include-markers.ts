const includeMarkerPattern = /\{\/\*\s*@include\s+([a-z0-9][a-z0-9/_-]*)\s*\*\/\}/g;

/** 按原文顺序替换 include；由调用方选择浏览器或文件系统加载器。 */
export const expandIncludeMarkers = async (
  source: string,
  load: (name: string) => Promise<string>,
): Promise<string> => {
  let expanded = '';
  let cursor = 0;

  for (const match of source.matchAll(includeMarkerPattern)) {
    const index = match.index;
    const name = match[1];
    expanded += source.slice(cursor, index);
    expanded += await load(name);
    cursor = index + match[0].length;
  }

  return expanded + source.slice(cursor);
};
