# 重构测试与验证

先沿真实调用方记录输入、输出、错误、状态与释放责任，对比改动前后。性能优化分别证明结果等价和收益：功能断言不能证明加速，基准也不能替代正确性检查；获准的性能测量按[性能测试](../../test/performance/SKILL.md)执行。

按根 `AGENTS.md` 的受影响模块策略验证。常见组合：

```bash
pnpm --filter <pkg> exec oxlint . --fix
pnpm --filter <pkg> exec tsc --noEmit
pnpm --filter <pkg> exec vitest run [test-file]
```

纯文档或 notes 改动至少跑 `git diff --check`。用户可见行为变化必须补 docs 或转对应 docs skill。

### Learnings

- 收敛公开导出、递归 schema 或公开签名关联类型时，按 [公开导出收敛](../../standard/organization/imports-exports.md#公开导出收敛) 验证受影响的源码消费与发布声明依赖闭包，不等到发布时才检查。
- 启用 Vitest `fsModuleCache` 的 workspace 在移动或重命名源码后，验证时加 `--no-fsModuleCache`，避免旧模块解析缓存导致误报；例如 `pnpm --filter <pkg> exec vitest run <test-file> --no-fsModuleCache`。若测试仍指向旧路径，先禁用缓存复现，再判断是否为代码回归。
