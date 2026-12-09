import type { ReelcraftEpisode } from '../../contracts/index.js';

export function buildSocialCaptionsMarkdown(
  episode: ReelcraftEpisode,
  options: { briefThesis?: string } = {},
): string {
  const isAffiliate = episode.affiliateOffer.ctaType !== 'none';
  const disclosureNote = isAffiliate
    ? `(${episode.affiliateOffer.disclosureText} #afiliasi)`
    : '';
  const summaryLine = options.briefThesis?.trim() || episode.hook.kicker;

  const ctaPrompt = isAffiliate
    ? `${episode.affiliateOffer.ctaHeadline}. ${disclosureNote}`
    : episode.affiliateOffer.ctaHeadline;

  const hashtags = isAffiliate
    ? '#afiliasi #rekomendasi #reviewjujur #edukasi'
    : '#edukasi #silsilah #keluarga #nusantara';

  return [
    `# Social Post Captions: ${episode.id}`,
    '',
    '## TikTok',
    `${episode.hook.headline}. ${summaryLine}`,
    `${ctaPrompt}`,
    hashtags,
    '',
    '## Instagram Reels',
    `${episode.hook.headline}.`,
    '',
    `${summaryLine}`,
    '',
    `${ctaPrompt}`,
    hashtags,
    '',
    '## YouTube Shorts',
    `**Title:** ${episode.hook.headline}`,
    `**Description:** ${summaryLine} ${ctaPrompt} ${hashtags}`,
    '',
    '## Shopee Video',
    `${episode.hook.headline}. ${episode.affiliateOffer.referenceProductName}. ${ctaPrompt}`,
    isAffiliate
      ? '- Checklist: Aktifkan toggle AI-Generated Inform bila menggunakan TTS/visual AI.'
      : '- Catatan: Konten edukasi non-afiliasi.',
    '',
  ].join('\n');
}
