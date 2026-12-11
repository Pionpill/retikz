import type { GraphDefinitionOptions } from '@retikz/graph';

import type { DiagramDefinitionOptions } from '../../_diagram';
import type { FlowLayoutDefinition } from './layout';
import type { FlowThemeDefinition } from './theme';

/** Flow 流程图编译装配所需的完整扩展配置（包含 Diagram 与 Graph 扩展选项） */
export type FlowDiagramDefinitionOptions = DiagramDefinitionOptions &
  GraphDefinitionOptions &
  Readonly<{
    /**
     * 按名称与 Core Theme 关联的 Flow 主题定义；使用命名主题时需提供对应定义
     * @default []
     */
    flowThemeDefinitions?: ReadonlyArray<FlowThemeDefinition>;
    /**
     * 额外注册的自定义 Flow 布局定义；同名冲突时抛出错误
     * @default []
     */
    flowLayouts?: ReadonlyArray<FlowLayoutDefinition>;
    /**
     * 本次编译选用的 Flow 布局名称，须已注册
     * @default layeredFlowLayoutDefinition.name
     */
    defaultFlowLayout?: string;
  }>;
