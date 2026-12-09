---
description: Composite 可向选定子树提供类型化上下文。编译回调按键读取最近绑定，Weave 在现有调度粒度上按实际读取验证缓存，不改变 IR、Scene 或实例输入语义。
keywords: CompositeCompileContext、CompositeContextKey、createCompositeContextKey、provideContext、readContext、子树上下文、作用域、Weave、消费依赖
---

# ADR-097：Composite 子树编译上下文

- 状态：Accepted（人工接受修订稿并要求按长任务流程实施；不表示已实现）
- 提案日期：2026-12-07
- 关联：[Kernel v0.5](../../roadmaps/v0.5.md) · [实例运行时输入](./048-composite-runtime-input.md) · [稳定输出身份与局部替换](./091-composite-keyed-output-changes.md)

## 为什么需要子树上下文

一个记录组件可以让正文里的标题读取当前记录 ID，又不让同级页脚使用它。正文可能经过一个不认识记录 ID 的第三方组件，标题甚至可能是该组件编译时生成的。父组件能决定正文在哪个环境中编译，却不能预先枚举所有消费者。

Composite 的作者字段仍属于自己的 schema；只给单个实例的同步值仍属于 `runtimeInput`，不自动继承。`meta` 是随图元保留、供交互和工具查询的 JSON 元信息，不是编译输入通道。**需要向下共享时，由生产者显式选择值和子树，不公开整个父实例的数据。**

## 公开 API 变更

以下是 `@retikz/core` 面向组件作者的增量，无删除或改名：

| 归属                      | 新增名称                                                                        | 契约                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 包根类型导出              | `CompositeContextKey<TValue>`                                                   | 不透明的运行时键，无公开字段或构造器。类型参数固定该键可提供和读取的值类型。                     |
| 包根函数导出              | `createCompositeContextKey<TValue>(label: string): CompositeContextKey<TValue>` | 标签必填，仅用于诊断；每次调用产生独立身份，同名不相等。生产者与消费者须使用同一个键。           |
| `CompositeCompileContext` | `provideContext`                                                                | 新增必有的只读函数属性。调用才建立绑定；省略调用时，子项沿用进入当前组件时的环境。               |
| `CompositeCompileContext` | `readContext`                                                                   | 新增必有的只读函数属性。读取当前分支最近的绑定，没有绑定时返回 `undefined`；不调用就不登记读取。 |

Reconciler 通过 Core 根入口的后端校验函数 `assertCompositeContextKey(key: object): void` 验证同一工厂签发的凭证。它标记为 `@internal`，不属于组件作者协议；非法输入沿用下述契约错误。

两个上下文成员的完整签名如下；所有参数均必填，提供值的类型由键决定，不由第三个参数反推放宽：

```ts
// CompositeCompileContext 新增成员，非独立包导出
readonly provideContext: <TValue>(
  child: IRChild | CompositeBoundChild,
  key: CompositeContextKey<TValue>,
  value: NoInfer<TValue>,
) => CompositeBoundChild;
readonly readContext: <TValue>(key: CompositeContextKey<TValue>) => TValue | undefined;
```

`CompositeDefinition.compile` 签名不变：后代从既有第二个参数 `ctx` 读取；不把继承值注入 `ir` 或 `ctx.runtimeInput`。`measureChild`、`layoutChild` 和输出 `children` 已支持 `CompositeBoundChild`，不扩大其输入类型。Source IR、Scene、React props 和 Vanilla 输入均无新增字段。自行构造完整 `CompositeCompileContext` 的实现或测试替身需补齐两个必有成员。

## 提供与读取示例

```ts
const recordId = createCompositeContextKey<string>('records/id');

// 父组件 compile(ir, ctx)；正文根和它的后代可读，页脚仍在原环境。
const body = ctx.provideContext(ctx.selectSourceChild(['body']), recordId, ir.recordId);
return { children: [body, ctx.selectSourceChild(['footer'])] };
```

后代在自己的 `compile(ir, ctx, memo)` 中调用 `ctx.readContext(recordId)`，得到 `string | undefined`。不新增回调参数，不让 schema 校验依赖祖先。多个键独立；同键取最近绑定，缺省返回 `undefined`。显式提供 `undefined`（若键的值类型允许）仍遮蔽外层。Kernel 不设置领域默认值，也不合并对象。值只读借用，以 `Object.is` 判断有效值变化；对象、函数发生语义变化时由调用方更换引用。

## 与现有子项操作的组合

`provideContext` 装饰尚可求值的单个子项，不修改 IR、精确实例输入或输出身份。一次提供一个键；多个键连续包裹，同键最后一次设置生效。对一组已绑定子项，先逐项提供，再交给 `createScope`。例如：

```ts
const body = ctx.createScope(
  props,
  [left, right].map(child => ctx.provideContext(child, recordId, id)),
);
return { children: [ctx.keyed('body', body)] };
```

不新增批量 API，也不把 `CompositeCompileChild` 加入输入联合：`createScope`、`keyed`、`replay` 的返回值都是输出句柄，而非可重新测量的输入。需要稳定身份时先 provide 再 keyed；需要重放时先 provide、再 layoutChild、最后 replay。不得反向包裹这些输出句柄。对普通 `IRScope` 则可直接提供，其后代继承。由 `withScope` / `withTheme` 派生的 ctx 与原 ctx 属于同一回调，共享句柄所有权和继承的自定义上下文；派生样式本身不覆盖自定义键。

## 句柄、放置与错误

提供上下文或测量候选不消耗放置权。同一绑定句柄及从它派生的所有版本共享一次最终放置权：可以分别测量 A、B 后只选一个，不能同时输出 A 与 B、原句柄与 A，或用不同 replay 绕过限制。此约束按底层放置身份而非最外包装对象判定。反之，从同一份裸 `IRChild` 独立调用两次 provide 表示两个独立声明，可同时放置，正常的重名等诊断仍适用；对已经返回的句柄继续派生则共享其放置权。

键工厂要求非空、非纯空白的字符串标签。非法标签、提供或读取伪造的键、传入输出句柄冒充可求值 child、跨回调使用或重复放置均为 `CORE_CONTRACT_VIOLATION`。合法键未命中不是错误。

## 编译与增量语义

环境沿实际编译分支传递，普通 Scope、源槽位及动态生成的后代均不截断它。普通元素不因经过某个环境就成为消费者，也不新增通用 IR 属性。若 Composite 因读值而生成不同的 Node，读者是该 Composite，不是生成的 Node。测量、布局和直接输出使用同一作用域语义；重放保留求值时的上下文，不能用另一环境的测量结果冒充当前结果。

若放置位置的 defaults 或 theme 使 replay 必须重新求值，应使用放置位置的样式环境，但保留原试算子树入口捕获的自定义绑定；子树内部按此次实际执行重新提供和读取。[纯绘制](./096-paint-only-composite-scope.md)子树中的 Composite 也能正常读取上下文，读取不产生对外的几何或寻址贡献。

**保持 Weave 作者树的现有调度粒度。** 外层 Composite 是调度叶；嵌套 Composite 在其执行中求值，不为每个读取建立可独立调度的节点。读取关系属于实际使用结果的求值或缓存单元，而不是从子组件向整个父布局建立就绪依赖。父回调重跑时允许嵌套组件再次执行，不承诺按键跳过其回调。

完整编译定义结果；增量复用测量、子项输出或封闭块之前，除已有复用条件外，还要在当前分支核对该结果实际依赖的读取，包括未命中及影响最终决策的子测量。值以 `Object.is` 比较，不序列化键和值。绑定新增、删除、遮蔽或换位后不得沿用过期结果；同值换源可以复用，但后续必须按新来源核对。无法证明等价时重新求值，不要求引入跨轮的嵌套组件身份。重新求值以本次实际读取替代旧记录；废弃 probe 不发布独立读边，失败事务不改变已提交的结果或依赖。

## 兼容性

未提供或读取上下文时，现有输出、身份、寻址与布局不变。键、句柄和运行时值均不写入 Source IR、Scene 或 artifact。React 与 Vanilla 共用同一个 Composite Definition，本决策不增加宿主专用 Provider 或作者属性。Layout guides 可以使用该机制，但不是 Kernel 内建的键。
