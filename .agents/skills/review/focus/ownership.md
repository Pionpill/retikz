# 职责与公开边界

从就近 AGENTS 的包使命与输入输出出发，区分事实的生产者、只透传的适配层、真实消费者与测试夹具。对照[设计边界](../../develop/feature/architecture.md#产物边界)和已批准需求判断过度设计。沿 barrel、公开子路径及调用链检查目录分层、同级模块导入、Kernel / Sugar / Tier 2 边界与阶段所有权。发现重复时要说明应由谁拥有，以及为何不是合理的领域差异。

按[公开导出收敛](../../standard/organization/imports-exports.md#公开导出收敛)逐项说明公开必要性、保留依据及最小收敛层级。仅当任务明确授权统计与逐项审阅时，加载[成员引用检查](ownership/member-usage.md)。
