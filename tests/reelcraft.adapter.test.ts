import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import type { ContentBrief, ReelcraftEpisode, WebtrahArticle } from '../src/contracts/index.js';
import {
  ReelcraftHandoffError,
  buildReelcraftHandoffManifest,
  buildSocialCaptionsMarkdown,
  buildVoiceoverScriptMarkdown,
  exportContentCascade,
  handoffToReelcraftWorkspace,
} from '../src/adapters/index.js';
import {
  ClusterRepository,
  ContentRepository,
  LifecycleError,
  approveBrief,
  computeContentHash,
  listExportsByBriefId,
  openDatabase,
  recordQaRun,
  runMigrations,
} from '../src/state/index.js';

const tempDirs: string[] = [];

function createTempDir(prefix: string): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), prefix));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

function makeAffiliateEpisode(voiceoverSource: 'human' | 'tts' = 'human'): ReelcraftEpisode {
  return {
    schemaVersion: '1.0',
    id: '2026-12-tws-200k-compare',
    brandId: 'studio-slate',
    archetype: 'vs-comparison',
    visualStyle: 'clean-showcase',
    canvas: { width: 1080, height: 1920, fps: 30 },
    provenance: {
      voiceoverSource,
      ttsProvider: voiceoverSource === 'human' ? null : 'edge-tts',
      visualSource: 'code-motion',
      productClaimsVerified: true,
    },
    hook: {
      durationSec: 3.0,
      kicker: 'KOMPARASI TWS 200 RIBUAN',
      headline: 'Jangan salah pilih di 1 spek baterai ini',
      highlightWord: '1 spek',
      sfxOnEnter: 'riser',
    },
    scenes: [
      {
        id: 'battery-compare',
        kind: 'comparison-row',
        durationSec: 5.5,
        cameraMove: 'push-in',
        sfxOnEnter: 'whoosh',
        payload: {
          criterion: 'Daya Tahan Baterai',
          left: { label: 'TWS Alpha', valueText: '28 Jam', score: 70 },
          right: { label: 'TWS Beta', valueText: '40 Jam', score: 95 },
          winner: 'right',
        },
      },
      {
        id: 'verdict-honest',
        kind: 'verdict-split',
        durationSec: 6.0,
        cameraMove: 'pull-back',
        sfxOnEnter: 'pop',
        payload: {
          leftBestFor: 'Pemakai harian yang mencari bodi ringan',
          rightBestFor: 'Komuter yang butuh baterai awet seharian',
          honestCaveat: 'Keduanya belum mendukung multipoint dua perangkat sekaligus.',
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
      source: 'inline',
      cues: [
        { startSec: 0.0, endSec: 2.0, text: 'Jangan salah pilih TWS 200 ribuan' },
        { startSec: 2.0, endSec: 4.0, text: 'Cek dulu selisih baterainya' },
      ],
    },
    affiliateOffer: {
      funnelStage: 'mofu-comparison',
      ctaType: 'link-bio',
      ctaDurationSec: 3.5,
      ctaHeadline: 'Cek daftar TWS pilihan di Link Bio',
      ctaSubtext: 'Kategori: Audio & Gadget',
      disclosureText: 'Tautan afiliasi',
      referenceProductName: 'TWS Alpha vs TWS Beta',
    },
  };
}

describe('Reelcraft Adapter, Workspace Handoff & 1-to-Many Cascade', () => {
  it('generates VO script, zero-em-dash affiliate captions, and accurate shopeeAiToggleRequired', () => {
    const humanEp = makeAffiliateEpisode('human');
    const ttsEp = makeAffiliateEpisode('tts');

    const voScript = buildVoiceoverScriptMarkdown(humanEp);
    expect(voScript).toContain('# Voiceover Script: 2026-12-tws-200k-compare');
    expect(voScript).toContain('[0.0s - 3.0s] Hook');
    expect(voScript).not.toContain('\u2014');

    const captions = buildSocialCaptionsMarkdown(humanEp);
    expect(captions).toContain('#afiliasi');
    expect(captions).toContain('Tautan afiliasi');
    expect(captions).not.toContain('\u2014');

    const humanManifest = buildReelcraftHandoffManifest({
      briefId: '2026-12-tws-pack',
      episode: humanEp,
    });
    const ttsManifest = buildReelcraftHandoffManifest({
      briefId: '2026-12-tws-pack',
      episode: ttsEp,
    });

    expect(humanManifest.compliance.shopeeAiToggleRequired).toBe(false);
    expect(ttsManifest.compliance.shopeeAiToggleRequired).toBe(true);
  });

  it('hands off safely into Reelcraft workspace, blocks overwrite without force, and preserves assets/', () => {
    const reelcraftRoot = createTempDir('cf-reelcraft-repo-');
    const episode = makeAffiliateEpisode('human');

    const first = handoffToReelcraftWorkspace({
      briefId: '2026-12-tws-pack',
      episode,
      reelcraftRootDir: reelcraftRoot,
    });
    expect(fs.existsSync(first.episodeJsonPath)).toBe(true);
    expect(fs.existsSync(first.assetsDir)).toBe(true);

    const existingVo = path.join(first.assetsDir, 'vo.mp3');
    fs.writeFileSync(existingVo, 'human-voiceover-bytes', 'utf8');

    expect(() =>
      handoffToReelcraftWorkspace({
        briefId: '2026-12-tws-pack',
        episode,
        reelcraftRootDir: reelcraftRoot,
      }),
    ).toThrow(ReelcraftHandoffError);

    handoffToReelcraftWorkspace({
      briefId: '2026-12-tws-pack',
      episode,
      reelcraftRootDir: reelcraftRoot,
      force: true,
    });
    expect(fs.readFileSync(existingVo, 'utf8')).toBe('human-voiceover-bytes');
  });

  it('blocks unapproved cascade exports and succeeds across Webtrah + Reelcraft after human approval', async () => {
    const db = openDatabase();
    const outRoot = createTempDir('cf-out-');
    const reelcraftRoot = createTempDir('cf-rc-');

    try {
      runMigrations(db);
      const clusterRepo = new ClusterRepository(db);
      const contentRepo = new ContentRepository(db);

      clusterRepo.upsertCluster({
        id: 'shared-edukasi',
        product: 'shared',
        name: 'Edukasi & Produk',
        pillarKeyword: 'panduan audio dan arsip',
        description: 'Cluster gabungan untuk uji cascade',
      });

      const brief: ContentBrief = {
        schemaVersion: '1.0',
        id: '2026-12-cascade-demo',
        clusterId: 'shared-edukasi',
        intent: 'heritage-education',
        targets: ['webtrah-blog', 'reelcraft-episode'],
        language: 'id',
        primaryKeyword: 'panduan catatan arsip keluarga',
        secondaryKeywords: [],
        audiencePersona: 'Keluarga Indonesia penyusun arsip digital',
        coreThesis: 'Satu sumber fakta terverifikasi dapat diturunkan menjadi artikel blog dan video pendek.',
        claims: [
          {
            id: 'claim-01',
            category: 'historical-cultural',
            statement: 'Pencatatan silsilah yang jujur memisahkan tahun pasti dan tahun perkiraan.',
            sourceType: 'webtrah-internal-doc',
            sourceRef: 'webtrah:/panduan',
            verified: true,
            verifiedBy: 'garin',
            verifiedAt: '2026-12-09T09:00:00Z',
          },
        ],
        webtrahPlan: {
          category: 'panduan-silsilah',
          desiredWordCount: 900,
          internalLinkTargets: ['/panduan'],
          includeFaq: false,
        },
        reelcraftPlans: [
          {
            episodeId: '2026-12-tws-200k-compare',
            brandId: 'studio-slate',
            archetype: 'vs-comparison',
            visualStyle: 'clean-showcase',
            funnelStage: 'mofu-comparison',
            angle: 'Komparasi daya tahan baterai TWS 200 ribuan',
            voiceoverSource: 'human',
            ctaType: 'link-bio',
          },
        ],
      };

      const article: WebtrahArticle = {
        schemaVersion: '1.0',
        briefId: brief.id,
        slug: 'panduan-catatan-arsip-keluarga',
        status: 'draft',
        language: 'id-ID',
        title: 'Panduan Menyusun Catatan Arsip Keluarga Lintas Generasi',
        excerpt: 'Cara praktis merapikan arsip silsilah keluarga besar tanpa memaksakan tanggal yang belum pasti.',
        category: 'panduan-silsilah',
        tags: ['arsip-keluarga'],
        author: { name: 'Tim Editorial Webtrah', role: 'Redaksi' },
        seo: {
          seoTitle: 'Panduan Catatan Arsip Keluarga Lintas Generasi',
          metaDescription:
            'Pelajari langkah menyusun arsip silsilah keluarga besar secara rapi dan jujur terhadap ketidakpastian tanggal historis.',
          primaryKeyword: 'panduan catatan arsip keluarga',
          secondaryKeywords: [],
          canonicalPath: '/blog/panduan-catatan-arsip-keluarga',
        },
        featuredImage: {
          altText: 'Ilustrasi buku arsip keluarga Nusantara',
          promptBrief: 'Warm archival family ledger book on alabaster desk with emerald accents',
        },
        bodyMarkdown:
          '## Mengapa Arsip Keluarga Perlu Dipisahkan\n\nCatat sumber lisan dan bukti tertulis secara terpisah agar mudah dicek ulang.\n\n## Mulai Dari Tiga Generasi Terdekat\n\nMulailah dari orang tua, kakek nenek, dan saudara kandung sebelum memperluas cabang.',
        faqItems: [],
        internalLinks: [
          {
            path: '/panduan',
            anchorText: 'Panduan Kekerabatan Webtrah',
            reason: 'Tautan panduan utama',
          },
        ],
        readingTimeMin: 4,
        claimIds: ['claim-01'],
      };

      const episode = makeAffiliateEpisode('human');
      const contentHash = computeContentHash({
        brief,
        webtrahArticle: article,
        reelcraftEpisodes: [episode],
      });

      contentRepo.upsertContentItem({
        id: brief.id,
        clusterId: brief.clusterId,
        intent: brief.intent,
        targets: brief.targets,
        primaryKeyword: brief.primaryKeyword,
        status: 'DRAFTED',
        contentHash,
        briefPath: 'workspace/briefs/2026-12-cascade-demo/brief.json',
      });

      await expect(
        exportContentCascade({
          db,
          brief,
          webtrahArticle: article,
          reelcraftEpisodes: [episode],
          outRootDir: outRoot,
        }),
      ).rejects.toThrow(LifecycleError);

      recordQaRun(db, {
        schemaVersion: '1.0',
        runId: 'qa-cascade-01',
        briefId: brief.id,
        contentHash,
        evaluatedAt: '2026-12-09T09:00:00Z',
        passed: true,
        score: 95,
        blockers: [],
        warnings: [],
        metrics: { claimCount: 1, verifiedClaimCount: 1 },
      });
      approveBrief(db, { briefId: brief.id, reviewer: 'garin' });

      const result = await exportContentCascade({
        db,
        brief,
        webtrahArticle: article,
        reelcraftEpisodes: [episode],
        outRootDir: outRoot,
        handoffReelcraft: true,
        reelcraftRootDir: reelcraftRoot,
      });

      expect(result.webtrahBundle).not.toBeNull();
      expect(result.reelcraftBundles).toHaveLength(1);
      expect(result.reelcraftWorkspaceHandoffs).toHaveLength(1);
      expect(contentRepo.getContentItemById(brief.id)?.status).toBe('EXPORTED');
      expect(listExportsByBriefId(db, brief.id)).toHaveLength(3);
    } finally {
      db.close();
    }
  });
});
