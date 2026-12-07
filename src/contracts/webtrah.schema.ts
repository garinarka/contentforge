import { z } from 'zod';
import { findEmDashes } from './hygiene.js';

export const APPROVED_WEBTRAH_STATIC_ROUTES = [
  '/',
  '/about',
  '/features',
  '/panduan',
  '/privasi',
  '/ketentuan',
] as const;

const APPROVED_STATIC_ROUTE_SET: ReadonlySet<string> = new Set(APPROVED_WEBTRAH_STATIC_ROUTES);
const WEBTRAH_BLOG_PATH_RE = /^\/blog\/[a-z0-9]+(?:-[a-z0-9]+)*$/;

export interface MarkdownHeadingAnalysis {
  h1Count: number;
  h2Count: number;
  skippedLevels: Array<{ from: number; to: number; line: number }>;
}

export function analyzeMarkdownHeadings(markdown: string): MarkdownHeadingAnalysis {
  const lines = markdown.split(/\r?\n/);
  let inFence = false;
  let h1Count = 0;
  let h2Count = 0;
  let previousLevel: number | null = null;
  const skippedLevels: Array<{ from: number; to: number; line: number }> = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i] ?? '';
    if (/^\s*```/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) {
      continue;
    }

    const match = /^(#{1,6})\s+\S/.exec(line);
    if (!match?.[1]) {
      continue;
    }

    const level = match[1].length;
    if (level === 1) {
      h1Count += 1;
    } else if (level === 2) {
      h2Count += 1;
    }

    if (previousLevel !== null && level > previousLevel + 1) {
      skippedLevels.push({ from: previousLevel, to: level, line: i + 1 });
    }
    previousLevel = level;
  }

  return { h1Count, h2Count, skippedLevels };
}

export function isValidWebtrahInternalPath(routePath: string): boolean {
  return APPROVED_STATIC_ROUTE_SET.has(routePath) || WEBTRAH_BLOG_PATH_RE.test(routePath);
}

export const WebtrahSlugSchema = z
  .string()
  .min(3)
  .max(80)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Webtrah slug must be lowercase kebab-case');

export const WebtrahFaqItemSchema = z.object({
  question: z.string().min(8).max(180),
  answer: z.string().min(15).max(800),
});

export const WebtrahInternalLinkSchema = z.object({
  path: z
    .string()
    .refine(isValidWebtrahInternalPath, 'Internal link path must be an approved Webtrah route or /blog/<slug>'),
  anchorText: z.string().min(3).max(120),
  reason: z.string().min(5).max(200),
});

export const WebtrahArticleSchema = z
  .object({
    schemaVersion: z.literal('1.0'),
    briefId: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    slug: WebtrahSlugSchema,
    // Draft-only lock enforces FACT-005 structurally so live publishing is impossible here.
    status: z.literal('draft'),
    language: z.literal('id-ID'),
    title: z.string().min(10).max(120),
    excerpt: z.string().min(30).max(240),
    category: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    tags: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).min(1).max(8),
    author: z.object({
      name: z.string().min(2).max(80),
      role: z.string().min(2).max(80),
    }),
    seo: z.object({
      seoTitle: z.string().min(10).max(75),
      metaDescription: z.string().min(50).max(175),
      primaryKeyword: z.string().min(3).max(120),
      secondaryKeywords: z.array(z.string().min(2).max(120)).max(12).default([]),
      canonicalPath: z.string().startsWith('/blog/'),
    }),
    featuredImage: z.object({
      altText: z.string().min(10).max(200),
      promptBrief: z.string().min(15).max(400),
    }),
    bodyMarkdown: z.string().min(100),
    faqItems: z.array(WebtrahFaqItemSchema).max(10).default([]),
    internalLinks: z.array(WebtrahInternalLinkSchema).max(10).default([]),
    readingTimeMin: z.number().int().min(1).max(60),
    claimIds: z.array(z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)).default([]),
  })
  .superRefine((article, ctx) => {
    const expectedCanonical = `/blog/${article.slug}`;
    if (article.seo.canonicalPath !== expectedCanonical) {
      ctx.addIssue({
        code: 'custom',
        path: ['seo', 'canonicalPath'],
        message: `canonicalPath must equal "${expectedCanonical}"`,
      });
    }

    const headings = analyzeMarkdownHeadings(article.bodyMarkdown);
    if (headings.h1Count > 0) {
      ctx.addIssue({
        code: 'custom',
        path: ['bodyMarkdown'],
        message: 'bodyMarkdown must not contain level-1 (#) headings because title renders as H1',
      });
    }
    if (headings.h2Count < 2) {
      ctx.addIssue({
        code: 'custom',
        path: ['bodyMarkdown'],
        message: 'bodyMarkdown must contain at least two level-2 (##) headings',
      });
    }
    for (const skip of headings.skippedLevels) {
      ctx.addIssue({
        code: 'custom',
        path: ['bodyMarkdown'],
        message: `Heading level skipped from H${skip.from} to H${skip.to} on line ${skip.line}`,
      });
    }

    for (let i = 0; i < article.internalLinks.length; i += 1) {
      if (article.internalLinks[i]?.path === expectedCanonical) {
        ctx.addIssue({
          code: 'custom',
          path: ['internalLinks', i, 'path'],
          message: 'Article must not include a self-referencing internal link',
        });
      }
    }

    for (const hitPath of findEmDashes(article)) {
      ctx.addIssue({
        code: 'custom',
        path: ['article'],
        message: `Em dash character is forbidden at ${hitPath}`,
      });
    }
  });

export type WebtrahFaqItem = z.infer<typeof WebtrahFaqItemSchema>;
export type WebtrahInternalLink = z.infer<typeof WebtrahInternalLinkSchema>;
export type WebtrahArticle = z.infer<typeof WebtrahArticleSchema>;
