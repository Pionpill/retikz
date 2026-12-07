import type { Release } from '../types';

/** Extension 首个 alpha 版本的变更 */
export const extensionV01: Release = {
  minor: 'v0.1',
  stableDate: null,
  packages: [
    {
      pkg: '@retikz/extension',
      version: 'v0.1',
      description: {
        zh: '官方节点形状、箭头、裁剪、流带定义与动画预设，统一从包根按需导入。',
        en: 'Optional node shapes, arrows, clips, ribbons, and animation presets, all imported from the package root.',
      },
      highlights: [
        {
          label: {
            zh: 'BREAKING：流带标签迁入 kindOptions.label',
            en: 'BREAKING: Ribbon centerline labels under kindOptions.label',
          },
          content: {
            zh: 'Ribbon 中心线标签改由 kindOptions.label 持有，支持单个对象或非空数组并独立设置 placement（inside / outside），顶层 Path.label 不再接受；同时支持与 start.label / end.label 共存。',
            en: 'Ribbon centerline labels now live under kindOptions.label, accepting a single label or non-empty array with independent inside / outside placement. Top-level Path.label is no longer accepted, while start.label / end.label coexist cleanly.',
          },
        },
        {
          label: {
            zh: 'BREAKING：内置名称、错误码与极坐标类型统一',
            en: 'BREAKING: Builtin names, error codes, and polar type alignment',
          },
          content: {
            zh: '内置名称常量统一为 BuiltinXxx 命名（BuiltinExtensionShapeName、BuiltinExtensionArrowName、BuiltinRibbonCap、BuiltinRibbonWidthProfile）；RetikzExtensionErrorCode 按包边界收敛；Ribbon 方向类型同步使用 IRPolarPosition，路径裁剪命令采用公开导出的 PathClipCommandSchema。',
            en: 'Built-in name constants align on BuiltinXxx naming (BuiltinExtensionShapeName, BuiltinExtensionArrowName, BuiltinRibbonCap, BuiltinRibbonWidthProfile). RetikzExtensionErrorCode aligns with package boundaries, Ribbon directions use IRPolarPosition, and path clips validate against exported PathClipCommandSchema.',
          },
        },
        {
          label: { zh: '流带端帽校验与几何采样修复', en: 'Ribbon cap validation and sampling fixes' },
          content: {
            zh: '修正流带端点宽度与方向校验并简化几何采样；按旋转后的弧端点和包络校验圆弧与自定义端帽，避免旋转或非零偏移场景下的误判。',
            en: 'Fixes Ribbon endpoint width and direction validation while simplifying geometric sampling, and validates arc and custom caps against rotated arc endpoints and envelopes.',
          },
        },
        {
          label: { zh: '流带端点标签', en: 'Ribbon endpoint labels' },
          content: {
            zh: 'start.label / end.label 直接复用 Kernel BoundaryLabelSchema，支持多行、富文本、字体与颜色继承，以及 none / radial / tangent / 数值旋转。位置由最终端帽曲线的外向支撑线决定，内置与自定义端帽使用同一规则；可与中心线 kindOptions.label 共存，并统一响应 Path.rotate / scale。',
            en: 'start.label / end.label directly reuse Kernel BoundaryLabelSchema, with multiline and rich text, inherited fonts and colors, and none / radial / tangent / numeric rotation. Position derives from the final cap curve support line, using the same rule for builtin and custom caps. Endpoint labels coexist with the centerline kindOptions.label; all ribbon geometry and labels respond to Path.rotate / scale together.',
          },
        },
        {
          label: { zh: '流带端面与端帽', en: 'Ribbon sections and caps' },
          content: {
            zh: 'start.direction / end.direction 独立控制端面轴线，支持角度、非零向量和极坐标，默认 auto 取中心线法线；不改变中心线走向。中心线标签仍沿中心线切线，端帽及端帽标签跟随最终端面。侧边默认采用弧长采样与 Math 过点曲线，端帽独立连接。自定义端帽与内置端帽共用 Definition；arc 使用局部圆心与弦宽。宽度改用 kind 区分的 fixed/taper/stops/profile 对象，各分支有独立 Schema；移除数值 width、start.width/end.width 和顶层 interpolation。迁移时将 samples 改为 sampling，将字符串 cap 改为 { name, params }，provider 数组参数改为 { profiles, caps }，并重新核对旧 direction 和 arc 圆心。boundary 保留原曲线且不接受采样或端帽配置。',
            en: 'start.direction / end.direction independently control the section axes with angles, nonzero vectors, or polar coordinates; auto defaults to the centerline normal without rerouting the centerline. Centerline labels retain the centerline tangent; caps and cap labels follow the final sections. Sides use arc-length sampling and Math through-point curves, with independent cap joins. Custom and builtin caps share a Definition; arc uses a local center and chord width. Widths now use fixed/taper/stops/profile objects discriminated by kind, each with an independent schema. Numeric width, start.width/end.width, and top-level interpolation are removed. Replace samples with sampling, string caps with { name, params }, and provider array arguments with { profiles, caps }; reinterpret existing direction and arc centers. Boundary mode preserves authored curves and rejects sampling or cap options.',
          },
        },
        {
          label: { zh: '独立官方扩展包', en: 'Independent official extension package' },
          content: {
            zh: '原 Standard 扩展子入口迁至 @retikz/extension 根入口。集合与名称常量采用 Extension 前缀，扩展错误使用 RetikzExtensionError；绘图输入、注册 key 与渲染行为保持不变。所有包和文档消费者同步迁移，不保留旧入口或别名。',
            en: 'Standard provider subpaths move to the @retikz/extension root. Collections and name constants use the Extension prefix; extension errors use RetikzExtensionError. Drawing inputs, registration keys, and rendering behavior are unchanged. Package and docs consumers migrate together, with no old entry points or aliases.',
          },
        },
        {
          label: { zh: '动画效果预设', en: 'Animation effect presets' },
          content: {
            zh: 'grow、growUp、pulse、spin、flash、blink、wiggle 及专属选项统一从 Extension 根入口导入，替代原 Core 效果预设入口。Core 保留基础预设与通用轨道工具；效果默认值、已保存轨道 JSON 和播放机制不变。',
            en: 'Import grow, growUp, pulse, spin, flash, blink, wiggle and their options from the Extension root instead of their former Core entry. Core retains basic presets and track utilities; defaults, saved track JSON, and playback are unchanged.',
          },
        },
      ],
      subVersions: [
        {
          version: 'alpha.3',
          date: '2026-12-04',
          summary: {
            zh: 'BREAKING：流带标签迁入 kindOptions.label；内置名称、错误码与 IRPolarPosition 统一；PathClipCommandSchema 独立导出；流带端帽与采样修复',
            en: 'BREAKING: Ribbon labels move to kindOptions.label; BuiltinXxx, error code, and IRPolarPosition alignment; exported PathClipCommandSchema; Ribbon cap and sampling fixes',
          },
          items: [
            {
              label: {
                zh: 'BREAKING：流带标签迁入 kindOptions.label',
                en: 'BREAKING: Ribbon centerline labels under kindOptions.label',
              },
              content: {
                zh: 'Ribbon 中心线标签改由 kindOptions.label 持有，支持单个对象或非空数组并独立设置 placement（inside / outside），顶层 Path.label 不再接受；同步对齐通用路径标签 side="center" 居中语义。',
                en: 'Ribbon centerline labels move to kindOptions.label, accepting a single label or non-empty array with independent inside / outside placement. Top-level Path.label is rejected, aligning with generic path label side="center" centering.',
              },
            },
            {
              label: {
                zh: 'BREAKING：内置名称、错误码与极坐标类型统一',
                en: 'BREAKING: Builtin names, error codes, and IRPolarPosition alignment',
              },
              content: {
                zh: '内置名称常量统一为 BuiltinExtensionShapeName、BuiltinExtensionArrowName、BuiltinRibbonCap 与 BuiltinRibbonWidthProfile；RetikzExtensionErrorCode 按模块统一错误码；Ribbon 极坐标方向同步改用 IRPolarPosition；路径裁剪输入命令由独立导出的 PathClipCommandSchema 校验。',
                en: 'Built-in name constants standardize on BuiltinExtensionShapeName, BuiltinExtensionArrowName, BuiltinRibbonCap, and BuiltinRibbonWidthProfile. RetikzExtensionErrorCode aligns across packages, Ribbon polar directions adopt IRPolarPosition, and path clip inputs validate with exported PathClipCommandSchema.',
              },
            },
            {
              label: {
                zh: '流带端帽校验与几何采样修复',
                en: 'Ribbon cap validation and sampling fixes',
              },
              content: {
                zh: '修正流带端点宽度与方向校验并简化几何采样；按旋转后的弧端点和包络校验 Ribbon 端帽；适配 Kernel 统一绘制属性、渐进式透明度及新版元素编译上下文。',
                en: 'Fixes Ribbon endpoint width and direction validation while simplifying geometric sampling, validates Ribbon caps against rotated arc endpoints and envelopes, and adapts to updated Core paint, opacity, and compile-context contracts.',
              },
            },
          ],
        },
        {
          version: 'alpha.2',
          date: '2026-10-08',
          summary: {
            zh: '流带端点标签；流带端面与端帽',
            en: 'Ribbon endpoint labels; Ribbon sections and caps',
          },
          items: [
            {
              label: {
                zh: '流带端点标签',
                en: 'Ribbon endpoint labels',
              },
              content: {
                zh: 'start.label / end.label 直接复用 Kernel BoundaryLabelSchema，支持多行、富文本、字体与颜色继承，以及 none / radial / tangent / 数值旋转。位置由最终端帽曲线的外向支撑线决定，内置与自定义端帽使用同一规则；可与中心线 kindOptions.label 共存，并统一响应 Path.rotate / scale。',
                en: 'start.label / end.label directly reuse Kernel BoundaryLabelSchema, with multiline and rich text, inherited fonts and colors, and none / radial / tangent / numeric rotation. Position derives from the final cap curve support line, using the same rule for builtin and custom caps. Endpoint labels coexist with the centerline kindOptions.label; all ribbon geometry and labels respond to Path.rotate / scale together.',
              },
            },
            {
              label: {
                zh: '流带端面与端帽',
                en: 'Ribbon sections and caps',
              },
              content: {
                zh: 'start.direction / end.direction 独立控制端面轴线，支持角度、非零向量和极坐标，默认 auto 取中心线法线；不改变中心线走向。中心线标签仍沿中心线切线，端帽及端帽标签跟随最终端面。侧边默认采用弧长采样与 Math 过点曲线，端帽独立连接。自定义端帽与内置端帽共用 Definition；arc 使用局部圆心与弦宽。宽度改用 kind 区分的 fixed/taper/stops/profile 对象，各分支有独立 Schema；移除数值 width、start.width/end.width 和顶层 interpolation。迁移时将 samples 改为 sampling，将字符串 cap 改为 { name, params }，provider 数组参数改为 { profiles, caps }，并重新核对旧 direction 和 arc 圆心。boundary 保留原曲线且不接受采样或端帽配置。',
                en: 'start.direction / end.direction independently control the section axes with angles, nonzero vectors, or polar coordinates; auto defaults to the centerline normal without rerouting the centerline. Centerline labels retain the centerline tangent; caps and cap labels follow the final sections. Sides use arc-length sampling and Math through-point curves, with independent cap joins. Custom and builtin caps share a Definition; arc uses a local center and chord width. Widths now use fixed/taper/stops/profile objects discriminated by kind, each with an independent schema. Numeric width, start.width/end.width, and top-level interpolation are removed. Replace samples with sampling, string caps with { name, params }, and provider array arguments with { profiles, caps }; reinterpret existing direction and arc centers. Boundary mode preserves authored curves and rejects sampling or cap options.',
              },
            },
          ],
        },
        {
          version: 'alpha.1',
          date: '2026-09-22',
          summary: {
            zh: '首次提供独立的官方节点形状、箭头、裁剪、Ribbon 与动画效果预设；依赖 Kernel 0.5.0-alpha.5，统一根入口，不自动注册，无独立 React / Vanilla 适配包。',
            en: 'Introduces independent official node shapes, arrows, clips, Ribbon, and animation effect presets. Depends on Kernel 0.5.0-alpha.5, with one root entry, no automatic registration, and no separate React or Vanilla adapters.',
          },
          items: [],
        },
      ],
    },
  ],
};
