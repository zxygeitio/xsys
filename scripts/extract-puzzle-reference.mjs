import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const levelsDir = path.join(root, 'levels');
const outputPath = path.join(root, 'puzzle-reference-audit.json');

const levelFiles = fs.readdirSync(levelsDir)
  .filter((file) => file.endsWith('.json'))
  .sort((a, b) => a.localeCompare(b));

const audit = levelFiles.map((file) => {
  const sourcePath = path.join(levelsDir, file);
  const level = JSON.parse(fs.readFileSync(sourcePath, 'utf8'));
  return {
    file,
    id: level.id ?? path.basename(file, '.json'),
    dialogueScript: level.dialogueScript ?? null,
    puzzles: (level.puzzles ?? []).map((puzzle) => ({
      id: puzzle.id,
      type: puzzle.type,
      title: puzzle.title,
      timeLimit: puzzle.timeLimit ?? null,
      maxAttempts: puzzle.ui?.maxAttempts ?? null,
      data: puzzle.data ?? {},
      hints: puzzle.hints ?? [],
      onSolve: puzzle.onSolve ?? null,
    })),
  };
});

fs.writeFileSync(outputPath, `${JSON.stringify(audit, null, 2)}\n`, 'utf8');
console.log(`已审计 ${audit.length} 个关卡，输出：${outputPath}`);
for (const level of audit) {
  for (const puzzle of level.puzzles) {
    console.log(`${level.id}\t${puzzle.id}\t${puzzle.type}`);
  }
}
