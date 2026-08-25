/**
 * 字符串工具
 */

/**
 * 规范化字符串（去除标点、空格、大小写）
 * @param {string} str
 * @returns {string}
 */
export function normalize(str) {
  return str
    .trim()
    .replace(/[.,!?;:'"()[\]{}]/g, '')
    .replace(/\s+/g, ' ')
    .toUpperCase();
}

/**
 * 比较两个字符串（规范化后）
 * @param {string} a
 * @param {string} b
 * @returns {boolean}
 */
export function fuzzyEquals(a, b) {
  return normalize(a) === normalize(b);
}

/**
 * Levenshtein 距离（编辑距离）
 * @param {string} a
 * @param {string} b
 * @returns {number}
 */
export function levenshtein(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      );
    }
  }
  return dp[m][n];
}

/**
 * 截断字符串
 * @param {string} str
 * @param {number} max
 * @param {string} [ellipsis]
 * @returns {string}
 */
export function truncate(str, max, ellipsis = '...') {
  if (str.length <= max) return str;
  return str.slice(0, max - ellipsis.length) + ellipsis;
}

/**
 * 简单的模板插值（{var}）
 * @param {string} template
 * @param {Object<string, any>} vars
 * @returns {string}
 */
export function template(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined ? String(vars[key]) : `{${key}}`,
  );
}
