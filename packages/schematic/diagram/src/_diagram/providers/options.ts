import type { DiagramDefinitionOptions, DiagramThemeDefinition } from '../contract';
import { resolveDiagramThemeRegistry } from './theme';

/** 单次 Diagram 编译装配共享的已解析主题注册表 */
type DiagramDefinitionRegistries = Readonly<{
  /** 按名称索引的 Diagram 主题定义注册表 */
  diagramThemeDefinitions: ReadonlyMap<string, DiagramThemeDefinition>;
}>;

/**
 * 校验并构建 Diagram 共享扩展定义的注册表集合
 *
 * @param options Diagram 扩展配置，默认为空对象
 * @returns 已校验的注册表集合
 * @throws {RetikzDiagramError} 存在重名主题定义时抛出 `DIAGRAM_PROVIDER_DEFINITION_DUPLICATE`
 */
export const resolveDiagramDefinitionOptions = (
  options: DiagramDefinitionOptions = {},
): DiagramDefinitionRegistries => ({
  diagramThemeDefinitions: resolveDiagramThemeRegistry(options.diagramThemeDefinitions),
});
