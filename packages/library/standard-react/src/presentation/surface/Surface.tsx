import type { ReactInputEmbedContext } from '@retikz/react';
import { convertReactToInputScene } from '@retikz/react';
import type { InputSurface } from '@retikz/standard-vanilla/presentation';
import { surfaceInputEmbedAdapter } from '@retikz/standard-vanilla/presentation';
import type { IRSurface } from '@retikz/standard/presentation';
import { RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import type { FC, ReactNode } from 'react';

import { StandardDisplayName } from '../../display-name';
import type { StandardEmbeddableComponent } from '../../embeddable-component';

/**
 * 承托面板组件 `Surface` 的属性配置
 * @description 继承 `@retikz/standard/presentation` 的 `IRSurface`（内边距、背景填充、边框描边、圆角半径、溢出裁剪与作用域属性），并将底层 `child` 槽位映射为必须包含单个合法绘图元素的 React `children`
 */
export type SurfaceProps = Omit<IRSurface, 'namespace' | 'type' | 'child'> & {
  /** 被承托面板包裹的单个绘图子元素，支持核心图元、语法糖或高层复合组件 */
  children: ReactNode;
};

/**
 * 收集 `Surface` 的唯一子元素并组装为标准库承托面板输入结构
 * @param props `Surface` 元素上声明的原始属性对象
 * @param context 当前嵌入节点的场景收集上下文，用于为子元素生成稳定的嵌套标识前缀
 * @returns 可交由 `surfaceInputEmbedAdapter` 降级的 `InputSurface` 数据
 * @throws `RetikzStandardError` 当 `children` 转换结果不恰好包含一个绘图子节点时抛出
 */
const createSurfaceInput = (props: Readonly<Record<string, unknown>>, context: ReactInputEmbedContext) => {
  const { children, ...input } = props as SurfaceProps;
  const childInput = convertReactToInputScene(children, { embedIdPrefix: `${context.id}:child` });
  const childrenInput = childInput.children;
  if (childrenInput.length !== 1) {
    throw new RetikzStandardError({
      code: RetikzStandardErrorCode.AuthoringInvalid,
      message: 'Surface children must contain exactly one authoring child.',
      details: { childCount: childrenInput.length, component: 'Surface' },
    });
  }

  const inputProps: InputSurface = {
    ...input,
    child: childrenInput[0],
  };

  return inputProps;
};

const SurfaceComponent: FC<SurfaceProps> = () => null;

/**
 * 为单个子画布或图元提供背景填充、边框描边、内边距、圆角与溢出裁剪包装的承托面板组件
 * @description 对应 `@retikz/standard/presentation` 的 `surface` 复合图元，要求 `children` 恰好解析为单个绘图子元素
 */
export const Surface = SurfaceComponent as StandardEmbeddableComponent<SurfaceProps>;

Surface.displayName = StandardDisplayName.Surface;
Surface.isTier2Embeddable = true;
Surface.inputEmbedAdapter = surfaceInputEmbedAdapter;
Surface.createInputEmbedProps = createSurfaceInput;
