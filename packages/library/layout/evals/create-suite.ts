import { toJSONSchema } from 'zod';
import type { ZodType, input } from 'zod';

import { buildSchemaEvalPrompt, gradeSchemaAnswer } from '../../../../scripts/evals';
import type { SchemaEvalCase, SchemaEvalContract } from '../../../../scripts/evals';
import { projectLayoutAnswer } from './projection';
import type { OptionalLayoutDefault } from './projection';

/** 反例只替换题中一个语义关系，不进入模型提示。 */
type LayoutAnswer<T> = SchemaEvalCase<T> & { optionalDefaults?: Array<OptionalLayoutDefault> };
export type LayoutCase<T> = LayoutAnswer<T> & { wrong: Partial<T> };

export function createLayoutSuite<S extends ZodType>(
  schema: S,
  cases: Array<LayoutCase<NoInfer<input<S>>>>,
  project: SchemaEvalContract['project'] = value => value,
) {
  const contract = toJSONSchema(schema, { io: 'input', reused: 'ref' });
  return {
    schema,
    cases,
    contract,
    prompt: (item: LayoutCase<input<S>>) =>
      buildSchemaEvalPrompt(
        contract,
        item,
        '输出一个完整的稀疏 Layout JSON。仅写题设要求的配置，保留指定写法、子图元和顺序。',
      ),
    grade: (item: LayoutAnswer<input<S>>, answer: string) =>
      gradeSchemaAnswer(item, answer, {
        validate: value => {
          const parsed = schema.safeParse(value);
          return parsed.success ? [] : parsed.error.issues.map(i => i.path.join('.') + ': ' + i.message);
        },
        project: (value, reference) => project(projectLayoutAnswer(value, reference, item.optionalDefaults), reference),
        isDiscriminator: path => /\.(kind|type|namespace)$/.test(path),
      }),
  };
}
