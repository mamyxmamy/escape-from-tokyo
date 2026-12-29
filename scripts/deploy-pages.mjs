import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO_ROOT = process.cwd();
const DIST_DIR = resolve(REPO_ROOT, 'dist');
const REMOTE_URL = 'https://github.com/mamyxmamy/escape-from-tokyo.git';
const BRANCH = 'gh-pages';

function run(cmd, args, cwd) {
  execFileSync(cmd, args, { cwd, stdio: 'inherit' });
}

console.log('[deploy:pages] Building production bundle...');
run('npm', ['run', 'build'], REPO_ROOT);

if (!existsSync(DIST_DIR)) {
  throw new Error('dist/ directory not found after build.');
}

// Ensure GitHub Pages serves Vite assets cleanly without Jekyll processing
writeFileSync(join(DIST_DIR, '.nojekyll'), '');

const tempDir = mkdtempSync(join(tmpdir(), 'escape-from-tokyo-gh-pages-'));
try {
  cpSync(DIST_DIR, tempDir, { recursive: true });
  run('git', ['init', '-b', BRANCH], tempDir);

  // Copy git author identity from parent repo if available
  for (const key of ['user.name', 'user.email']) {
    try {
      const val = execFileSync('git', ['config', '--get', key], {
        cwd: REPO_ROOT,
        encoding: 'utf8',
      }).trim();
      if (val) run('git', ['config', key, val], tempDir);
    } catch {
      // Fall back to global git config
    }
  }

  run('git', ['add', '-A'], tempDir);
  run('git', ['commit', '-m', 'Deploy ESCAPE FROM TOKYO Phase 1 MVP to GitHub Pages'], tempDir);
  run('git', ['remote', 'add', 'origin', REMOTE_URL], tempDir);
  console.log(`[deploy:pages] Pushing dist/ to origin/${BRANCH}...`);
  run('git', ['push', '--force', 'origin', BRANCH], tempDir);
  console.log('[deploy:pages] Done! URL: https://mamyxmamy.github.io/escape-from-tokyo/');
} finally {
  rmSync(tempDir, { recursive: true, force: true });
}
