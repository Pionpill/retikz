import type { Lang } from '@/i18n';

export const coreLayersI18n = {
  zh: {
    baseGroup: '底层支撑',
    contractGroup: '核心契约',
    compileGroup: '编译阶段',
    error: ['错误与诊断', 'RetikzCoreError · 错误码'],
    shared: ['绘图几何工具', 'Anchor · 盒/轮廓 · 主题色'],
    schemas: ['IR 与 Schema', '可序列化声明 · Zod 校验'],
    contract: ['能力与产物契约', 'Definition · Provider · Scene'],
    providers: ['内置能力装配', '内置定义 · 注册表构建'],
    resolve: ['声明解析', '继承 · Theme · Canonical'],
    compile: ['元素编译', 'Coordinate · Node · Path · Scope'],
  },
  en: {
    baseGroup: 'Foundations',
    contractGroup: 'Core Contracts',
    compileGroup: 'Compilation',
    error: ['Errors & Diagnostics', 'RetikzCoreError · error codes'],
    shared: ['Drawing Geometry', 'Anchor · rect/contour · theme colors'],
    schemas: ['IR & Schemas', 'Serializable IR · Zod validation'],
    contract: ['Capability & Scene Contracts', 'Definition · Provider · Scene'],
    providers: ['Built-in Assembly', 'Built-in defs · registry builder'],
    resolve: ['Declaration Resolution', 'Inheritance · Theme · Canonical'],
    compile: ['Element Compilation', 'Coordinate · Node · Path · Scope'],
  },
} as const satisfies Record<Lang, Record<string, string | readonly [string, string]>>;
