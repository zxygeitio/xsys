#!/usr/bin/env node
/**
 * 数据验证脚本
 * 验证所有对话脚本和关卡数据的格式
 *
 * 运行：node scripts/validate-data.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

let errorCount = 0;
let warningCount = 0;

/**
 * 报告错误
 */
function error(msg) {
  console.error(`  ✖ ${msg}`);
  errorCount++;
}

/**
 * 报告警告
 */
function warn(msg) {
  console.warn(`  ⚠ ${msg}`);
  warningCount++;
}

/**
 * 报告成功
 */
function ok(msg) {
  console.log(`  ✓ ${msg}`);
}

/**
 * ============================================================================
 * 密码谜题数学校验规则
 * 与 src/game/puzzles/CipherPuzzle.js 的实现保持同步（该文件如再调整，此处必须同步）：
 * - 凯撒/维吉尼亚统一使用正模 ((x % 26) + 26) % 26；
 * - 摩斯电码 '/' 与连续空格（≥2）都还原为词间空格；
 * - normalize 去除 ASCII 标点、转大写、大小写不敏感但保留空格。
 * ============================================================================
 */

/**
 * 引擎 normalize（对应 CipherPuzzle#normalize）
 * @param {string} input
 * @param {Object} [ui] 谜题 ui 配置（ignorePunctuation / caseSensitive）
 * @returns {string}
 */
function normalizeAnswer(input, ui = {}) {
  let s = String(input ?? '').trim();
  if (ui.ignorePunctuation !== false) {
    s = s.replace(/[.,!?;:'"()[\]{}]/g, '');
  }
  if (ui.caseSensitive !== true) {
    s = s.toUpperCase();
  }
  return s.replace(/\s+/g, ' ');
}

/**
 * 凯撒解码（对应 CaesarCipher.decode）
 * @param {string} ciphertext
 * @param {number} shift
 * @returns {string}
 */
function caesarDecode(ciphertext, shift) {
  return String(ciphertext).replace(/[A-Za-z]/g, (char) => {
    const base = char <= 'Z' ? 65 : 97;
    const offset = (((char.charCodeAt(0) - base - shift) % 26) + 26) % 26;
    return String.fromCharCode(offset + base);
  });
}

/**
 * 维吉尼亚解码（对应 VigenereCipher.decode：key 下标只在字母上前进）
 * @param {string} ciphertext
 * @param {string} key
 * @returns {string}
 */
function vigenereDecode(ciphertext, key) {
  let result = '';
  let keyIndex = 0;
  for (const char of String(ciphertext)) {
    if (/[A-Za-z]/.test(char)) {
      const base = char <= 'Z' ? 65 : 97;
      const keyChar = key[keyIndex % key.length].toUpperCase();
      const shift = keyChar.charCodeAt(0) - 65;
      const offset = (((char.toUpperCase().charCodeAt(0) - 65 - shift) % 26) + 26) % 26;
      result += String.fromCharCode(offset + base);
      keyIndex++;
    } else {
      result += char;
    }
  }
  return result;
}

const MORSE_MAP = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
};

/**
 * 摩斯解码（对应 MorseCode.decode：'/' 与连续空格都是词分隔）
 * @param {string} morse
 * @returns {string}
 */
function morseDecode(morse) {
  const reversed = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));
  return String(morse ?? '')
    .trim()
    .replace(/\s*\/\s*/g, '  ')
    .split(/\s{2,}/)
    .map((word) => word
      .split(' ')
      .map((code) => reversed[code] || '?')
      .join(''))
    .join(' ');
}

/**
 * Base64 解码（对应 Base64Cipher.decode 的 UTF-8 语义）
 * @param {string} base64
 * @returns {string}
 */
function base64Decode(base64) {
  try {
    return Buffer.from(String(base64), 'base64').toString('utf8');
  } catch {
    return '';
  }
}

/**
 * 二进制/十六进制解码（对应 BinaryCipher）
 * @param {string} ciphertext
 * @param {string} encoding
 * @returns {string}
 */
function binaryDecode(ciphertext, encoding) {
  const parts = String(ciphertext).split(' ');
  if (encoding === 'hex') {
    return parts.map((h) => String.fromCharCode(parseInt(h, 16))).join('');
  }
  return parts.map((b) => String.fromCharCode(parseInt(b, 2))).join('');
}

/**
 * 对单个谜题执行密码数学校验
 * @param {Object} puzzle
 */
function validateCipherMath(puzzle) {
  const data = puzzle.data || {};
  const ui = puzzle.ui || {};
  const type = puzzle.type;

  let decoded = null;
  let decodeLabel = '';

  if (type === 'cipher-morse') {
    // 引擎取值：data.morse || MorseCode.encode(data.ciphertext)
    const source = data.morse || (data.ciphertext ? morseEncode(data.ciphertext) : '');
    if (!source) {
      error(`谜题 ${puzzle.id} (cipher-morse) 缺少 morse/ciphertext，无法验证`);
      return;
    }
    decoded = morseDecode(source);
    decodeLabel = 'morse';
  } else if (typeof data.ciphertext === 'string' && data.ciphertext.length > 0) {
    switch (type) {
      case 'cipher-caesar': {
        if (!Number.isInteger(data.shift)) {
          error(`谜题 ${puzzle.id} (cipher-caesar) 缺少整数 shift，无法验证`);
          return;
        }
        decoded = caesarDecode(data.ciphertext, data.shift);
        decodeLabel = `caesar(shift=${data.shift})`;
        break;
      }
      case 'cipher-vigenere': {
        if (typeof data.key !== 'string' || data.key.length === 0) {
          error(`谜题 ${puzzle.id} (cipher-vigenere) 缺少 data.key，无法验证`);
          return;
        }
        if (!/^[A-Za-z]+$/.test(data.key)) {
          error(`谜题 ${puzzle.id} (cipher-vigenere) key "${data.key}" 含非 ASCII 字母（charCodeAt 运算无意义）`);
          return;
        }
        decoded = vigenereDecode(data.ciphertext, data.key);
        decodeLabel = `vigenere(key=${data.key})`;
        break;
      }
      case 'cipher-base64': {
        decoded = base64Decode(data.ciphertext);
        decodeLabel = 'base64';
        break;
      }
      case 'cipher-binary': {
        decoded = binaryDecode(data.ciphertext, data.encoding);
        decodeLabel = `binary(${data.encoding || 'binary'})`;
        break;
      }
      default:
        // cipher-mixed / cipher-paradox 等类型由 GenericAnswerPuzzle 处理，无解码规则
        warn(`谜题 ${puzzle.id} 含 ciphertext 但类型 ${type} 无解码规则，跳过数学校验`);
        return;
    }
  } else {
    // 没有 ciphertext（如仅 answer 的通用谜题）——无需数学校验
    return;
  }

  if (typeof data.answer !== 'string') {
    error(`谜题 ${puzzle.id} (${type}) 缺少 answer，无法验证密文`);
    return;
  }

  const normalizedDecoded = normalizeAnswer(decoded, ui);
  const normalizedAnswer = normalizeAnswer(data.answer, ui);
  if (normalizedDecoded !== normalizedAnswer) {
    error(`谜题 ${puzzle.id} 密文无法解出答案：${decodeLabel} 解出 "${normalizedDecoded}"，期望 "${normalizedAnswer}"`);
  } else {
    ok(`谜题 ${puzzle.id} 密文验证通过（${decodeLabel}）`);
  }
}

/**
 * 摩斯编码（对应 MorseCode.encode，仅用于 morse 谜题缺省 morse 字段时的回退路径）
 * @param {string} text
 * @returns {string}
 */
function morseEncode(text) {
  return String(text)
    .toUpperCase()
    .split('')
    .map((c) => MORSE_MAP[c] || c)
    .join(' ');
}

/**
 * 验证对话脚本
 * @param {string} scriptPath
 * @param {{puzzleIdsByDialogue: Map<string, Set<string>>}} ctx
 */
function validateDialogue(scriptPath, ctx) {
  const id = path.basename(scriptPath, '.json');
  console.log(`\n[对话脚本] ${id}`);

  let data;
  try {
    data = JSON.parse(fs.readFileSync(scriptPath, 'utf8'));
    ok('JSON 解析成功');
  } catch (err) {
    error(`JSON 解析失败: ${err.message}`);
    return;
  }

  if (!data.id) error('缺少 id');
  if (!data.start) error('缺少 start');
  if (!data.nodes) error('缺少 nodes');
  if (data.start && data.nodes && !data.nodes[data.start]) {
    error(`start 节点不存在: ${data.start}`);
  }

  // 验证所有节点
  const referenced = new Set([data.start]);

  for (const [nodeId, node] of Object.entries(data.nodes || {})) {
    if (!node.type) {
      error(`节点 ${nodeId} 缺少 type`);
      continue;
    }

    switch (node.type) {
      case 'line':
        if (!node.character) error(`节点 ${nodeId} (line) 缺少 character`);
        if (typeof node.text !== 'string') error(`节点 ${nodeId} (line) 缺少 text`);
        break;
      case 'choice':
        if (!Array.isArray(node.options)) {
          error(`节点 ${nodeId} (choice) 缺少 options 数组`);
        } else if (node.options.length < 2) {
          warn(`节点 ${nodeId} (choice) 选项少于 2 个`);
        }
        node.options?.forEach((opt, i) => {
          if (!opt.text) error(`节点 ${nodeId} 选项 ${i} 缺少 text`);
          if (opt.next) referenced.add(opt.next);
        });
        break;
      case 'action':
        if (!Array.isArray(node.actions)) error(`节点 ${nodeId} (action) 缺少 actions`);
        break;
      case 'if':
        if (!node.condition) error(`节点 ${nodeId} (if) 缺少 condition`);
        if (!node.then) error(`节点 ${nodeId} (if) 缺少 then`);
        if (!node.else) error(`节点 ${nodeId} (if) 缺少 else`);
        if (node.then) referenced.add(node.then);
        if (node.else) referenced.add(node.else);
        break;
      case 'jump':
        if (!node.target) error(`节点 ${nodeId} (jump) 缺少 target`);
        else referenced.add(node.target);
        break;
      case 'end':
        break;
      default:
        error(`节点 ${nodeId} 未知类型: ${node.type}`);
    }

    if (node.next) referenced.add(node.next);

    // 引用存在性校验：puzzle:start 发出的谜题 id 必须存在于引用本脚本的关卡中
    for (const action of node.actions || []) {
      if (action?.type === 'emit' && action?.event === 'puzzle:start') {
        const puzzleId = action.payload?.puzzleId;
        if (!puzzleId) {
          error(`节点 ${nodeId} puzzle:start 缺少 payload.puzzleId`);
          continue;
        }
        const knownPuzzles = ctx.puzzleIdsByDialogue.get(id);
        if (!knownPuzzles || !knownPuzzles.has(puzzleId)) {
          error(`节点 ${nodeId} puzzle:start 引用不存在的谜题 id: ${puzzleId}`);
        }
      }
    }
  }

  // 引用存在性校验：next / options[].next / then / else / target 指向的节点必须存在
  for (const target of referenced) {
    if (target && data.nodes && !data.nodes[target]) {
      error(`引用的节点不存在: ${target}`);
    }
  }

  // 检查不可达节点
  for (const nodeId of Object.keys(data.nodes || {})) {
    if (!referenced.has(nodeId)) {
      warn(`节点 ${nodeId} 不可达`);
    }
  }
}

/**
 * 验证关卡数据
 * @param {string} levelPath
 * @param {{levelIds: Set<string>, dialogueIds: Set<string>}} ctx
 */
function validateLevel(levelPath, ctx) {
  const id = path.basename(levelPath, '.json');
  console.log(`\n[关卡数据] ${id}`);

  let data;
  try {
    data = JSON.parse(fs.readFileSync(levelPath, 'utf8'));
    ok('JSON 解析成功');
  } catch (err) {
    error(`JSON 解析失败: ${err.message}`);
    return;
  }

  if (!data.id) error('缺少 id');
  if (!data.chapter) error('缺少 chapter');
  if (!data.name) error('缺少 name');
  if (!data.type) error('缺少 type');

  // 引用存在性校验：onComplete 缺失属正常（结局由代码路由），存在则必须指向真实关卡
  if (data.onComplete !== undefined && !ctx.levelIds.has(data.onComplete)) {
    error(`onComplete 指向不存在的关卡 id: ${data.onComplete}`);
  }

  // 引用存在性校验：dialogueScript 必须存在于 src/data/dialogues
  if (data.dialogueScript !== undefined && !ctx.dialogueIds.has(data.dialogueScript)) {
    error(`dialogueScript 指向不存在的对话脚本: ${data.dialogueScript}`);
  }

  if (data.puzzles) {
    data.puzzles.forEach((puzzle, i) => {
      if (!puzzle.id) {
        error(`谜题 ${i} 缺少 id`);
        return;
      }
      if (!puzzle.type) error(`谜题 ${puzzle.id} 缺少 type`);
      // 密码谜题数学校验（凯撒正模 / 维吉尼亚正模 / 摩斯 / base64）
      validateCipherMath(puzzle);
    });
  }
}

/**
 * 预扫描关卡数据，构建引用校验所需的上下文
 * @returns {{levelIds: Set<string>, puzzleIdsByDialogue: Map<string, Set<string>>}}
 */
function buildLevelContext() {
  const levelIds = new Set();
  const puzzleIdsByDialogue = new Map();
  const levelsDir = path.join(ROOT, 'levels');
  if (!fs.existsSync(levelsDir)) return { levelIds, puzzleIdsByDialogue };

  for (const file of fs.readdirSync(levelsDir).filter((f) => f.endsWith('.json'))) {
    const levelId = path.basename(file, '.json');
    levelIds.add(levelId);
    try {
      const data = JSON.parse(fs.readFileSync(path.join(levelsDir, file), 'utf8'));
      if (data.dialogueScript) {
        const puzzleIds = puzzleIdsByDialogue.get(data.dialogueScript) ?? new Set();
        for (const puzzle of data.puzzles || []) {
          if (puzzle.id) puzzleIds.add(puzzle.id);
        }
        puzzleIdsByDialogue.set(data.dialogueScript, puzzleIds);
      }
    } catch {
      // 解析失败由 validateLevel 统一报告
    }
  }
  return { levelIds, puzzleIdsByDialogue };
}

/**
 * 主函数
 */
function main() {
  console.log('🔍 数据验证\n');
  console.log('='.repeat(60));

  const dialogueIds = new Set();
  const dialoguesDir = path.join(ROOT, 'src/data/dialogues');
  if (fs.existsSync(dialoguesDir)) {
    for (const file of fs.readdirSync(dialoguesDir).filter((f) => f.endsWith('.json'))) {
      dialogueIds.add(path.basename(file, '.json'));
    }
  } else {
    console.log('\n[对话脚本] 目录不存在（可能还未创建）');
  }

  const ctx = { ...buildLevelContext(), dialogueIds };

  // 验证对话脚本
  if (fs.existsSync(dialoguesDir)) {
    const files = fs.readdirSync(dialoguesDir).filter((f) => f.endsWith('.json'));
    files.forEach((file) => {
      validateDialogue(path.join(dialoguesDir, file), ctx);
    });
  }

  // 验证关卡数据
  const levelsDir = path.join(ROOT, 'levels');
  if (fs.existsSync(levelsDir)) {
    const files = fs.readdirSync(levelsDir).filter((f) => f.endsWith('.json'));
    files.forEach((file) => {
      validateLevel(path.join(levelsDir, file), ctx);
    });
  } else {
    console.log('\n[关卡数据] 目录不存在');
  }

  console.log('\n' + '='.repeat(60));
  console.log(`\n📊 验证结果：${errorCount} 个错误，${warningCount} 个警告`);

  if (errorCount > 0) {
    process.exit(1);
  } else {
    console.log('✅ 所有数据通过验证\n');
  }
}

main();
