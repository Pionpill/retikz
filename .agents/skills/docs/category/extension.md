# 自定义能力教程（`custom` / `custom-<capability>`）

固定 `advanced`，`meta.pageType: 'extension'`。仅用于**定义并注册新能力**（调用已有内置扩展属于用法页）。同一 owner 只有一个自定义页用 `custom`，多个时都用 `custom-<capability>`。

### 推荐主线

1. **`## 适用边界`**：说明何时组合内置能力、何时才需要自定义，链接前置基础用法。
2. **最小可运行结果**：一个完整 `ComponentPreview`（Definition、注入与调用分文件时一并展示）。
3. **`## 定义能力`**：真实公开 `defineXxx` / Definition、稳定 key 与 JSON-safe 参数（函数和 class 不进入 IR）。核对内置与自定义是否共享同一套注册消费路径，按实际扩展契约如实说明。
4. **`## 注入与使用`**：公共 Definition 放在 `DocTabs` 外，下方按实际支持的 React / Vanilla / IR 展示真实注册入口与引用方式；IR 页签须同时交代可序列化数据与运行时 Definition 装配（复杂步骤可用 `DocSteps`，替代方案标明“可选”）。
5. **`## 错误与限制`**：按源码说明重复 key、未注册、参数约束与阶段限制。
6. **`## 相关属性`**：用 `<ComponentProps>` 汇总定义函数、Definition/type、注册入口和引用字段。
7. **`## 延伸阅读`**：`LinkedSections` 链接 owner、实现原理与 API 参考。
