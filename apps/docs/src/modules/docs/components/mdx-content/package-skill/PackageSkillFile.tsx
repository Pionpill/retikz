import type { FC } from 'react';

import cliPackagesRef from '../../../../../../../../packages/_tooling/cli/skills/retikz/references/packages.md?raw';
import cliSkill from '../../../../../../../../packages/_tooling/cli/skills/retikz/SKILL.md?raw';
import coreManifest from '../../../../../../../../packages/kernel/core/skills/retikz-core/manifest.json?raw';
import coreSkill from '../../../../../../../../packages/kernel/core/skills/retikz-core/SKILL.md?raw';
import { CodeBlock } from '../../highlight-code';

type SkillFileEntry = {
  lang: string;
  content: string;
};

const SKILL_FILES = {
  'retikz-core': {
    'SKILL.md': { lang: 'markdown', content: coreSkill },
    'manifest.json': { lang: 'json', content: coreManifest },
  },
  retikz: {
    'SKILL.md': { lang: 'markdown', content: cliSkill },
    'references/packages.md': { lang: 'markdown', content: cliPackagesRef },
  },
} as const satisfies Record<string, Record<string, SkillFileEntry>>;

/** 受支持的随包 Skill 名称 */
export type PackageSkillName = keyof typeof SKILL_FILES;

export type PackageSkillFileProps = {
  /** 随包 Skill 目录名（如 `retikz-core`、`retikz`） */
  skill: PackageSkillName;
  /** Skill 目录内的相对文件路径（如 `SKILL.md`、`manifest.json`） */
  file: string;
};

/** 直接按源码真源渲染随包分发的 Skill 文件，不复制正文 */
export const PackageSkillFile: FC<PackageSkillFileProps> = ({ skill, file }) => {
  const files = SKILL_FILES[skill] as Record<string, SkillFileEntry | undefined>;
  const entry = files[file];
  if (!entry) {
    return (
      <pre className="my-6 rounded-lg border border-destructive/40 bg-destructive/5 p-4 text-sm text-destructive">
        {`Skill file not found: ${skill}/${file}`}
      </pre>
    );
  }

  return <CodeBlock lang={entry.lang} code={entry.content} />;
};
