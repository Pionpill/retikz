import type { Lang } from '@/i18n';

import cliPackagesRef from '../../../../../../../../packages/_tooling/cli/skills/retikz/references/packages.md?raw';
import cliSkill from '../../../../../../../../packages/_tooling/cli/skills/retikz/SKILL.md?raw';
import corePathStepsExample from '../../../../../../../../packages/kernel/core/skills/retikz-core/examples/path-steps.json?raw';
import coreShowcaseExample from '../../../../../../../../packages/kernel/core/skills/retikz-core/examples/showcase.json?raw';
import coreManifest from '../../../../../../../../packages/kernel/core/skills/retikz-core/manifest.json?raw';
import coreGenerator from '../../../../../../../../packages/kernel/core/skills/retikz-core/scripts/generate-scene.js?raw';
import coreSkill from '../../../../../../../../packages/kernel/core/skills/retikz-core/SKILL.md?raw';
import type { SkillEntry, SkillLocalizedText, SkillTreeNode } from './types';

/** 提取 YAML frontmatter 中的简单键值对（name / description） */
const parseFrontmatter = (raw: string): { name?: string; description?: string } => {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};

  const result: { name?: string; description?: string } = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^(name|description):\s*(.+?)\s*$/);
    if (!field) continue;
    const value = field[2].replace(/^['"]|['"]$/g, '');
    if (field[1] === 'name') result.name = value;
    else result.description = value;
  }

  return result;
};

const createSkillMarkdownEntry = (
  id: string,
  packagePath: string,
  content: string,
  fallbackTitle: string,
  zhDescription: string,
  fallbackEnDescription: string,
): SkillEntry => {
  const meta = parseFrontmatter(content);

  return {
    id,
    kind: 'skill',
    packagePath,
    format: 'markdown',
    title: meta.name ?? fallbackTitle,
    description: {
      zh: zhDescription,
      en: meta.description ?? fallbackEnDescription,
    },
    content,
  };
};

/** 随包 Skill 目录真源映射，直接从仓库包内文件加载 */
export const PACKAGE_SKILLS = {
  'retikz-core': [
    createSkillMarkdownEntry(
      'SKILL.md',
      '@retikz/core/skills/retikz-core/SKILL.md',
      coreSkill,
      'retikz-core',
      '不依赖前端框架或图表提供方，直接用节点、坐标、路径与作用域绘制 Kernel JSON 场景。',
      'Draw a Kernel JSON scene with nodes, coordinates, paths and scopes, without a framework or diagram provider.',
    ),
    {
      id: 'manifest.json',
      kind: 'manifest',
      packagePath: '@retikz/core/skills/retikz-core/manifest.json',
      format: 'json',
      title: 'manifest.json',
      description: {
        zh: '声明 @retikz/core 可查询的 5 个核心 IR 组件清单（scene、scope、node、coordinate、path）及其对应 Zod Schema 导出名。',
        en: 'Catalog of the 5 queryable @retikz/core IR components (scene, scope, node, coordinate, path) and their Zod schema export names.',
      },
      content: coreManifest,
    },
    {
      id: 'examples/path-steps.json',
      kind: 'example',
      packagePath: '@retikz/core/skills/retikz-core/examples/path-steps.json',
      format: 'json',
      title: 'path-steps.json',
      description: {
        zh: '演示 path.children 按绘制顺序组合 move、line、curve、cubic 与 cycle 绘制闭合填充轮廓。',
        en: 'Filled closed outline combining move, line, quadratic curve, cubic Bézier, and cycle path steps in drawing order.',
      },
      content: corePathStepsExample,
    },
    {
      id: 'examples/showcase.json',
      kind: 'example',
      packagePath: '@retikz/core/skills/retikz-core/examples/showcase.json',
      format: 'json',
      title: 'showcase.json',
      description: {
        zh: '组合 scope、node、coordinate 航点与虚线曲线返程路径，展示 Client → Gateway → Service 请求响应流程。',
        en: 'Client → Gateway → Service request/response scene combining scope, nodes, a named waypoint coordinate, and a dashed curved return path.',
      },
      content: coreShowcaseExample,
    },
    {
      id: 'scripts/generate-scene.js',
      kind: 'script',
      packagePath: '@retikz/core/skills/retikz-core/scripts/generate-scene.js',
      format: 'javascript',
      title: 'generate-scene.js',
      description: {
        zh: '根据目标列表计算画幅和节点位置，批量生成曲线连线，复用分组样式并写出紧凑的 scene.json。',
        en: 'Compute the frame and node positions from a destination list, generate curved routes with shared styles, and write compact JSON IR to scene.json.',
      },
      content: coreGenerator,
    },
  ],
  retikz: [
    createSkillMarkdownEntry(
      'SKILL.md',
      '@retikz/cli/skills/retikz/SKILL.md',
      cliSkill,
      'retikz',
      '使用已安装的 retikz CLI 提供的 Schema 与能力，编写、诊断并渲染 Retikz JSON 场景。',
      'Author, diagnose and render Retikz JSON scenes using the schema and providers available in the installed retikz CLI.',
    ),
    {
      id: 'references/packages.md',
      kind: 'reference',
      packagePath: '@retikz/cli/skills/retikz/references/packages.md',
      format: 'markdown',
      title: 'packages.md',
      description: {
        zh: 'CLI 支持查询与渲染的包清单及常用命令速查（覆盖 doctor、schema、validate 与 render）。',
        en: 'Package and command reference listing supported packages and doctor, schema, validate, and render commands.',
      },
      content: cliPackagesRef,
    },
  ],
} as const satisfies Record<string, ReadonlyArray<SkillEntry>>;

/** 受支持的随包 Skill 名称 */
export type PackageSkillName = keyof typeof PACKAGE_SKILLS;

/** 按当前站点语言解析卡片描述 */
export const resolveSkillDescription = (description: SkillLocalizedText, lang: Lang): string => description[lang];

/** 按当前文件相对路径解析同 Skill 内的目标文件 id */
export const resolveRelativeSkillEntryId = (
  currentId: string,
  href: string,
  entries: ReadonlyArray<SkillEntry>,
): string | undefined => {
  if (/^(?:https?:|mailto:|\/|#)/i.test(href)) return undefined;

  const cleanHref = href.split('#')[0]?.split('?')[0] ?? '';
  if (!cleanHref) return undefined;

  const baseSegments = currentId.split('/').slice(0, -1);
  const resolvedSegments = [...baseSegments];
  for (const segment of cleanHref.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') resolvedSegments.pop();
    else resolvedSegments.push(segment);
  }

  const targetId = resolvedSegments.join('/');
  return entries.some(entry => entry.id === targetId) ? targetId : undefined;
};

type MutableFolderNode = {
  type: 'folder';
  path: string;
  name: string;
  children: Array<MutableFolderNode | { type: 'file'; entry: SkillEntry }>;
};

/** 按条目相对路径自动构建目录树，保留原声明顺序 */
export const buildSkillTree = (entries: ReadonlyArray<SkillEntry>): ReadonlyArray<SkillTreeNode> => {
  const roots: Array<MutableFolderNode | { type: 'file'; entry: SkillEntry }> = [];
  const folders = new Map<string, MutableFolderNode>();

  for (const entry of entries) {
    const segments = entry.id.split('/');
    let container = roots;
    let currentPath = '';

    for (let index = 0; index < segments.length - 1; index++) {
      const name = segments[index];
      currentPath = currentPath ? `${currentPath}/${name}` : name;
      let folder = folders.get(currentPath);
      if (!folder) {
        folder = { type: 'folder', path: currentPath, name, children: [] };
        folders.set(currentPath, folder);
        container.push(folder);
      }
      container = folder.children;
    }

    container.push({ type: 'file', entry });
  }

  return roots;
};
