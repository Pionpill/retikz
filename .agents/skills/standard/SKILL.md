---
name: standard
description: Use when writing or reviewing TypeScript declarations, comments, debug code and error contracts, naming or organizing Retikz source files and symbols, reviewing package ownership and public exports, or changing schemas, providers, adapters, compilation layers and Tier 2 composites.
---

# 源码规范

本技能用于编写或审查 Retikz 源码。按当前问题选读，不要求依次读完三组规范：

| 问题                       | 入口                                                          |
| -------------------------- | ------------------------------------------------------------- |
| 这个东西叫什么？           | [命名](naming/SKILL.md)：符号、类型、文件与阶段词             |
| 代码放在哪里，谁可以引用？ | [源码组织](organization/SKILL.md)：包边界、文件、声明与公开面 |
| 这一层负责什么？           | [数据流与分层](layers/SKILL.md)：输入、输出、依赖与校验职责   |

开发任务的设计与验收按 [develop](../develop/SKILL.md)；公开 JSDoc 的写法按[声明注释](../docs/standard/jsdoc.md)。

通用源码写法和注释见[声明组织](organization/declarations.md)，调试代码、错误契约与输入所有权见[分层与所有权](organization/boundaries.md)。
