import { flexLayout } from '@retikz/layout-vanilla';
import { bindBlockColor, createBlockBuilders } from '@retikz/standard/block';
import type { IRSurface } from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbedAdapter } from '@retikz/vanilla';

import type { InputSurface } from '../presentation/surface';
import { surface, surfaceInputEmbedAdapter } from '../presentation/surface';

export const blockSurfaceAdapter: InputEmbedAdapter<InputSurface & { color: string }> = {
  kind: 'standard.blockSurface',
  lower({ color, ...props }, context) {
    const contribution = surfaceInputEmbedAdapter.lower(props, context);
    const surfaceNode = contribution.node as IRSurface;
    return { ...contribution, node: { ...surfaceNode, child: bindBlockColor(surfaceNode.child, color) } };
  },
};

/** 通过原有 Surface / Layout adapter 收集嵌套 child 的 provider 和运行时输入。 */
export const {
  block,
  blockHeader,
  blockContent,
  blockFooter,
  blockTitle,
  blockDescription,
  blockSection,
  blockField,
  blockInputSection,
  blockOutputSection,
  blockLogicSection,
  blockConstructorSection,
  blockMethodSection,
  blockPropertySection,
} = createBlockBuilders<InputChild>({
  node: node => node,
  blockSurface: props => embed({ adapter: blockSurfaceAdapter, id: props.id, props }),
  surface,
  flex: flexLayout,
});
