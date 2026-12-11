/* oxlint-disable react/only-export-components -- 此文件导出 MDX 元素映射表（对象），不是 fast-refresh 边界 */
import { Blocks, Braces, Layers, Monitor, Puzzle, Sparkles } from 'lucide-react';
import type { MDXComponents } from 'mdx/types';
import type { ComponentPropsWithoutRef, FC } from 'react';
import { lazy, Suspense } from 'react';
import { Link } from 'react-router';

import { cn } from '@/lib';

import { ComponentPreview } from '../component-preview/ComponentPreview';
import { CodeBlock } from '../highlight-code';
import { ApiTable } from './api-table';
import { Comparison } from './comparison';
import { ComponentAlert } from './component-alert';
import { ComponentProps } from './component-props';
import { DocColumn, DocColumns } from './doc-columns';
import { DocStep, DocSteps } from './doc-steps';
import { DocTab, DocTabs } from './doc-tabs';
import { ExamplePrompt } from './example-prompt';
import { LinkedCard } from './linked-card';
import { LinkedSections } from './linked-sections';
import { PackageManagerInstall } from './package-manager-install';
import { ApiSourceLink } from './source-links';
import { StaticCssColorCatalog } from './static-css-color-catalog';

const ApiValues = lazy(() => import('./api-values').then(module => ({ default: module.ApiValues })));

const PackageSkill = lazy(() => import('./package-skill').then(module => ({ default: module.PackageSkill })));

const ZodSchema = lazy(() => import('./zod-schema').then(module => ({ default: module.ZodSchema })));

const ShowcaseGallery = lazy(() =>
  import('../showcase/ShowcaseGallery').then(module => ({ default: module.ShowcaseGallery })),
);

const ComponentPreviews = lazy(() =>
  import('./component-previews').then(module => ({ default: module.ComponentPreviews })),
);

const ShowcaseTabs = lazy(() => import('../showcase/ShowcaseTabs').then(module => ({ default: module.ShowcaseTabs })));

const linkClass = 'font-medium underline underline-offset-4';

const A: FC<ComponentPropsWithoutRef<'a'>> = ({ href, className, children, ...rest }) => {
  if (href && href.startsWith('/')) {
    return (
      <Link to={href} className={cn(linkClass, className)} {...rest}>
        {children}
      </Link>
    );
  }

  if (href && /^https?:\/\//i.test(href)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cn(linkClass, className)} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <a href={href} className={cn(linkClass, className)} {...rest}>
      {children}
    </a>
  );
};

/**
 * 围栏代码块走 CodeBlock，行内 `<code>` 用 shadcn neutral 样式
 * @description `showLineNumbers` 由 rehype-mdx-code-props 从围栏 meta（如 ``` ts showLineNumbers）注入到 props
 */
type CodeProps = ComponentPropsWithoutRef<'code'> & { showLineNumbers?: boolean };

const Code: FC<CodeProps> = ({ className, children, showLineNumbers, ...rest }) => {
  const codeStr = typeof children === 'string' ? children : '';
  const langMatch = typeof className === 'string' ? /language-(\w+)/.exec(className) : null;
  const isBlock = !!langMatch || codeStr.includes('\n');

  if (isBlock) {
    return <CodeBlock lang={langMatch?.[1] ?? 'text'} code={codeStr} showLineNumbers={showLineNumbers} />;
  }

  return (
    <code
      className={cn(
        'relative rounded-md bg-muted px-[0.3rem] py-[0.1rem] font-mono text-[0.875em] break-words outline-none',
        className,
      )}
      {...rest}
    >
      {children}
    </code>
  );
};

export const mdxComponents: MDXComponents = {
  ApiTable,
  ApiValues: props => (
    <Suspense fallback={null}>
      <ApiValues {...props} />
    </Suspense>
  ),
  ApiSourceLink,
  h1: ({ className, ...props }) => (
    <h1
      className={cn(
        'mt-2 scroll-mt-[var(--doc-heading-offset,calc(var(--spacing)*14+25px))] font-heading text-3xl font-bold tracking-tight',
        className,
      )}
      {...props}
    />
  ),
  h2: ({ className, ...props }) => (
    <h2
      className={cn(
        'mt-10 scroll-mt-[var(--doc-heading-offset,calc(var(--spacing)*14+25px))] font-heading text-xl font-medium tracking-tight first:mt-0 lg:mt-12 [&+h3]:mt-6! [&+p]:mt-4!',
        className,
      )}
      {...props}
    />
  ),
  h3: ({ className, ...props }) => (
    <h3
      className={cn(
        'mt-12 scroll-mt-[var(--doc-heading-offset,calc(var(--spacing)*14+25px))] font-heading text-lg font-medium tracking-tight [&+p]:mt-4!',
        className,
      )}
      {...props}
    />
  ),
  h4: ({ className, ...props }) => (
    <h4
      className={cn(
        'mt-8 scroll-mt-[var(--doc-heading-offset,calc(var(--spacing)*14+25px))] font-heading text-base font-medium tracking-tight',
        className,
      )}
      {...props}
    />
  ),
  h5: ({ className, ...props }) => (
    <h5
      className={cn(
        'mt-8 scroll-mt-[var(--doc-heading-offset,calc(var(--spacing)*14+25px))] text-base font-medium tracking-tight',
        className,
      )}
      {...props}
    />
  ),
  h6: ({ className, ...props }) => (
    <h6
      className={cn(
        'mt-8 scroll-mt-[var(--doc-heading-offset,calc(var(--spacing)*14+25px))] text-base font-medium tracking-tight',
        className,
      )}
      {...props}
    />
  ),
  a: A,
  p: ({ className, ...props }) => (
    <p className={cn('leading-relaxed [&:not(:first-child)]:mt-6', className)} {...props} />
  ),
  strong: ({ className, ...props }) => <strong className={cn('font-medium', className)} {...props} />,
  ul: ({ className, ...props }) => <ul className={cn('my-6 ml-6 list-disc', className)} {...props} />,
  ol: ({ className, ...props }) => <ol className={cn('my-6 ml-6 list-decimal', className)} {...props} />,
  li: ({ className, ...props }) => <li className={cn('mt-2', className)} {...props} />,
  blockquote: ({ className, ...props }) => (
    <blockquote className={cn('mt-6 border-l-2 pl-6 italic', className)} {...props} />
  ),
  hr: ({ className, ...props }) => <hr className={cn('my-4 md:my-8', className)} {...props} />,
  img: ({ className, alt, ...props }) => <img className={cn('rounded-md', className)} alt={alt ?? ''} {...props} />,
  // 围栏代码块的 pre 透传 children —— children 经 code mapper 已替换成 CodeBlock，
  // 后者自带 pre/code，再外包一层会变成双 pre 嵌套。
  pre: ({ children }) => <>{children}</>,
  code: Code,
  table: ({ className, ...props }) => (
    <div className="my-6 w-full overflow-x-auto">
      <table
        className={cn(
          'w-full table-auto border-collapse text-sm [&_tbody_tr:last-child]:border-b-0 [&_code]:text-[13px]',
          className,
        )}
        {...props}
      />
    </div>
  ),
  tr: ({ className, ...props }) => <tr className={cn('m-0 border-b', className)} {...props} />,
  th: ({ className, ...props }) => (
    <th
      className={cn(
        'px-4 py-2 text-left font-normal whitespace-nowrap text-muted-foreground [&[align=center]]:text-center [&[align=right]]:text-right',
        className,
      )}
      {...props}
    />
  ),
  td: ({ className, ...props }) => (
    <td
      className={cn(
        'px-4 py-2 text-left align-middle leading-5.5 first:font-semibold first:break-keep [&_br+code]:mt-1 [&_br+code]:inline-block [&[align=center]]:text-center [&[align=right]]:text-right',
        className,
      )}
      {...props}
    />
  ),
  Comparison,
  CodeBlock,
  DocColumns,
  DocColumn,
  DocSteps,
  DocStep,
  DocTabs,
  DocTab,
  ComponentAlert,
  ComponentProps,
  ComponentPreview,
  ComponentPreviews: props => (
    <Suspense fallback={null}>
      <ComponentPreviews {...props} />
    </Suspense>
  ),
  ExamplePrompt,
  LinkedCard,
  Blocks,
  Braces,
  Layers,
  Monitor,
  Puzzle,
  Sparkles,
  LinkedSections,
  PackageManagerInstall,
  PackageSkill: props => (
    <Suspense fallback={null}>
      <PackageSkill {...props} />
    </Suspense>
  ),
  StaticCssColorCatalog,
  ShowcaseGallery: props => (
    <Suspense fallback={null}>
      <ShowcaseGallery {...props} />
    </Suspense>
  ),
  ShowcaseTabs: props => (
    <Suspense fallback={null}>
      <ShowcaseTabs {...props} />
    </Suspense>
  ),
  ZodSchema: props => (
    <Suspense fallback={null}>
      <ZodSchema {...props} />
    </Suspense>
  ),
};
