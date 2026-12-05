# ADR-046：由 Standard 统一持有 Block

- 状态：Accepted
- 替代 [ADR-045](./045-headless-block.md) 中有关高层代码卡片归属的限制。

基础区域、可寻址字段和代码卡片的 JSON、Definition、provider 与编译统一由 Standard 持有。React 和 Vanilla 分别通过 Standard 的对应适配包暴露。Graph 只消费公开契约，不注册第二套 Block，不保留旧名或转发入口。代码卡片描述结构和内容，不承担实体关系、源码解析或执行。Graph 层负责应用自身的规则与主题，Standard 不依赖 Graph。

保留任意绘图子项的输入绑定、主题作用域、文本换行和具名字段的物理连线位置。尺寸查询沿 Core 的 contribution 契约向下传递；定位、回放和绘制产物仅在完整布局时构造。
