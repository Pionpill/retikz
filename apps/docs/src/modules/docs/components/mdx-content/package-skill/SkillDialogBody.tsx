import { run } from '@mdx-js/mdx';
import type { MDXComponents, MDXContent as MDXContentType } from 'mdx/types';
import type { ComponentPropsWithoutRef, FC } from 'react';
import { useEffect, useMemo, useState } from 'react';
import * as jsxDevRuntime from 'react/jsx-dev-runtime';
import * as jsxRuntime from 'react/jsx-runtime';

import { Skeleton } from '@/components/ui/skeleton';

import { HighlightCode } from '../../highlight-code';
import { compileMdx } from '../compile';
import { mdxComponents } from '../components';
import { resolveRelativeSkillEntryId } from './registry';
import type { SkillEntry } from './types';

export type SkillDialogBodyProps = {
  /** 当前展示的 Skill 文件条目 */
  entry: SkillEntry;
  /** 同一个 Skill 下的全部条目，用于拦截相对链接并在弹窗内切换 */
  entries: ReadonlyArray<SkillEntry>;
  /** 点击同 Skill 相对链接时切换当前展示条目 */
  onSelectEntry: (entryId: string) => void;
};

const runtime = {
  jsx: jsxRuntime.jsx,
  jsxs: jsxRuntime.jsxs,
  jsxDEV: jsxDevRuntime.jsxDEV,
  Fragment: jsxRuntime.Fragment,
};

const MarkdownSkeleton: FC = () => (
  <div className="flex flex-col gap-3" aria-hidden>
    <Skeleton className="h-4 w-[88%]" />
    <Skeleton className="h-4 w-[95%]" />
    <Skeleton className="h-4 w-[72%]" />
    <Skeleton className="mt-2 h-24 w-full" />
  </div>
);

/** Dialog 内的渲染主体：Markdown 走站内 MDX 渲染，其余文件按源码语言高亮展示 */
export const SkillDialogBody: FC<SkillDialogBodyProps> = props => {
  const { entry, entries, onSelectEntry } = props;
  const [compiled, setCompiled] = useState<{ source: string; Content: MDXContentType } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (entry.format !== 'markdown') return;

    const controller = new AbortController();
    const { signal } = controller;

    void (async () => {
      try {
        const code = await compileMdx(entry.content);
        const mod = await run(code, runtime);
        if (signal.aborted) return;

        setCompiled({ source: entry.content, Content: mod.default });
        setError(null);
      } catch (err) {
        if (signal.aborted) return;
        setError(err instanceof Error ? err.message : String(err));
      }
    })();

    return () => {
      controller.abort();
    };
  }, [entry.content, entry.format]);

  const dialogComponents = useMemo<MDXComponents>(() => {
    const DefaultLink = mdxComponents.a;

    const SkillLink: FC<ComponentPropsWithoutRef<'a'>> = linkProps => {
      const { href, children, ...rest } = linkProps;
      const targetId = href ? resolveRelativeSkillEntryId(entry.id, href, entries) : undefined;
      if (targetId) {
        return (
          <button
            type="button"
            className="inline font-medium text-foreground underline underline-offset-4 transition-colors hover:text-sky-600 dark:hover:text-sky-400"
            onClick={() => onSelectEntry(targetId)}
          >
            {children}
          </button>
        );
      }

      if (href && !/^(?:https?:|mailto:|\/|#)/i.test(href)) {
        return <span className="font-medium text-foreground">{children}</span>;
      }

      if (typeof DefaultLink === 'function') {
        return (
          <DefaultLink href={href} {...rest}>
            {children}
          </DefaultLink>
        );
      }

      return (
        <a href={href} {...rest}>
          {children}
        </a>
      );
    };

    return {
      ...mdxComponents,
      a: SkillLink,
    };
  }, [entries, entry.id, onSelectEntry]);

  if (entry.format !== 'markdown') {
    return <HighlightCode lang={entry.format} code={entry.content.replace(/\n$/, '')} showLineNumbers />;
  }

  if (error) {
    return <pre className="text-sm whitespace-pre-wrap text-destructive">{error}</pre>;
  }

  if (!compiled || compiled.source !== entry.content) {
    return <MarkdownSkeleton />;
  }

  const { Content } = compiled;

  return (
    <div className="text-sm [&>:first-child]:mt-0 [&>:last-child]:mb-0">
      <Content components={dialogComponents} />
    </div>
  );
};
