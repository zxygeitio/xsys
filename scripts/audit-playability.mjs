import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const levelsDir = path.join(root, 'levels');
const dialoguesDir = path.join(root, 'src', 'data', 'dialogues');
const supportedPuzzleTypes = new Set([
  'cipher-caesar', 'cipher-vigenere', 'cipher-base64', 'cipher-morse', 'cipher-binary',
  'logic-sequence', 'logic-boolean', 'logic-circuit',
  'visual-hex-jigsaw', 'visual-spot-difference', 'visual-mirror-flip', 'visual-connect-path',
  'narrative-code-log', 'narrative-file-compare', 'narrative-timeline',
]);

function collectActions(nodes) {
  return Object.values(nodes).flatMap((node) => node.actions || []);
}

function hasGenericAnswer(puzzle) {
  const data = puzzle.data || {};
  return Boolean(
    data.answer
    || data.correctAnswer
    || data.correctStrategy
    || data.target
    || data.playerPath
    || (Array.isArray(data.answers) && data.answers.length)
    || (Array.isArray(data.components) && data.components.length),
  );
}

const levelFiles = (await readdir(levelsDir)).filter((file) => file.endsWith('.json')).sort();
const issues = [];

for (const levelFile of levelFiles) {
  const level = JSON.parse(await readFile(path.join(levelsDir, levelFile), 'utf8'));
  const dialoguePath = path.join(dialoguesDir, `${level.dialogueScript}.json`);
  let dialogue;

  try {
    dialogue = JSON.parse(await readFile(dialoguePath, 'utf8'));
  } catch {
    issues.push({ chapter: level.chapter, kind: '缺失对话', detail: level.dialogueScript });
    continue;
  }

  const actions = collectActions(dialogue.nodes);
  const declared = new Set((level.puzzles || []).map((puzzle) => puzzle.id));
  const triggered = new Set(actions
    .filter((action) => action.type === 'emit' && action.event === 'puzzle:start')
    .map((action) => action.payload?.puzzleId)
    .filter(Boolean));
  const chapterEnds = actions.filter((action) => action.type === 'emit' && action.event === 'chapter:end');

  for (const puzzle of level.puzzles || []) {
    if (!triggered.has(puzzle.id)) issues.push({ chapter: level.chapter, kind: '未触发谜题', detail: puzzle.id });
    if (!supportedPuzzleTypes.has(puzzle.type) && !hasGenericAnswer(puzzle)) {
      issues.push({ chapter: level.chapter, kind: '通用回退谜题缺少答案', detail: puzzle.id });
    }
  }
  for (const puzzleId of triggered) {
    if (!declared.has(puzzleId)) issues.push({ chapter: level.chapter, kind: '触发了未配置谜题', detail: puzzleId });
  }
  if (level.chapter <= 20 && chapterEnds.length === 0) {
    issues.push({ chapter: level.chapter, kind: '缺失章节完成事件', detail: level.dialogueScript });
  }
}

console.log(`审计章节数：${levelFiles.length}`);
console.log(`发现问题：${issues.length}`);
for (const issue of issues) console.log(`第 ${issue.chapter} 章 | ${issue.kind} | ${issue.detail}`);

if (issues.length > 0) process.exitCode = 1;
