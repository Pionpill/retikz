import { pathClipProvider } from '@retikz/extension';
import type { PropertyPath } from '@retikz/foundation';
import { flexLayoutProvider, gridLayoutProvider } from '@retikz/layout';
import { createBlock, blockProviders, mapBlockChildren, createBlockBuilders } from '@retikz/standard/block';
import type { BlockPart } from '@retikz/standard/block';
import { surfaceProvider, RetikzStandardError, RetikzStandardErrorCode } from '@retikz/standard/presentation';
import { embed } from '@retikz/vanilla';
import type { InputChild, InputEmbedAdapter } from '@retikz/vanilla';

export const blockInputEmbedAdapter: InputEmbedAdapter<BlockPart<InputChild>> = {
  kind: 'standard.block',
  lower(part, context) {
    if (!context.normalizeChildren)
      throw new RetikzStandardError({
        code: RetikzStandardErrorCode.AuthoringInvalid,
        message: 'Block requires scene child normalization.',
        details: { type: part.type },
      });
    const children: Array<InputChild> = [];
    const paths: Array<PropertyPath> = [];
    const slots = mapBlockChildren(part, (child, path) => {
      paths.push(path);
      return children.push(child) - 1;
    });
    const normalized = context.normalizeChildren(children);
    const node = createBlock(mapBlockChildren(slots, i => normalized.children[i]));
    return {
      node,
      providerDependencies: {
        roots: [...blockProviders.map(provider => provider.key), ...normalized.providerDependencies.roots],
        providers: [
          ...blockProviders,
          surfaceProvider,
          flexLayoutProvider,
          gridLayoutProvider,
          pathClipProvider,
          ...normalized.providerDependencies.providers,
        ],
      },
      runtimeInputs: normalized.runtimeInputs?.map(binding => ({
        ...binding,
        path: [...paths[Number(binding.path[0])], ...binding.path.slice(1)],
      })),
      authoringSites: normalized.authoringSites,
    };
  },
};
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
} = createBlockBuilders((props: BlockPart<InputChild>) =>
  embed({ adapter: blockInputEmbedAdapter, props, id: props.id }),
);

export * from './code-entities';
