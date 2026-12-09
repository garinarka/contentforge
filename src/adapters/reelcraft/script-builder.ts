import {
  computePlannedDurationSec,
  type ReelcraftEpisode,
  type ReelcraftSceneBeat,
} from '../../contracts/index.js';

function formatSec(sec: number): string {
  return `${sec.toFixed(1)}s`;
}

function summarizeSceneLine(scene: ReelcraftSceneBeat): string {
  switch (scene.kind) {
    case 'concept-beat':
      return `${scene.payload.title}. ${scene.payload.body}`;
    case 'stat-callout': {
      const valueText = scene.payload.unit
        ? `${scene.payload.value} ${scene.payload.unit}`
        : scene.payload.value;
      const note = scene.payload.comparisonNote ? ` ${scene.payload.comparisonNote}` : '';
      return `${scene.payload.label}: ${valueText}.${note}`;
    }
    case 'bridge-solution':
      return `${scene.payload.problemSummary}. ${scene.payload.solutionLabel}: ${scene.payload.keyPoints.join(', ')}.`;
    case 'comparison-row':
      return `${scene.payload.criterion}: ${scene.payload.left.label} (${scene.payload.left.valueText}) melawan ${scene.payload.right.label} (${scene.payload.right.valueText}).`;
    case 'verdict-split':
      return `Pilih kiri bila ${scene.payload.leftBestFor}. Pilih kanan bila ${scene.payload.rightBestFor}. Catatan jujur: ${scene.payload.honestCaveat}`;
    case 'feature-spotlight': {
      const metric = scene.payload.metricText ? ` (${scene.payload.metricText})` : '';
      return `${scene.payload.headline}${metric}. ${scene.payload.detail}`;
    }
    case 'pros-cons':
      return `Kelebihan: ${scene.payload.pros.join(', ')}. Kekurangan: ${scene.payload.cons.join(', ')}. Skip bila: ${scene.payload.whoShouldSkip}`;
  }
}

export function buildVoiceoverScriptMarkdown(episode: ReelcraftEpisode): string {
  const plannedSec = computePlannedDurationSec(episode);
  const lines: string[] = [
    `# Voiceover Script: ${episode.id}`,
    '',
    `- **Brand Pack:** \`${episode.brandId}\``,
    `- **Archetype:** \`${episode.archetype}\` (\`${episode.visualStyle}\`)`,
    `- **Planned Duration:** ${plannedSec}s`,
    `- **Voiceover Mode:** \`${episode.provenance.voiceoverSource}\``,
    '',
    '## Beat Sheet (Target 135-155 WPM)',
    '',
  ];

  let cursor = 0;
  const hookEnd = Number((cursor + episode.hook.durationSec).toFixed(2));
  lines.push(`### [0.0s - ${formatSec(hookEnd)}] Hook`);
  lines.push(`${episode.hook.headline}.`);
  lines.push('');
  cursor = hookEnd;

  const spokenSegments: string[] = [episode.hook.headline];

  for (let i = 0; i < episode.scenes.length; i += 1) {
    const scene = episode.scenes[i];
    if (!scene) {
      continue;
    }
    const sceneEnd = Number((cursor + scene.durationSec).toFixed(2));
    const spoken = summarizeSceneLine(scene);
    spokenSegments.push(spoken);

    lines.push(`### [${formatSec(cursor)} - ${formatSec(sceneEnd)}] Scene ${i + 1}: ${scene.id} (${scene.kind})`);
    lines.push(spoken);
    lines.push('');
    cursor = sceneEnd;
  }

  const ctaEnd = Number((cursor + episode.affiliateOffer.ctaDurationSec).toFixed(2));
  const ctaLine = episode.affiliateOffer.ctaSubtext
    ? `${episode.affiliateOffer.ctaHeadline}. ${episode.affiliateOffer.ctaSubtext}.`
    : `${episode.affiliateOffer.ctaHeadline}.`;
  spokenSegments.push(ctaLine);

  lines.push(`### [${formatSec(cursor)} - ${formatSec(ctaEnd)}] CTA End Card`);
  lines.push(ctaLine);
  lines.push('');

  const wordCount = spokenSegments
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const estimatedReadSec = Math.round((wordCount / 145) * 60);

  lines.push('## Pacing Summary');
  lines.push('');
  lines.push(`- **Estimated Word Count:** ${wordCount} words`);
  lines.push(`- **Estimated Read Time (145 WPM):** ~${estimatedReadSec}s`);
  lines.push('');

  return lines.join('\n');
}
