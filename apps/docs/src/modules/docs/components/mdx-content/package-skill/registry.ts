import type { Lang } from '@/i18n';

import cliPackagesRef from '../../../../../../../../packages/_tooling/cli/skills/retikz/references/packages.md?raw';
import cliSkill from '../../../../../../../../packages/_tooling/cli/skills/retikz/SKILL.md?raw';
import coreAnchoredExample from '../../../../../../../../packages/kernel/core/skills/retikz-core/examples/anchored-connection.json?raw';
import corePathStepsExample from '../../../../../../../../packages/kernel/core/skills/retikz-core/examples/path-steps.json?raw';
import coreShowcaseExample from '../../../../../../../../packages/kernel/core/skills/retikz-core/examples/showcase.json?raw';
import coreManifest from '../../../../../../../../packages/kernel/core/skills/retikz-core/manifest.json?raw';
import coreGenerator from '../../../../../../../../packages/kernel/core/skills/retikz-core/scripts/generate-anchored-connection.js?raw';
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
      id: 'examples/anchored-connection.json',
      kind: 'example',
      packagePath: '@retikz/core/skills/retikz-core/examples/anchored-connection.json',
      format: 'json',
      title: 'anchored-connection.json',
      description: {
        zh: '固定画布内放置两个命名节点，并用带标签和箭头的路径连接节点相对锚点的最小 Core 场景。',
        en: 'Minimal fixed-frame Core scene connecting two named nodes with a labeled stealth arrow between facing anchors.',
      },
      content: coreAnchoredExample,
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
      id: 'scripts/generate-anchored-connection.js',
      kind: 'script',
      packagePath: '@retikz/core/skills/retikz-core/scripts/generate-anchored-connection.js',
      format: 'javascript',
      title: 'generate-anchored-connection.js',
      description: {
        zh: '用 Node.js 生成两个节点及其连线，将紧凑的 JSON IR 写入当前目录的 scene.json。',
        en: 'Generate two connected nodes with Node.js and write compact JSON IR to scene.json in the working directory.',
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
