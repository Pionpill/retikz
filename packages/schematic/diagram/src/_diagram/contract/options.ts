import type { DiagramThemeDefinition } from './theme';

/** 所有具体图类型共享的 Diagram 运行时扩展配置 */
export type DiagramDefinitionOptions = Readonly<{
  /**
   * 按名称与 Core Theme 关联的 Diagram 主题定义；使用命名主题时需提供对应定义
   * @default []
   */
  diagramThemeDefinitions?: ReadonlyArray<DiagramThemeDefinition>;
}>;
