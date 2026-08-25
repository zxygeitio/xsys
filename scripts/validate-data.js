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
 * 验证对话脚本
 */
function validateDialogue(scriptPath) {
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
 */
function validateLevel(levelPath) {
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

  if (data.puzzles) {
    data.puzzles.forEach((puzzle, i) => {
      if (!puzzle.id) error(`谜题 ${i} 缺少 id`);
      if (!puzzle.type) error(`谜题 ${i} 缺少 type`);
    });
  }
}

/**
 * 主函数
 */
function main() {
  console.log('🔍 数据验证\n');
  console.log('='.repeat(60));

  // 验证对话脚本
  const dialoguesDir = path.join(ROOT, 'src/data/dialogues');
  if (fs.existsSync(dialoguesDir)) {
    const files = fs.readdirSync(dialoguesDir).filter((f) => f.endsWith('.json'));
    files.forEach((file) => {
      validateDialogue(path.join(dialoguesDir, file));
    });
  } else {
    console.log('\n[对话脚本] 目录不存在（可能还未创建）');
  }

  // 验证关卡数据
  const levelsDir = path.join(ROOT, 'levels');
  if (fs.existsSync(levelsDir)) {
    const files = fs.readdirSync(levelsDir).filter((f) => f.endsWith('.json'));
    files.forEach((file) => {
      validateLevel(path.join(levelsDir, file));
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
