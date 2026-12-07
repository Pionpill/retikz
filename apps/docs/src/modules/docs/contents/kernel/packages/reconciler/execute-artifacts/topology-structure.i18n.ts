import type { Lang } from '@/i18n';

/** resolveSceneTopology 输出结构示例 Block 图双语文本 */
export const topologyStructureI18n = {
  zh: {
    resName: 'SceneTopology (rev = 3)',
    resDesc: '按绘制前序展开的跨版本身份拓扑',
    t0Val: "具名 A 外层分组（publicId: 'A'）",
    t1Val: '具名 A 矩形（跨版本稳定）',
    t2Val: '匿名 [1] 矩形（绑定 rev = 3）',
    c0Name: 'topology[0] · Node A (group)',
    c0Desc: '稳定具名实体，parent 指向文档根 root',
    c1Name: 'topology[1] · Node A (rect)',
    c1Desc: '跨 revision 保持同身份，支持宿主节点复用',
    c2Name: 'topology[2] · 匿名节点 [1] (rect)',
    c2Desc: "null 替换为 '3'，避免跨全量版本误复用",
    parentRoot: "['root']（← root）",
    parentGroup: 'topology[0].identity（node:group）',
  },
  en: {
    resName: 'SceneTopology (rev = 3)',
    resDesc: 'Flat pre-order topology bound to revision 3',
    t0Val: "Named A group (publicId: 'A')",
    t1Val: 'Named A rect (stable across revs)',
    t2Val: 'Anonymous [1] rect (bound rev 3)',
    c0Name: 'topology[0] · Node A (group)',
    c0Desc: 'Stable named owner; parent points to root',
    c1Name: 'topology[1] · Node A (rect)',
    c1Desc: 'Keeps identical identity across revisions',
    c2Name: 'topology[2] · Anonymous [1] (rect)',
    c2Desc: "null becomes '3' to avoid false cross-rev reuse",
    parentRoot: "['root'] (← root)",
    parentGroup: 'topology[0].identity (node:group)',
  },
} as const satisfies Record<Lang, Record<string, string>>;
