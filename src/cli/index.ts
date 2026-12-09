import { loadLocalEnv } from './env.js';
import { runCli } from './runner.js';

async function main(): Promise<void> {
  loadLocalEnv(process.cwd());
  const exitCode = await runCli(process.argv.slice(2));
  process.exit(exitCode);
}

void main();
