/** 分类顺序比较器可读取的当前类别集合 */
export type FieldOrderContext = Readonly<{
  /** 去重后的有效类别列表，按首次出现顺序排列 */
  values: ReadonlyArray<string | number>;
}>;

/** 运行时分类排序定义，仅在运行时注册使用，不写入 JSON IR */
export type FieldOrderDefinition = Readonly<{
  /** 排序规则的唯一名称，对应字段声明中的 `order` */
  name: string;
  /** 比较两个类别的顺序；返回负数表示 `a` 在前、正数表示 `b` 在前、`0` 表示顺序等价（不会合并类别） */
  compare: (a: string | number, b: string | number, context: FieldOrderContext) => number;
}>;

/**
 * 定义一条可注册的分类排序规则
 * @param definition 具名分类比较器，须保持纯计算并返回有限数值
 * @returns 原样返回传入的定义对象，不会自动注册
 */
export const defineFieldOrder = (definition: FieldOrderDefinition): FieldOrderDefinition => definition;
