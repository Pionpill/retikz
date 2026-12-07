import type { FunctionBodyItem } from '@retikz/standard/block';

import type { Lang } from '@/i18n';

/** 复合求值会话状态与重放契约 Block 图的多语言文本 */
export const compositeStateI18n: Record<
  Lang,
  {
    stateDesc: string;
    txDesc: string;
    preDesc: string;
    preBody: ReadonlyArray<FunctionBodyItem<never>>;
    commitDesc: string;
    commitBody: ReadonlyArray<FunctionBodyItem<never>>;
  }
> = {
  zh: {
    stateDesc: '单次根编译及全部试算共享的缓存与凭证表',
    txDesc: '单次 layoutChild 试算留下的待提交副作用包',
    preDesc: '一次性校验输出句柄与重放凭证归属',
    preBody: [
      { label: 'verify owner', value: '校验回调归属与单次消费标记 used' },
      { label: 'lower clip', value: '预降级包装裁剪，全部通过才置 used' },
    ],
    commitDesc: '按最终放置环境提交选中试算事务',
    commitBody: [
      { label: 're-materialize?', value: 'defaults 或 theme 变化时重新试算' },
      { label: 'project & wrap', value: '包装 Group、投影名称与边界并汇入父帧' },
      { label: 'relocate meta', value: '重定位警告、来源与领域产物位置' },
    ],
  },
  en: {
    stateDesc: 'Cache & token maps shared across probes in one compile',
    txDesc: 'Pending side-effect bundle captured by layoutChild',
    preDesc: 'Atomically validates output handles & replay tokens',
    preBody: [
      { label: 'verify owner', value: 'Check callback owner & single-use flag' },
      { label: 'lower clip', value: 'Pre-lower wrapper clips; mark used only if all pass' },
    ],
    commitDesc: 'Commits a selected probe into final placement',
    commitBody: [
      { label: 're-materialize?', value: 'Re-probe if inherited defaults or theme changed' },
      { label: 'project & wrap', value: 'Wrap Group, project names/bounds & merge into parent' },
      { label: 'relocate meta', value: 'Relocate warnings, provenance & domain artifacts' },
    ],
  },
};
