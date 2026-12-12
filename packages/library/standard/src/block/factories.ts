import { createBlockBuilders } from './builders';
import { createBlock } from './composite';

const blockBuilders = createBlockBuilders(createBlock);

/** 创建卡片外壳 `block` 节点，按声明顺序纵向堆叠子项并为头部前后缀提供主题强调色 */
export const block = blockBuilders.block;

/** 创建卡片头部区域 `blockHeader` 节点，横向排布可选前置装饰、中间纵向内容栈与可选后置装饰 */
export const blockHeader = blockBuilders.blockHeader;

/** 创建卡片主标题 `blockTitle` 节点，默认采用 14px、字重 600 与单行省略样式 */
export const blockTitle = blockBuilders.blockTitle;

/** 创建卡片辅助说明 `blockDescription` 节点，默认采用小字号、淡化透明度并支持自动换行 */
export const blockDescription = blockBuilders.blockDescription;

/** 创建卡片主体内容区 `blockContent` 节点，按声明顺序纵向堆叠分区及其他图形 */
export const blockContent = blockBuilders.blockContent;

/** 创建卡片底部区域 `blockFooter` 节点，默认横向排列并靠末端对齐 */
export const blockFooter = blockBuilders.blockFooter;

/** 创建卡片内容分区 `blockSection` 节点，支持可选标题、行内摘要、底部附注与默认字段排版 */
export const blockSection = blockBuilders.blockSection;

/** 创建键值字段行 `blockField` 节点，支持双列或上下堆叠排布，并在具名时提供首行 `in`/`out` 连线锚点 */
export const blockField = blockBuilders.blockField;

/** 创建默认标题为 `'Input'` 的输入分区 `blockSection` 节点 */
export const blockInputSection = blockBuilders.blockInputSection;

/** 创建默认标题为 `'Output'` 的输出分区 `blockSection` 节点 */
export const blockOutputSection = blockBuilders.blockOutputSection;

/** 创建默认标题为 `'Logic'` 的逻辑分区 `blockSection` 节点 */
export const blockLogicSection = blockBuilders.blockLogicSection;

/** 创建默认标题为 `'Constructor'` 且字段默认纵向堆叠（`fieldDirection: 'column'`）的构造函数分区节点 */
export const blockConstructorSection = blockBuilders.blockConstructorSection;

/** 创建默认标题为 `'Method'` 且字段默认纵向堆叠（`fieldDirection: 'column'`）的方法分区节点 */
export const blockMethodSection = blockBuilders.blockMethodSection;

/** 创建默认标题为 `'Property'` 的属性分区 `blockSection` 节点 */
export const blockPropertySection = blockBuilders.blockPropertySection;
