import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const levelsDir = path.join(root, 'levels');
const files = (await readdir(levelsDir)).filter((file) => file.endsWith('.json')).sort();
const catalog = [];

for (const file of files) {
  const level = JSON.parse(await readFile(path.join(levelsDir, file), 'utf8'));
  for (const puzzle of level.puzzles || []) {
    catalog.push({
      chapter: level.chapter,
      level: level.id,
      id: puzzle.id,
      type: puzzle.type,
      title: puzzle.title,
      data: puzzle.data,
      hints: puzzle.hints,
    });
  }
}

await writeFile(path.join(root, 'puzzle-catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`);
console.log(`已导出 ${catalog.length} 个谜题。`);
