import type { PropertyPath } from '@retikz/foundation';

declare const compileOwnerKeyBrand: unique symbol;

declare const compileNamespaceKeyBrand: unique symbol;

/** 仅在同次编译来源结果内可关联的实体键 */
export type CompileOwnerKey = Readonly<{ [compileOwnerKeyBrand]: never }>;

/** 仅在同次编译来源结果内可关联的命名空间键 */
export type CompileNamespaceKey = Readonly<{ [compileNamespaceKeyBrand]: never }>;

/** 一次静态编译中的输入或生成实体来源 */
export type CompileProvenanceOwner = Readonly<{
  /** 直接逻辑父来源，根节点缺省 */
  parent?: CompileOwnerKey;
  /** 实体种类，根为 root，Composite 使用完整 provider key */
  kind: string;
  /** 作者提供的有效非空 id */
  id?: string;
  /** 实体名称所属的命名空间；匿名实体和根保留所在空间，供来源迁移使用 */
  namespace: CompileNamespaceKey;
  /** 同层输入出现位置，根为 0 */
  index: number;
  /** 是否来自编译生成内容 */
  generated: boolean;
  /** 该实体直接产生的最终图元记录 */
  emissions: ReadonlyArray<CompileProvenanceEmission>;
}>;

/** 最终图元出现位置及发射来源 */
export type CompileProvenanceEmission = Readonly<{
  /** 相对最终 Scene 的完整图元属性路径 */
  primitivePath: PropertyPath;
  /** 编译发射角色及图元种类 */
  role: string;
  /** 同 owner/role 的发射序号 */
  ordinal: number;
}>;

/** 与单次编译结果配对的来源 sidecar，不包含跨 revision 身份 */
export type CompileProvenanceSnapshot = Readonly<{
  /** 文档根实体键 */
  root: CompileOwnerKey;
  /** 输入和生成实体来源 */
  ownerMap: ReadonlyMap<CompileOwnerKey, CompileProvenanceOwner>;
}>;

/** 版本占位段由提交者的实际 revision 替换，不与作者字符串混用 */
export type SceneOwnerPath = ReadonlyArray<string | null>;

/** 完整编译来源中的单条图元记录 */
export type CompileSceneOccurrence = Readonly<{
  /** 实体路径模板，同一实体的图元共享此路径 */
  ownerPath: SceneOwnerPath;
  /** 与 ownerMap 共用同一发射记录 */
  emission: CompileProvenanceEmission;
  /** 父图元在同一序列中的位置；顶层省略 */
  parentIndex?: number;
  /** 图元声明的公开 id，独立于运行时身份 */
  publicId?: string;
}>;

/** 最终 Scene 的来源与按绘制树前序排列的图元记录；局部重放快照不含此投影 */
export type CompileSceneProvenance = CompileProvenanceSnapshot &
  Readonly<{
    /** 仅完整编译来源包含此序列，顺序与最终图元树一致 */
    occurrences: ReadonlyArray<CompileSceneOccurrence>;
  }>;

/** 由非空字符串路径标识的 Scene 身份 */
export type SceneIdentity = Readonly<{ path: ReadonlyArray<string> }>;

/** 与最终图元一一对应、已绑定提交版本的身份与位置 */
export type SceneOccurrence = Readonly<{
  /** 当前图元的身份 */
  identity: SceneIdentity;
  /** 产生当前图元的语义实体 */
  semanticOwner: SceneIdentity;
  /** 父组图元或文档根的身份 */
  parent: SceneIdentity;
  /** 相对完整 Scene 的图元属性路径 */
  primitivePath: PropertyPath;
  /** 图元自身的公开 id */
  publicId?: string;
}>;
