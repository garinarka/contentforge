import { describe, expect, it } from 'vitest';
import {
  ReelcraftEpisodeSchema,
  computePlannedDurationSec,
} from '../src/contracts/index.js';

function makeValidComparisonEpisode() {
  return {
    schemaVersion: '1.0' as const,
    id: '2026-12-tws-200k-compare',
    brandId: 'studio-slate',
    archetype: 'vs-comparison' as const,
    visualStyle: 'clean-showcase' as const,
    canvas: {
      width: 1080 as const,
      height: 1920 as const,
      fps: 30 as const,
    },
    provenance: {
      voiceoverSource: 'human' as const,
      ttsProvider: null,
      visualSource: 'code-motion' as const,
      productClaimsVerified: true,
      notes: 'Spek diverifikasi dari official store halaman PDP.',
    },
    hook: {
      durationSec: 3.0,
      kicker: 'KOMPARASI TWS 200 RIBUAN',
      headline: 'Jangan salah pilih di 1 spek ini',
      highlightWord: '1 spek',
      sfxOnEnter: 'riser' as const,
    },
    scenes: [
      {
        id: 'battery-compare',
        kind: 'comparison-row' as const,
        durationSec: 5.5,
        cameraMove: 'push-in' as const,
        sfxOnEnter: 'whoosh' as const,
        payload: {
          criterion: 'Daya Tahan Baterai',
          left: { label: 'TWS Alpha', valueText: '28 Jam', score: 70 },
          right: { label: 'TWS Beta', valueText: '40 Jam', score: 95 },
          winner: 'right' as const,
        },
      },
      {
        id: 'honest-verdict',
        kind: 'verdict-split' as const,
        durationSec: 6.0,
        cameraMove: 'pull-back' as const,
        sfxOnEnter: 'pop' as const,
        payload: {
          leftBestFor: 'Pemakai harian yang cari bodi ringan dan pas di telinga kecil',
          rightBestFor: 'Komuter jarak jauh yang butuh baterai awet seharian',
          honestCaveat: 'Keduanya belum punya multipoint connection untuk dua perangkat sekaligus.',
        },
      },
    ],
    audio: {
      voiceoverFile: null,
      voiceoverVolume: 1.0,
      bgmFile: null,
      bgmVolume: 0.14,
      bgmDuckedVolume: 0.05,
    },
    captions: {
      source: 'inline' as const,
      cues: [
        {
          startSec: 0.0,
          endSec: 1.5,
          text: 'Jangan salah pilih TWS 200 ribuan',
          words: [
            { word: 'Jangan', startSec: 0.0, endSec: 0.35 },
            { word: 'salah', startSec: 0.35, endSec: 0.7 },
            { word: 'pilih', startSec: 0.7, endSec: 1.0 },
            { word: 'TWS', startSec: 1.0, endSec: 1.5 },
          ],
        },
        {
          startSec: 1.48,
          endSec: 3.0,
          text: 'Cek dulu beda baterainya',
        },
      ],
    },
    affiliateOffer: {
      funnelStage: 'mofu-comparison' as const,
      ctaType: 'link-bio' as const,
      ctaDurationSec: 3.5,
      ctaHeadline: 'Cek daftar TWS pilihan di Link Bio',
      ctaSubtext: 'Kategori: Audio & Gadget',
      disclosureText: 'Tautan afiliasi',
      referenceProductName: 'TWS Alpha vs TWS Beta',
    },
  };
}

describe('ReelcraftEpisodeSchema v1.0 parity', () => {
  it('accepts valid episodes across vs-comparison, explainer-hook, and spec-breakdown archetypes', () => {
    const comparison = makeValidComparisonEpisode();
    const parsedComparison = ReelcraftEpisodeSchema.parse(comparison);
    expect(computePlannedDurationSec(parsedComparison)).toBe(18);

    const explainer = {
      ...makeValidComparisonEpisode(),
      id: '2026-12-urutan-buyut-canggah',
      brandId: 'editorial-paper',
      archetype: 'explainer-hook' as const,
      visualStyle: 'neo-window' as const,
      scenes: [
        {
          id: 'concept-levels',
          kind: 'concept-beat' as const,
          durationSec: 6.0,
          cameraMove: 'steady-drift' as const,
          sfxOnEnter: 'whoosh' as const,
          payload: {
            kicker: 'GENERASI KE-4',
            title: 'Canggah berada tepat di atas Buyut',
            body: 'Catat generasi berurutan agar catatan Trah keluarga tidak tertukar antar cabang.',
            highlightStat: '10 Tingkat',
          },
        },
        {
          id: 'bridge-webtrah',
          kind: 'bridge-solution' as const,
          durationSec: 5.5,
          cameraMove: 'push-in' as const,
          sfxOnEnter: 'tick' as const,
          payload: {
            problemSummary: 'Catatan kertas mudah hilang saat keluarga menyebar ke luar kota',
            solutionLabel: 'Mulai rapi dari 3 generasi terdekat',
            keyPoints: ['Catat tahun perkiraan', 'Simpan sumber foto', 'Bagikan ke keluarga inti'],
          },
        },
      ],
    };
    expect(ReelcraftEpisodeSchema.safeParse(explainer).success).toBe(true);

    const specBreakdown = {
      ...makeValidComparisonEpisode(),
      id: '2026-12-stand-laptop-review',
      archetype: 'spec-breakdown' as const,
      visualStyle: 'punchy-kinetic' as const,
      scenes: [
        {
          id: 'hinge-strength',
          kind: 'feature-spotlight' as const,
          durationSec: 5.5,
          cameraMove: 'pan-left' as const,
          sfxOnEnter: 'pop' as const,
          payload: {
            featureTag: 'ENGSEL ALUMINIUM',
            headline: 'Tetap kokoh menopang laptop 16 inci',
            metricText: 'Beban 5 kg',
            detail: 'Tidak goyang saat mengetik cepat di meja kerja harian.',
          },
        },
        {
          id: 'pros-cons-check',
          kind: 'pros-cons' as const,
          durationSec: 6.0,
          cameraMove: 'pull-back' as const,
          sfxOnEnter: 'whoosh' as const,
          payload: {
            pros: ['Lipat rata masuk tas kerja', 'Karet anti selip tebal'],
            cons: ['Bobot lebih berat dari plastik', 'Sudut tertinggi terbatas'],
            whoShouldSkip: 'Kurang cocok jika kamu hanya mengetik di pangkuan tanpa meja.',
          },
        },
      ],
    };
    expect(ReelcraftEpisodeSchema.safeParse(specBreakdown).success).toBe(true);
  });

  it('rejects mismatched archetype scene kinds, tts without ttsProvider, and invalid ducking', () => {
    const mismatch = makeValidComparisonEpisode();
    mismatch.archetype = 'explainer-hook' as unknown as 'vs-comparison';
    expect(ReelcraftEpisodeSchema.safeParse(mismatch).success).toBe(false);

    const missingTts = {
      ...makeValidComparisonEpisode(),
      provenance: {
        ...makeValidComparisonEpisode().provenance,
        voiceoverSource: 'tts' as const,
        ttsProvider: null,
      },
    };
    expect(ReelcraftEpisodeSchema.safeParse(missingTts).success).toBe(false);

    const badDucking = makeValidComparisonEpisode();
    badDucking.audio.bgmVolume = 0.1;
    badDucking.audio.bgmDuckedVolume = 0.2;
    expect(ReelcraftEpisodeSchema.safeParse(badDucking).success).toBe(false);
  });

  it('rejects oversized hook/captions, overlapping caption cues, out-of-range duration, and em dashes', () => {
    const longHook = makeValidComparisonEpisode();
    longHook.hook.headline = 'A'.repeat(66);
    expect(ReelcraftEpisodeSchema.safeParse(longHook).success).toBe(false);

    const longCaption = makeValidComparisonEpisode();
    longCaption.captions.cues[0]!.text = 'B'.repeat(43);
    expect(ReelcraftEpisodeSchema.safeParse(longCaption).success).toBe(false);

    const overlappingCaptions = makeValidComparisonEpisode();
    overlappingCaptions.captions.cues[1]!.startSec = 1.2;
    expect(ReelcraftEpisodeSchema.safeParse(overlappingCaptions).success).toBe(false);

    const tooShort = makeValidComparisonEpisode();
    tooShort.hook.durationSec = 1.5;
    tooShort.scenes = [{ ...tooShort.scenes[0]!, durationSec: 2.0 }];
    tooShort.affiliateOffer.ctaDurationSec = 2.0;
    expect(ReelcraftEpisodeSchema.safeParse(tooShort).success).toBe(false);

    const withEmDash = makeValidComparisonEpisode();
    withEmDash.hook.headline = `TWS murah${'\u2014'}cek dulu baterainya`;
    expect(ReelcraftEpisodeSchema.safeParse(withEmDash).success).toBe(false);
  });
});
