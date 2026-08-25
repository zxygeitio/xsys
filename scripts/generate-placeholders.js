#!/usr/bin/env node
/**
 * 占位资源生成器
 * 为所有 51 个素材生成 SVG 占位文件
 * 图片生成完成后，AI 生成的图会覆盖这些占位符
 *
 * 运行：node scripts/generate-placeholders.js
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');

// 调色板
const COLORS = {
  black: '#0a0a14',
  purpleDark: '#1a0a2e',
  purpleShadow: '#2d1b4e',
  graySteel: '#3a3a52',
  grayLight: '#5a5a72',
  graySilver: '#8a8aa2',
  pink: '#ff2a6d',
  purple: '#d300c5',
  cyan: '#05d9e8',
  green: '#39ff14',
  yellow: '#f9f871',
  white: '#ffffff',
};

// 所有占位资产定义
const ASSETS = [
  // === 角色精灵 ===
  { dir: 'sprites/ghost', name: 'ghost-idle', w: 64, h: 96, color: COLORS.purpleDark, label: 'Ghost Idle' },
  { dir: 'sprites/ghost', name: 'ghost-idle-4frames', w: 256, h: 192, color: COLORS.purpleDark, label: 'Ghost 4F' },
  { dir: 'sprites/ghost', name: 'ghost-walk-6frames', w: 384, h: 192, color: COLORS.purpleDark, label: 'Ghost Walk' },
  { dir: 'sprites/ghost', name: 'ghost-type-4frames', w: 256, h: 192, color: COLORS.purpleDark, label: 'Ghost Type' },
  { dir: 'sprites/ghost', name: 'ghost-surprised', w: 192, h: 96, color: COLORS.purpleDark, label: 'Ghost Surprised' },

  // === Omega ===
  { dir: 'sprites/omega', name: 'omega-idle', w: 128, h: 128, color: COLORS.purple, label: 'Ω Idle' },
  { dir: 'sprites/omega', name: 'omega-speak-4frames', w: 256, h: 256, color: COLORS.purple, label: 'Ω Speak' },
  { dir: 'sprites/omega', name: 'omega-glitch', w: 128, h: 128, color: COLORS.purple, label: 'Ω Glitch' },
  { dir: 'sprites/omega', name: 'omega-cyberspace', w: 256, h: 256, color: COLORS.purple, label: 'Ω Cyberspace' },
  { dir: 'sprites/omega', name: 'omega-fear', w: 128, h: 128, color: COLORS.purple, label: 'Ω Fear' },
  { dir: 'sprites/omega', name: 'omega-resolve', w: 128, h: 128, color: COLORS.purple, label: 'Ω Resolve' },
  { dir: 'sprites/omega', name: 'omega-01-corrupt', w: 128, h: 128, color: COLORS.purple, label: 'Ω 0.1' },

  // === Echo ===
  { dir: 'sprites/echo', name: 'echo-portrait-full', w: 192, h: 256, color: COLORS.cyan, label: 'Echo' },

  // === Sentinel ===
  { dir: 'sprites/sentinel', name: 'sentinel-idle', w: 192, h: 288, color: COLORS.pink, label: 'Sentinel' },
  { dir: 'sprites/sentinel', name: 'sentinel-attack', w: 192, h: 288, color: COLORS.pink, label: 'Sentinel ATK' },
  { dir: 'sprites/sentinel', name: 'sentinel-error', w: 192, h: 288, color: COLORS.pink, label: 'Sentinel ERR' },

  // === Cipher ===
  { dir: 'sprites/cipher', name: 'cipher-silhouette', w: 64, h: 96, color: COLORS.graySteel, label: 'Cipher' },
  { dir: 'sprites/cipher', name: 'cipher-terminal', w: 128, h: 128, color: COLORS.green, label: 'Cipher Term' },

  // === Nova ===
  { dir: 'sprites/nova', name: 'nova-hologram', w: 128, h: 128, color: COLORS.graySilver, label: 'Nova Holo' },
  { dir: 'sprites/nova', name: 'nova-photo', w: 128, h: 128, color: COLORS.graySilver, label: 'Nova Photo' },

  // === 头像（12 个 Ghost + 4 个 Echo + 2 个 Nova = 18）===
  { dir: 'portraits', name: 'ghost-neutral', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost' },
  { dir: 'portraits', name: 'ghost-curious', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost ?' },
  { dir: 'portraits', name: 'ghost-shock', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost !' },
  { dir: 'portraits', name: 'ghost-trust', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost ♥' },
  { dir: 'portraits', name: 'ghost-angry', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost >' },
  { dir: 'portraits', name: 'ghost-sad', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost …' },
  { dir: 'portraits', name: 'ghost-determined', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost #' },
  { dir: 'portraits', name: 'ghost-fear', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost X' },
  { dir: 'portraits', name: 'ghost-victory', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost +' },
  { dir: 'portraits', name: 'ghost-giveup', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost -' },
  { dir: 'portraits', name: 'ghost-merge', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost ~' },
  { dir: 'portraits', name: 'ghost-farewell', w: 128, h: 128, color: COLORS.cyan, label: 'Ghost ∿' },

  { dir: 'portraits', name: 'echo-neutral', w: 128, h: 128, color: COLORS.pink, label: 'Echo' },
  { dir: 'portraits', name: 'echo-worried', w: 128, h: 128, color: COLORS.pink, label: 'Echo ?' },
  { dir: 'portraits', name: 'echo-resolute', w: 128, h: 128, color: COLORS.pink, label: 'Echo !' },
  { dir: 'portraits', name: 'echo-farewell', w: 128, h: 128, color: COLORS.pink, label: 'Echo ∿' },

  // === 背景 ===
  { dir: 'backgrounds', name: 'apartment-interior', w: 1280, h: 720, color: COLORS.purpleDark, label: 'APARTMENT' },
  { dir: 'backgrounds', name: 'novacorp-tower-cyber', w: 1920, h: 1080, color: COLORS.purpleShadow, label: 'NOVACORP' },
  { dir: 'backgrounds', name: 'cyberspace', w: 1920, h: 1080, color: COLORS.purple, label: 'CYBERSPACE' },
  { dir: 'backgrounds', name: 'neo-tokyo-street', w: 1920, h: 1080, color: COLORS.purpleDark, label: 'NEOTOKYO' },
  { dir: 'backgrounds', name: 'echo-safehouse', w: 1280, h: 720, color: COLORS.graySteel, label: 'SAFEHOUSE' },
  { dir: 'backgrounds', name: 'graveyard-entrance', w: 1920, h: 1080, color: COLORS.purpleShadow, label: 'GRAVEYARD' },

  // === 场景 ===
  { dir: 'scenes', name: 'ghost-apartment-scene01', w: 1920, h: 1080, color: COLORS.purpleDark, label: 'SCENE 01' },

  // === UI 元素 ===
  { dir: 'ui', name: 'terminal-crt', w: 1024, h: 768, color: COLORS.green, label: 'CRT' },
  { dir: 'ui', name: 'email-interface', w: 1024, h: 768, color: COLORS.cyan, label: 'EMAIL' },
  { dir: 'ui', name: 'decryption-input', w: 512, h: 256, color: COLORS.cyan, label: 'DECRYPT' },
  { dir: 'ui', name: 'buttons-set', w: 512, h: 256, color: COLORS.cyan, label: 'BUTTONS' },
  { dir: 'ui', name: 'dialogue-box', w: 1024, h: 256, color: COLORS.purple, label: 'DIALOG' },

  // === 特效 ===
  { dir: 'ui', name: 'data-stream-particles', w: 256, h: 128, color: COLORS.cyan, label: 'STREAM' },
  { dir: 'ui', name: 'glitch-effect-4frames', w: 1024, h: 256, color: COLORS.pink, label: 'GLITCH' },
  { dir: 'ui', name: 'achievement-unlock', w: 256, h: 256, color: COLORS.yellow, label: 'ACHIEVE' },
];

/**
 * 生成 SVG 占位文件
 */
function generateSVG(asset) {
  const { w, h, color, label } = asset;

  // 边框颜色根据主色调整
  const isLight = color === COLORS.yellow || color === COLORS.green || color === COLORS.white;

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <!-- 背景 -->
  <rect width="${w}" height="${h}" fill="${COLORS.black}"/>

  <!-- 棋盘格图案 -->
  <defs>
    <pattern id="checker" x="0" y="0" width="32" height="32" patternUnits="userSpaceOnUse">
      <rect width="32" height="32" fill="${COLORS.black}"/>
      <rect width="16" height="16" fill="${COLORS.purpleDark}"/>
      <rect x="16" y="16" width="16" height="16" fill="${COLORS.purpleDark}"/>
    </pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#checker)" opacity="0.5"/>

  <!-- 占位色块 -->
  <rect x="${w / 2 - 40}" y="${h / 2 - 40}" width="80" height="80" fill="${color}" opacity="0.6"/>

  <!-- 边框 -->
  <rect x="2" y="2" width="${w - 4}" height="${h - 4}" fill="none" stroke="${color}" stroke-width="2" stroke-dasharray="8,4"/>

  <!-- 标签 -->
  <text x="${w / 2}" y="${h - 16}"
        font-family="Courier New, monospace"
        font-size="${Math.max(10, Math.min(w, h) / 10)}"
        fill="${color}"
        text-anchor="middle"
        font-weight="bold">${label}</text>

  <!-- 尺寸信息 -->
  <text x="${w / 2}" y="${h / 2 + 80}"
        font-family="Courier New, monospace"
        font-size="${Math.max(8, Math.min(w, h) / 15)}"
        fill="${COLORS.graySilver}"
        text-anchor="middle">${w} × ${h} · PLACEHOLDER</text>
</svg>
`;
}

/**
 * 确保目录存在
 */
function ensureDir(dir) {
  const fullPath = path.join(ASSETS_DIR, dir);
  if (!fs.existsSync(fullPath)) {
    fs.mkdirSync(fullPath, { recursive: true });
  }
}

/**
 * 主函数
 */
function main() {
  console.log('🎨 生成占位资源...\n');

  let count = 0;
  for (const asset of ASSETS) {
    ensureDir(asset.dir);
    const filePath = path.join(ASSETS_DIR, asset.dir, `${asset.name}.svg`);
    fs.writeFileSync(filePath, generateSVG(asset), 'utf8');
    console.log(`  ✓ ${asset.dir}/${asset.name}.svg`);
    count++;
  }

  console.log(`\n✅ 已生成 ${count} 个占位 SVG 文件`);
  console.log('\n下一步：');
  console.log('  1. 用 docs/asset-prompts.md 中的提示词生成真实图片');
  console.log('  2. 将生成的图片放到对应路径（替换 SVG）');
  console.log('  3. 或将 SVG 转为 PNG 后替换\n');
}

main();
