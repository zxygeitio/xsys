import { readFile, writeFile } from 'node:fs/promises';

const catalog = JSON.parse(await readFile('puzzle-catalog.json', 'utf8'));
const supported = new Set([
  'cipher-caesar', 'cipher-vigenere', 'cipher-base64', 'cipher-morse', 'cipher-binary',
  'logic-sequence', 'logic-boolean', 'logic-circuit',
  'visual-hex-jigsaw', 'visual-spot-difference', 'visual-mirror-flip', 'visual-connect-path',
  'narrative-code-log', 'narrative-file-compare', 'narrative-timeline',
  'visual-jigsaw-map', 'cipher-mixed', 'logic-grid', 'visual-construction',
  'narrative-multiple-choice', 'cipher-paradox', 'puzzle-ultimate',
]);

function resolveType(declaredType, puzzleId) {
  if (supported.has(declaredType)) return declaredType;
  const id = String(puzzleId || '');
  if (id.includes('caesar') || id.includes('vigenere') || id.includes('base64') || id.includes('morse') || id.includes('binary')) return 'cipher-caesar';
  if (id.includes('sequence')) return 'logic-sequence';
  if (id.includes('boolean')) return 'logic-boolean';
  if (id.includes('circuit')) return 'logic-circuit';
  if (id.includes('hex')) return 'visual-hex-jigsaw';
  if (id.includes('spot') || id.includes('difference')) return 'visual-spot-difference';
  if (id.includes('log')) return 'narrative-code-log';
  if (id.includes('file') || id.includes('compare')) return 'narrative-file-compare';
  if (id.includes('timeline')) return 'narrative-timeline';
  return 'generic-answer';
}

const rows = catalog.map((puzzle) => {
  const resolvedType = resolveType(puzzle.type, puzzle.id);
  const fallback = resolvedType === 'generic-answer';
  const issue = fallback
    ? '当前无专属 UI，退化为通用答案输入，交互叙事与关卡概念不匹配。'
    : '';
  return {
    chapter: puzzle.chapter,
    id: puzzle.id,
    title: puzzle.title,
    declaredType: puzzle.type,
    resolvedType,
    fallback,
    issue,
  };
});

const grouped = Object.values(rows.reduce((result, row) => {
  const key = row.resolvedType;
  result[key] ||= [];
  result[key].push(row.id);
  return result;
}, {}));

const report = {
  totalPuzzles: rows.length,
  chapters: [...new Set(rows.map((row) => row.chapter))].length,
  fallbackPuzzles: rows.filter((row) => row.fallback),
  componentGroups: Object.fromEntries(Object.entries(rows.reduce((result, row) => {
    result[row.resolvedType] = (result[row.resolvedType] || 0) + 1;
    return result;
  }, {})).sort(([a], [b]) => a.localeCompare(b))),
  rows,
};

await writeFile('chapter-experience-audit.json', `${JSON.stringify(report, null, 2)}\n`);
const markdown = [
  '# 全章节体验基线审计',
  '',
  `- 谜题总数：${report.totalPuzzles}`,
  `- 覆盖章节：${report.chapters}`,
  `- 专属交互缺口：${report.fallbackPuzzles.length}`,
  '',
  '## 组件分布',
  '',
  '| 实际 UI 类型 | 数量 |',
  '|---|---:|',
  ...Object.entries(report.componentGroups).map(([type, count]) => `| ${type} | ${count} |`),
  '',
  '## 需优先升级的关卡',
  '',
  '| 章节 | 谜题 | 声明类型 | 当前实际 UI | 缺口 |',
  '|---:|---|---|---|---|',
  ...report.fallbackPuzzles.map((row) => `| ${row.chapter} | ${row.title} | ${row.declaredType} | ${row.resolvedType} | ${row.issue} |`),
  '',
].join('\n');
await writeFile('chapter-experience-audit.md', markdown);
console.log(JSON.stringify({ totalPuzzles: report.totalPuzzles, fallbackPuzzles: report.fallbackPuzzles.length, componentGroups: report.componentGroups }, null, 2));
