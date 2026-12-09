import {
  computePlannedDurationSec,
  type ReelcraftEpisode,
} from '../../contracts/index.js';

export interface ReelcraftHandoffManifest {
  schemaVersion: '1.0';
  briefId: string;
  episodeId: string;
  brandId: string;
  archetype: ReelcraftEpisode['archetype'];
  visualStyle: ReelcraftEpisode['visualStyle'];
  plannedDurationSec: number;
  compliance: {
    voiceoverSource: ReelcraftEpisode['provenance']['voiceoverSource'];
    ttsProvider: string | null;
    visualSource: ReelcraftEpisode['provenance']['visualSource'];
    shopeeAiToggleRequired: boolean;
    productClaimsVerified: boolean;
    affiliateDisclosureRequired: boolean;
  };
  approval: {
    approvalId: string | null;
    reviewer: string | null;
    decidedAt: string | null;
  };
  nextReelcraftCommands: string[];
}

export function buildReelcraftHandoffManifest(input: {
  briefId: string;
  episode: ReelcraftEpisode;
  approval?: { approvalId: string; reviewer: string; decidedAt: string } | null;
}): ReelcraftHandoffManifest {
  const { episode } = input;
  const shopeeAiToggleRequired =
    episode.provenance.voiceoverSource !== 'human' ||
    episode.provenance.visualSource === 'ai-assisted';

  const affiliateDisclosureRequired = episode.affiliateOffer.ctaType !== 'none';

  return {
    schemaVersion: '1.0',
    briefId: input.briefId,
    episodeId: episode.id,
    brandId: episode.brandId,
    archetype: episode.archetype,
    visualStyle: episode.visualStyle,
    plannedDurationSec: computePlannedDurationSec(episode),
    compliance: {
      voiceoverSource: episode.provenance.voiceoverSource,
      ttsProvider: episode.provenance.ttsProvider,
      visualSource: episode.provenance.visualSource,
      shopeeAiToggleRequired,
      productClaimsVerified: episode.provenance.productClaimsVerified,
      affiliateDisclosureRequired,
    },
    approval: {
      approvalId: input.approval?.approvalId ?? null,
      reviewer: input.approval?.reviewer ?? null,
      decidedAt: input.approval?.decidedAt ?? null,
    },
    nextReelcraftCommands: [
      `npm run validate:episode -- ${episode.id}`,
      'npm run studio',
      `npm run render -- ${episode.id}`,
    ],
  };
}
