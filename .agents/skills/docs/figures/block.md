# 结构块与代码实体图（Block / Code Entities）

用于展示**代码级结构与带分区字段连线的契约图**：TypeScript 类型、类成员、对象/实例快照、函数签名与主体逻辑，以及多分区结构块。MDX 预览设 `type="illustration"`。

## 两层组件选型

- **代码实体与自定义分区块统一来自 `@retikz/standard-react/block`**：
  - 语义代码实体：`TypeBlock`、`ClassBlock`、`ObjectBlock`、`InstanceBlock`、`FunctionBlock`；
    - `TypeBlock`：类型别名、接口、泛型参数、属性与方法签名。默认按 `attributes`（属性）和 `methods`（方法/回调）拆分结构表达，不用 `definition`（仅无法拆结构的纯别名/表达式时才用 `definition`，且 `definition` 与结构字段互斥）；联合类型分行展示时，**首个分支前不加 `|`**，从第二个分支起前导 `| `；方法与回调签名统一使用**箭头函数式声明**（`(...) => ReturnType`，可在 `methods` 中直接写字符串如 `'toLocal(world: IRPosition) => IRPosition'`），且**不允许省略参数类型**；
    - `ClassBlock`：类定义（静态/实例属性、构造函数、可见性修饰符与方法）；
    - `ObjectBlock` / `InstanceBlock`：对象字面量或运行期实例字段快照；
    - `FunctionBlock`：函数名、泛型、参数列表（`params`）、返回值（字符串、`{ id, text }` 或 `returns={{ fields: [{ id, name, type }] }}`）与逻辑体（`body` 支持字符串行或嵌入绘图）。
  - 自定义分区块：根容器 `Block`，按需组合 `BlockHeader` / `BlockContent` / `BlockFooter`、`BlockTitle` / `BlockDescription`、`BlockField`，以及语义分区 `BlockSection`、`BlockInputSection`、`BlockOutputSection`、`BlockLogicSection`、`BlockPropertySection`、`BlockMethodSection`、`BlockConstructorSection`。

## 布局与字段连线

- **宽度与高度控制**：并列或多个实体块显式设 `size={{ x: { kind: 'fixed', value } }}`（常配 `@retikz/layout-react` 的 `FlexLayout` 排列），按 **10px 挡位**（如 `230`、`240`、`250`、`280`、`300`）在截图 review 后逐卡收紧优化，一般不超过 `300`px；尽量让 `BlockField` 的 `label` 与 `value` 靠近默认 `8px` 间距，严格避免卡片过宽导致列间大片空白，允许适度换行换取紧凑排版。当输入侧有 3 张卡（如主输入 + Context + Prepared）时，优先 3 列横排把整图高度压在 `xxxl`（`≤ 600px`）内，避免两列叠高超限；卡片含长驼峰类型名导致右缘溢出时，对该分区设 `sectionFieldDirections={{ attributes: 'column' }}`。
- **分区标题精简与自定义**：Block 少于 3 个 section 时不显示 section title（代码实体设 `hiddenSectionTitles`；基础 `BlockSection` 省略 `title` 或设 `hideTitle`）；需要改写默认英文分区标题时，代码实体用 `sectionTitles={{ params: '...', body: '...' }}`，基础 `BlockSection` 用 `title`；分区末尾附注统一用 `footnote`（代码实体用 `sectionFootnotes`，默认 12px 灰色），一般仅用于逻辑分区（如 `Body` 说明伪代码出处），常规属性与函数/方法分区不需要附注；方法与构造分区默认上下排布（名称在上、签名在下），其余分区默认左右 `1:2`，均可由 `fieldDirection` / `sectionFieldDirections` 手动切换 `'row' | 'column'`。
- **字段首行与分区连线**：
  - 给具体字段（`attributes` / `params` / `returns.fields` / `BlockField`）设置唯一 `id`，外部连线使用 **`anchor: 'in'`（左入口）或 `anchor: 'out'`（右出口）** 自动对准字段首行中线并计入分区水平 padding 外扩（不要误用整行中点的 `left` / `right`）；
  - 给整块分区连线时用 `sectionIds={{ body: '...' }}` 或分区 `id` 搭配 `left` / `right`；连整张卡片则直接引用 Block `id`；
  - 连线 `<Draw>` / `<Path>` 统一使用灰色（`style={{ stroke: 'gray' }}`），连线文本标签默认置于 `midway`（`position: 'midway'`，可配 `side: 'center'` 自动断线避让）。
- **信息克制**：每块只保留当前章节正在讨论的关键字段与签名，不把整份源码类型原封不动搬进图里。
- **伪代码与省略备注**：函数逻辑一般用伪代码表达即可，不必与源码逐行一致；当数据结构、输入输出或逻辑体做了省略、精简或伪代码改写时，通过 `sectionTitles` 统一写成 `xxx (备注)`（`xxx` 保留原英文分区名，括号内备注统一用英文全小写、不翻译）：
  - `part`：表示只是部分，一般用于数据结构与输入输出，例如 `Params (part)`；
  - `pseudo`：表示伪代码，一般用于逻辑体，例如 `Body (pseudo)`。
