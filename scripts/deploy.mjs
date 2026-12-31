import { execSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function run(cmd, cwd = process.cwd()) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');

// 1. Build fresh production bundle
run('npm run build', rootDir);

// 2. Read origin remote URL
const remoteUrl = execSync('git remote get-url origin', { cwd: rootDir, encoding: 'utf8' }).trim();
if (!remoteUrl) {
  throw new Error('Không tìm thấy git remote "origin".');
}

// 3. Publish dist/ to gh-pages branch using a clean temp directory
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'study-hub-deploy-'));
try {
  fs.cpSync(distDir, tmpDir, { recursive: true });
  fs.writeFileSync(path.join(tmpDir, '.nojekyll'), '');

  run('git init -b gh-pages', tmpDir);
  run('git add .', tmpDir);
  run('git commit -m "Deploy unified Study Hub to GitHub Pages"', tmpDir);
  run(`git remote add origin "${remoteUrl}"`, tmpDir);
  run('git push -f origin gh-pages', tmpDir);

  console.log('\nDeploy thanh cong! Link online se cap nhat sau ~30 giay.');
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
