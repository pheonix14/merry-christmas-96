import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const outDir = path.join(rootDir, '_site');

const RUNTIME_ITEMS = ['index.html', 'styles', 'src', 'data'];

async function copyRecursive(src, dest) {
  const stat = await fs.stat(src);
  if (stat.isDirectory()) {
    await fs.mkdir(dest, { recursive: true });
    const entries = await fs.readdir(src);
    for (const name of entries) {
      await copyRecursive(path.join(src, name), path.join(dest, name));
    }
  } else {
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(src, dest);
  }
}

async function main() {
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });

  for (const item of RUNTIME_ITEMS) {
    await copyRecursive(path.join(rootDir, item), path.join(outDir, item));
  }

  // Ensure GitHub Pages serves files cleanly without Jekyll interference
  await fs.writeFile(path.join(outDir, '.nojekyll'), '', 'utf8');
  console.log(`Built static site into ${outDir}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
