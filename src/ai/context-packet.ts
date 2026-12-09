import type { DatabaseSync } from 'node:sqlite';
import {
  APPROVED_WEBTRAH_STATIC_ROUTES,
  ContentBriefSchema,
  type ContentBrief,
} from '../contracts/index.js';
import { ContentRepository } from '../state/index.js';
import type { ResearchNote } from './types.js';

export interface ContextPacket {
  schemaVersion: '1.0';
  brief: ContentBrief;
  researchNotes: ResearchNote[];
  verifiedWebtrahRoutes: string[];
  existingClusterItems: Array<{
    id: string;
    primaryKeyword: string;
    status: string;
    targets: string[];
  }>;
  editorialRules: string[];
  expectedOutputs: {
    webtrahArticlePath: string | null;
    reelcraftEpisodePaths: string[];
  };
}

export function buildContextPacket(input: {
  brief: ContentBrief;
  db?: DatabaseSync;
  researchNotes?: readonly ResearchNote[];
  briefDirRelative?: string;
}): ContextPacket {
  const brief = ContentBriefSchema.parse(input.brief);
  const baseDir = input.briefDirRelative ?? `workspace/briefs/${brief.id}`;

  const existingClusterItems: ContextPacket['existingClusterItems'] = [];
  const verifiedRoutes = new Set<string>(APPROVED_WEBTRAH_STATIC_ROUTES);

  if (input.db) {
    const repo = new ContentRepository(input.db);
    for (const item of repo.listContentItems()) {
      if (item.status === 'ARCHIVED' || item.status === 'REJECTED') {
        continue;
      }
      if (item.clusterId === brief.clusterId && item.id !== brief.id) {
        existingClusterItems.push({
          id: item.id,
          primaryKeyword: item.primaryKeyword,
          status: item.status,
          targets: item.targets,
        });
      }
      for (const proj of repo.listProjectionsByBriefId(item.id)) {
        if (proj.target === 'webtrah-blog' && item.id !== brief.id) {
          verifiedRoutes.add(`/blog/${proj.projectionSlug}`);
        }
      }
    }
  }

  const webtrahArticlePath = brief.targets.includes('webtrah-blog')
    ? `${baseDir}/projections/webtrah-article.json`
    : null;

  const reelcraftEpisodePaths = brief.targets.includes('reelcraft-episode')
    ? (brief.reelcraftPlans ?? []).map(
        (plan) => `${baseDir}/projections/reelcraft/${plan.episodeId}.json`,
      )
    : [];

  return {
    schemaVersion: '1.0',
    brief,
    researchNotes: [...(input.researchNotes ?? [])],
    verifiedWebtrahRoutes: [...verifiedRoutes].sort(),
    existingClusterItems,
    editorialRules: [
      'Zero Unicode em dashes (\\u2014) across every JSON field, Markdown paragraph, script, and caption.',
      'Zero banned Indonesian/English AI-slop openings ("Di era digital saat ini", "Tahukah kamu?", "Mari kita selami", "Game changer").',
      'Never fabricate historical genealogy facts, UU PDP article numbers, or product specs; preserve verified=false for unconfirmed claims.',
      'Webtrah articles: status="draft" only, no # H1 inside bodyMarkdown, >= 2 ## H2 headings, >= 800 words target (>= 450 min), internal links strictly from verifiedWebtrahRoutes.',
      'Reelcraft episodes: exact EpisodeSchema v1.0 parity (hook <= 65 chars, caption cue <= 42 chars, duration 10..90s, audio.voiceoverFile=null before recording, honest provenance & caveat).',
    ],
    expectedOutputs: {
      webtrahArticlePath,
      reelcraftEpisodePaths,
    },
  };
}

export function formatContextPacketMarkdown(packet: ContextPacket): string {
  const lines: string[] = [
    `# Contentforge Agent Context Packet: ${packet.brief.id}`,
    '',
    `- **Cluster:** \`${packet.brief.clusterId}\``,
    `- **Intent:** \`${packet.brief.intent}\``,
    `- **Targets:** ${packet.brief.targets.map((t) => `\`${t}\``).join(', ')}`,
    `- **Primary Keyword:** ${packet.brief.primaryKeyword}`,
    `- **Audience Persona:** ${packet.brief.audiencePersona}`,
    `- **Core Thesis:** ${packet.brief.coreThesis}`,
    '',
    '## Claims Ledger',
    '',
  ];

  for (const claim of packet.brief.claims) {
    lines.push(
      `- [${claim.verified ? 'VERIFIED' : 'UNVERIFIED'}] \`${claim.id}\` (${claim.category}): ${claim.statement} (source: ${claim.sourceRef ?? 'none'})`,
    );
  }

  if (packet.researchNotes.length > 0) {
    lines.push('', '## Local Research Notes', '');
    for (const note of packet.researchNotes) {
      lines.push(`- ${note.snippet}${note.url ? ` (${note.url})` : ''}`);
    }
  }

  lines.push('', '## Verified Webtrah Internal Routes', '');
  for (const route of packet.verifiedWebtrahRoutes) {
    lines.push(`- \`${route}\``);
  }

  if (packet.existingClusterItems.length > 0) {
    lines.push('', '## Existing Active Cluster Items (Avoid Cannibalization)', '');
    for (const item of packet.existingClusterItems) {
      lines.push(`- \`${item.id}\` [${item.status}]: "${item.primaryKeyword}"`);
    }
  }

  lines.push('', '## Non-Negotiable Editorial & Contract Rules', '');
  for (const rule of packet.editorialRules) {
    lines.push(`- ${rule}`);
  }

  lines.push('', '## Expected Projection Files', '');
  if (packet.expectedOutputs.webtrahArticlePath) {
    lines.push(`- Webtrah Blog: \`${packet.expectedOutputs.webtrahArticlePath}\``);
  }
  for (const epPath of packet.expectedOutputs.reelcraftEpisodePaths) {
    lines.push(`- Reelcraft Episode: \`${epPath}\``);
  }
  lines.push('');

  return lines.join('\n');
}
