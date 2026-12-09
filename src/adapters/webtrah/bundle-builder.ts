import fs from 'node:fs';
import {
  WebtrahArticleSchema,
  type WebtrahArticle,
} from '../../contracts/index.js';
import { resolveSafeChildPath } from '../../security/index.js';
import { buildWebtrahJsonLd, type WebtrahJsonLdGraph } from './jsonld-builder.js';

export interface WebtrahExportManifest {
  schemaVersion: '1.0';
  briefId: string;
  slug: string;
  status: 'draft';
  contentHash: string;
  approval: {
    approvalId: string | null;
    reviewer: string | null;
    decidedAt: string | null;
  };
  claimIds: string[];
  exportedAt: string;
}

export interface WebtrahBundleFiles {
  outputDir: string;
  articleMarkdownPath: string;
  articleJsonPath: string;
  seoSchemaPath: string;
  internalLinksPath: string;
  exportManifestPath: string;
  jsonLd: WebtrahJsonLdGraph;
}

function escapeYamlScalar(value: string): string {
  const sanitized = value.replace(/\r?\n/g, ' ').trim();
  const escaped = sanitized.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  return `"${escaped}"`;
}

function formatYamlArray(values: readonly string[]): string {
  if (values.length === 0) {
    return '[]';
  }
  return `\n${values.map((v) => `  - ${escapeYamlScalar(v)}`).join('\n')}`;
}

export function serializeWebtrahMarkdown(article: WebtrahArticle): string {
  const frontmatter = [
    '---',
    `title: ${escapeYamlScalar(article.title)}`,
    `slug: ${escapeYamlScalar(article.slug)}`,
    `status: "draft"`,
    `publishedAt: null`,
    `language: ${escapeYamlScalar(article.language)}`,
    `category: ${escapeYamlScalar(article.category)}`,
    `tags:${formatYamlArray(article.tags)}`,
    `excerpt: ${escapeYamlScalar(article.excerpt)}`,
    `primaryKeyword: ${escapeYamlScalar(article.seo.primaryKeyword)}`,
    `secondaryKeywords:${formatYamlArray(article.seo.secondaryKeywords)}`,
    `seoTitle: ${escapeYamlScalar(article.seo.seoTitle)}`,
    `metaDescription: ${escapeYamlScalar(article.seo.metaDescription)}`,
    `canonicalPath: ${escapeYamlScalar(article.seo.canonicalPath)}`,
    `readingTimeMin: ${article.readingTimeMin}`,
    `authorName: ${escapeYamlScalar(article.author.name)}`,
    `authorRole: ${escapeYamlScalar(article.author.role)}`,
    `featuredImageAlt: ${escapeYamlScalar(article.featuredImage.altText)}`,
    `featuredImagePrompt: ${escapeYamlScalar(article.featuredImage.promptBrief)}`,
    '---',
  ].join('\n');

  return `${frontmatter}\n\n${article.bodyMarkdown.trim()}\n`;
}

export function writeWebtrahBundle(input: {
  article: WebtrahArticle;
  outRootDir: string;
  contentHash: string;
  approval?: { approvalId: string; reviewer: string; decidedAt: string } | null;
  exportedAt?: string;
}): WebtrahBundleFiles {
  const validated = WebtrahArticleSchema.parse(input.article);
  const exportedAt = input.exportedAt ?? new Date().toISOString();

  fs.mkdirSync(input.outRootDir, { recursive: true });
  const outputDir = resolveSafeChildPath(input.outRootDir, 'webtrah', validated.slug);
  fs.mkdirSync(outputDir, { recursive: true });

  const articleMarkdownPath = resolveSafeChildPath(outputDir, 'article.md');
  const articleJsonPath = resolveSafeChildPath(outputDir, 'article.json');
  const seoSchemaPath = resolveSafeChildPath(outputDir, 'seo-schema.json');
  const internalLinksPath = resolveSafeChildPath(outputDir, 'internal-links.json');
  const exportManifestPath = resolveSafeChildPath(outputDir, 'export-manifest.json');

  const markdown = serializeWebtrahMarkdown(validated);
  const jsonLd = buildWebtrahJsonLd(validated, { dateModified: exportedAt });
  const manifest: WebtrahExportManifest = {
    schemaVersion: '1.0',
    briefId: validated.briefId,
    slug: validated.slug,
    status: 'draft',
    contentHash: input.contentHash,
    approval: {
      approvalId: input.approval?.approvalId ?? null,
      reviewer: input.approval?.reviewer ?? null,
      decidedAt: input.approval?.decidedAt ?? null,
    },
    claimIds: validated.claimIds,
    exportedAt,
  };

  fs.writeFileSync(articleMarkdownPath, markdown, 'utf8');
  fs.writeFileSync(articleJsonPath, `${JSON.stringify(validated, null, 2)}\n`, 'utf8');
  fs.writeFileSync(seoSchemaPath, `${JSON.stringify(jsonLd, null, 2)}\n`, 'utf8');
  fs.writeFileSync(
    internalLinksPath,
    `${JSON.stringify({ slug: validated.slug, internalLinks: validated.internalLinks }, null, 2)}\n`,
    'utf8',
  );
  fs.writeFileSync(exportManifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  return {
    outputDir,
    articleMarkdownPath,
    articleJsonPath,
    seoSchemaPath,
    internalLinksPath,
    exportManifestPath,
    jsonLd,
  };
}
