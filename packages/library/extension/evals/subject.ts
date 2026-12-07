import type { JsonValue } from '@retikz/foundation';
import { toJSONSchema } from 'zod';
import type { ZodType } from 'zod';

import { buildSchemaEvalPrompt, gradeSchemaAnswer } from '../../../../scripts/evals';
import type { SchemaEvalCase, SchemaEvalContract } from '../../../../scripts/evals';

export type Task = SchemaEvalCase<JsonValue>;
export function subject<T>(
  schema: ZodType<T>,
  cases: Array<Task>,
  options: {
    project?: SchemaEvalContract['project'];
    validateBindings?: (input: T) => void;
  } = {},
) {
  const contract = toJSONSchema(schema, { io: 'input', reused: 'ref' });
  return {
    schema,
    contract,
    cases,
    prompt: (item: Task) =>
      buildSchemaEvalPrompt(
        contract,
        item,
        '按完整输入契约回答，只输出一个 JSON 值。保留指定的表示、顺序与局部覆盖；没有要求的配置省略。',
      ),
    grade: (item: Task, answer: string) =>
      gradeSchemaAnswer(item, answer, {
        validate: input => {
          const result = schema.safeParse(input);
          if (!result.success) return result.error.issues.map(issue => issue.path.join('.') + ': ' + issue.message);
          try {
            options.validateBindings?.(result.data);
            return [];
          } catch (error) {
            return [String(error)];
          }
        },
        project: options.project ?? (input => input),
        isDiscriminator: path => /\.(type|kind|name|mode)$/.test(path),
      }),
  };
}
