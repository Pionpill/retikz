import { createBlockBuilders } from './builders';
import { createBlock } from './composite';

const blockBuilders = createBlockBuilders(createBlock);

/** 创建 Standard Block 外壳 Source */
export const block = blockBuilders.block;

/** 创建 Block 头部区域 Source */
export const blockHeader = blockBuilders.blockHeader;

/** 创建 Block 主标题 Source */
export const blockTitle = blockBuilders.blockTitle;

/** 创建 Block 辅助说明 Source */
export const blockDescription = blockBuilders.blockDescription;

/** 创建 Block 内容区域 Source */
export const blockContent = blockBuilders.blockContent;

/** 创建 Block 底部区域 Source */
export const blockFooter = blockBuilders.blockFooter;

/** 创建 Block 分区 Source */
export const blockSection = blockBuilders.blockSection;

/** 创建 Block 键值字段行 Source */
export const blockField = blockBuilders.blockField;

/** 创建 Block 输入预设分区 Source */
export const blockInputSection = blockBuilders.blockInputSection;

/** 创建 Block 输出预设分区 Source */
export const blockOutputSection = blockBuilders.blockOutputSection;

/** 创建 Block 逻辑预设分区 Source */
export const blockLogicSection = blockBuilders.blockLogicSection;

/** 创建 Block 构造函数预设分区 Source */
export const blockConstructorSection = blockBuilders.blockConstructorSection;

/** 创建 Block 方法预设分区 Source */
export const blockMethodSection = blockBuilders.blockMethodSection;

/** 创建 Block 属性预设分区 Source */
export const blockPropertySection = blockBuilders.blockPropertySection;
