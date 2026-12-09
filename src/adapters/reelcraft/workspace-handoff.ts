import fs from 'node:fs';
import {
  ReelcraftEpisodeSchema,
  type ReelcraftEpisode,
} from '../../contracts/index.js';
import { assertWithinRoot, resolveSafeChildPath } from '../../security/index.js';
import { buildSocialCaptionsMarkdown } from './captions-builder.js';
import {
  buildReelcraftHandoffManifest,
  type ReelcraftHandoffManifest,
} from './manifest-builder.js';
import { buildVoiceoverScriptMarkdown } from './script-builder.js';

export class ReelcraftHandoffError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ReelcraftHandoffError';
  }
}

export interface ReelcraftBundleFiles {
  outputDir: string;
  episodeJsonPath: string;
  voiceoverScriptPath: string;
  socialCaptionsPath: string;
  handoffManifestPath: string;
  manifest: ReelcraftHandoffManifest;
}

function writeEpisodeFilesToDir(
  targetDir: string,
  episode: ReelcraftEpisode,
  manifest: ReelcraftHandoffManifest,
  briefThesis?: string,
): ReelcraftBundleFiles {
  const episodeJsonPath = resolveSafeChildPath(targetDir, 'episode.json');
  const voiceoverScriptPath = resolveSafeChildPath(targetDir, 'voiceover-script.md');
  const socialCaptionsPath = resolveSafeChildPath(targetDir, 'social-captions.md');
  const handoffManifestPath = resolveSafeChildPath(targetDir, 'handoff-manifest.json');

  const voiceoverScript = buildVoiceoverScriptMarkdown(episode);
  const socialCaptions = buildSocialCaptionsMarkdown(episode, { briefThesis });

  fs.writeFileSync(episodeJsonPath, `${JSON.stringify(episode, null, 2)}\n`, 'utf8');
  fs.writeFileSync(voiceoverScriptPath, voiceoverScript, 'utf8');
  fs.writeFileSync(socialCaptionsPath, socialCaptions, 'utf8');
  fs.writeFileSync(handoffManifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  return {
    outputDir: targetDir,
    episodeJsonPath,
    voiceoverScriptPath,
    socialCaptionsPath,
    handoffManifestPath,
    manifest,
  };
}

export function writeReelcraftBundle(input: {
  briefId: string;
  episode: ReelcraftEpisode;
  outRootDir: string;
  briefThesis?: string;
  approval?: { approvalId: string; reviewer: string; decidedAt: string } | null;
}): ReelcraftBundleFiles {
  const validated = ReelcraftEpisodeSchema.parse(input.episode);
  fs.mkdirSync(input.outRootDir, { recursive: true });
  const outputDir = resolveSafeChildPath(input.outRootDir, 'reelcraft', validated.id);
  fs.mkdirSync(outputDir, { recursive: true });

  const manifest = buildReelcraftHandoffManifest({
    briefId: input.briefId,
    episode: validated,
    approval: input.approval,
  });

  return writeEpisodeFilesToDir(outputDir, validated, manifest, input.briefThesis);
}

// Safely exports into <REELCRAFT_ROOT>/content/episodes/<episode-id>/ without deleting existing assets/.
export function handoffToReelcraftWorkspace(input: {
  briefId: string;
  episode: ReelcraftEpisode;
  reelcraftRootDir: string;
  briefThesis?: string;
  approval?: { approvalId: string; reviewer: string; decidedAt: string } | null;
  force?: boolean;
}): ReelcraftBundleFiles & { assetsDir: string } {
  const validated = ReelcraftEpisodeSchema.parse(input.episode);
  const rootPath = assertWithinRoot(input.reelcraftRootDir, '.');
  const episodesRoot = resolveSafeChildPath(rootPath, 'content', 'episodes');
  fs.mkdirSync(episodesRoot, { recursive: true });

  const episodeDir = resolveSafeChildPath(episodesRoot, validated.id);
  const existingEpisodeJson = resolveSafeChildPath(episodesRoot, validated.id, 'episode.json');

  if (fs.existsSync(existingEpisodeJson) && !input.force) {
    throw new ReelcraftHandoffError(
      `Destination episode already exists at ${episodeDir}; pass force=true (--force) to overwrite`,
    );
  }

  fs.mkdirSync(episodeDir, { recursive: true });
  const assetsDir = resolveSafeChildPath(episodeDir, 'assets');
  fs.mkdirSync(assetsDir, { recursive: true });

  const manifest = buildReelcraftHandoffManifest({
    briefId: input.briefId,
    episode: validated,
    approval: input.approval,
  });

  const written = writeEpisodeFilesToDir(episodeDir, validated, manifest, input.briefThesis);
  return { ...written, assetsDir };
}
