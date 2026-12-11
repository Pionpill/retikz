import { TableBorderContributionSchema } from '../../../contract/manifest';
import { resolveCanonicalTableBorderAtoms } from './atom-resolution';
import type { CompiledTableBorderAtom, TableBorderAtom } from './types';

/**
 * 校验原子边段的全部贡献记录，再按规范冲突规则解析各边段胜出项
 *
 * @param atoms 待校验并解析的原子边段列表
 * @returns 已递归冻结的原子边段解析结果
 */
export const resolveTableBorderAtoms = (
  atoms: ReadonlyArray<TableBorderAtom>,
): ReadonlyArray<CompiledTableBorderAtom> =>
  resolveCanonicalTableBorderAtoms(
    atoms.map(atom => ({
      ...atom,
      contributors: atom.contributors.map(contribution => TableBorderContributionSchema.parse(contribution)),
    })),
  );
