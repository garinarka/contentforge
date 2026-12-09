import {
  computePlannedDurationSec,
  type ContentBrief,
  type QualityFinding,
  type ReelcraftEpisode,
} from '../contracts/index.js';

export interface ComplianceCheckResult {
  blockers: QualityFinding[];
  warnings: Array<{ finding: QualityFinding; penalty: number }>;
  verifiedClaimCount: number;
}

export function evaluateClaimCompliance(brief: ContentBrief): ComplianceCheckResult {
  const blockers: QualityFinding[] = [];
  let verifiedClaimCount = 0;

  for (let i = 0; i < brief.claims.length; i += 1) {
    const claim = brief.claims[i];
    if (!claim) {
      continue;
    }
    if (claim.verified) {
      verifiedClaimCount += 1;
    }
    if (claim.category === 'editorial-opinion') {
      continue;
    }
    if (!claim.verified || !claim.sourceRef) {
      blockers.push({
        ruleId: 'QA-BLK-003',
        severity: 'blocker',
        target: 'brief',
        path: `claims[${i}]`,
        message: `Factual claim "${claim.id}" must be verified with a primary sourceRef before QA approval`,
      });
    }
  }

  return { blockers, warnings: [], verifiedClaimCount };
}

export function evaluateReelcraftCompliance(
  episode: ReelcraftEpisode,
  episodeIndex: number,
): { blockers: QualityFinding[]; warnings: Array<{ finding: QualityFinding; penalty: number }> } {
  const blockers: QualityFinding[] = [];
  const warnings: Array<{ finding: QualityFinding; penalty: number }> = [];
  const prefix = `reelcraft[${episodeIndex}:${episode.id}]`;

  if (episode.provenance.voiceoverSource !== 'human' && !episode.provenance.ttsProvider) {
    blockers.push({
      ruleId: 'QA-BLK-010',
      severity: 'blocker',
      target: 'reelcraft-episode',
      path: `${prefix}.provenance.ttsProvider`,
      message: 'ttsProvider is mandatory when voiceoverSource is tts or hybrid',
    });
  }

  const isAffiliateCta = episode.affiliateOffer.ctaType !== 'none';
  if (isAffiliateCta) {
    if (!episode.provenance.productClaimsVerified) {
      blockers.push({
        ruleId: 'QA-BLK-010',
        severity: 'blocker',
        target: 'reelcraft-episode',
        path: `${prefix}.provenance.productClaimsVerified`,
        message: 'Affiliate episodes require productClaimsVerified=true before approval',
      });
    }
    if (!episode.affiliateOffer.disclosureText.trim()) {
      blockers.push({
        ruleId: 'QA-BLK-010',
        severity: 'blocker',
        target: 'reelcraft-episode',
        path: `${prefix}.affiliateOffer.disclosureText`,
        message: 'Affiliate episodes require non-empty disclosureText',
      });
    }
  }

  const plannedSec = computePlannedDurationSec(episode);
  if (plannedSec > 60) {
    warnings.push({
      penalty: 5,
      finding: {
        ruleId: 'EDIT-007',
        severity: 'warning',
        target: 'reelcraft-episode',
        path: `${prefix}.scenes`,
        message: `Planned duration (${plannedSec}s) exceeds 60s short-form retention sweet spot`,
      },
    });
  }

  if (episode.archetype === 'vs-comparison') {
    const hasVerdict = episode.scenes.some((scene) => scene.kind === 'verdict-split');
    if (!hasVerdict) {
      warnings.push({
        penalty: 5,
        finding: {
          ruleId: 'EDIT-007',
          severity: 'warning',
          target: 'reelcraft-episode',
          path: `${prefix}.scenes`,
          message: 'vs-comparison episode should include a verdict-split scene with an honestCaveat',
        },
      });
    }
  }

  if (episode.archetype === 'spec-breakdown') {
    const hasProsCons = episode.scenes.some((scene) => scene.kind === 'pros-cons');
    if (!hasProsCons) {
      warnings.push({
        penalty: 5,
        finding: {
          ruleId: 'EDIT-007',
          severity: 'warning',
          target: 'reelcraft-episode',
          path: `${prefix}.scenes`,
          message: 'spec-breakdown episode should include a pros-cons scene with whoShouldSkip',
        },
      });
    }
  }

  return { blockers, warnings };
}
