import {
  ArrowLeft,
  BookMarked,
  BookSearch,
  BookText,
  BookType,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileCode,
  Folder,
  FolderOpen,
} from 'lucide-react';
import type { FC } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { Lang } from '@/i18n';
import { cn } from '@/lib';

import { buildSkillTree, PACKAGE_SKILLS, resolveSkillDescription } from './registry';
import type { PackageSkillName } from './registry';
import { SkillDialogBody } from './SkillDialogBody';
import type { SkillEntry, SkillEntryKind, SkillTreeNode } from './types';

export type PackageSkillProps = {
  /** 随包 Skill 名称（如 `retikz-core`、`retikz`） */
  skill: PackageSkillName;
  /** 可选容器附加类名 */
  className?: string;
};

type FormatStyle = Readonly<{
  iconClass: string;
  hoverBgClass: string;
  hoverTitleClass: string;
}>;

const KIND_ICONS: Record<SkillEntryKind, FC<{ className?: string }>> = {
  skill: BookMarked,
  manifest: BookText,
  reference: BookSearch,
  example: BookType,
  script: FileCode,
};

const FORMAT_STYLES: Record<SkillEntry['format'], FormatStyle> = {
  markdown: {
    iconClass: 'text-sky-600 dark:text-sky-400',
    hoverBgClass: 'hover:bg-sky-500/8 focus-visible:bg-sky-500/8 dark:hover:bg-sky-400/12',
    hoverTitleClass: 'group-hover:text-sky-600 dark:group-hover:text-sky-400',
  },
  javascript: {
    iconClass: 'text-amber-600 dark:text-amber-400',
    hoverBgClass: 'hover:bg-amber-500/8 focus-visible:bg-amber-500/8 dark:hover:bg-amber-400/12',
    hoverTitleClass: 'group-hover:text-amber-600 dark:group-hover:text-amber-400',
  },
  json: {
    iconClass: 'text-orange-500 dark:text-orange-400',
    hoverBgClass: 'hover:bg-orange-500/8 focus-visible:bg-orange-500/8 dark:hover:bg-orange-400/12',
    hoverTitleClass: 'group-hover:text-orange-600 dark:group-hover:text-orange-400',
  },
};

type SkillTreeListProps = {
  nodes: ReadonlyArray<SkillTreeNode>;
  lang: Lang;
  collapsedFolders: ReadonlySet<string>;
  onToggleFolder: (folderPath: string) => void;
  onOpenEntry: (entry: SkillEntry) => void;
};

const SkillTreeList: FC<SkillTreeListProps> = props => {
  const { nodes, lang, collapsedFolders, onToggleFolder, onOpenEntry } = props;

  return (
    <div className="flex flex-col gap-0.5">
      {nodes.map(node => {
        if (node.type === 'folder') {
          const isCollapsed = collapsedFolders.has(node.path);
          const FolderIcon = isCollapsed ? Folder : FolderOpen;
          const ChevronIcon = isCollapsed ? ChevronRight : ChevronDown;

          return (
            <div key={node.path} className="mt-1 first:mt-0">
              <button
                type="button"
                aria-expanded={!isCollapsed}
                onClick={() => onToggleFolder(node.path)}
                className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-muted-foreground transition-colors outline-none hover:bg-accent/50 hover:text-foreground focus-visible:bg-accent/50"
              >
                <ChevronIcon className="size-3.5 shrink-0 text-muted-foreground/75" />
                <FolderIcon className="size-4 shrink-0 text-muted-foreground/85" />
                <span className="font-mono text-[13px] font-medium text-foreground/85">{`${node.name}/`}</span>
              </button>
              {!isCollapsed ? (
                <div className="mt-0.5 ml-4 border-l border-border/70 pl-3">
                  <SkillTreeList
                    nodes={node.children}
                    lang={lang}
                    collapsedFolders={collapsedFolders}
                    onToggleFolder={onToggleFolder}
                    onOpenEntry={onOpenEntry}
                  />
                </div>
              ) : null}
            </div>
          );
        }

        const { entry } = node;
        const Icon = KIND_ICONS[entry.kind];
        const { iconClass, hoverBgClass, hoverTitleClass } = FORMAT_STYLES[entry.format];
        const description = resolveSkillDescription(entry.description, lang);
        const fileName = entry.id.split('/').at(-1);
        const showFileNameHint = fileName !== undefined && fileName !== entry.title;

        return (
          <button
            key={entry.id}
            type="button"
            onClick={() => onOpenEntry(entry)}
            className={cn(
              'group flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left transition-colors outline-none',
              hoverBgClass,
            )}
          >
            <span aria-hidden="true" className={cn('mt-0.5 shrink-0', iconClass)}>
              <Icon className="size-[18px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span
                  className={cn('text-sm leading-5 font-semibold text-foreground transition-colors', hoverTitleClass)}
                >
                  {entry.title}
                </span>
                {showFileNameHint ? (
                  <span className="font-mono text-xs text-muted-foreground/80">{fileName}</span>
                ) : null}
              </span>
              <span className="mt-0.5 line-clamp-2 block text-[13px] leading-relaxed text-muted-foreground">
                {description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};

/** 按随包真实目录结构缩进展示 Skill 文件，点击后在 Dialog 中展示渲染后的全文 */
export const PackageSkill: FC<PackageSkillProps> = props => {
  const { skill, className } = props;
  const { i18n } = useTranslation();
  const lang: Lang = i18n.resolvedLanguage === 'en' ? 'en' : 'zh';
  const entries = PACKAGE_SKILLS[skill];
  const tree = useMemo(() => buildSkillTree(entries), [entries]);

  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(() => new Set());
  const [history, setHistory] = useState<Array<string>>([]);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    },
    [],
  );

  const activeId = history.at(-1);
  const activeEntry = activeId ? entries.find(item => item.id === activeId) : undefined;
  const ActiveIcon = activeEntry ? KIND_ICONS[activeEntry.kind] : undefined;
  const activeStyle = activeEntry ? FORMAT_STYLES[activeEntry.format] : undefined;

  const toggleFolder = (folderPath: string) => {
    setCollapsedFolders(prev => {
      const next = new Set(prev);
      if (next.has(folderPath)) next.delete(folderPath);
      else next.add(folderPath);
      return next;
    });
  };

  const openEntry = (entry: SkillEntry) => {
    setCopied(false);
    setHistory([entry.id]);
  };

  const navigateEntry = (entryId: string) => {
    setCopied(false);
    setHistory(prev => (prev.at(-1) === entryId ? prev : [...prev, entryId]));
  };

  const goBack = () => {
    setCopied(false);
    setHistory(prev => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      setCopied(false);
      setHistory([]);
    }
  };

  const handleCopy = () => {
    if (!activeEntry) return;
    void navigator.clipboard.writeText(activeEntry.content);
    setCopied(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      <div className={cn('my-6', className)}>
        <SkillTreeList
          nodes={tree}
          lang={lang}
          collapsedFolders={collapsedFolders}
          onToggleFolder={toggleFolder}
          onOpenEntry={openEntry}
        />
      </div>

      <Dialog open={activeEntry !== undefined} onOpenChange={handleOpenChange}>
        <DialogContent
          className="flex max-h-[85vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl"
          onOpenAutoFocus={event => event.preventDefault()}
        >
          {activeEntry && ActiveIcon && activeStyle ? (
            <>
              <DialogHeader className="shrink-0 gap-1.5 border-b px-6 py-4 pr-12 text-left">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {history.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="size-7 shrink-0"
                        aria-label={lang === 'en' ? 'Back' : '返回上一篇'}
                        onClick={goBack}
                      >
                        <ArrowLeft className="size-4" />
                      </Button>
                    ) : null}
                    <ActiveIcon className={cn('size-5 shrink-0', activeStyle.iconClass)} />
                    <DialogTitle className="truncate text-base">{activeEntry.title}</DialogTitle>
                  </div>
                  <div className="flex shrink-0 items-center gap-2.5">
                    {lang === 'zh' ? <span className="text-xs text-muted-foreground">skill 只维护英文</span> : null}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
                      onClick={handleCopy}
                    >
                      {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      <span>
                        {copied ? (lang === 'en' ? 'Copied' : '已复制') : lang === 'en' ? 'Copy' : '复制原文'}
                      </span>
                    </Button>
                  </div>
                </div>
                <div className="truncate font-mono text-xs text-muted-foreground">{activeEntry.packagePath}</div>
                <DialogDescription className="text-[13px] leading-relaxed">
                  {resolveSkillDescription(activeEntry.description, lang)}
                </DialogDescription>
              </DialogHeader>
              <div
                className={cn(
                  'min-h-0 flex-1 overflow-y-auto',
                  activeEntry.format === 'json' ? 'bg-muted/25 [&_pre]:px-6 [&_pre]:py-5' : 'px-6 py-5',
                )}
              >
                <SkillDialogBody entry={activeEntry} entries={entries} onSelectEntry={navigateEntry} />
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </>
  );
};
