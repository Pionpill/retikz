import type { Lang } from '@/i18n';

/** Skill 文档角色，决定展示图标 */
export type SkillEntryKind = 'skill' | 'manifest' | 'reference' | 'example' | 'script';

/** 双语文本映射 */
export type SkillLocalizedText = Readonly<Record<Lang, string>>;

/** 单个随包 Skill 文件条目 */
export type SkillEntry = Readonly<{
  /** Skill 目录内的相对路径（唯一标识） */
  id: string;
  /** 文件类别，决定图标与配色 */
  kind: SkillEntryKind;
  /** 面向读者展示的包内路径 */
  packagePath: string;
  /** Dialog 内的渲染格式 */
  format: 'markdown' | 'json' | 'javascript';
  /** 列表与弹窗标题 */
  title: string;
  /** 列表与弹窗的双语摘要 */
  description: SkillLocalizedText;
  /** 原始文件内容 */
  content: string;
}>;

/** 目录树中的文件夹节点 */
export type SkillTreeFolderNode = Readonly<{
  type: 'folder';
  path: string;
  name: string;
  children: ReadonlyArray<SkillTreeNode>;
}>;

/** 目录树中的文件叶子节点 */
export type SkillTreeFileNode = Readonly<{
  type: 'file';
  entry: SkillEntry;
}>;

/** Skill 目录树节点 */
export type SkillTreeNode = SkillTreeFolderNode | SkillTreeFileNode;
