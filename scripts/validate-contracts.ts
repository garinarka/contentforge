import fs from 'node:fs';
import path from 'node:path';
import { loadBriefWorkspace, syncBriefToDatabase } from '../src/cli/workspace.js';
import {
  ContentBriefSchema,
  ReelcraftEpisodeSchema,
  WebtrahArticleSchema,
} from '../src/contracts/index.js';
import { evaluateQualityGate } from '../src/quality/index.js';
import { ClusterRepository, openDatabase, runMigrations } from '../src/state/index.js';

const REPO_ROOT = process.cwd();
const SAMPLES_ROOT = path.join(REPO_ROOT, 'content', 'samples');

function main(): void {
  if (!fs.existsSync(SAMPLES_ROOT)) {
    throw new Error(`Samples directory missing: ${SAMPLES_ROOT}`);
  }

  const sampleDirs = fs
    .readdirSync(SAMPLES_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(SAMPLES_ROOT, entry.name))
    .sort();

  if (sampleDirs.length === 0) {
    throw new Error('No sample fixtures found in content/samples/');
  }

  const db = openDatabase();
  const failures: string[] = [];

  try {
    runMigrations(db);
    const clusterRepo = new ClusterRepository(db);

    for (const dir of sampleDirs) {
      const name = path.basename(dir);
      const loaded = loadBriefWorkspace(dir);
      const brief = ContentBriefSchema.parse(loaded.briefRaw);

      clusterRepo.upsertCluster({
        id: brief.clusterId,
        product: brief.targets.length === 2 ? 'shared' : brief.targets[0] === 'webtrah-blog' ? 'webtrah' : 'reelcraft',
        name: brief.clusterId,
        pillarKeyword: brief.primaryKeyword,
        description: `Sample cluster for ${name}`,
      });

      if (loaded.webtrahArticleRaw !== undefined) {
        WebtrahArticleSchema.parse(loaded.webtrahArticleRaw);
      }
      for (const epRaw of loaded.reelcraftEpisodesRaw) {
        ReelcraftEpisodeSchema.parse(epRaw);
      }

      syncBriefToDatabase(db, loaded, REPO_ROOT);
      const report = evaluateQualityGate({
        brief: loaded.briefRaw,
        webtrahArticle: loaded.webtrahArticleRaw,
        reelcraftEpisodes: loaded.reelcraftEpisodesRaw,
        db,
      });

      if (!report.passed) {
        failures.push(
          `Sample "${name}" failed Quality Gate (score=${report.score}, blockers=${report.blockers.map((b) => `${b.ruleId}:${b.message}`).join('; ')})`,
        );
      } else {
        console.log(
          `[OK] Sample "${name}": score=${report.score}/100, blockers=0, warnings=${report.warnings.length}`,
        );
      }
    }
  } finally {
    db.close();
  }

  if (failures.length > 0) {
    console.error('Contract validation FAILED:');
    for (const failure of failures) {
      console.error(`  - ${failure}`);
    }
    process.exit(1);
  }

  console.log(`Contract validation PASSED (${sampleDirs.length} reference sample(s) verified).`);
}

main();
