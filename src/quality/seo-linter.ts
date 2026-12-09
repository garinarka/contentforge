import {
  APPROVED_WEBTRAH_STATIC_ROUTES,
  analyzeMarkdownHeadings,
  type QualityFinding,
  type WebtrahArticle,
} from '../contracts/index.js';
import { normalizeKeyword } from '../state/cannibalization.js';

export const WEBTRAH_MIN_WORD_COUNT_BLOCKER = 450;
export const WEBTRAH_PILLAR_WORD_COUNT_TARGET = 800;

const STATIC_ROUTE_SET: ReadonlySet<string> = new Set(APPROVED_WEBTRAH_STATIC_ROUTES);

export interface WebtrahSeoLintResult {
  wordCount: number;
  h2Count: number;
  blockers: QualityFinding[];
  warnings: Array<{ finding: QualityFinding; penalty: number }>;
}

export function countMarkdownWords(markdown: string): number {
  const stripped = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, ' ')
    .replace(/[*_~>|#-]/g, ' ')
    .trim();

  if (!stripped) {
    return 0;
  }
  return stripped.split(/\s+/).filter(Boolean).length;
}

export function lintWebtrahArticleSeo(
  article: WebtrahArticle,
  knownBlogSlugs: ReadonlySet<string> = new Set(),
): WebtrahSeoLintResult {
  const blockers: QualityFinding[] = [];
  const warnings: Array<{ finding: QualityFinding; penalty: number }> = [];

  const wordCount = countMarkdownWords(article.bodyMarkdown);
  const headings = analyzeMarkdownHeadings(article.bodyMarkdown);

  if (headings.h1Count > 0) {
    blockers.push({
      ruleId: 'QA-BLK-006',
      severity: 'blocker',
      target: 'webtrah-blog',
      path: 'bodyMarkdown',
      message: 'Markdown body must not contain H1 (#) headings',
    });
  }
  if (headings.h2Count < 2) {
    blockers.push({
      ruleId: 'QA-BLK-006',
      severity: 'blocker',
      target: 'webtrah-blog',
      path: 'bodyMarkdown',
      message: 'Markdown body must contain at least 2 H2 (##) sections',
    });
  }
  for (const skip of headings.skippedLevels) {
    blockers.push({
      ruleId: 'QA-BLK-006',
      severity: 'blocker',
      target: 'webtrah-blog',
      path: `bodyMarkdown:line-${skip.line}`,
      message: `Heading level skipped from H${skip.from} to H${skip.to}`,
    });
  }

  if (wordCount < WEBTRAH_MIN_WORD_COUNT_BLOCKER) {
    blockers.push({
      ruleId: 'QA-BLK-006',
      severity: 'blocker',
      target: 'webtrah-blog',
      path: 'bodyMarkdown',
      message: `Article word count (${wordCount}) is below minimum ${WEBTRAH_MIN_WORD_COUNT_BLOCKER} words`,
    });
  } else if (wordCount < WEBTRAH_PILLAR_WORD_COUNT_TARGET) {
    warnings.push({
      penalty: 5,
      finding: {
        ruleId: 'EDIT-003',
        severity: 'warning',
        target: 'webtrah-blog',
        path: 'bodyMarkdown',
        message: `Article word count (${wordCount}) is below recommended pillar depth of ${WEBTRAH_PILLAR_WORD_COUNT_TARGET} words`,
      },
    });
  }

  if (article.seo.seoTitle.length < 30 || article.seo.seoTitle.length > 65) {
    warnings.push({
      penalty: 5,
      finding: {
        ruleId: 'EDIT-002',
        severity: 'warning',
        target: 'webtrah-blog',
        path: 'seo.seoTitle',
        message: `seoTitle length (${article.seo.seoTitle.length}) is outside recommended 30..65 character window`,
      },
    });
  }

  const normalizedPrimary = normalizeKeyword(article.seo.primaryKeyword);
  const normalizedTitle = normalizeKeyword(article.seo.seoTitle);
  const primaryTokens = normalizedPrimary.split(' ').filter((token) => token.length >= 3);
  const matchedTokens = primaryTokens.filter((token) => normalizedTitle.includes(token));
  if (primaryTokens.length > 0 && matchedTokens.length < Math.ceil(primaryTokens.length * 0.6)) {
    warnings.push({
      penalty: 5,
      finding: {
        ruleId: 'EDIT-002',
        severity: 'warning',
        target: 'webtrah-blog',
        path: 'seo.seoTitle',
        message: 'seoTitle does not adequately reflect primaryKeyword core terms',
      },
    });
  }

  if (article.seo.metaDescription.length < 110 || article.seo.metaDescription.length > 160) {
    warnings.push({
      penalty: 5,
      finding: {
        ruleId: 'EDIT-002',
        severity: 'warning',
        target: 'webtrah-blog',
        path: 'seo.metaDescription',
        message: `metaDescription length (${article.seo.metaDescription.length}) is outside recommended 110..160 character window`,
      },
    });
  }

  for (let i = 0; i < article.internalLinks.length; i += 1) {
    const link = article.internalLinks[i];
    if (!link) {
      continue;
    }
    if (STATIC_ROUTE_SET.has(link.path)) {
      continue;
    }
    if (link.path.startsWith('/blog/')) {
      const targetSlug = link.path.slice('/blog/'.length);
      if (targetSlug === article.slug) {
        blockers.push({
          ruleId: 'QA-BLK-007',
          severity: 'blocker',
          target: 'webtrah-blog',
          path: `internalLinks[${i}].path`,
          message: `Self-referencing internal link is forbidden: ${link.path}`,
        });
      } else if (!knownBlogSlugs.has(targetSlug)) {
        blockers.push({
          ruleId: 'QA-BLK-007',
          severity: 'blocker',
          target: 'webtrah-blog',
          path: `internalLinks[${i}].path`,
          message: `Internal blog link "${link.path}" is not registered in Contentforge ledger`,
        });
      }
      continue;
    }

    blockers.push({
      ruleId: 'QA-BLK-007',
      severity: 'blocker',
      target: 'webtrah-blog',
      path: `internalLinks[${i}].path`,
      message: `Unverified Webtrah internal route "${link.path}"`,
    });
  }

  if (article.internalLinks.length < 2) {
    warnings.push({
      penalty: 5,
      finding: {
        ruleId: 'EDIT-005',
        severity: 'warning',
        target: 'webtrah-blog',
        path: 'internalLinks',
        message: 'Webtrah articles should include at least 2 verified internal links',
      },
    });
  }

  return {
    wordCount,
    h2Count: headings.h2Count,
    blockers,
    warnings,
  };
}
