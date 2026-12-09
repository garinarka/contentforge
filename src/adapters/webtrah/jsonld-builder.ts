import type { WebtrahArticle } from '../../contracts/index.js';

export interface WebtrahJsonLdGraph {
  '@context': 'https://schema.org';
  '@graph': Array<Record<string, unknown>>;
}

export function buildWebtrahJsonLd(
  article: WebtrahArticle,
  options: { siteBaseUrl?: string; dateModified?: string } = {},
): WebtrahJsonLdGraph {
  const baseUrl = (options.siteBaseUrl ?? 'https://webtrah.id').replace(/\/+$/, '');
  const articleUrl = `${baseUrl}${article.seo.canonicalPath}`;
  const dateModified = options.dateModified ?? new Date().toISOString();

  const graph: Array<Record<string, unknown>> = [
    {
      '@type': 'Article',
      '@id': `${articleUrl}#article`,
      headline: article.title,
      description: article.seo.metaDescription,
      inLanguage: article.language,
      dateModified,
      mainEntityOfPage: articleUrl,
      keywords: [article.seo.primaryKeyword, ...article.seo.secondaryKeywords].join(', '),
      author: {
        '@type': 'Organization',
        name: article.author.name,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Webtrah',
        url: baseUrl,
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${articleUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Beranda',
          item: `${baseUrl}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Blog',
          item: `${baseUrl}/blog`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: article.title,
          item: articleUrl,
        },
      ],
    },
  ];

  if (article.faqItems.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${articleUrl}#faq`,
      mainEntity: article.faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

export function validateWebtrahJsonLd(
  article: WebtrahArticle,
  graph: WebtrahJsonLdGraph,
): string[] {
  const errors: string[] = [];
  if (graph['@context'] !== 'https://schema.org') {
    errors.push('JSON-LD @context must equal https://schema.org');
  }

  const types = new Set(graph['@graph'].map((node) => String(node['@type'] ?? '')));
  if (!types.has('Article')) {
    errors.push('JSON-LD @graph must include an Article node');
  }
  if (!types.has('BreadcrumbList')) {
    errors.push('JSON-LD @graph must include a BreadcrumbList node');
  }
  if (article.faqItems.length > 0 && !types.has('FAQPage')) {
    errors.push('JSON-LD @graph must include a FAQPage node when faqItems is non-empty');
  }

  return errors;
}
