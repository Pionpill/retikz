import type { Release } from '../types';

export const kernelV05: Release = {
  minor: 'v0.5',
  stableDate: null,
  packages: [
    {
      pkg: '@retikz/foundation',
      version: 'v0.5',
      description: {
        zh: '通用 JSON 类型、校验工具和结构化错误统一从 Foundation 导入；使用旧 Core / Runtime 出口的代码需要更新导入。',
        en: 'Import shared JSON types, validation utilities, and structured errors from Foundation; code using the old Core / Runtime exports needs updated imports.',
      },
      highlights: [
        {
          label: { zh: '统一的基础根入口', en: 'Unified foundation root entry' },
          content: {
            zh: '`@retikz/foundation` 从根入口公开无领域的 type-only 契约与 runtime 原子，包括 `JsonValue` / `JsonObject`、通用递归 JSON schema、六个非变换 Zod 标量 schema、`createOpenStringSchema(values)` 以及静态颜色原子；不提供 subpath、IR、领域对象 schema 或 Diagnostic。',
            en: '`@retikz/foundation` exposes domain-free type-only contracts and runtime primitives from its root, including `JsonValue` / `JsonObject`, generic recursive JSON schemas, six non-transforming Zod scalar schemas, `createOpenStringSchema(values)`, and static color atoms. It provides no subpaths, IR, domain object schemas, or Diagnostics.',
          },
        },
        {
          label: { zh: '统一直接依赖与旧出口移除', en: 'Direct dependencies and removed old exports' },
          content: {
            zh: 'Core、Runtime 及其它真实 consumer 从 Foundation 根入口直接导入并声明 direct dependency；旧 Core / Runtime 类型工具定义和根转发出口移除。`@retikz/math` 没有真实 Foundation import，因此继续保持零依赖。',
            en: 'Core, Runtime, and every other real consumer now imports the Foundation root and declares a direct dependency; the old Core/Runtime type definitions and root forwarding exports are removed. `@retikz/math` has no real Foundation import and keeps its zero-dependency boundary.',
          },
        },
        {
          label: {
            zh: 'BREAKING：空白语义与包级错误收口',
            en: 'BREAKING: blank semantics and package-level error consolidation',
          },
          content: {
            zh: 'Runtime identity 的空 owner / path segment 现在 fail-loud，并由 `RetikzRuntimeError` 的稳定 code 区分且保留 rejected value 为 `cause`。Runtime、Core、Render、Vanilla、Chart、Plot Vanilla 与 Table 各自只保留一个包级 Error；专用 constructor 与 `instanceof` 分支移除，调用方改按 code / details 判定，原始 cause 与内部 recovery 语义保持不变。',
            en: 'Runtime identity sources and path segments now fail loudly through a stable `RetikzRuntimeError` code while preserving the rejected value as `cause`. Runtime, Core, Render, Vanilla, Chart, Plot Vanilla, and Table now keep one package-level Error each. Specialized constructors and `instanceof` branches are removed; callers branch on code and details, while original causes and internal recovery semantics remain intact.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: { zh: '统一错误子类契约与详情默认', en: 'Unified error subclass contracts and default details' },
          items: [
            {
              label: {
                zh: 'BREAKING：统一 RetikzError 子类契约',
                en: 'BREAKING: unified RetikzError subclass contracts',
              },
              content: {
                zh: '统一全仓 `RetikzError` 子类构造与默认错误详情，移除空壳 `ErrorDetails` 类型别名并精简标量断言与颜色解析。',
                en: 'Unifies `RetikzError` subclass contracts and default error details across packages, removes empty `ErrorDetails` type aliases, and trims scalar assertions and color parsing.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: { zh: '提取已定义的配置项', en: 'Pick defined options' },
          items: [
            {
              label: { zh: '提取已定义的配置项', en: 'Pick defined options' },
              content: {
                zh: '使用 pickDefined 按键提取已定义的属性；false 和 0 不会被当作缺省值丢弃。',
                en: 'Use pickDefined to select defined properties by key without dropping false or zero.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: '基础类型与观测', en: 'Shared types and tracing' },
          items: [
            {
              label: { zh: '基础类型与观测', en: 'Shared types and tracing' },
              content: {
                zh: '需要限制输入分支时，从 @retikz/foundation 导入 RequireExactlyOne；跨包 trace 使用共享 record / sink 类型。',
                en: 'Import RequireExactlyOne from @retikz/foundation for mutually exclusive input fields. Trace producers share record and sink types.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: 'BREAKING：错误码类型统一命名',
            en: 'BREAKING: unified error-code type name',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：错误码类型统一命名',
                en: 'BREAKING: unified error-code type name',
              },
              content: {
                zh: '随所属BREAKING：错误码类型统一命名发布，更新内部依赖及共享契约消费。',
                en: 'Renames the `RetikzFoundationErrorCodeValue` type to `RetikzFoundationErrorCode`, sharing the constant name. Update old type imports; runtime error codes are unchanged.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: '随 Kernel 发布组同步版本；通用基础契约保持不变。',
            en: 'Version alignment with the Kernel release group; shared foundation contracts are unchanged.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '统一通用 JSON 契约归属，并移除重复的递归解析路径。',
            en: 'Consolidates generic JSON contract ownership and removes duplicate recursive parsing paths.',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：通用 JSON 契约归属 Foundation',
                en: 'BREAKING: generic JSON contracts move to Foundation',
              },
              content: {
                zh: '`JsonValue`、`JsonObject`、`JsonValueSchema` 与 `JsonObjectSchema` 统一从 `@retikz/foundation` 根入口导入；Core 删除旧 `IRJsonObject` 名称、JSON schema 转发与手写递归 parser，不保留兼容 alias。递归校验完全遵循 Zod 原生 JSON schema。',
                en: "Import `JsonValue`, `JsonObject`, `JsonValueSchema`, and `JsonObjectSchema` from the `@retikz/foundation` root. Core removes the old `IRJsonObject` name, JSON-schema forwarding, and handwritten recursive parser without compatibility aliases. Recursive validation now follows Zod's native JSON schema.",
              },
            },
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '新增开放字符串 schema factory、必填属性类型投影与静态颜色原子，统一无领域的词汇、结构收窄和颜色计算契约。',
            en: 'Adds an open-string schema factory, a required-property type projection, and static color atoms for shared domain-free vocabulary, structural narrowing, and color computation.',
          },
          items: [
            {
              label: { zh: 'Foundation 类型投影', en: 'Foundation type projection' },
              content: {
                zh: '`WithRequiredProperties<T, TKey>` 从 Foundation 根入口导出，只把指定 key 收窄为必填并保留其余属性；Graph Theme 直接复用该类型，不再维护私有副本。',
                en: '`WithRequiredProperties<T, TKey>` is exported from the Foundation root, making only selected keys required while preserving all other properties. Graph Theme now consumes it directly instead of keeping a private copy.',
              },
            },
            {
              label: { zh: '静态颜色解析与不透明预合成', en: 'Static color parsing and opaque precomposition' },
              content: {
                zh: '`parseStaticCssColor()` 统一解析可静态确定的 CSS 颜色，`compositeOpaqueColor()` 按前景、非透明底色与 `[0, 1]` 权重输出小写 `#rrggbb`。动态宿主颜色保持不可解析；非法输入通过结构化 Foundation color error 报告。',
                en: '`parseStaticCssColor()` parses statically determinable CSS colors, while `compositeOpaqueColor()` combines a foreground, opaque backdrop, and `[0, 1]` weight into lowercase `#rrggbb`. Dynamic host colors remain unresolved, and invalid inputs report a structured Foundation color error.',
              },
            },
          ],
        },
        {
          version: 'alpha.2',
          date: '2026-08-09',
          summary: {
            zh: '交付 Foundation 包，并完成类型、标量 schema、断言与结构化错误的跨包迁移。',
            en: 'Ships Foundation and completes the cross-package migration for types, scalar schemas, assertions, and structured errors.',
          },
          items: [
            {
              label: { zh: 'BREAKING：基础类型工具迁移', en: 'BREAKING: Foundation type-tool migration' },
              content: {
                zh: '从 `@retikz/core` / `@retikz/runtime` 根入口导入 `ValueOf`、`AssertEqual`、`OpenString` 的代码改为从 `@retikz/foundation` 根入口导入；旧出口不保留 alias。',
                en: 'Change imports of `ValueOf`, `AssertEqual`, and `OpenString` from `@retikz/core` / `@retikz/runtime` to the `@retikz/foundation` root; the old exports have no alias.',
              },
            },
            {
              label: { zh: 'BREAKING：标量 schema 迁移', en: 'BREAKING: Scalar schema migration' },
              content: {
                zh: '六个无领域标量 schema 统一从 `@retikz/foundation` 根入口导入。Core 不再导出 `NormalizedFractionSchema`，Graph 不再导出自己的 `NonBlankStringSchema`；对象 schema、默认值和领域 refine 继续由消费包拥有。',
                en: 'Import the six domain-free scalar schemas from the `@retikz/foundation` root. Core no longer exports `NormalizedFractionSchema`, and Graph no longer exports its former `NonBlankStringSchema`; consumers still own object schemas, defaults, and domain refinements.',
              },
            },
          ],
        },
      ],
    },
    {
      pkg: '@retikz/math',
      version: 'v0.5',
      description: {
        zh: '新增共享二维变换与曲线计算工具，可用于点映射、曲线采样和按距离定位。',
        en: 'Adds shared 2D transformations and curve tools for mapping points, sampling curves, and locating points by distance.',
      },
      highlights: [
        {
          label: { zh: '二维仿射矩阵单一真源', en: 'One source of truth for 2D affine matrices' },
          content: {
            zh: '`AffineMatrix` 固定 SVG / Canvas 六元组顺序；`AFFINE_IDENTITY`、`multiplyAffine()` 与 `applyAffine()` 统一单位矩阵、先 inner 后 outer 的复合语义和点映射。Render hydration 与 TeX SVG lowering 直接复用这些原子，领域解析与诊断仍留在原包。',
            en: '`AffineMatrix` fixes the SVG / Canvas tuple order. `AFFINE_IDENTITY`, `multiplyAffine()`, and `applyAffine()` unify identity, inner-before-outer composition, and point mapping. Render hydration and TeX SVG lowering consume these primitives directly while domain parsing and diagnostics remain in their owner packages.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: {
            zh: 'BREAKING：移除未使用导出并精简几何算法',
            en: 'BREAKING: remove unused export and trim geometry helpers',
          },
          items: [
            {
              label: { zh: 'BREAKING：移除 isInfiniteNumber', en: 'BREAKING: remove isInfiniteNumber' },
              content: {
                zh: '移除零消费导出 `isInfiniteNumber`（改用标准 `!Number.isFinite(value)` 判断），并精简曲线与轮廓算法实现。',
                en: 'Removes the unused `isInfiniteNumber` export (use standard `!Number.isFinite(value)`) and streamlines curve and contour algorithms.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: { zh: '矩形并集', en: 'Bounding rectangle union' },
          items: [
            {
              label: { zh: '矩形并集', en: 'Bounding rectangle union' },
              content: {
                zh: 'mergeBoundsRects 返回同时包围两个 BoundsRect 的最小轴对齐矩形。',
                en: 'Use mergeBoundsRects to get the smallest axis-aligned rectangle containing two BoundsRect values.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: '路径测量', en: 'Path measurement' },
          items: [
            {
              label: { zh: '路径测量', en: 'Path measurement' },
              content: {
                zh: '新增曲线长度度量与轮廓几何工具，供按弧长定位及轮廓求交复用。',
                en: 'Adds curve-length metrics and contour geometry for arc-length positioning and intersections.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: '曲线投影范围',
            en: 'Projected curve ranges',
          },
          items: [
            {
              label: {
                zh: '曲线投影范围',
                en: 'Projected curve ranges',
              },
              content: {
                zh: '随所属曲线投影范围发布，更新内部依赖及共享契约消费。',
                en: 'Adds `curve.projectedRange(segment, axis)` to compute projected ranges for lines, Bézier curves, and circular or elliptical arcs along a chosen axis.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: '随 Kernel 发布组同步版本；计算 API 不变。',
            en: 'Version alignment with the Kernel release group; computation APIs are unchanged.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '新增可采样、可按距离反解并可保形切片的 plain-geometry 曲线段 API。',
            en: 'Adds plain-geometry curve segments that can be sampled, inverted by distance, and sliced without changing kind.',
          },
          items: [
            {
              label: { zh: '曲线数值单一真源', en: 'One source of truth for curve numerics' },
              content: {
                zh: '`CurveSegment`、`CurveSegmentSample` 与 `curve` 从 `@retikz/math` 根入口公开，覆盖直线、二次 / 三次贝塞尔、圆弧和旋转椭圆弧的参数采样、固定预算的长度 / 距离反解及保形切片。它们只接收和返回 plain geometry；PathCommand、标签、断口、Scene、dash、箭头与命中仍由 Core 拥有。',
                en: '`CurveSegment`, `CurveSegmentSample`, and `curve` are exported from the `@retikz/math` root. They cover parameter sampling, fixed-budget length/distance inversion, and shape-preserving slices for lines, quadratic/cubic Béziers, circular arcs, and rotated elliptical arcs. They accept and return only plain geometry; Core still owns PathCommands, labels, gaps, Scene output, dashes, arrows, and hit testing.',
              },
            },
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '随 Kernel release group lockstep 升级；不新增 Math 能力。',
            en: 'Version-only alignment with the Kernel release group; no new Math capabilities.',
          },
          items: [],
        },
        {
          version: 'alpha.2',
          date: '2026-08-09',
          summary: {
            zh: '新增二维仿射矩阵公共原子，并迁移 Render 与 TeX 的重复数值实现。',
            en: 'Adds public 2D affine primitives and replaces duplicate numeric implementations in Render and TeX.',
          },
          items: [
            {
              label: { zh: '仿射矩阵复合与点映射', en: 'Affine composition and point mapping' },
              content: {
                zh: '从 `@retikz/math` 根入口导入 `AffineMatrix`、`AFFINE_IDENTITY`、`multiplyAffine` 与 `applyAffine`。单位矩阵运行时不可变，运算不修改输入；有限性、可逆性与 similarity 校验仍由调用方负责。',
                en: 'Import `AffineMatrix`, `AFFINE_IDENTITY`, `multiplyAffine`, and `applyAffine` from the `@retikz/math` root. The identity is runtime-immutable and operations do not mutate inputs; callers still own finite, invertible, and similarity checks.',
              },
            },
          ],
        },
        {
          version: 'alpha.1',
          date: '2026-07-26',
          summary: {
            zh: '仅同步 Kernel release group 版本。',
            en: 'Version-only alignment with the Kernel release group.',
          },
          items: [],
        },
      ],
    },
    {
      pkg: '@retikz/runtime',
      version: 'v0.5',
      description: {
        zh: '此包已从开发线移除，相关增量协调与运行会话能力已由 Reconciler 与 Vanilla 承接。以下记录保留早期版本提供的安全更新执行底座。',
        en: 'This package has been removed from the development line; incremental reconciliation and runtime sessions are now provided by Reconciler and Vanilla. The entries below document the safe-update execution foundation in earlier versions.',
      },
      highlights: [
        {
          label: { zh: 'BREAKING：Trace 领域词汇由 owner 注入', en: 'BREAKING: owner-injected Trace vocabulary' },
          content: {
            zh: 'Runtime 的 phase / unit 改为 owner 预声明字符串，移除 PerformanceTracePhase / PerformanceTraceUnit 常量与派生类型。Core 阶段及 IR / Scene 单位改从 @retikz/core 的 CoreTracePhase / CoreTraceUnit 导入，后端阶段改用对应 Render 子入口的 RenderTracePhase；自定义 owner 直接声明自己的名称。已有官方记录、计数及失败隔离保持不变。',
            en: 'Runtime phase / unit fields now use owner-predeclared strings. PerformanceTracePhase / PerformanceTraceUnit constants and derived types are removed. Import Core stages and IR / Scene units as CoreTracePhase / CoreTraceUnit from @retikz/core, and backend stages as RenderTracePhase from the corresponding Render subpath; custom owners declare their own names. Existing official records, counts, and failure isolation are unchanged.',
          },
        },
        {
          label: { zh: 'Typed Computation graph', en: 'Typed Computation graphs' },
          content: {
            zh: '`defineRuntimeComputation()` 保留 artifact input / owned value / private read / public read 四组泛型；builtin/custom Definition 共用一个 registry，依赖按稳定拓扑顺序执行。',
            en: '`defineRuntimeComputation()` retains artifact-input, owned-value, private-read, and public-read generics. Built-in and custom Definitions share one registry and execute in stable topological order.',
          },
        },
        {
          label: { zh: '原子同步 Session', en: 'Atomic synchronous Sessions' },
          content: {
            zh: '完整 Source Snapshot 先在隔离 candidate 中 capture/read/compare，再执行 incremental、bailout 或 fallback Computation；所有 read 成功后才一次发布 revision。',
            en: 'Complete Source Snapshots are captured, read, and compared in an isolated candidate before Computations choose incremental, bailout, or fallback execution. The revision publishes only after every read succeeds.',
          },
        },
        {
          label: { zh: '可选更新策略', en: 'Selectable update strategies' },
          content: {
            zh: '`RuntimeOptions.updateStrategy` 默认 `auto`；选择 `full` 时保留 Snapshot、transaction、rollback 与 diagnostics，但有实际依赖变化的 Computation 跳过 `update()` 并完整运行。`RuntimeComputationContext.execution` 可区分主动 full、incremental 与安全 fallback。',
            en: '`RuntimeOptions.updateStrategy` defaults to `auto`. Selecting `full` keeps Snapshots, transactions, rollback, and diagnostics while affected Computations skip `update()` and run fully. `RuntimeComputationContext.execution` distinguishes forced full, incremental, and safe fallback execution.',
          },
        },
        {
          label: { zh: '稳定诊断与资源回滚', en: 'Stable diagnostics and resource rollback' },
          content: {
            zh: 'Computation callback、artifact lifecycle、observer、trace 与 dispose 使用稳定 code/context；publish 前失败反向清理 candidate，publish 后 observer/retire failure 进入 drain queue 而不回滚。',
            en: 'Computation callbacks, artifact lifecycle, observers, traces, and disposal use stable codes and context. Pre-publish failures retire candidates in reverse order, while post-publish observer and retire failures enter the drain queue without rollback.',
          },
        },
        {
          label: { zh: 'Commit participant', en: 'Commit participants' },
          content: {
            zh: '`defineRuntimeCommitParticipant()` 让 renderer 等外部状态与 Source/Computation candidate 同一 transaction prepare、commit、read 与 publish；失败反向 rollback，rollback 失败进入可诊断的 broken Session。',
            en: '`defineRuntimeCommitParticipant()` lets renderer and other external state prepare, commit, read, and publish in the same transaction as Source/Computation candidates. Failures roll back in reverse order, while rollback failures enter a diagnosable broken Session.',
          },
        },
      ],
      subVersions: [
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: 'BREAKING：统一 Source、Computation 与 Runtime',
            en: 'BREAKING: unify Source, Computation, and Runtime',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：统一 Source、Computation 与 Runtime',
                en: 'BREAKING: unify Source, Computation, and Runtime',
              },
              content: {
                zh: '公开状态定义、计算注册和持续运行实例统一采用 Source、Computation、Runtime 词汇；简化注册配置与结果转换默认，移除 Source 的变更提示校验回调，提示校验由消费它的 Computation 负责。强制 full 直接重新计算，不检查领域增量提示。',
                en: 'Public state definitions, computation registration, and persistent instances use Source, Computation, and Runtime terminology. Registration and identity result transforms are simplified. Source change-hint validation callbacks are removed; consuming Computations validate hints. Forced full execution recomputes without inspecting domain hints.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: '随 Kernel 发布组同步版本；本次不调整 runtime identity 或 diff 契约。',
            en: 'Version alignment with the Kernel release group; runtime identity and diff contracts are unchanged in this release.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '同步 Kernel 契约与运行环境。',
            en: 'Aligns with Kernel contracts and runtime requirements.',
          },
          items: [
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '随 Kernel release group lockstep 升级；cooperative scheduler、progressive materialization 与 generation session 尚未交付。',
            en: 'Version-only alignment with the Kernel release group; cooperative scheduling, progressive materialization, and generation sessions are not included.',
          },
          items: [],
        },
        {
          version: 'alpha.2',
          date: '2026-08-04',
          summary: {
            zh: '交付 performance trace、Source / Computation / participant typed identity、同步 transaction、fallback、diagnostic queue 与 exactly-once lifecycle。',
            en: 'Ships performance traces, typed Source/Computation/participant identity, synchronous transactions, fallback, diagnostic queues, and exactly-once lifecycle management.',
          },
          items: [],
        },
      ],
    },
    {
      pkg: '@retikz/core',
      version: 'v0.5',
      description: {
        zh: '节点与分组更容易对齐，连线和标签获得更精细的控制；Core 提供原子阶段，Reconciler 统一完整与增量编译。',
        en: 'Makes nodes and groups easier to align and adds finer path and label control. Core supplies atomic stages; Reconciler unifies complete and incremental compilation.',
      },
      highlights: [
        {
          label: { zh: 'Composite 子树上下文', en: 'Composite subtree context' },
          content: {
            zh: '用 createCompositeContextKey 创建类型化键，在 compile 中通过 provideContext 和 readContext 向指定子树提供与读取值，不改变 IR 或 Scene。',
            en: 'Create a typed key with createCompositeContextKey, then use provideContext and readContext during compilation to share values within one subtree without changing IR or Scene.',
          },
        },
        {
          label: { zh: '元素纯绘制与命中', en: 'Paint-only elements and hit testing' },
          content: {
            zh: '元素可用 paintOnly 读取已有几何并绘制，而不发布名称或贡献布局，pointerEvents 可独立禁用命中。',
            en: 'Elements can read existing geometry and draw without publishing names or layout contributions with paintOnly, and disable hit testing independently with pointerEvents.',
          },
        },
        {
          label: { zh: '文本换行与多行省略', en: 'Text wrapping and multiline ellipsis' },
          content: {
            zh: '节点正文和节点、路径标签可分别控制自动换行、行内裁绘或截断，以及最大可见行数。',
            en: 'Node bodies and node or path labels support independent wrapping, clipping or truncation, and a visible line limit.',
          },
        },
        {
          label: { zh: '移除仅用于 IR 转 JSX 的类型', en: 'Removed types for IR-to-JSX conversion' },
          content: {
            zh: 'Core 不再导出 IRKernelScene、IRKernelChild 和 IRKernelScope。它们描述旧 React 转换入口使用的不含复合组件的 IR 子集。渲染已有 IRScene 仍可直接使用 <Layout ir={ir} />。',
            en: 'Core no longer exports IRKernelScene, IRKernelChild, or IRKernelScope. They described the composite-free IR subset used by the former React conversion API. To render an existing IRScene, continue to use <Layout ir={ir} />.',
          },
        },
        {
          label: { zh: '移除 CompileOutput 类型导出', en: 'Removed the CompileOutput type export' },
          content: {
            zh: 'Core 不再导出测试辅助代码使用的 CompileOutput 类型。普通编译结果仍通过 Reconciler 的 CompileResult 读取，Scene 与 artifacts 不变。',
            en: 'Core no longer exports the CompileOutput type used by test helpers. Read ordinary compilation results through the Reconciler CompileResult; scene and artifacts are unchanged.',
          },
        },
        {
          label: { zh: 'BREAKING：整图编译移出 Core', en: 'BREAKING: whole-scene compilation moves out of Core' },
          content: {
            zh: 'Core 保留 IR、Definition、原子计算与 Scene。一次性编译从 @retikz/vanilla 调用 compileToScene；直接处理 IR 或需要批次更新时，从 @retikz/reconciler 创建 SceneReconciler。独立的 @retikz/runtime 不再是 Kernel 依赖。',
            en: 'Core owns IR, definitions, atomic operations, and Scene. For a one-shot compile, import compileToScene from @retikz/vanilla; for direct IR compilation or batch updates, use SceneReconciler from @retikz/reconciler. Kernel no longer depends on the standalone @retikz/runtime package.',
          },
        },
        {
          label: { zh: 'BREAKING 场景资源分类', en: 'BREAKING categorized Scene resources' },
          content: {
            zh: 'Scene.resources 从混合数组改为 { paints, clips }，渐变、Pattern 和图片从 paints 读取，裁剪从 clips 读取。缓存、回放、Runtime 快照与 setResources 使用同一结构；清空时提供两个空数组。没有资源的编译 Scene 仍可省略 resources。fill / stroke / Scope.clip 作者语法及资源 ID 保持不变，旧数组结构不再接受。',
            en: 'Scene.resources changes from a mixed array to { paints, clips }. Read gradients, patterns and images from paints, and clip paths from clips. Caches, replay, Runtime snapshots and setResources share this structure; use two empty arrays to clear resources. Compiled Scenes without resources may still omit the field. Authoring through fill / stroke / Scope.clip and resource IDs is unchanged. The old array structure is no longer accepted.',
          },
        },
        {
          label: {
            zh: 'BREAKING 正文与标签共享文本能力',
            en: 'BREAKING shared text capabilities for body text and labels',
          },
          content: {
            zh: 'Node 正文、Node 标签与 Path 标签统一支持硬换行、混排折行、textAlign、lineHeight 和 maxTextWidth。Node layout.align 改为 layout.textAlign，标签附着 align 保留。过长单词按字素拆分，公式保持完整；行槽至少容纳实际度量。标签透明度与宿主、行和片段透明度相乘，可能改变已有标签外观与包络。Path Definition 的标签 text 改为 TextBlockContent；动态原始标签先调用 resolveHostLabel，再交给 emitHostLabels。',
            en: 'Node body text, Node labels, and Path labels share hard breaks, mixed-content wrapping, textAlign, lineHeight, and maxTextWidth. Rename Node layout.align to layout.textAlign; attachment align remains. Oversized words split at grapheme boundaries while formulas stay intact, and line slots accommodate measured content. Label opacity multiplies host, line, and segment factors, which can change existing appearance and bounds. Path Definition label text is now TextBlockContent; resolve dynamic source labels with resolveHostLabel before passing them to emitHostLabels.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.2',
          date: '2026-12-09',
          summary: { zh: '子树上下文与默认文字度量', en: 'Subtree context and fallback text metrics' },
          items: [
            {
              label: { zh: '在选定子树共享编译期值', en: 'Share compile-time values within a subtree' },
              content: {
                zh: '用 createCompositeContextKey 创建键，在 Composite 回调中用 provideContext 为一个子项绑定值，后代通过 readContext 读取最近绑定。值不写入 IR 或 Scene。自行构造 CompositeCompileContext 的实现和测试替身需补齐这两个方法。',
                en: 'Create a key with createCompositeContextKey, bind a value to one child with provideContext, and read the nearest binding with readContext. Values stay outside IR and Scene. Implementations and test doubles that construct CompositeCompileContext must supply both methods.',
              },
            },
            {
              label: { zh: '无 Canvas 时的文本布局', en: 'Text layout without Canvas' },
              content: {
                zh: '默认估算器按字符宽度和字素簇估宽，并使用非对称基线。SSR 和离线输出中的节点尺寸、换行和锚点可能改变；显式测量器仍优先。',
                en: 'The fallback measurer uses character advances, grapheme clusters, and an asymmetric baseline. Node sizes, wrapping, and anchors can change in SSR and offline output; explicit measurers still take precedence.',
              },
            },
          ],
        },
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: {
            zh: '文本溢出、纯绘制/禁用命中与契约收口',
            en: 'Text overflow, paint-only/pointer-events, and contract cleanup',
          },
          items: [
            {
              label: { zh: '文本换行、截断与多行省略', en: 'Text wrapping, trimming, and multiline ellipsis' },
              content: {
                zh: '在共享文本布局契约中新增 `textWrap`（`wrap` / `nowrap`）与 `textOverflow`（`mode: clip | trim | ellipsis` 与 `maxLines`），支持 Node 正文及 Node / Path 标签独立配置；显式配置 `textOverflow` 的节点在 `intrinsic: minimum` 查询下允许正文最小宽度缩至 `0`。',
                en: 'Adds `textWrap` (`wrap` / `nowrap`) and `textOverflow` (`mode: clip | trim | ellipsis` with `maxLines`) to shared text layout contracts for Node bodies and Node/Path labels. Nodes with explicit `textOverflow` can shrink body minimum width to `0` under `intrinsic: minimum` queries.',
              },
            },
            {
              label: { zh: '元素纯绘制与禁用指针命中', en: 'Paint-only elements and disabled pointer events' },
              content: {
                zh: '新增 `ElementParticipationSchema` / `IRElementParticipation` 与 `ScenePrimitiveBase.paintOnly`，扩展 Node、Path、Scope 与 Composite 顶层输入，并在 provider 校验边界经 `providerElementPayload` 自动剥离外层参与策略；`calculateBoundsOfPrimitives` 新增 `purpose: "paint" | "measurement"` 以在测量时忽略纯绘制图元。',
                en: 'Exports `ElementParticipationSchema`, `IRElementParticipation`, and `ScenePrimitiveBase.paintOnly`, extending top-level Node, Path, Scope, and Composite inputs while stripping outer participation policies before strict provider schemas via `providerElementPayload`. `calculateBoundsOfPrimitives` adds `purpose: "paint" | "measurement"` to ignore paint-only primitives during measurement.',
              },
            },
            {
              label: {
                zh: 'BREAKING：公开命名与闭合 Schema 收口',
                en: 'BREAKING: public renames and strict schema tightening',
              },
              content: {
                zh: '`DEFAULT_RESOLVED_THEME` 改名为 `DEFAULT_CANONICAL_THEME`，`PolarPosition` 改名为 `IRPolarPosition`，Node 的 `layout` / `emit` 形状切片改名为 `frame`；收紧闭合 Schema 契约，并修复连续路径步骤拼接的端点重合容差判断。',
                en: 'Renames `DEFAULT_RESOLVED_THEME` to `DEFAULT_CANONICAL_THEME`, `PolarPosition` to `IRPolarPosition`, and Node `layout`/`emit` shape slices to `frame`. Tightens closed schemas and fixes endpoint-coincidence tolerance when stitching consecutive path steps.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: { zh: '组件输出与局部布局', en: 'Composite output and scoped layout' },
          items: [
            {
              label: { zh: '组件输出与局部布局', en: 'Composite output and scoped layout' },
              content: {
                zh: 'Composite 可用 withScope 在指定 defaults 和 theme 下测量子项。首次编译返回完整 children；后续 canPatch 为 true 时，可以按 key 返回 patches，仅替换改变的输出。箭头和图案的描边宽度从 lineWidth 改为 strokeWidth；圆点图案的半径改用 radius。矩形节点标签的边定位从 { boundary, fraction } 改为 { side, fraction }。',
                en: 'Measure children under local defaults and theme with withScope. Return all children on the first compile; when canPatch is true, return keyed patches to replace only the affected output. For arrow and pattern strokes, rename lineWidth to strokeWidth; set dot-pattern radius with radius. For labels on box edges, replace { boundary, fraction } with { side, fraction }.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: 'BREAKING：整图编译移出 Core', en: 'BREAKING: whole-scene compilation moves out of Core' },
          items: [
            {
              label: { zh: 'BREAKING 标签统一多行文本块', en: 'BREAKING unified multiline labels' },
              content: {
                zh: '节点与路径标签统一使用 TextBlock，支持换行字符串、非空行数组及逐行样式；附着、旋转和引线按整个文本块计算。移除 LabelTextContentSchema；旧 text: { segments: [...] } 改为 text: [{ segments: [...] }]。React、Vanilla 和 Plot 使用同一文本契约。',
                en: 'Node and path labels share TextBlock, supporting strings with line breaks, non-empty line arrays, and per-line styles. Attachment, rotation, and leaders use the whole block. LabelTextContentSchema is removed; change text: { segments: [...] } to text: [{ segments: [...] }]. React, Vanilla, and Plot use the same text contract.',
              },
            },
            {
              label: { zh: 'BREAKING：移除角度 Schema 别名', en: 'BREAKING: remove the angle schema alias' },
              content: {
                zh: '移除 `AngleDegreesSchema` 导出；自定义 Schema 直接使用 Zod `number()`，并在字段描述中注明角度单位。现有角度字段的数值校验、约束和默认值保持不变。',
                en: 'The `AngleDegreesSchema` export is removed. Use Zod `number()` in custom schemas and describe the angle unit on each field. Existing angle validation, constraints, and defaults remain unchanged.',
              },
            },
            {
              label: { zh: '视觉样式完整消费', en: 'Complete visual style support' },
              content: {
                zh: '补齐通用描边端帽与连接样式、后代默认阴影和混合模式；引线支持 paint 与独立透明度，箭头支持 paint 与虚线。分段行支持行级样式，公式继承行字号并可单独覆盖。',
                en: 'Completes shared stroke caps and joins, descendant shadow/blend defaults, leader paints and independent opacity, and arrow paints and dashes. Segmented lines support line styles; math inherits the line size with optional overrides.',
              },
            },
            {
              label: { zh: '共享虚线描边', en: 'Shared dashed strokes' },
              content: {
                zh: '`Scope.defaults.style` 支持 `dashPattern` 与 `dashOffset`，Node 与 Path 按既有通道优先级继承。',
                en: '`Scope.defaults.style` supports `dashPattern` and `dashOffset`, inherited by Node and Path through existing channel precedence.',
              },
            },
            {
              label: { zh: '按需布局测量', en: 'On-demand layout measurement' },
              content: {
                zh: '复合组件新增按轴 measureChild 贡献查询；同次编译复用等价尺寸贡献与纯文字度量，完整布局和一次 replay 仍保持独立。',
                en: 'Composite components gain axis-specific measureChild queries. Equivalent size contributions and text metrics are reused within a compilation, while full layout and one-use replay remain separate.',
              },
            },
            {
              label: { zh: 'BREAKING 渐进式视觉属性', en: 'BREAKING progressive visual properties' },
              content: {
                zh: '图形透明度支持 opacity: number 或 { overall, fill, stroke }，数值只设置 overall。各成员独立继承，overall 与 fill/stroke 相乘；删除图形样式的平级 fillOpacity、strokeOpacity。纯文字、渐变色标等独立标量保持原契约。',
                en: 'Graphic opacity accepts a number or { overall, fill, stroke }; a number sets only overall. Factors inherit independently, and overall multiplies fill/stroke. Flat graphic fillOpacity and strokeOpacity fields are removed. Text-only and gradient-stop scalar contracts remain unchanged.',
              },
            },
            {
              label: { zh: 'BREAKING：整图编译移出 Core', en: 'BREAKING: whole-scene compilation moves out of Core' },
              content: {
                zh: 'Core 保留 IR、Definition、原子计算与 Scene。一次性编译从 @retikz/vanilla 调用 compileToScene；直接处理 IR 或需要批次更新时，从 @retikz/reconciler 创建 SceneReconciler。独立的 @retikz/runtime 不再是 Kernel 依赖。',
                en: 'Core owns IR, definitions, atomic operations, and Scene. For a one-shot compile, import compileToScene from @retikz/vanilla; for direct IR compilation or batch updates, use SceneReconciler from @retikz/reconciler. Kernel no longer depends on the standalone @retikz/runtime package.',
              },
            },
            {
              label: { zh: 'BREAKING 场景资源分类', en: 'BREAKING categorized Scene resources' },
              content: {
                zh: 'Scene.resources 从混合数组改为 { paints, clips }，渐变、Pattern 和图片从 paints 读取，裁剪从 clips 读取。缓存、回放、Runtime 快照与 setResources 使用同一结构；清空时提供两个空数组。没有资源的编译 Scene 仍可省略 resources。fill / stroke / Scope.clip 作者语法及资源 ID 保持不变，旧数组结构不再接受。',
                en: 'Scene.resources changes from a mixed array to { paints, clips }. Read gradients, patterns and images from paints, and clip paths from clips. Caches, replay, Runtime snapshots and setResources share this structure; use two empty arrays to clear resources. Compiled Scenes without resources may still omit the field. Authoring through fill / stroke / Scope.clip and resource IDs is unchanged. The old array structure is no longer accepted.',
              },
            },
            {
              label: { zh: '路径双模式定位', en: 'dual path positioning modes' },
              content: {
                zh: 'Path、Step 标签及 marks 支持 positionMode: step / length，并可独立选择 positionGeometry: original / rounded。标签默认按步骤定位，标记默认按长度定位；省略几何时分别采用原始与圆角路径。增量位置更新复用几何度量与未变化的局部内容。',
                en: 'Path and Step labels and marks support positionMode: step / length and an independent positionGeometry: original / rounded. Labels default to step positioning and marks to length positioning, using original and rounded geometry respectively when geometry is omitted. Incremental position updates reuse geometry metrics and unchanged local content.',
              },
            },
            {
              label: {
                zh: 'BREAKING 正文与标签共享文本能力',
                en: 'BREAKING shared text capabilities for body text and labels',
              },
              content: {
                zh: 'Node 正文、Node 标签与 Path 标签统一支持硬换行、混排折行、textAlign、lineHeight 和 maxTextWidth。Node layout.align 改为 layout.textAlign，标签附着 align 保留。过长单词按字素拆分，公式保持完整；行槽至少容纳实际度量。标签透明度与宿主、行和片段透明度相乘，可能改变已有标签外观与包络。Path Definition 的标签 text 改为 TextBlockContent；动态原始标签先调用 resolveHostLabel，再交给 emitHostLabels。',
                en: 'Node body text, Node labels, and Path labels share hard breaks, mixed-content wrapping, textAlign, lineHeight, and maxTextWidth. Rename Node layout.align to layout.textAlign; attachment align remains. Oversized words split at grapheme boundaries while formulas stay intact, and line slots accommodate measured content. Label opacity multiplies host, line, and segment factors, which can change existing appearance and bounds. Path Definition label text is now TextBlockContent; resolve dynamic source labels with resolveHostLabel before passing them to emitHostLabels.',
              },
            },
            {
              label: { zh: 'BREAKING：Shape 包围几何统一入口', en: 'BREAKING: unified Shape circumscribed geometry' },
              content: {
                zh: '自定义 Shape 将 computeCircumscribedHalfAxes 和 computeCircumscribedOffset 合并为 computeCircumscribedGeometry，统一返回 { halfWidth, halfHeight, offset? }；省略 offset 表示居中。删除旧回调，尺寸和偏移随同一布局候选消费，已有形状的绘制与定位行为保持不变。',
                en: 'Custom Shapes replace computeCircumscribedHalfAxes and computeCircumscribedOffset with computeCircumscribedGeometry, returning { halfWidth, halfHeight, offset? } together. Omitting offset means a centered box. The old callbacks are removed; sizing and offset belong to the same layout candidate, preserving existing drawing and positioning behavior.',
              },
            },
            {
              label: {
                zh: 'BREAKING：端点箭头与沿线标记分离',
                en: 'BREAKING: separate endpoint arrows and path marks',
              },
              content: {
                zh: '端点箭头统一使用 arrow.start / arrow.end，并负责接触与截断；marks 默认按截断前整条路径的弧长放置图元，包括首尾位置，且不截断主线。marks 每项直接组合 pos、shape、尺寸和样式，自定义参数放入 params；删除 kind 与内层 mark。内置 times、plus、check、star 四种普通标记，补充[标记用法](/kernel/components/path/mark)与[自定义标记](/kernel/components/path/custom-mark)文档。普通标记通过 defineMark 注册，与箭头共享 MarkEmitContext、尺寸和图元生成能力；已注册箭头自动可作为标记使用，名称冲突报错。React、Vanilla 保留 ->、<-、<-> 方向简写，由 Vanilla 归一化为端点对象；JSON IR 只使用对象。arrowDetail、arrowPlacement 内容并入端点对象，原先承担端点箭头的 marks 需迁入 arrow。',
                en: 'Endpoint arrows use arrow.start / arrow.end and own contact and shortening. By default, marks place primitives by arc length along the complete, unshortened path, including its endpoints, without shortening the stroke. Each marks entry combines pos, shape, dimensions, and style directly, with custom parameters in params; kind and the nested mark object are removed. Adds built-in times, plus, check, and star marks with [usage](/kernel/components/path/mark) and [custom mark](/kernel/components/path/custom-mark) guides. Register marks through defineMark; marks and arrows share MarkEmitContext, sizing, and primitive generation. Registered arrows are automatically usable as marks, and name collisions are rejected. React and Vanilla retain ->, <-, and <-> shorthands, normalized by Vanilla into endpoint objects; JSON IR uses objects only. Move arrowDetail and arrowPlacement settings into endpoint objects, and former endpoint-arrow marks into arrow.',
              },
            },
            {
              label: { zh: '动画属性与关键帧值契约', en: 'Animation property and keyframe contracts' },
              content: {
                zh: '动画属性与缓动采用闭合枚举 AnimationProperty / AnimationEasing，移除自定义属性和具名缓动注册。轨道按属性约束关键帧类型与范围，新增 fillOpacity、strokeOpacity、dashOffset；SVG 采样与 Canvas 复用段缓动求值，pathDraw 优先于虚线偏移动画。',
                en: 'AnimationProperty and AnimationEasing are closed enums, replacing custom property and named-easing registries. Tracks constrain keyframe types and ranges by property and add fillOpacity, strokeOpacity, and dashOffset. SVG sampling and Canvas share segment easing; pathDraw takes precedence over animated dash offsets.',
              },
            },
            {
              label: { zh: 'BREAKING：裁剪参数收口到 params', en: 'BREAKING: clip parameters move into params' },
              content: {
                zh: '矩形、官方扩展和自定义裁剪均使用 { kind, params }，几何字段放在必填的 params 中。定义的 schema 解析完整声明；lower 读取解析后的 params 并返回 SceneClipPath，不再提供独立 resolve 回调。移除平铺参数写法，Scene 路径与渲染行为不变。',
                en: 'Built-in, extension, and custom clips use { kind, params }, with geometry fields in the required params object. The definition schema parses the entire spec; lower reads the parsed params and returns a SceneClipPath. The separate resolve callback is removed. Flat parameter fields are removed; Scene paths and rendering behavior are unchanged.',
              },
            },
            {
              label: {
                zh: 'BREAKING：主色传播与箭头绘制上下文',
                en: 'BREAKING: master colors and arrow drawing contexts',
              },
              content: {
                zh: 'Path 的有效 color 覆盖 mark 的 color，具体 stroke / fill 仍优先。Arrow Definition 直接消费已解析的绘制上下文，包括虚线、端帽和连接样式；Core 不再覆盖输出图元的局部样式。实心定义默认无描边，需要同色线条的自定义定义改用上下文 fill。透明度语义保持不变。',
                en: 'The effective Path color overrides mark color, while explicit stroke / fill still takes precedence. Arrow Definitions consume resolved drawing contexts, including dash, cap, and join styles; Core no longer overwrites emitted local styles. Filled definitions have no stroke by default; custom definitions needing lines in the master color should use context fill. Opacity semantics are unchanged.',
              },
            },
            {
              label: {
                zh: 'BREAKING：箭头与图案复用基础图元',
                en: 'BREAKING: arrows and patterns use basic primitives',
              },
              content: {
                zh: '删除 MarkerPrimitive、MarkerPathPrim、MarkerEllipsePrim、MarkerRectPrim、MarkerGroupPrim 与 MarkerFill。Arrow / Pattern 定义改为返回 ScenePrimitive，颜色复用 PaintValue；空心内容显式使用 fill: none。文本须已度量，内容可以使用场景裁剪、绘制资源、动画与有限嵌套图元；播放状态按宿主隔离，局部 id 不创建独立更新或命中目标。',
                en: 'MarkerPrimitive, MarkerPathPrim, MarkerEllipsePrim, MarkerRectPrim, MarkerGroupPrim, and MarkerFill are removed. Arrow and Pattern definitions return ScenePrimitive and use PaintValue; hollow content explicitly uses fill: none. Text must be measured. Content can use Scene clips, paint resources, animation, and finite nested primitives. Playback state is isolated per host, and local ids create no independent update or hit targets.',
              },
            },
            {
              label: {
                zh: 'BREAKING：统一主题名称与定义注册',
                en: 'BREAKING: consistent theme names and definition registries',
              },
              content: {
                zh: '主题选择字段由 `theme.style` 改为 `theme.name`；类型使用 `ThemeName` / `ThemeDefinition`，注册集合统一使用 `themeDefinitions` 及各领域前缀。Chart 的领域定义使用 `chartThemeDefinitions`，宿主 Core 定义使用 `themeDefinitions`。实际 `style` 配置对象及主题继承、颜色和覆盖优先级保持不变；旧名称移除。',
                en: 'The theme selector changes from `theme.style` to `theme.name`. Types use `ThemeName` / `ThemeDefinition`, and registries use `themeDefinitions` with domain prefixes. Chart domain definitions use `chartThemeDefinitions`, while host Core definitions use `themeDefinitions`. Actual `style` configuration objects, theme inheritance, colors, and override priority remain unchanged. Old names are removed.',
              },
            },
            {
              label: { zh: 'BREAKING：移除 Scope 外框', en: 'BREAKING: remove Scope frames' },
              content: {
                zh: '删除 Scope.frame 及相关类型、Schema 和编译绘制。Scope 保留包络、定位和引用；已有外框配置需改用 Standard Surface / Frame，React、Vanilla 和直接 IR 使用同一契约。',
                en: 'Removes Scope.frame, its types and schemas, and frame rendering. Scope retains its envelope, placement, and references. Replace frame configuration with Standard Surface / Frame; React, Vanilla, and direct IR share the same contract.',
              },
            },
            {
              label: { zh: 'BREAKING：默认配置归属宿主', en: 'BREAKING: host-owned defaults' },
              content: {
                zh: '将 defaults.label 分别迁移到 defaults.node.label 与 defaults.path.label，将 defaults.arrow 迁移到 defaults.path.arrow。标签默认支持除 text 外的完整配置，只装饰已有内容；字体逐字段继承。reset 仅接受 node / path，并同时清除对应标签与箭头默认；true 清除所有默认通道。',
                en: 'Move defaults.label to defaults.node.label and defaults.path.label, and defaults.arrow to defaults.path.arrow. Label defaults support every configuration field except text and only decorate existing content; fonts inherit field by field. Reset accepts only node / path and clears their decoration defaults too; true resets all default channels.',
              },
            },
            {
              label: {
                zh: 'BREAKING 统一 Composite 编译',
                en: 'BREAKING unified Composite compilation',
              },
              content: {
                zh: '复合定义统一使用 compile(node, context)，简单组合直接返回 children，布局试算按需调用。将 expand 改为 compile，并将 ExpandCompositeDefinition / LayoutCompositeDefinition、CompositeExpandContext / LayoutCompositeCompileContext、CompositeExpandResult / LayoutCompositeCompileResult 分别改为 CompositeDefinition、CompositeCompileContext、CompositeCompileResult；异构定义统一为 AnyCompositeDefinition。保留输入绑定与领域产物；删除 spatialHandles。删除 lowerIRToKernel 及其选项，生成子项的 occurrence 改为 output。React 的 convertIRToReactNode 只接受递归不含 Composite 的 IRKernelScene，并移除第二个 options 参数；包含 Composite 的输入交给完整编译宿主。',
                en: 'Composite definitions now use compile(node, context). Simple compositions return children directly; layout probing is optional. Replace expand with compile; replace ExpandCompositeDefinition / LayoutCompositeDefinition, CompositeExpandContext / LayoutCompositeCompileContext, and CompositeExpandResult / LayoutCompositeCompileResult with CompositeDefinition, CompositeCompileContext, and CompositeCompileResult. Heterogeneous definitions use AnyCompositeDefinition. Input bindings and domain artifacts remain supported; spatialHandles is removed. lowerIRToKernel and its options are removed, and generated child occurrences use output. React convertIRToReactNode now accepts only recursively Composite-free IRKernelScene and has no second options argument; use a full compilation host for inputs containing composites.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: '可组合绘图契约；路径几何复用；复合组件实例运行输入；Node 默认位置；图元身份与别名',
            en: 'Composable drawing contracts; Shared path geometry; composite instance runtime inputs; Default Node position; Graphic identities and aliases',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：Runtime 接口与枚举类型命名',
                en: 'BREAKING: Runtime APIs and enum type names',
              },
              content: {
                zh: 'Core 的 Owner / Program 接口随 Runtime 统一为 Source / Computation；例如 `createCoreProgram` 改为 `createCoreComputation`，相关配置与结果类型同步改名。const object enum 的派生类型移除 `Value` 后缀，如 `LayoutAxisProposalKindValue` 改为 `LayoutAxisProposalKind`；更新旧导入，不保留别名。',
                en: 'Core Owner / Program APIs follow Runtime terminology as Source / Computation; for example, `createCoreProgram` becomes `createCoreComputation`, with corresponding option and result type renames. Derived const-object enum types drop the `Value` suffix, such as `LayoutAxisProposalKindValue` to `LayoutAxisProposalKind`. Update old imports; no aliases remain.',
              },
            },
            {
              label: {
                zh: '可组合绘图契约',
                en: 'Composable drawing contracts',
              },
              content: {
                zh: 'Core 根入口公开主色、整体透明度、填充、描边、端点转角、文字呈现与布局、路径变换片段及推导类型。上层可以正向组合所需字段，既有 Node、Path、默认继承与 JSON 输入形态保持不变。',
                en: 'The Core root exports master-color, element-opacity, fill, stroke, cap/join, text-visual, text-layout, and path-transform fragments with inferred types. Consumers can compose the fields they need while existing Node, Path, default inheritance, and JSON input shapes remain unchanged.',
              },
            },
            {
              label: {
                zh: '路径几何复用',
                en: 'Shared path geometry',
              },
              content: {
                zh: '公开 samplePathRoute 与 resolveGeometryLabelPlacement，供上层复用路径采样和标签默认。bend 单独提供 outAngle 或 inAngle 即启用切线模式，缺项使用统一权威默认；控制点溢出保留 Core 错误。',
                en: 'Exports samplePathRoute and resolveGeometryLabelPlacement for shared path sampling and label defaults. Either outAngle or inAngle selects tangent bend mode, with omitted fields using authoritative defaults. Control-point overflow retains a Core error.',
              },
            },
            {
              label: {
                zh: '复合组件实例运行输入',
                en: 'composite instance runtime inputs',
              },
              content: {
                zh: '按真实 Source 位置绑定 runtimeInput，作者 child 和生成 child 显式转交 opaque 绑定；probe/replay/direct lowering 和 retained 事务复用同一运行输入，保持 Core 同步且领域中立。',
                en: 'Bind runtimeInput to actual Source positions and transport opaque bindings explicitly for authored and generated children. Probes, replay, direct lowering and retained transactions reuse the same runtime input while Core remains synchronous and domain-neutral.',
              },
            },
            {
              label: {
                zh: 'Node 默认位置',
                en: 'Default Node position',
              },
              content: {
                zh: 'Node 的 position 可省略，Core 统一解析为当前局部坐标系的 [0, 0]；React、Vanilla 与 Source IR 使用同一语义，布局子项无需显式填写零坐标。显式定位保持不变，Coordinate 的 position 仍必填。',
                en: 'Node position is optional and Core resolves it to [0, 0] in the current local coordinate system. React, Vanilla, and Source IR share this behavior, so layout children no longer need explicit zero coordinates. Explicit positioning is unchanged; Coordinate position remains required.',
              },
            },
            {
              label: {
                zh: '图元身份与别名',
                en: 'Graphic identities and aliases',
              },
              content: {
                zh: '空间声明、查询和结果统一使用 id，移除旧 key 字段。Node 与空间句柄新增 aliasIds；多个 id 查询同一份几何或冻结空间记录，不重复创建图元，命名空间、变换、布局重放和原子更新保持一致。',
                en: 'Spatial declarations, selectors, and results now use id, removing the old key field. Node and spatial handles add aliasIds: multiple ids query the same geometry or frozen record without duplicate primitives, preserving namespaces, transforms, layout replay, and atomic updates.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: '新增 Scope.frame 外框与 Scene pointerEvents: "none"；spec 已是完整 ClipShape 时，defineClip 可只传 kind、schema、lower。BREAKING：grow、growUp、pulse、spin、flash、blink、wiggle 及专属选项改从 @retikz/extension 导入；基础预设、轨道 JSON 与播放机制不变。',
            en: 'Adds Scope.frame and Scene pointerEvents: "none". When a spec is already a complete ClipShape, defineClip accepts only kind, schema, and lower. BREAKING: import grow, growUp, pulse, spin, flash, blink, wiggle and their options from @retikz/extension. Basic presets, saved track JSON, and playback are unchanged.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '统一 Source 分组与 Theme 默认片段，补齐文字、路径几何和编译观测。',
            en: 'Unifies Source groups and Theme default fragments and extends text, path geometry, and compile observations.',
          },
          items: [
            {
              label: { zh: 'BREAKING：Source IR 语义分组', en: 'BREAKING: semantic groups in Source IR' },
              content: {
                zh: 'Node 的视觉字段移入 style，尺寸与文本排布移入 layout；Path 视觉字段移入 style；Scope 使用 style 与 defaults.node/path/label/arrow/reset。React Layout 使用 rootScope 提供隐式根 Scope，style 继续表示宿主 CSS。旧扁平入口删除；字段继承、Scene 输出与精确增量更新语义保持。',
                en: 'Node visual fields move into style, with size and text layout in layout; Path visual fields move into style. Scope uses style and defaults.node/path/label/arrow/reset. React Layout uses rootScope for its implicit root Scope while style remains host CSS. Old flat inputs are removed; per-field inheritance, Scene output and precise incremental updates retain their semantics.',
              },
            },
            {
              label: {
                zh: 'BREAKING：精确 schema 结果直接消费',
                en: 'BREAKING: exact schema results are consumed directly',
              },
              content: {
                zh: 'Theme Source、Path Generator、Clip 与 Shape 只使用各自 owner 或 Definition schema 的解析结果，不再额外执行 plain-container、通用 JSON 或显式 `undefined` 规则。Definition schema transform 可以产出 runtime-only callback 参数；Scene provider output 的独立快照契约保持不变。',
                en: 'Theme Sources, Path Generators, Clips, and Shapes now consume only their owner or Definition schema results without extra plain-container, generic JSON, or explicit-`undefined` rules. Definition schema transforms may produce runtime-only callback parameters, while the independent Scene provider-output snapshot contract is unchanged.',
              },
            },
            {
              label: { zh: '最终元素几何观测', en: 'Final element geometry observations' },
              content: {
                zh: '按需发布 Node、Scope、Coordinate 与每次 Clip 应用的最终产物及逻辑祖先链；Shape / Boundary 可声明精确 outline，Shape 可声明命名 keyPoints。Node 正文盒与基线复用同次排版，观测不改变主图或 artifacts。自定义 observer 的 owner 穷举需补齐新增分支。',
                en: 'Publishes final Node, Scope, Coordinate, and per-application Clip outputs with logical ancestry on demand. Shape and Boundary providers can expose exact outlines, and Shapes can expose named key points. Node content boxes and baselines reuse the settled layout without changing the primary figure or artifacts. Custom observers must handle the new owner variants in exhaustive branches.',
              },
            },
            {
              label: { zh: 'BREAKING：居中标签默认断线', en: 'BREAKING: automatic gaps for centered labels' },
              content: {
                zh: '`GeometryLabel.interrupt` 让无填充内置 Stroke 的 canonical center 标签（含省略 `side` 的 `sloped: true`）切出真实 Scene 描边片段；SVG、Canvas 与 hit-test 共享同一几何。这是有意的视觉变更：需要旧的连续描边时写 `interrupt: false`。`true` 可强制非居中标签断线；有效 fill 上的 `true`，以及 Ribbon / custom / 其它非内置 Stroke host 的任意显式值都会 fail-loud。',
                en: '`GeometryLabel.interrupt` makes canonical-center labels on unfilled built-in Stroke paths — including `sloped: true` with an omitted `side` — split into real Scene stroke fragments shared by SVG, Canvas, and hit testing. This is an intentional visual change: write `interrupt: false` to retain the old continuous stroke. `true` can force a non-centered label gap; `true` on an effectively filled Stroke and any explicit value on Ribbon, custom, or another non-built-in Stroke host fail loudly.',
              },
            },
            {
              label: { zh: '端点箭头重叠比例', en: 'Endpoint-arrow overlap ratio' },
              content: {
                zh: '`PathMarkPlacement.endpointOverlap` 用 `[0,1]` 比例让选中的起末箭头从现有默认位置推进到最终视觉后缘与逻辑端点对齐；中间值在两种最终位置间线性插值。计算随 `length × scale` 与空心轮廓变化；NodeTarget、逻辑 Path、标签 / 中段 mark 采样、marker seam 与 renderer contract 不变，未消费位置和非内置 Stroke host fail-loud。',
                en: '`PathMarkPlacement.endpointOverlap` uses a `[0,1]` ratio to move the selected start or end arrow from its existing default to final-visual-back alignment at the logical endpoint, interpolating between those final placements. The calculation follows `length × scale` and hollow outlines. NodeTargets, the logical Path, label and inline-mark sampling, marker seams, and renderer contracts stay unchanged; unconsumed placements and non-built-in Stroke hosts fail loudly.',
              },
            },
            {
              label: { zh: 'BREAKING：ArrowDefinition 后缘契约', en: 'BREAKING: ArrowDefinition back contract' },
              content: {
                zh: '`ArrowDefinition.backX` 成为必填的 marker 基础几何后缘，并与 `lineContactX`、`tipX` 分别表达后缘、主描边接合点和尖端。三者必须有限且满足 `backX <= lineContactX <= tipX`；既有自定义 definition 需要显式补齐，不提供 fallback。',
                en: '`ArrowDefinition.backX` is now required as the marker base-geometry back, separate from the main-stroke contact in `lineContactX` and the tip in `tipX`. All three must be finite and satisfy `backX <= lineContactX <= tipX`; existing custom definitions must add it explicitly, with no fallback.',
              },
            },
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
            {
              label: { zh: '固定宽度与标签间距', en: 'Fixed width and label gaps' },
              content: {
                zh: 'Node.layout.width 支持未缩放的固定外框宽度；GeometryLabel.gap 为断口两侧各保留间距，默认 4，支持显式 0。',
                en: 'Node.layout.width specifies a fixed unscaled outer width. GeometryLabel.gap reserves space on each side of a stroke interruption, defaults to 4, and accepts explicit 0.',
              },
            },
            {
              label: { zh: 'BREAKING：Theme 与作者默认分离', en: 'BREAKING: Theme and author defaults are separate' },
              content: {
                zh: 'Theme Definition 生成 Source 同构的稀疏默认片段；作者 defaults 与实例覆盖保持独立，切换 Theme 不清空祖先作者默认。Node font 采用整体替换语义。',
                en: 'Theme Definitions generate sparse defaults shaped like Source. Author defaults and instance overrides remain independent, and Theme changes preserve ancestor author defaults. Node fonts replace as a whole.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '新增上下文颜色权重，在完整 Theme / Scope / 图元级联后由 Core 统一确定为不透明颜色字符串。',
            en: 'Adds contextual color weights that Core resolves into opaque color strings after the complete Theme, Scope, and primitive cascade.',
          },
          items: [
            {
              label: { zh: 'Contextual Color schema 与确定化', en: 'Contextual Color schema and resolution' },
              content: {
                zh: '具有唯一主色的 fill、stroke、文字、label、arrow 与 marker 派生槽接受精确 CSS 字符串或 `[0, 1]` 权重；`color` 主色、palette、scale range、gradient、pattern 与 shadow 内部颜色保持 string-only。Light / Dark 分别以白 / 黑为底色预合成，opacity 继续独立。',
                en: 'Derived fill, stroke, text, label, arrow, and marker slots with one unambiguous master accept either exact CSS strings or `[0, 1]` weights. Master `color`, palettes, scale ranges, and colors inside gradients, patterns, and shadows remain string-only. Light and Dark precompose against white and black respectively, while opacity remains independent.',
              },
            },
            {
              label: { zh: '适配器与 Scene 边界一致', en: 'Adapter parity and a number-free Scene boundary' },
              content: {
                zh: '直接 JSON、React 与 Vanilla 传递同一 Source 契约；动态或缺失主色按字段路径 fail-loud。Canonical、Scene、SVG / Canvas renderer 只接收已经确定的字符串颜色。',
                en: 'Direct JSON, React, and Vanilla share the same Source contract. Dynamic or missing masters fail loudly with the authored field path, while Canonical values, Scene output, and SVG / Canvas renderers receive resolved string colors only.',
              },
            },
          ],
        },
        {
          version: 'alpha.2',
          date: '2026-08-04',
          summary: {
            zh: '交付 Core Runtime Computation、单 root Node fill 局部增量闭环、通用 provider dependency graph、最小内置集合、布局感知 Composite proposal / probe 合同、可继承 Theme 环境与领域中立编译观测。',
            en: 'Ships the Core Runtime Computation, the one-root Node fill incremental path, a generic provider dependency graph, a minimal built-in set, layout-aware composite proposal / probe contracts, inherited Theme, and domain-neutral compile observation.',
          },
          items: [
            {
              label: { zh: '通用 provider dependency graph', en: 'Generic provider dependency graph' },
              content: {
                zh: '`CoreProviderContribution` 以 typed roots、providers、ordered dependencies 与 owner-local datasets 统一装配 Shape、Boundary、Clip、Arrow、Pattern、Path Generator、Path Kind 和 Composite。`resolveCoreProviderDependencies()` 只物化可达闭包，并在 dispatch 前报告缺失依赖、循环、maker / dependency 冲突与 dataset 冲突；React、Vanilla、SSR 与 Tier 2 共用同一 resolver。',
                en: '`CoreProviderContribution` uses typed roots, providers, ordered dependencies, and owner-local datasets to assemble Shape, Boundary, Clip, Arrow, Pattern, Path Generator, Path Kind, and Composite capabilities. `resolveCoreProviderDependencies()` materializes only the reachable closure and reports missing dependencies, cycles, maker or dependency conflicts, and dataset conflicts before dispatch; React, Vanilla, SSR, and Tier 2 packages share the same resolver.',
              },
            },
            {
              label: {
                zh: 'BREAKING：单一 Clip Definition 与统一裁剪路径',
                en: 'BREAKING: single Clip Definition and canonical clip paths',
              },
              content: {
                zh: '裁剪现在由一个完整 `ClipDefinition` 同时拥有 spec schema、JSON-safe shape schema、resolve 与 `SceneClipPath` lowering；Core、React、Vanilla 与 provider graph 只开放 `clips`。Scene clip resource 使用 canonical `path`，旧 Scene / ScenePatch 不提供双读。Core 默认只保留支持零尺寸空裁剪的 `rect`，circle、ellipse、polygon、path、compound 的完整所有权由 `@retikz/extension` 承担。',
                en: 'One complete `ClipDefinition` now owns the spec schema, JSON-safe shape schema, resolve, and `SceneClipPath` lowering; Core, React, Vanilla, and the provider graph expose only `clips`. Scene clip resources use canonical `path`, with no dual read for legacy Scenes or ScenePatches. Core keeps only `rect`, including zero-sized empty clipping, while `@retikz/extension` fully owns circle, ellipse, polygon, path, and compound.',
              },
            },
            {
              label: { zh: 'BREAKING：最小内置 provider 集合', en: 'BREAKING: minimal built-in provider set' },
              content: {
                zh: 'Core 默认保留 rectangle / ellipse / polygon Shape、六种基础 Arrow、完整 rect Clip Definition、lines / dots / grid Pattern、三种 Boundary，以及 stroke Path Kind；Path Generator 默认为空。cross / sector / star / contour、diamond / openDiamond、circle / ellipse / polygon / path / compound 裁剪与 Ribbon 分别由 `@retikz/extension`、`/arrow`、`/clip`、`/ribbon` 显式提供。直接 compile 使用对应 options 注入，adapter 使用完整 provider contribution；不保留已迁出能力的 Core re-export 或自动 fallback。',
                en: 'Core defaults retain rectangle, ellipse, and polygon Shapes; six baseline Arrows; the complete rect Clip Definition; lines, dots, and grid Patterns; three Boundaries; and the stroke Path Kind, while Path Generator defaults are empty. Cross, sector, star, contour, diamond, openDiamond, circle / ellipse / polygon / path / compound clipping, and Ribbon now come explicitly from `@retikz/extension`, `/arrow`, `/clip`, and `/ribbon`. Direct compilation injects them through the matching options, while adapters use complete provider contributions; migrated capabilities keep no Core re-export or automatic fallback.',
              },
            },
            {
              label: { zh: 'BREAKING：领域中立编译观测', en: 'BREAKING: Domain-neutral compile observation' },
              content: {
                zh: 'Core 新增 `observeCompileToScene()`、带 schema 的 owner output、最终 occurrence provenance 与隔离片段编译，只提供不含 Inspector 词汇的观测底座。BREAKING：删除 Core inspection contract、`CompileOptions.inspection`、`CompileResult.inspection`、Definition 上的 Inspector 字段和内置 Path Inspector；调用方改用可选 `@retikz/inspect`。',
                en: 'Core adds `observeCompileToScene()`, schema-bound owner outputs, final-occurrence provenance, and isolated fragment compilation as a domain-neutral observation foundation. BREAKING: removes the Core inspection contract, `CompileOptions.inspection`, `CompileResult.inspection`, Inspector fields on Definitions, and the built-in Path Inspector; consumers migrate to optional `@retikz/inspect`.',
              },
            },
            {
              label: { zh: 'Theme Composite 上下文', en: 'Theme composite context' },
              content: {
                zh: '`Theme` / `ThemeMode`、严格 `ThemeSchema` 与 `CanonicalTheme` 成为 Core 公共契约；Theme 变化进入 retained compile input，无法证明更窄依赖时保守 full fallback，并保持与 fresh compile 等价。',
                en: '`Theme`, `ThemeMode`, strict `ThemeSchema`, and `CanonicalTheme` become public Core contracts. Theme changes enter retained compile input and conservatively full-fallback when a narrower dependency cannot be proven, preserving fresh-compile equivalence.',
              },
            },
            {
              label: {
                zh: 'BREAKING：轻量 Theme selector 与 shared colors',
                en: 'BREAKING: Lightweight Theme selectors and shared colors',
              },
              content: {
                zh: '`Theme` 现在只持久化稀疏 `style / mode`；`CanonicalTheme` 在解析期提供 detached/frozen 的 `colors.semantic` 与非空 `colors.categorical`。省略 `style` 时使用默认基线；`defineTheme` 与 `themeDefinitions` 注册 Core runtime resolver，应用 style 必须由实际消费的 Plot、Chart 等 owner 提供同名 resolver，缺失项会 fail-loud。函数与完整 token map 不进入 IR、snapshot 或 JSON。',
                en: '`Theme` now persists only sparse `style / mode`; `CanonicalTheme` provides a detached, frozen `colors.semantic` view and non-empty `colors.categorical` palette during resolution. Omitting `style` selects the default baseline; `defineTheme` and `themeDefinitions` register Core runtime resolvers, and each application style must provide a same-named resolver for every consuming owner such as Plot or Chart. Missing entries fail loudly. Functions and complete token maps never enter IR, snapshots, or JSON.',
              },
            },
            {
              label: { zh: '内建 shared colors 调整', en: 'Built-in shared color refinement' },
              content: {
                zh: 'Core 默认 baseline 以 D3 Tableau10 为参考；本站注入的 Academic、Clean 与 Vibrant reference definitions 分别参考 Vega Category10 / Seaborn deep、D3 Set2 与 D3 Observable10。四种预览选择重新平衡固定 16 项 categorical palette 的色度与明度；Light / Dark semantic colors 同步调整，并固定 error 红、success 绿、warning 黄。Hue 索引、显式 palette 与覆盖级联保持不变。',
                en: 'The Core default baseline references D3 Tableau10. The site-injected Academic, Clean, and Vibrant reference definitions draw from Vega Category10 / Seaborn deep, D3 Set2, and D3 Observable10. All four preview choices rebalance chroma and lightness across the fixed 16-color categorical palette. Light / Dark semantic colors move with them while keeping error red, success green, and warning yellow. Hue indices, explicit palettes, and the override cascade remain unchanged.',
              },
            },
            {
              label: { zh: '原子绘图 schema / type 片段', en: 'Atomic drawing schema/type fragments' },
              content: {
                zh: 'Core 公开 `GraphicPaint`、`GraphicOpacity`、`GraphicEffects`、`StrokeStyle` 与五个 `Path` fragment 的严格 schema 及 `IRXxx` 类型；完整 `PathSchema`、`PathDefaultSchema` 与既有 compile / Scene / lowering 语义保持不变，fragment 只提供可组合的 JSON 契约，不成为独立编译入口。',
                en: 'Core exposes strict schemas and `IRXxx` types for `GraphicPaint`, `GraphicOpacity`, `GraphicEffects`, `StrokeStyle`, and five `Path` fragments. Complete `PathSchema`, `PathDefaultSchema`, and existing compile, Scene, and lowering semantics remain unchanged; fragments are composable JSON contracts, not independent compile entries.',
              },
            },
          ],
        },
        {
          version: 'alpha.1',
          date: '2026-07-26',
          summary: {
            zh: '交付 ADR-01～07 的 Node / Scope 布局、路径、文本、TeX 与 Composite 契约。',
            en: 'Delivers ADR-01 through ADR-07 across Node/Scope layout, paths, text, TeX, and composites.',
          },
          items: [
            {
              label: { zh: 'Node label 附着对齐', en: 'Node label attachment alignment' },
              content: {
                zh: '新增可选 `Node.label.align`，复用 Core `TextAlignSchema` 的 `start` / `middle` / `end`；Core 默认 `middle` 保持既有 Node 坐标，Graph Group 的外围 labels 在省略时默认 `start`，让下方左端文字左边缘贴合外框。',
                en: 'Adds optional `Node.label.align` with Core `TextAlignSchema` values `start` / `middle` / `end`. Core defaults to `middle` to preserve existing Node coordinates, while Graph Group boundary labels default to `start` when omitted so a lower-left label starts at the shell edge.',
              },
            },
          ],
        },
      ],
    },
    {
      pkg: '@retikz/inspect',
      version: 'v0.5',
      description: {
        zh: '此包已从开发线移除。以下记录保留早期版本提供的 Path、Group 和 Clip 检查能力。',
        en: 'This package has been removed from the development line. The entries below document Path, Group, and Clip inspection in earlier versions.',
      },
      highlights: [
        {
          label: { zh: 'BREAKING：独立消费编译结果', en: 'BREAKING: independent compilation-result consumption' },
          content: {
            zh: 'Inspect 接收普通 CompileResult，只对生成的辅助 IR 独立编译。内置能力收敛为最终 Path、Group 与 Clip；React 使用 InspectionOverlay，Vanilla 使用独立呈现 helper。删除旧 authoring wrapper 与 observed compile driver，检查失败不回滚主图。',
            en: 'Inspect consumes ordinary CompileResult values and independently compiles only generated auxiliary IR. Built-ins cover final Path, Group, and Clip. React uses InspectionOverlay and Vanilla uses independent presentation helpers. Old authoring wrappers and observed compilation drivers are removed; inspection failures never roll back the primary view.',
          },
        },

        {
          label: { zh: '独立 Inspector 注册表', en: 'Independent Inspector registry' },
          content: {
            zh: '`defineInspector()`、显式注册表、运行时 requests、选项解析、诊断与辅助平面全部位于可选包；三类内置 Inspector 与第三方定义使用同一条注册和编译路径。',
            en: '`defineInspector()`, explicit registries, runtime requests, option parsing, diagnostics, and inspection planes all live in the optional package. The three built-in Inspectors and third-party definitions share the same registration and compile path.',
          },
        },
        {
          label: { zh: '按宿主选择入口', en: 'Host-specific optional entries' },
          content: {
            zh: '根入口保持宿主无关；`/react` 与 `/vanilla` 消费已完成结果并独立呈现只读图层，Render 适配由包内宿主使用，不公开 `/render` 子入口。未使用 Inspect 时，基础 Core、Render、React 与 Vanilla 不执行 Inspector 逻辑。',
            en: 'The root entry remains host-independent. `/react` and `/vanilla` consume completed results and independently present readonly layers; internal host wiring uses Render adapters without a public `/render` subpath. Core, Render, React, and Vanilla run no Inspector logic when Inspect is unused.',
          },
        },
      ],
      subVersions: [
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: '检查已完成的编译结果', en: 'Inspect completed compilation results' },
          items: [
            {
              label: { zh: '检查已完成的编译结果', en: 'Inspect completed compilation results' },
              content: {
                zh: '传入 CompileResult，在主图之外生成辅助图层；不再向主编译注入观察器。',
                en: 'Pass a CompileResult to generate inspection overlays outside the primary compilation instead of injecting observers.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: '发布组同步',
            en: 'Release-group alignment',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：错误码类型命名',
                en: 'BREAKING: error-code type name',
              },
              content: {
                zh: '`RetikzInspectErrorCodeValue` 改为与常量同名的 `RetikzInspectErrorCode`；更新类型导入，检查结果与运行时错误码保持不变。',
                en: '`RetikzInspectErrorCodeValue` becomes `RetikzInspectErrorCode`, sharing the constant name. Update type imports; inspection results and runtime codes are unchanged.',
              },
            },
            {
              label: {
                zh: '发布组同步',
                en: 'Release-group alignment',
              },
              content: {
                zh: '随所属发布组同步发布，更新内部依赖及共享契约消费。',
                en: 'Released with its release group, aligning internal dependencies and shared contract consumption.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: '同步 Kernel 与 Vanilla 对象式作者 API；检查能力保持不变。',
            en: 'Aligns with Kernel and object-based Vanilla authoring; inspection capabilities are unchanged.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '扩展五类内置几何检查，统一批量选择、坐标约定与部分结果诊断；辅助内容仍与主图隔离。',
            en: 'Expands built-in geometry inspection to five types with unified bulk selection, coordinate conventions, and partial-result diagnostics; auxiliary content remains isolated from the primary figure.',
          },
          items: [
            {
              label: { zh: '可省略的 Inspector 选项契约', en: 'Optional Inspector options contracts' },
              content: {
                zh: '`defineInspector()` 与直接注册均支持省略 `optionsSchema` 和 `resolveOptions`：前者默认只接受严格空对象，后者默认直接使用 schema 的解析输出。注册后仍提供完整定义，自定义 resolver 与原始选项继承语义保持不变。',
                en: '`defineInspector()` and direct registration accept omitted `optionsSchema` and `resolveOptions`: the former defaults to a strict empty object, and the latter uses parsed schema output directly. Registered definitions remain complete; custom resolvers and raw-options inheritance retain their semantics.',
              },
            },
            {
              label: { zh: 'Child owner 错误与只读输出', en: 'Child-owned errors and readonly output' },
              content: {
                zh: '非法 Inspector child 由 `ChildSchema` 的 Zod cause 报告；合法结果仍与 callback 原对象脱离并递归冻结，不再经历 snapshot → schema → snapshot 的重复链。',
                en: 'Invalid Inspector children report the `ChildSchema` Zod cause. Valid output remains detached from the callback object and deeply frozen without the former snapshot → schema → snapshot chain.',
              },
            },
            {
              label: { zh: '五类内置检查', en: 'Five built-in Inspectors' },
              content: {
                zh: '新增 node、clip、scope、coordinate，path 补充顶点、圆弧半径与椭圆主轴。Node 统一显示轮廓、连接面、定向外框、正文盒、基线、关键点与 Scene AABB，所有显示参数默认开启。注册不会自动启用，线点文字按 Core 色板顺序取色，标签背景透明。',
                en: 'Adds node, clip, scope, and coordinate, and extends path with vertices, arc radii, and ellipse axes. Node inspection combines outlines, boundaries, oriented boxes, content boxes, baselines, key points, and the Scene AABB; all display options default to enabled. Registration does not activate inspection. Lines, points, and text follow the Core categorical palette, with transparent label backgrounds.',
              },
            },
            {
              label: { zh: 'BREAKING：统一选择与扩展上下文', en: 'BREAKING: unified selection and extension context' },
              content: {
                zh: '显式 scene / subtree 的 Path 请求现在会绘制，不再要求 self。新增 InspectNode / InspectCoordinate 可选 React wrapper，Vanilla 使用同一 runtime authoring 通道。自定义 Inspector 可按输出片段选择 local / scene 坐标，并通过 transform、ancestors 与 warn 消费最终上下文；缺失可选几何仅报告 UnsupportedGeometry，非法 provider 输出仍失败。',
                en: 'Explicit scene and subtree Path requests now draw without requiring self. Optional InspectNode and InspectCoordinate React wrappers use the same runtime authoring channel as Vanilla. Custom Inspectors can choose local or scene coordinates per output fragment and use transform, ancestors, and warn. Missing optional geometry reports UnsupportedGeometry; invalid provider output still fails.',
              },
            },
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '随 Kernel release group lockstep 升级；不新增 Inspect 能力。',
            en: 'Version-only alignment with the Kernel release group; no new Inspect capabilities.',
          },
          items: [],
        },
        {
          version: 'alpha.2',
          date: '2026-08-07',
          summary: {
            zh: '新增独立 Inspector 定义、注册、选择、诊断、辅助编译、内置 stroke Path 检查与三类宿主入口。',
            en: 'Introduces independent Inspector definitions, registries, selection, diagnostics, auxiliary compilation, the built-in stroke Path Inspector, and three host integration entries.',
          },
          items: [
            {
              label: { zh: 'BREAKING：从 Core 迁移', en: 'BREAKING: Migration from Core' },
              content: {
                zh: '安装 `@retikz/inspect` 后，从根入口创建注册表与 selection；React 从 `/react` 使用 `InspectLayout`、`InspectScope`、`InspectPath`，Vanilla 从 `/vanilla` 使用 authoring 标记和驱动。旧 Core 内置 API、基础组件 prop 与 plain-spec 字段不保留兼容桥。',
                en: 'Install `@retikz/inspect`, then create registries and selection from its root entry. React uses `InspectLayout`, `InspectScope`, and `InspectPath` from `/react`; Vanilla uses authoring markers and drivers from `/vanilla`. No compatibility bridge remains for the old Core APIs, base-component props, or plain-spec fields.',
              },
            },
          ],
        },
      ],
    },
    {
      pkg: '@retikz/reconciler',
      version: 'v0.5',
      description: {
        zh: '完整与增量编译统一通过 SceneReconciler，复用现有执行器和内部提交。',
        en: 'Full and incremental compilation use SceneReconciler with the existing executor and internal commit protocol.',
      },
      highlights: [
        {
          label: { zh: '首次发布：全量与增量编译会话', en: 'First release: full and incremental compilation sessions' },
          content: {
            zh: '直接 IR 消费者使用 SceneReconciler.mount / replace。显式增量会话接受 Weave 批次；mode: ReconcilerMode.Full 不保留 Weave，也不接受批次。增量会话中，auto 空批次保留当前结果；full 空批次强制重算并在成功后推进版本。结束时调用 dispose。',
            en: 'Use SceneReconciler.mount and replace for direct IR input. Explicit incremental sessions accept Weave batches; mode: ReconcilerMode.Full disables retained Weave state and batch updates. Empty auto batches keep the current result, while full batches force recomputation and advance the revision on success. Dispose the session when finished.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.2',
          date: '2026-12-09',
          summary: { zh: '增量复用与来源归属修正', en: 'Incremental reuse and provenance fixes' },
          items: [
            {
              label: { zh: '按读取值验证复用', en: 'Validate reuse against observed context' },
              content: {
                zh: '测量与子树复用会核对实际读取的上下文，防止遮蔽或换值后复用旧结果；图案定义和嵌套线条样式变化也会使相关结果失效。',
                en: 'Measurement and subtree reuse check the context values actually read, so shadowing or replacing a value cannot reuse stale output. Pattern definitions and nested stroke styles also participate in reuse checks.',
              },
            },
            {
              label: { zh: '保留分组的来源', en: 'Preserve group provenance' },
              content: {
                zh: '修正保留子分组时的 Scope 来源归属。',
                en: 'Retained child groups now report the correct Scope provenance.',
              },
            },
          ],
        },
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: {
            zh: 'BREAKING：场景根级补丁拆分与纯绘制调度',
            en: 'BREAKING: SceneCommit.root split and paint-only scheduling',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：根级变更拆至 SceneCommit.root',
                en: 'BREAKING: split root changes into SceneCommit.root',
              },
              content: {
                zh: '新增导出 `SceneRootPatch`，将场景根级变更（`layout`、`resources`、`animations`）从 `SceneOutputPatch` 拆至 `SceneCommit.root`，`SceneOutputPatch` 收敛为 `insert` / `remove` / `move` / `update` 四类图元操作；自定义提交目标需同步适配 `message.root`。',
                en: 'Exports `SceneRootPatch` and moves root-level scene changes (`layout`, `resources`, `animations`) from `SceneOutputPatch` to `SceneCommit.root`, narrowing `SceneOutputPatch` to `insert`, `remove`, `move`, and `update`. Custom commit targets must handle `message.root`.',
              },
            },
            {
              label: {
                zh: '纯绘制与指针命中传播及诊断收口',
                en: 'Paint-only/pointer-events propagation and diagnostic cleanup',
              },
              content: {
                zh: '在遍历、Composite 测量/试算/重放及 Weave 增量调度中统一传播与抑制 `paintOnly` / `pointerEvents`，支持纯绘制 Scope 内跳过无用 `Coordinate` 正常提交；收口诊断与错误归属并清理热路径防变异拷贝。',
                en: 'Propagates and enforces `paintOnly` and `pointerEvents` consistently across traversal, Composite measurement/probing/replay, and Weave incremental scheduling, allowing skipped `Coordinate` entries in paint-only Scopes to commit cleanly. Consolidates diagnostics/error ownership and removes hot-path defensive copies.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: { zh: '自定义提交目标需适配新的快照与补丁', en: 'Migrate custom targets to snapshots and patches' },
          items: [
            {
              label: {
                zh: '自定义提交目标需适配新的快照与补丁',
                en: 'Migrate custom targets to snapshots and patches',
              },
              content: {
                zh: '首次提交和完整替换发送 snapshot；后续 patch 携带 baseRevision、revision 与有序操作，不再附下一帧完整 Scene。调用 update 时用 patched 传入源元素变更，不要把它与输出消息的 patches 混用。',
                en: 'Mounts and full replacements send a snapshot. A patch carries baseRevision, revision and ordered operations, not a second full Scene. Pass source edits to update under patched; patches belongs to the output message.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: {
            zh: '首次发布：全量与增量编译会话',
            en: 'First release: full and incremental compilation sessions',
          },
          items: [
            {
              label: {
                zh: '首次发布：全量与增量编译会话',
                en: 'First release: full and incremental compilation sessions',
              },
              content: {
                zh: '直接 IR 消费者使用 SceneReconciler.mount / replace。显式增量会话接受 Weave 批次；mode: ReconcilerMode.Full 不保留 Weave，也不接受批次。增量会话中，auto 空批次保留当前结果；full 空批次强制重算并在成功后推进版本。结束时调用 dispose。',
                en: 'Use SceneReconciler.mount and replace for direct IR input. Explicit incremental sessions accept Weave batches; mode: ReconcilerMode.Full disables retained Weave state and batch updates. Empty auto batches keep the current result, while full batches force recomputation and advance the revision on success. Dispose the session when finished.',
              },
            },
          ],
        },
      ],
    },
    {
      pkg: '@retikz/render',
      version: 'v0.5',
      description: {
        zh: '图形更新时可保留未变化的 SVG 元素，并减少 Canvas 重绘；渲染更新与事件、动画状态一起提交。',
        en: 'Drawing updates can preserve unchanged SVG elements and reduce Canvas repainting, with rendering, events, and animation state committed together.',
      },
      highlights: [
        {
          label: { zh: '移除 Inspect 与辅助帧', en: 'Removed Inspect and auxiliary frames' },
          content: {
            zh: '不再提供 @retikz/inspect。静态 SVG / Canvas 直接消费 Scene，自定义 renderer 直接接收 SceneRuntimeSnapshot，并通过 read().snapshot 交付最近的提交。具名 Scene 图层和 Composite 产物不变。',
            en: 'The @retikz/inspect package is retired. Static SVG and Canvas render a Scene directly. Custom renderers receive a SceneRuntimeSnapshot and expose the latest commit through read().snapshot. Named Scene layers and Composite artifacts are unchanged.',
          },
        },
        {
          label: { zh: '运行时快照与 Scene Patch', en: 'Runtime snapshots and Scene patches' },
          content: {
            zh: '从 @retikz/render/runtime 获取渲染快照和 Scene Patch 类型。绘制与裁剪资源分别从 resources.paints 与 resources.clips 读取。',
            en: 'Import rendering snapshot and Scene patch types from @retikz/render/runtime. Read paint and clip resources from resources.paints and resources.clips respectively.',
          },
        },
        {
          label: { zh: '视觉样式完整消费', en: 'Complete visual style support' },
          content: {
            zh: 'SVG 与 Canvas 统一执行矩形、椭圆和箭头的端帽、连接样式与 paint；SVG 箭头资源使用实例隔离的引用。',
            en: 'SVG and Canvas render caps, joins, and paints on rectangles, ellipses, and arrows consistently. SVG arrow paint references are scoped to each instance.',
          },
        },
        {
          label: { zh: 'SVG / Canvas 原子提交', en: 'Atomic SVG and Canvas commits' },
          content: {
            zh: 'SVG 原位保留未变 DOM identity并支持SSR adopt；Canvas以retained display list/index和保守dirty region提交。Scene、resource、hydration、animation与hit-test在同一revision切换。',
            en: 'SVG preserves unchanged DOM identity in place and supports SSR adoption. Canvas commits a retained display list/index through conservative dirty regions. Scene, resources, hydration, animation, and hit testing switch in one revision.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: {
            zh: 'BREAKING：适配 SceneCommit.root 根级补丁协议',
            en: 'BREAKING: adopt SceneCommit.root patch protocol',
          },
          items: [
            {
              label: { zh: 'BREAKING：消费 SceneCommit.root', en: 'BREAKING: consume SceneCommit.root' },
              content: {
                zh: '内置 SVG / Canvas 渲染器与 `SceneFrame` 改为从 `SceneCommit.root` 独立应用 `layout`、`resources` 与 `animations`，移除旧 `setLayout` / `setResources` / `setAnimations` 补丁分支及冗余 `EntitySceneOutputPatch` 类型；自定义 renderer 需同步适配。',
                en: 'Built-in SVG/Canvas renderers and `SceneFrame` now apply `layout`, `resources`, and `animations` from `SceneCommit.root`, removing legacy `setLayout`/`setResources`/`setAnimations` patch branches and `EntitySceneOutputPatch`. Update custom renderers accordingly.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: {
            zh: 'Canvas 宿主入口与自定义 renderer 迁移',
            en: 'Canvas host imports and custom renderer migration',
          },
          items: [
            {
              label: {
                zh: 'Canvas 宿主入口与自定义 renderer 迁移',
                en: 'Canvas host imports and custom renderer migration',
              },
              content: {
                zh: '从 @retikz/render/canvas-dom 或 @retikz/render/canvas-node 选择宿主入口。自定义 renderer 的 read 返回已提交版本的回执；不再回传完整场景或包装只读辅助层。Canvas 局部重绘修复了边缘像素缺失。',
                en: 'Choose @retikz/render/canvas-dom or @retikz/render/canvas-node for your host. A custom renderer now returns a revision receipt from read, not a full scene or read-only overlay frame. Partial Canvas redraws no longer drop edge pixels.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: '运行时快照与 Scene Patch', en: 'Runtime snapshots and Scene patches' },
          items: [
            {
              label: { zh: '运行时快照与 Scene Patch', en: 'Runtime snapshots and Scene patches' },
              content: {
                zh: '从 @retikz/render/runtime 获取渲染快照和 Scene Patch 类型。绘制与裁剪资源分别从 resources.paints 与 resources.clips 读取。',
                en: 'Import rendering snapshot and Scene patch types from @retikz/render/runtime. Read paint and clip resources from resources.paints and resources.clips respectively.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: '发布组同步',
            en: 'Release-group alignment',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：枚举派生类型命名',
                en: 'BREAKING: derived enum type names',
              },
              content: {
                zh: 'const object enum 的派生类型统一移除 `Value` 后缀，例如 `RetikzEventValue` 改为 `RetikzEvent`、`RenderCachePolicyValue` 改为 `RenderCachePolicy`；常量值和渲染行为保持不变，旧类型导入需更新。',
                en: 'Derived const-object enum types drop the `Value` suffix: for example, `RetikzEventValue` becomes `RetikzEvent` and `RenderCachePolicyValue` becomes `RenderCachePolicy`. Constant values and rendering behavior are unchanged; update old type imports.',
              },
            },
            {
              label: {
                zh: '发布组同步',
                en: 'Release-group alignment',
              },
              content: {
                zh: '随所属发布组同步发布，更新内部依赖及共享契约消费。',
                en: 'Released with its release group, aligning internal dependencies and shared contract consumption.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: 'SVG 与 Canvas 支持 Scene 的 pointerEvents: "none"，排除装饰图元或整个子树的指针命中，保留绘制和 retained 更新。',
            en: 'SVG and Canvas honor Scene pointerEvents: "none", excluding decorative primitives or entire subtrees from pointer hits while preserving rendering and retained updates.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '同步 Kernel 契约与运行环境。',
            en: 'Aligns with Kernel contracts and runtime requirements.',
          },
          items: [
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '随 Kernel release group lockstep 升级；renderer 继续只消费已确定的颜色字符串。',
            en: 'Version-only alignment with the Kernel release group; renderers continue to consume resolved color strings only.',
          },
          items: [],
        },
        {
          version: 'alpha.2',
          date: '2026-08-04',
          summary: {
            zh: '交付 retained renderer contract、内置 SVG / Canvas 事务后端、普通 Scene 辅助层执行、capability fallback、hydration / resource / animation 同步提交与 5000 规模性能门禁。',
            en: 'Ships the retained renderer contract, transactional built-in SVG/Canvas backends, ordinary-Scene auxiliary execution, capability fallback, synchronized hydration/resource/animation commits, and 5,000-entity performance gates.',
          },
          items: [
            {
              label: { zh: '普通只读 Scene 图层', en: 'Ordinary readonly Scene layers' },
              content: {
                zh: 'Render 删除 Inspector 专用 frame、capability 与绘制分支，统一通过 `RenderReadonlyLayer` 执行普通静态 Scene。每层拥有独立资源命名空间，不进入主图 viewport、hydration、hit-test、动画或 retained identity，并与主 Scene 原子提交或回滚。',
                en: 'Render removes Inspector-specific frames, capabilities, and drawing branches in favor of ordinary static Scenes carried by `RenderReadonlyLayer`. Each layer has an isolated resource namespace, stays outside the primary viewport, hydration, hit testing, animation, and retained identity, and commits or rolls back atomically with the primary Scene.',
              },
            },
          ],
        },
        {
          version: 'alpha.1',
          date: '2026-07-26',
          summary: {
            zh: '公开 renderer API 与 Scene primitive 不变；补齐多 `PathPrimitive` 的 fill / stroke / opacity 跨后端对照。',
            en: 'Public renderer APIs and Scene primitives remain unchanged, with cross-backend coverage for fill, stroke, and opacity across multiple `PathPrimitive` values.',
          },
          items: [],
        },
      ],
    },
    {
      pkg: '@retikz/react',
      version: 'v0.5',
      description: {
        zh: 'React 支持新的定位、连线与标签能力；Layout 复用 Vanilla 的协调器配置，并在成功提交后通知应用获取编译产物。',
        en: 'React exposes new placement, path, and label capabilities. Layout uses Vanilla reconciler options and publishes compile artifacts after successful commits.',
      },
      highlights: [
        {
          label: { zh: 'DOM 与 React 共享视图配置', en: 'Shared DOM and React view options' },
          content: {
            zh: 'SceneViewOptions 统一尺寸、动画、初始事件、compile 与 reconciler。DOM 挂载的 output 与 animation 字段改为平铺，runtime.rendererFactory 改为 rendererFactory，更新策略放入 reconciler；默认完整编译。SVG 字符串导出不变。',
            en: 'SceneViewOptions unifies sizing, animation, initial handlers, compile and reconciler. For DOM mounts, flatten output and animation, move runtime.rendererFactory to rendererFactory and configure update strategy under reconciler. Full compilation is the default. SVG string export is unchanged.',
          },
        },
        {
          label: { zh: 'Layout 透传完整编译配置', en: 'Layout forwards all compile options' },
          content: {
            zh: '使用 compile 传入 Vanilla 的完整编译配置。原顶层的 measureText、lowerTex、nodeDistance、fontSize 以及 extensions 中的定义均移至 compile；reconciler 仍独立配置。',
            en: 'Use compile for the complete Vanilla compile options. Move measureText, lowerTex, nodeDistance, fontSize and the definitions formerly under extensions into compile. The reconciler prop remains separate.',
          },
        },
        {
          label: { zh: 'Layout 复用协调器配置', en: 'Layout uses reconciler options' },
          content: {
            zh: '移除 React 的 runtime 属性与 session/static 模式。使用 reconciler 配置协调器（默认 full），原 runtime.onDiagnostic 改为顶层 onDiagnostic。完整输入变化始终通过 replace 完整编译。',
            en: 'Removes the React runtime prop and session/static modes. Configure the reconciler through reconciler (full by default), and move runtime.onDiagnostic to the top-level onDiagnostic prop. Replacing complete input always recompiles in full.',
          },
        },
        {
          label: { zh: '路径简写由 Draw 展开', en: 'Draw expands path shorthand' },
          content: {
            zh: 'React Path 不再接受 way；将 <Path way={…}> 改为 <Draw way={…}>，或在 Path 下显式声明 Step。Vanilla 的 path({ way }) 不变。',
            en: 'React Path no longer accepts way. Use <Draw way={…}> or declare explicit Step children inside Path. Vanilla path({ way }) is unchanged.',
          },
        },
        {
          label: { zh: 'JSX 标签组件', en: 'JSX label components' },
          content: {
            zh: 'EdgeLabel 更名为 StepLabel。使用 NodeLabel 和 PathLabel 可通过子元素声明多个节点或整条路径标签；它们按 JSX 顺序追加在 label 配置之后。',
            en: 'EdgeLabel was renamed to StepLabel. Use NodeLabel and PathLabel children to append node or whole-path labels after the label prop in JSX order.',
          },
        },
        {
          label: { zh: '移除 IR 转 JSX 接口', en: 'Removed IR-to-JSX conversion' },
          content: {
            zh: 'React 不再导出 convertIRToReactNode。已有 IR 场景可直接传给 <Layout ir={ir} /> 渲染；JSX 转 Vanilla 输入的接口保持不变。',
            en: 'React no longer exports convertIRToReactNode. Render an existing IR scene directly with <Layout ir={ir} />. JSX-to-Vanilla input conversion is unchanged.',
          },
        },
        {
          label: { zh: 'BREAKING 冗余 API 清理', en: 'BREAKING unused API cleanup' },
          content: {
            zh: '移除 createLayoutAuthoringSite 冻结包装函数、LayoutAuthoringSite 和 LayoutAuthoringSiteKind 类型，以及未被 Layout 使用的内部 SVG 包装组件。Layout 渲染行为不变。',
            en: 'Removes the createLayoutAuthoringSite freeze wrapper, the LayoutAuthoringSite and LayoutAuthoringSiteKind types, and internal SVG wrappers unused by Layout. Layout rendering behavior is unchanged.',
          },
        },
        {
          label: { zh: '等价 authoring', en: 'Equivalent authoring' },
          content: {
            zh: '`NodeProps.position`、`ScopeProps.placement` / transform `pivot`、`<Step kind="axis-line">` 与 `<Draw>` 的 `horizontalTo` / `verticalTo`、`-|-` / `|-|` 均生成 Core 定义的同一 IR。',
            en: '`NodeProps.position`, `ScopeProps.placement` and transform `pivot`, `<Step kind="axis-line">`, and `<Draw>` operators `horizontalTo` / `verticalTo` plus `-|-` / `|-|` all produce the same Core-defined IR.',
          },
        },
        {
          label: { zh: 'Layout 编译产物通知', en: 'Layout compile-artifact notification' },
          content: {
            zh: '`<Layout>` 通过 `artifacts={{ nodeLayouts: true }}` 请求 Node layout，并在 React commit 后由 `onArtifacts` 接收 immutable artifacts；可用 `isNodeLayoutCompileArtifact()` 筛选。',
            en: '`<Layout>` requests Node layouts through `artifacts={{ nodeLayouts: true }}` and reports immutable artifacts through `onArtifacts` after the React commit; `isNodeLayoutCompileArtifact()` narrows the result.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.2',
          date: '2026-12-09',
          summary: { zh: 'Layout 默认完整替换', en: 'Layout uses full replacement by default' },
          items: [
            {
              label: { zh: '按需启用增量协调', en: 'Opt into incremental reconciliation' },
              content: {
                zh: "未指定 reconciler.mode 时，Layout 现在与 Vanilla 一样使用 full，输入变更走完整替换。依赖原有增量行为的应用请显式传入 reconciler={{ mode: 'incremental' }}。",
                en: "When reconciler.mode is omitted, Layout now uses full replacement on input changes, matching Vanilla. To retain incremental updates, pass reconciler={{ mode: 'incremental' }} explicitly.",
              },
            },
          ],
        },
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: {
            zh: '透传纯绘制/禁用命中、补导错误类与类型清理',
            en: 'Participation prop forwarding, error exports, and type cleanup',
          },
          items: [
            {
              label: {
                zh: '透传 paintOnly / pointerEvents 与补导错误类',
                en: 'Forward paintOnly/pointerEvents and export error class',
              },
              content: {
                zh: '`<Node>`、`<Path>`、`<Draw>`、`<Scope>` 与 Tier 2 嵌入组件统一支持透传 `paintOnly` 和 `pointerEvents="none"`（收集器自动剥离并挂到 Vanilla `embed()`）；包根补导 `RetikzReactError` 与 `RetikzReactErrorCode`。',
                en: '`<Node>`, `<Path>`, `<Draw>`, `<Scope>`, and Tier 2 embeddable components forward `paintOnly` and `pointerEvents="none"` (stripped and attached onto Vanilla `embed()` automatically). Exports `RetikzReactError` and `RetikzReactErrorCode` from the root entry.',
              },
            },
            {
              label: { zh: 'BREAKING：移除冗余别名 DslTarget', en: 'BREAKING: remove redundant DslTarget alias' },
              content: {
                zh: '删除冗余类型别名 `DslTarget`，并修复 zod 类型泄漏与增量更新快路径击穿问题。',
                en: 'Removes the redundant `DslTarget` type alias and fixes zod type leakage plus an incremental-update fast-path miss.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: { zh: '声明更新作为一个批次提交', en: 'Submit local declaration changes together' },
          items: [
            {
              label: { zh: '声明更新作为一个批次提交', en: 'Submit local declaration changes together' },
              content: {
                zh: '一次声明更新中的局部变更作为同一个增量批次提交，宿主不再依次显示各项修改的中间结果。节点、路径和步骤标签可分别使用 NodeLabel、PathLabel 和 StepLabel 子组件。Layout 的 Definition 通过 compile 提供，输入在 ir 与 JSX children 中二选一。通用 Inspect 扩展已移除。',
                en: 'Local edits from one declaration update are submitted in a single incremental batch rather than exposing intermediate results. Use NodeLabel, PathLabel and StepLabel as children of their respective hosts. Pass definitions through the compile prop on Layout and provide either ir or JSX children. The generic Inspect extension has been removed.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: '框架接入', en: 'React integration' },
          items: [
            {
              label: { zh: '框架接入', en: 'React integration' },
              content: {
                zh: 'React 接入 Vanilla 的编译流程，不需要应用创建 Reconciler。移除 createLayoutAuthoringSite 包装函数。',
                en: 'React uses the Vanilla compilation pipeline; applications do not need to construct a reconciler. The createLayoutAuthoringSite wrapper is removed.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: 'Layout 异步准备桥接',
            en: 'Layout async preparation bridge',
          },
          items: [
            {
              label: {
                zh: 'Layout 异步准备桥接',
                en: 'Layout async preparation bridge',
              },
              content: {
                zh: 'runtime.preparation 支持 sync/async，缺省 sync；async 复用 Vanilla controller，不创建领域私有请求状态机。React 同步 SSR 保持同步；异步 SSR 使用 Vanilla 入口。',
                en: 'runtime.preparation supports sync/async and defaults to sync. Async mode reuses the Vanilla controller without domain-private request state machines. React synchronous SSR remains synchronous; async SSR uses Vanilla entry points.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: '支持 Scope.frame。BREAKING：九类 Layout 扩展配置移入 extensions；Circle、Ellipse、Rectangle、RegularPolygon、Star、Arc、Sector 不再从 Kernel React 导出，需改用提供这些组件的兼容版本 @retikz/standard-react/shape。',
            en: 'Supports Scope.frame. BREAKING: move the nine Layout extension options into extensions. Circle, Ellipse, Rectangle, RegularPolygon, Star, Arc, and Sector are no longer exported by Kernel React; migrate to a compatible version providing @retikz/standard-react/shape.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '`<Path>` 与 `<Draw>` 新增 `arrowPlacement`，等价透传端点共享 overlap 与 `start` / `end` 覆盖。',
            en: '`<Path>` and `<Draw>` add `arrowPlacement`, forwarding shared endpoint overlap and `start` / `end` overrides equivalently.',
          },
          items: [
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
            {
              label: { zh: 'BREAKING：Source authoring 同步', en: 'BREAKING: Source authoring alignment' },
              content: {
                zh: '同步 Core 的 style / layout / defaults 分组、TextBlock、固定宽度和标签断口；旧扁平字段按新 Source 契约迁移。',
                en: 'Aligns with Core style/layout/defaults groups, TextBlock, fixed width, and label interruptions. Legacy flat fields move to the new Source contract.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '同步 Core 上下文颜色 authoring；最终确定化继续由 Core resolve 统一完成。',
            en: 'Tracks Core contextual-color authoring while final resolution remains centralized in Core resolve.',
          },
          items: [],
        },
        {
          version: 'alpha.2',
          date: '2026-08-04',
          summary: {
            zh: '交付 Layout 的 retained / static 执行模式与 auto / full 更新策略，并补齐 SSR handoff、transaction diagnostic、commit 后 artifact/ref 出口与第三方 renderer 注入。',
            en: 'Ships retained / static Layout execution modes and auto / full update strategies, plus SSR handoff, transaction diagnostics, post-commit artifact/ref outputs, and third-party renderer injection.',
          },
          items: [
            {
              label: { zh: 'BREAKING：通用编译驱动', en: 'BREAKING: Generic compile drivers' },
              content: {
                zh: 'React 基础包只提供 authoring site，并将处理委托给 `@retikz/vanilla`。BREAKING：删除 `Layout`、`Scope`、`Path` 的 `inspect` prop；Path 检查改从 `@retikz/inspect/react` 导入 `InspectLayout`、`InspectScope` 与 `InspectPath`。',
                en: 'The React base package now provides authoring sites only and delegates processing to `@retikz/vanilla`. BREAKING: removes the `inspect` prop from `Layout`, `Scope`, and `Path`; migrate Path inspection to `InspectLayout`, `InspectScope`, and `InspectPath` from `@retikz/inspect/react`.',
              },
            },
          ],
        },
        {
          version: 'alpha.1',
          date: '2026-07-26',
          summary: {
            zh: '同步 Core v0.5 的布局、路径与文本契约，并提供 post-commit `onArtifacts`。',
            en: 'Tracks Core v0.5 layout, path, and text contracts and exposes post-commit `onArtifacts`.',
          },
          items: [],
        },
      ],
    },
    {
      pkg: '@retikz/vanilla',
      version: 'v0.5',
      description: {
        zh: '纯 TypeScript 接入支持持续更新或完整静态渲染；更新成功后，视图中的图形与编译产物一起替换。',
        en: 'TypeScript integration supports ongoing updates or full static rendering; successful updates replace the drawing and compile artifacts together.',
      },
      highlights: [
        {
          label: { zh: 'BREAKING：一次性编译便捷入口', en: 'BREAKING: one-shot compilation entries' },
          content: {
            zh: '从 @retikz/vanilla 调用 compileToScene 或 compileToSceneAsync；它们替换 processToStaticInputResult 及其 Async 旧名，配置和 ProcessingResult 保持，内部统一通过临时非增量 SceneReconciler 执行并释放。',
            en: 'Call compileToScene or compileToSceneAsync from @retikz/vanilla. They replace processToStaticInputResult and its Async name while retaining the options and ProcessingResult, and manage a temporary non-incremental SceneReconciler internally.',
          },
        },
        {
          label: { zh: '共享异步作者准备', en: 'shared async authoring preparation' },
          content: {
            zh: 'adapter.prepare 先预检完整作者树，再执行并编译；共享 static commit/discard 与 async controller 负责取消、过期结果隔离及原子发布。同步 lower 与异步 prepare 契约明确区分。',
            en: 'adapter.prepare preflights the complete author tree before execution and compilation. Shared static commit/discard and async controllers own cancellation, stale-result isolation and atomic publication. Synchronous lower and async prepare have explicit contracts.',
          },
        },
        {
          label: { zh: 'View 与 Scene 同步持有 artifacts', en: 'Views retain artifacts with the Scene' },
          content: {
            zh: '`VanillaView.artifacts` 与 `CanvasView.artifacts` 在 `update()` 后和 Scene 一起替换；直接传入 Scene 时固定为空 immutable 数组。`toScene()` 仍只返回 Scene。',
            en: '`VanillaView.artifacts` and `CanvasView.artifacts` update atomically alongside Scene after `update()`. Direct Scene input exposes an empty immutable array, and `toScene()` returns Scene only.',
          },
        },
        {
          label: { zh: 'Retained / static 明确判别', en: 'Explicit retained/static modes' },
          content: {
            zh: 'IR与plain spec默认返回`retained + auto` view，也可显式选择保留事务的`retained + full`或无Session的`static`。raw static update接受IR/plain spec并完整归一化、编译、重绘；预编译Scene仍是独立static入口并拒绝整个runtime字段。策略变化要求dispose后remount。',
            en: 'IR and plain specs default to `retained + auto` views and can explicitly select transactional `retained + full` or `static` without a Session. Raw static updates accept IR/plain specs and fully normalize, compile, and redraw. Precompiled Scenes remain a separate static entry that rejects the entire runtime field. Strategy changes require disposal and remounting.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: { zh: '透传参与策略与内部导出收敛', en: 'Participation forwarding and internal export cleanup' },
          items: [
            {
              label: {
                zh: '透传 paintOnly / pointerEvents 与 embed 自动合并',
                en: 'Forward paintOnly/pointerEvents with automatic embed merge',
              },
              content: {
                zh: '`node()`、`path()`、`scope()` 与 `embed()` 支持 `paintOnly` 与 `pointerEvents="none"`，`normalizeScene()` 会自动把 `embed()` 外层参与策略合并到下沉后的 IR 节点，无需领域适配器手动转发；同时收口会话诊断并收敛内部导出。',
                en: '`node()`, `path()`, `scope()`, and `embed()` accept `paintOnly` and `pointerEvents="none"`; `normalizeScene()` merges outer participation policies onto lowered embed IR nodes automatically so domain adapters do not need to forward them. Consolidates session diagnostics and trims internal exports.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: { zh: '独立图层、嵌入节点与 SVG 导出', en: 'Independent layers, embedded nodes and SVG export' },
          items: [
            {
              label: { zh: '独立图层、嵌入节点与 SVG 导出', en: 'Independent layers, embedded nodes and SVG export' },
              content: {
                zh: '用 layer 或 layerFromInput 声明具名场景，用 LayerStack.get(name) 更新单层；返回按层排序的结果，不自动合成视口。自定义嵌入节点改用 embed({ adapter, props })，无需根级注册。一次性导出用 renderToSvg(compileToScene(input).scene)，持续会话用 runtime.toSvgString()。',
                en: 'Declare named scenes with layer or layerFromInput and update one via LayerStack.get(name). Results are ordered by layer; they are not automatically composited. Bind custom nodes with embed({ adapter, props }) instead of registering adapters at the root. For SVG, use renderToSvg(compileToScene(input).scene) once or runtime.toSvgString() on a live session.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: '一次性编译与作者输入', en: 'One-shot compilation and authoring inputs' },
          items: [
            {
              label: { zh: '一次性编译与作者输入', en: 'One-shot compilation and authoring inputs' },
              content: {
                zh: '一次性编译使用 compileToScene 或 compileToSceneAsync，替代 processToStaticInputResult 系列。节点标签沿用 Core 的数组形式；直接编写节点对象时保留 type 判别字段。',
                en: 'Replace the processToStaticInputResult family with compileToScene or compileToSceneAsync. Use Core’s array form for node labels and keep the type discriminator when authoring a node object directly.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: '共享异步作者准备',
            en: 'shared async authoring preparation',
          },
          items: [
            {
              label: {
                zh: '共享异步作者准备',
                en: 'shared async authoring preparation',
              },
              content: {
                zh: 'adapter.prepare 先预检完整作者树，再执行并编译；共享 static commit/discard 与 async controller 负责取消、过期结果隔离及原子发布。同步 lower 与异步 prepare 契约明确区分。',
                en: 'adapter.prepare preflights the complete author tree before execution and compilation. Shared static commit/discard and async controllers own cancellation, stale-result isolation and atomic publication. Synchronous lower and async prepare have explicit contracts.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: 'BREAKING：node、path、coordinate、layer、embed 移除独立字符串首参，使用包含 id 的配置对象；layer 的 children 也进入配置。InputEmbed 可匿名，匿名身份不生成公开 Source id；此次不重新定义 runtime diff 或重排稳定性。',
            en: 'BREAKING: node, path, coordinate, layer, and embed replace separate leading string IDs with configuration objects containing id; layer children also move into the configuration. InputEmbed can be anonymous without generating public Source IDs. This release does not redefine runtime diff or reorder stability.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: 'plain spec 新增 `arrowPlacement`，按 nullish 规则合并共享与逐端 overlap，并对没有对应端点箭头的配置明确报错。',
            en: 'Plain specs add `arrowPlacement`, nullishly merging shared and per-end overlap while failing explicitly when no matching endpoint arrow exists.',
          },
          items: [
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
            {
              label: { zh: 'BREAKING：Source authoring 同步', en: 'BREAKING: Source authoring alignment' },
              content: {
                zh: '同步 Core 的 style / layout / defaults 分组、TextBlock、固定宽度和标签断口；旧扁平字段按新 Source 契约迁移。',
                en: 'Aligns with Core style/layout/defaults groups, TextBlock, fixed width, and label interruptions. Legacy flat fields move to the new Source contract.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '同步 Core 上下文颜色 authoring；Vanilla normalization 不复制颜色算法。',
            en: 'Tracks Core contextual-color authoring without duplicating color algorithms in Vanilla normalization.',
          },
          items: [],
        },
        {
          version: 'alpha.2',
          date: '2026-08-04',
          summary: {
            zh: '交付 SVG/Canvas retained / static view、auto / full 更新策略、transactional update/diagnostics/hydration、第三方 renderer 注入与 plain-spec composite callback transaction。',
            en: 'Ships retained / static SVG and Canvas views, auto / full update strategies, transactional updates/diagnostics/hydration, third-party renderer injection, and plain-spec composite callback transactions.',
          },
          items: [
            {
              label: { zh: 'BREAKING：通用编译驱动', en: 'BREAKING: Generic compile drivers' },
              content: {
                zh: 'Vanilla 基础包只提供领域中立 `VanillaCompileDriver` 与 authoring site。BREAKING：删除 plain spec 的 inspection sidecar 与 `VanillaPathSpec.inspect`；改用 `@retikz/inspect/vanilla` 的 authoring 标记和编译驱动。',
                en: 'The Vanilla base package now provides only the domain-neutral `VanillaCompileDriver` and authoring sites. BREAKING: removes plain-spec inspection sidecars and `VanillaPathSpec.inspect`; migrate to the authoring markers and compile driver from `@retikz/inspect/vanilla`.',
              },
            },
          ],
        },
        {
          version: 'alpha.1',
          date: '2026-07-26',
          summary: {
            zh: 'plain spec 支持新增 placement / path / text 契约；mount view 新增只读 artifacts，不二次 compile。',
            en: 'Plain specs support the new placement, path, and text contracts, while mounted views add readonly artifacts without a second compile.',
          },
          items: [],
        },
      ],
    },
    {
      pkg: '@retikz/tex',
      version: 'v0.5',
      description: {
        zh: '公式支持更多 MathJax 扩展和多路径样式，并提供复用配置与 React 接入方式；无法保真转换的内容会明确报告诊断。',
        en: 'Formulas gain more MathJax extensions, multi-path styles, reusable configuration, and React integration. Content that cannot be converted faithfully reports explicit diagnostics.',
      },
      highlights: [
        {
          label: { zh: 'MathJax 数学 profile', en: 'MathJax math profile' },
          content: {
            zh: '`profile: "math"` 启用 `ams`、`newcommand`、`boldsymbol`、`braket`、`cancel`、`cases`、`centernot`、`mathtools` 与 `color`；也可通过 `extensions` 选择性加载，配置均使用字面量 dynamic import。',
            en: '`profile: "math"` enables `ams`, `newcommand`, `boldsymbol`, `braket`, `cancel`, `cases`, `centernot`, `mathtools`, and `color`. `extensions` can load them selectively, using literal dynamic imports throughout.',
          },
        },
        {
          label: { zh: '多路径样式与确定失败', en: 'Multi-path styling and deterministic failures' },
          content: {
            zh: '`LoweredTex.paths` 为每条路径保留 fill / stroke / opacity / fillRule。无法表达的 `<text>`、nested SVG、clip、group opacity 或 transform 会整次返回结构化 diagnostic，避免丢失视觉语义。',
            en: '`LoweredTex.paths` preserves fill, stroke, opacity, and fillRule per path. Unrepresentable `<text>`, nested SVG, clipping, group opacity, or transforms fail the whole run with a structured diagnostic so visual semantics are not dropped.',
          },
        },
        {
          label: { zh: 'Factory、cache 与 React 生命周期', en: 'Factory, cache, and React lifecycle' },
          content: {
            zh: '`createMathJaxLowerTex()` 提供一次性配置入口；确定失败按完整 key 缓存并重放 diagnostic，engine error 可重试。`useLowerTex()` 隔离不同配置并防止过期初始化覆盖当前状态。',
            en: '`createMathJaxLowerTex()` provides a one-shot configured entry point. Deterministic failures are cached by a complete key and replay diagnostics, while engine errors remain retryable. `useLowerTex()` isolates configurations and prevents stale initialization from overwriting current state.',
          },
        },
      ],
      subVersions: [
        {
          version: 'beta.1',
          date: '2026-12-07',
          summary: { zh: '补导错误类与字形解析优化', en: 'Error class exports and glyph-transform cleanup' },
          items: [
            {
              label: { zh: '补导 RetikzTexError 与收敛诊断类型', en: 'Export RetikzTexError and tighten diagnostics' },
              content: {
                zh: '包根补导 `RetikzTexError` 与 `RetikzTexErrorCode`，消除字形变换重复解析并收敛诊断类型定义。',
                en: 'Exports `RetikzTexError` and `RetikzTexErrorCode` from the root entry, removes duplicate glyph-transform parsing, and tightens diagnostic types.',
              },
            },
          ],
        },
        {
          version: 'alpha.8',
          date: '2026-12-02',
          summary: { zh: '公式字形描边', en: 'Formula glyph strokes' },
          items: [
            {
              label: { zh: '公式字形描边', en: 'Formula glyph strokes' },
              content: {
                zh: '转换 MathJax SVG 时保留字形描边的虚线、偏移、端帽与连接样式。',
                en: 'MathJax SVG conversion preserves glyph stroke dashes, dash offsets, line caps and joins.',
              },
            },
          ],
        },
        {
          version: 'alpha.7',
          date: '2026-11-19',
          summary: { zh: 'TeX 选项类型更名', en: 'TeX options type renamed' },
          items: [
            {
              label: { zh: 'TeX 选项类型更名', en: 'TeX options type renamed' },
              content: {
                zh: '将 LowerTexOptions 导入改为 TexLoweringOptions；公式转换继续使用 createLowerTex 或 createMathJaxLowerTex。',
                en: 'Rename LowerTexOptions imports to TexLoweringOptions. Continue to use createLowerTex or createMathJaxLowerTex for formula conversion.',
              },
            },
          ],
        },
        {
          version: 'alpha.6',
          date: '2026-10-08',
          summary: {
            zh: '发布组同步',
            en: 'Release-group alignment',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：MathJax 枚举类型命名',
                en: 'BREAKING: MathJax enum type names',
              },
              content: {
                zh: '`MathJaxProfileValue` / `MathJaxExtensionValue` 改为 `MathJaxProfile` / `MathJaxExtension`，类型与常量共用名称；更新类型导入，公式渲染与 profile 值保持不变。',
                en: '`MathJaxProfileValue` / `MathJaxExtensionValue` become `MathJaxProfile` / `MathJaxExtension`, sharing the constant names. Update type imports; formula rendering and profile values are unchanged.',
              },
            },
            {
              label: {
                zh: '发布组同步',
                en: 'Release-group alignment',
              },
              content: {
                zh: '随所属发布组同步发布，更新内部依赖及共享契约消费。',
                en: 'Released with its release group, aligning internal dependencies and shared contract consumption.',
              },
            },
          ],
        },
        {
          version: 'alpha.5',
          date: '2026-09-22',
          summary: {
            zh: '随 Kernel 发布组同步版本；公式能力保持不变。',
            en: 'Version alignment with the Kernel release group; formula capabilities are unchanged.',
          },
          items: [],
        },
        {
          version: 'alpha.4',
          date: '2026-09-14',
          summary: {
            zh: '同步 Kernel 契约与运行环境。',
            en: 'Aligns with Kernel contracts and runtime requirements.',
          },
          items: [
            {
              label: { zh: 'Node.js 22', en: 'Node.js 22' },
              content: {
                zh: '最低 Node.js 版本调整为 22.12.0。',
                en: 'The minimum Node.js version is now 22.12.0.',
              },
            },
          ],
        },
        {
          version: 'alpha.3',
          date: '2026-08-28',
          summary: {
            zh: '随 Kernel release group lockstep 升级；不新增 TeX 能力。',
            en: 'Version-only alignment with the Kernel release group; no new TeX capabilities.',
          },
          items: [],
        },
        {
          version: 'alpha.2',
          date: '2026-08-04',
          summary: {
            zh: '随 Kernel release group lockstep 升级；不新增 TeX 能力。',
            en: 'Version-only alignment with the Kernel release group; no new TeX capabilities.',
          },
          items: [],
        },
        {
          version: 'alpha.1',
          date: '2026-07-26',
          summary: {
            zh: '交付 MathJax profile、9 个公开扩展、多路径 SVG paint lowering、诊断/cache/factory 与 React 生命周期；默认采用 base profile。',
            en: 'Ships MathJax profiles, nine public extensions, multi-path SVG paint lowering, diagnostics, caching, factory APIs, and React lifecycle handling; the default is the base profile.',
          },
          items: [],
        },
      ],
    },
  ],
};
