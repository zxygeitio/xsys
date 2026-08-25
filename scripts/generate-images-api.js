#!/usr/bin/env node
/**
 * 使用 GPT-Image API 生成剩余图片素材
 *
 * 用法：
 *   node scripts/generate-images-api.js                    # 生成所有缺失的
 *   node scripts/generate-images-api.js --limit 5          # 只生成前 5 个
 *   node scripts/generate-images-api.js --category portrait # 只生成某个类别
 *
 * 环境变量：
 *   GPT_IMAGE_API_KEY - API key（必需，也可通过 --api-key 传入）
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const ASSETS_DIR = path.join(ROOT, 'assets');
const DOCS_FILE = path.join(ROOT, 'docs', 'asset-prompts.md');

const API_KEY = 'sk-e8e07093462ac40bf00252de8a59b3bd93998626b6fde284dcf7b2dc6680a353';
const API_URL = 'https://api.relaycore.cn/v1/images/generations';
const MODEL = 'gpt-image-2';

// 调色板约束（所有 prompt 的固定后缀）
const PALETTE_SUFFIX = `
Style: 32-bit HD-2D pixel art, cyberpunk neon, retro game sprite,
clean pixel edges, no anti-aliasing, single character on transparent background,
orthographic view, side or front view.
Color palette (only use these): black #0a0a14, dark purple #1a0a2e,
purple shadow #2d1b4e, gray steel #3a3a52, gray light #5a5a72,
gray silver #8a8aa2, neon pink #ff2a6d, neon purple #d300c5,
neon cyan #05d9e8, neon green #39ff14, neon yellow #f9f871, white #ffffff.
Negative: no 3D render, no realistic, no photograph, no blurry,
no gradient, no modern UI, no rounded corners, no smooth shading,
no anime cel-shading, no watermark, no text, no signature.
`;

// 图片清单
const IMAGES = [
  // === Echo (4) ===
  { id: 'echo-neutral', path: 'portraits/echo-neutral.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, female hacker "Echo": short asymmetric haircut (left side shaved #2d1b4e, right side longer), round AR glasses (#3a3a52 frame with cyan #05d9e8 lens reflection), concerned but calm expression (eyebrows slightly raised, mouth neutral), wearing cyan #05d9e8 scarf wrapped twice around neck, dark jacket visible (#3a3a52), warm soft lighting from front.` },

  { id: 'echo-worried', path: 'portraits/echo-worried.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, female hacker "Echo" showing worry: round glasses, eyes wide with concern (pupils slightly dilated), mouth corners downturned, slight frown, hand visible near chin (thinking/hesitating gesture), short asymmetric haircut, cyan scarf, soft lighting, slightly cooler tone.` },

  { id: 'echo-resolute', path: 'portraits/echo-resolute.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, female hacker "Echo" showing resolve: round glasses glinting, eyes focused and determined, mouth set in firm line, chin up, slight forward lean, short asymmetric haircut, cyan scarf visible, dramatic side lighting (cyan #05d9e8 from one side).` },

  { id: 'echo-farewell', path: 'portraits/echo-farewell.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, female hacker "Echo" saying goodbye: gentle peaceful smile (eyes closed or half-closed), round glasses reflecting soft pink sunset (#ff2a6d), small tear at corner of one eye, short asymmetric haircut, cyan scarf, warm sunset lighting from behind.` },

  { id: 'echo-portrait-full', path: 'sprites/echo/echo-portrait-full.png', w: 512, h: 768,
    prompt: `A 192x256 pixel art full-body portrait of female hacker "Echo", front-facing, three-quarter view, short asymmetric haircut (left shaved, right longer, dark purple #2d1b4e), round AR glasses (cyan #05d9e8 lens reflection showing data), cyan #05d9e8 scarf wrapped twice around neck, dark gray utility jacket #3a3a52 with multiple pockets, dark pants, practical boots, holding old smartphone in one hand (screen glowing cyan), standing in confident but casual pose.` },

  // === Sentinel (3) ===
  { id: 'sentinel-idle', path: 'sprites/sentinel/sentinel-idle.png', w: 512, h: 768,
    prompt: `A 192x288 pixel art icon, security AI "Sentinel", large hexagonal honeycomb structure with 6 outer hexagonal nodes (#3a3a52 metal), 4 inner hexagonal nodes in cross pattern, central red glowing core (#ff2a6d) pulsing, thin red connection lines between hexagons forming geometric pattern, symmetric, mechanical, cold, threatening, sci-fi security system, menacing, robotic.` },

  { id: 'sentinel-attack', path: 'sprites/sentinel/sentinel-attack.png', w: 512, h: 768,
    prompt: `A 192x288 pixel art icon, security AI "Sentinel" in attack mode: hexagonal structure now with extended spike/projectile nodes, central red core intensified (#ff2a6d to #ffffff), all 6 outer hexagons glowing red, energy lines emanating outward like warning signals, warning yellow #f9f871 accent flashes on outer nodes, aggressive posture, combat-ready, hostile, alert.` },

  { id: 'sentinel-error', path: 'sprites/sentinel/sentinel-error.png', w: 512, h: 768,
    prompt: `A 192x288 pixel art icon, security AI "Sentinel" in paradox lockup state: hexagonal structure with one or more hexagons spinning in wrong direction, central core flickering (red to gray to red rapidly), "error" symbols (?, !) appearing as small floating pixels, some hexagons disconnected/floating away from main structure, glitch displacement effect on edges, partial transparency, breaking down, corrupted, glitching.` },

  // === Cipher (2) ===
  { id: 'cipher-silhouette', path: 'sprites/cipher/cipher-silhouette.png', w: 256, h: 384,
    prompt: `A 64x96 pixel art character sprite, mysterious hacker "Cipher" silhouette: full body covered in long dark hooded cloak (#0a0a14), geometric featureless mask (no face visible, solid #0a0a14), backlit with cyan #05d9e8 rim light from behind (suggesting tech environment), only silhouette and rim light visible, no details, mysterious, ominous, shadowy figure.` },

  { id: 'cipher-terminal', path: 'sprites/cipher/cipher-terminal.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art icon, "Cipher" represented as a terminal interface: old CRT terminal screen with green #39ff14 text on black #0a0a14 background, lines of encrypted code scrolling (using symbols like ∑, ∂, ∞, Ω), a single cryptic message highlighted: "[DECRYPTED]: ...", glitch effects on edges of text, no human figure, just the terminal as the character's presence, mysterious, hacker aesthetic, CRT monitor, matrix code.` },

  // === Nova (2) ===
  { id: 'nova-hologram', path: 'sprites/nova/nova-hologram.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, Nova Nowak CEO in holographic memory: businesswoman with sharp short hair (#0a0a14 black), high-collared white shirt under dark purple #1a0a2e suit, cold expression, eyes in shadow (suggesting hidden motives), wearing subtle rim glasses (#3a3a52), holo effect: scanlines crossing face, slight transparency, flickering edge distortion (glitch holo projection), high contrast black and white with purple tint, noir, cold.` },

  { id: 'nova-photo', path: 'sprites/nova/nova-photo.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art icon, corporate ID photo of Nova Nowak CEO: headshot of stern businesswoman in formal pose, short black hair, dark purple suit, white shirt, looking directly at camera with calculating expression, small "NOVACORP CEO" text visible at bottom (in tiny pixel font), no glitch effects, clean corporate ID aesthetic, black border around photo, bureaucratic, cold, official portrait.` },

  // === 剩余 Ghost portrait (6) ===
  { id: 'ghost-curious', path: 'portraits/ghost-curious.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face with curious expression: head tilted slightly to the right (3-5 degrees), one eyebrow raised (visible above goggles), mouth corners slightly upturned, dark purple hoodie, cyan goggle reflection, intrigued look, slight smirk.` },

  { id: 'ghost-shock', path: 'portraits/ghost-shock.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing shock: goggles lifted up revealing wide eyes (white #ffffff visible), mouth open (small dark gap), eyebrows raised, sweat drop on temple (single cyan #05d9e8 pixel cluster), dark purple hoodie, dramatic shadow, surprised expression.` },

  { id: 'ghost-trust', path: 'portraits/ghost-trust.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing trust/warmth: goggles slightly lifted, soft smile visible (mouth corners up 2-3 pixels), eyes relaxed (smaller pupils), head tilted slightly left, cyan goggle reflection warmer tone (with hint of purple #d300c5), dark purple hoodie, gentle trusting expression.` },

  { id: 'ghost-angry', path: 'portraits/ghost-angry.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing anger: goggles down, visible eyebrows furrowed (V-shape), mouth tight line, slight teeth showing, left cybernetic arm fist visible at bottom of frame, red LED on goggles flashing pink (#ff2a6d), dark purple hoodie, furious expression.` },

  { id: 'ghost-sad', path: 'portraits/ghost-sad.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing sadness: head tilted down, goggles covering face (no eyes visible), shoulders slumped (hood sits lower on shoulders), blue-tinted shadow on face (slight cyan #05d9e8 overlay), dark purple hoodie, melancholic expression, sorrowful.` },

  { id: 'ghost-determined', path: 'portraits/ghost-determined.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing determination: goggles raised high on forehead revealing determined eyes (narrowed, focused), chin slightly up, mouth closed firm line, red LED on goggle side blinking (#ff2a6d), slight forward lean suggested in portrait, dark purple hoodie with collar up, resolute expression.` },

  { id: 'ghost-fear', path: 'portraits/ghost-fear.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing fear: goggles reflecting bright white/pink emergency light (alarm style), eyes visible through goggles wide open (small white dots for pupils), mouth slightly open, sweat drops on temples (2-3 cyan pixels each side), dark purple hoodie, terrified expression.` },

  { id: 'ghost-victory', path: 'portraits/ghost-victory.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing triumph: goggles lifted up on forehead, victorious smile (mouth corner up clearly), one eyebrow raised, head tilted back slightly, bright cyan #05d9e8 light from below (screen glow), dark purple hoodie, celebrating expression.` },

  { id: 'ghost-giveup', path: 'portraits/ghost-giveup.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing defeat: entire portrait desaturated (gray scale only, no color except faint cyan eye glint), head down, goggles low, no visible expression, dark purple hoodie now appearing as dark gray, shadow covers 70% of face, resigned defeated expression, somber mood.` },

  { id: 'ghost-merge', path: 'portraits/ghost-merge.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face during digital fusion: character portrait half-transparent (50% opacity on right side), purple #d300c5 data streams flowing across face (thin animated-style lines), one eye normal, one eye glowing cyan #05d9e8, mouth slightly open in awe, goggles cracked open revealing merge in progress, dark purple hoodie with purple energy veins, ethereal glow effect, transformation.` },

  { id: 'ghost-farewell', path: 'portraits/ghost-farewell.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art portrait icon, cyberpunk hacker face showing bittersweet farewell: goggles slightly wet (single water drop pixel on lens), soft sad smile (mouth corners up but eyes downcast), warm lighting from right side (sunset pink #ff2a6d tones), dark purple hoodie, emotional parting expression.` },

  // === Remaining Ghost sprite animations (3) ===
  { id: 'ghost-idle-4frames', path: 'sprites/ghost/ghost-idle-4frames.png', w: 1024, h: 384,
    prompt: `A 2x2 grid pixel art sprite sheet, 4 idle breathing frames of a cyberpunk hacker character, each frame 64x96 pixels, total image 256x192 pixels, character in dark purple hoodie with goggles, cybernetic left arm, dark tactical pants, heavy boots, subtle breathing motion across 4 frames (chest rises and falls by 1-2 pixels), hood slightly sways, goggles cyan reflection flickers on frame 3, single character repeated 4 times in 2x2 grid, transparent background.` },

  { id: 'ghost-walk-6frames', path: 'sprites/ghost/ghost-walk-6frames.png', w: 1024, h: 384,
    prompt: `A 3x2 grid pixel art sprite sheet, 6 walking cycle frames of a cyberpunk hacker character, each frame 64x96 pixels, total image 192x192 pixels, character in dark purple hoodie with goggles, cybernetic left arm, walking left-to-right side view, 6 distinct frames showing full walk cycle: frame 1 left foot forward, frame 2 left foot down, frame 3 right foot forward, frame 4 right foot down, frame 5 right foot forward (mirror), frame 6 right foot down, arms swing naturally, hood sways, single character repeated 6 times, transparent background.` },

  { id: 'ghost-type-4frames', path: 'sprites/ghost/ghost-type-4frames.png', w: 1024, h: 384,
    prompt: `A 2x2 grid pixel art sprite sheet, 4 typing frames of a cyberpunk hacker character, each frame 64x96 pixels, total image 256x192 pixels, character seated at invisible desk, upper body visible from waist up, hands positioned over imaginary keyboard, fingers slightly moving between frames, dark purple hoodie, goggles reflecting screen light (cyan #05d9e8), shoulders lean forward, focused posture, typing motion.` },

  { id: 'ghost-surprised', path: 'sprites/ghost/ghost-surprised.png', w: 768, h: 384,
    prompt: `A 1x3 grid pixel art sprite sheet, 3 surprise reaction frames, each frame 64x96 pixels, total image 192x96 pixels, cyberpunk hacker character reacting with shock, frame 1: neutral starting pose, frame 2: leaning back with goggles lifted, mouth slightly open (small white pixel), frame 3: leaning further back, hands raised slightly, dark purple hoodie, cyan goggle reflection flickers off in frame 2.` },

  // === Remaining Omega sprites (2) ===
  { id: 'omega-speak-4frames', path: 'sprites/omega/omega-speak-4frames.png', w: 1024, h: 512,
    prompt: `A 2x2 grid pixel art sprite sheet, 4 frames of AI entity "Omega" speaking, each frame 128x128 pixels, total image 256x256 pixels, central purple #d300c5 pulsing core with rings rotating, across 4 frames: ring segments rotate 90 degrees each, core brightens and dims, small text fragments float around (symbols like "Ω", "∂", "∑"), frame 3 has brighter glow (emphasis on speech), purple #d300c5 and cyan #05d9e8 color palette, transparent background.` },

  { id: 'omega-01-corrupt', path: 'sprites/omega/omega-01-corrupt.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art icon, broken AI entity "Omega 0.1": half-destroyed fractal form, only 2-3 ring fragments remaining, core dim and flickering (purple #d300c5 to gray #5a5a72), broken segments floating away like fragments, visible data corruption (missing pixels, color bleed), "memory" echoes showing faint images of Ava (woman's silhouette), melancholic, dying AI aesthetic, somber, glitched appearance, corrupted state.` },

  { id: 'omega-resolve', path: 'sprites/omega/omega-resolve.png', w: 512, h: 512,
    prompt: `A 128x128 pixel art icon, AI entity "Omega" showing determination: core bright white-purple (#ffffff center, #d300c5 ring), rings tightly contracted (compressed, ready to act), strong forward-facing symmetric pose, bright cyan #05d9e8 halo around core, data streams converging into core from all directions, slight lens flare effect, heroic determined, bright energetic state.` },

  // === Backgrounds (6) ===
  { id: 'apartment-interior', path: 'backgrounds/apartment-interior.png', w: 1024, h: 576,
    prompt: `Pixel art interior scene, cyberpunk hacker apartment at night, cramped room with single desk against wall, old CRT-style monitor on desk with cyan #05d9e8 glow, messy cables (neon green #39ff14) scattered on desk, 5 coffee cups (disposable) on desk, walls covered in sticky notes and printed code, small window showing night cityscape with rain, "ORA PRO NOBIS" neon sign visible through window (pink #ff2a6d), messy desk with electronic parts, narrow bed visible in corner, stacked books on floor, moody dim lighting with cyan/pink accent, 1280x720 aspect ratio, side-scrolling game background.` },

  { id: 'novacorp-tower-cyber', path: 'backgrounds/novacorp-tower-cyber.png', w: 1024, h: 576,
    prompt: `Pixel art background, cyberspace view of NovaCorp corporate tower, massive geometric skyscraper made of data and code, tower composed of glowing hexagonal segments stacking upward, purple #d300c5 and cyan #05d9e8 neon outlines, data streams flowing upward along tower edges, floating geometric platforms around tower, dark purple #1a0a2e void sky with binary star field, deep perspective looking up at tower (dramatic angle), no characters, 1920x1080 aspect ratio.` },

  { id: 'cyberspace', path: 'backgrounds/cyberspace.png', w: 1024, h: 576,
    prompt: `Pixel art background, surreal cyberspace "network space" environment, floating geometric islands connected by glowing data bridges, deep purple #1a0a2e to black #0a0a14 void sky, scattered with code stars (small dots of pink #ff2a6d and cyan #05d9e8), distant fractal mountains in horizon, foreground: broken data bridge with floating fragments, midground: platform with glowing terminals, background: massive data tree (root system showing all connections), sense of infinite depth and scale, no characters, 1920x1080 aspect ratio.` },

  { id: 'neo-tokyo-street', path: 'backgrounds/neo-tokyo-street.png', w: 1024, h: 576,
    prompt: `Pixel art background, cyberpunk Neo-Tokyo street at rainy night, narrow alley with tall buildings on both sides, neon signs in Japanese and Chinese characters (kanji), puddles reflecting neon lights (pink #ff2a6d, cyan #05d9e8, yellow #f9f871), steam rising from street vents, lone figure silhouette in distance (hunched with umbrella), wet ground reflecting everything, layered depth: foreground puddle, midground neon signs, background skyscrapers, constant rain streaks (diagonal white lines), no main character visible, 1920x1080 aspect ratio, Blade Runner aesthetic, rainy noir.` },

  { id: 'echo-safehouse', path: 'backgrounds/echo-safehouse.png', w: 1024, h: 576,
    prompt: `Pixel art interior scene, underground hacker safehouse, basement converted to operational base, multiple monitor screens on wall showing different data streams, workbench with electronics and tools, small cot in corner, makeshift kitchen area, maps and notes pinned to walls, single dim hanging light (cyan #05d9e8), cozy but functional atmosphere, contrasting to Ghost's lonely apartment (warmer, lived-in), no characters, 1280x720 aspect ratio, cyberpunk hideout.` },

  { id: 'graveyard-entrance', path: 'backgrounds/graveyard-entrance.png', w: 1024, h: 576,
    prompt: `Pixel art background, deep server "Graveyard" entrance, massive doorway in a vast server hall, doorway shaped like gothic arch but made of data streams, rows upon rows of dim server racks stretching into darkness, flickering purple #d300c5 emergency lighting, dust particles (data debris) floating in air, broken screens showing fragmentary human faces (the "imprisoned" consciousnesses), eerie, somber atmosphere, sense of vast scale (small door in huge space), no characters, 1920x1080 aspect ratio, cyberpunk gothic, haunting.` },

  // === Scenes (1) ===
  { id: 'ghost-apartment-scene01', path: 'scenes/ghost-apartment-scene01.png', w: 1024, h: 576,
    prompt: `Pixel art scene, cyberpunk hacker apartment interior close-up at night, low-angle close-up shot of a hooded character sitting at desk, character visible from chest up, dark purple #1a0a2e hoodie (#1a0a2e), industrial goggles reflecting bright screen (cyan #05d9e8 light on lens), left hand hovering over old keyboard, right hand on mouse, cold coffee cup on desk (5th cup of the night), laptop screen glow illuminating face in cyan, rain streaking down dark window in background, neon sign "ORA PRO NOBIS" visible through window (pink #ff2a6d), messy desk with electronic parts, cables (neon green #39ff14), dark moody atmosphere, dramatic side lighting, 1920x1080 aspect ratio, cyberpunk noir aesthetic, cinematic composition.` },

  // === UI elements (5) ===
  { id: 'terminal-crt', path: 'ui/terminal-crt.png', w: 1024, h: 768,
    prompt: `A pixel art UI asset, retro CRT terminal interface, dark green text (#39ff14) on black background (#0a0a14), visible scan lines (horizontal thin lines across screen), slight screen curvature at edges, text cursor blinking block at bottom right, prompt symbol ">" visible multiple times, small text lines simulating command output, glitch artifact in one corner (slight color shift), vignette darkening at edges, isolated UI element with no characters, 1024x768 aspect ratio, retro terminal aesthetic, game UI element.` },

  { id: 'email-interface', path: 'ui/email-interface.png', w: 1024, h: 768,
    prompt: `A pixel art UI asset, dark hacker email client interface, left panel: email list (3-4 rows visible, one highlighted as "selected"), right panel: email content area with encrypted text, top bar: subject line, sender info, dark theme: dark purple #1a0a2e panels, cyan #05d9e8 highlights, text in monospace font (Courier-style), one email highlighted with pink #ff2a6d border (selected/unread), subtle CRT scan lines overlay, no characters, 1024x768 aspect ratio, hacker UI aesthetic, game interface.` },

  { id: 'decryption-input', path: 'ui/decryption-input.png', w: 512, h: 256,
    prompt: `A pixel art UI asset, cipher puzzle input interface, central large input field (rectangular text box) glowing with cyan #05d9e8 border, inside input: placeholder text "_ _ _ _ _" (underscores representing hidden chars), top: hint text "ENTER DECRYPTION KEY", bottom: submit button with "DECRYPT" text in green #39ff14, background: faint matrix-style code rain, slight glitch effect on the input field border, no characters, 512x256 aspect ratio, puzzle UI element.` },

  { id: 'buttons-set', path: 'ui/buttons-set.png', w: 512, h: 256,
    prompt: `A pixel art UI asset, set of cyberpunk game buttons (8 buttons in 2x4 grid), each button rectangular with neon border (cyan #05d9e8 or pink #ff2a6d), button labels (in tiny pixel font): SAVE, LOAD, CODEX, ACHIEVEMENTS, SETTINGS, QUIT, RESUME, MAP, hover state shown on one button (brighter glow), dark background (#0a0a14), no characters, 512x256 aspect ratio, isolated UI element, game menu UI.` },

  { id: 'dialogue-box', path: 'ui/dialogue-box.png', w: 1024, h: 256,
    prompt: `A pixel art UI asset, dialogue box for visual novel style game, rectangular box at bottom of frame, left side: character portrait slot (square 128x128 with cyan #05d9e8 border), right side: text area showing 3 lines of placeholder text (Japanese-style), name plate at top-left of box showing "OMEGA" in cyan #d300c5, small arrow at bottom-right indicating "next" (pulsing triangle), dark semi-transparent background, neon border (cyan #05d9e8 outer, purple #d300c5 inner), no characters (empty portrait slot), 1024x256 aspect ratio, game UI element.` },

  // === VFX (3) ===
  { id: 'data-stream-particles', path: 'ui/data-stream-particles.png', w: 256, h: 128,
    prompt: `A pixel art sprite sheet, data stream particle effects, 8x8 pixel particles in 8 different states, single particles scattered on transparent background, each particle is a small vertical line in cyan #05d9e8 or purple #d300c5, particles at various opacities (100%, 75%, 50%, 25%) showing fade trail, arranged in 4x2 grid, game VFX sprite sheet, 256x128 aspect ratio.` },

  { id: 'glitch-effect-4frames', path: 'ui/glitch-effect-4frames.png', w: 1024, h: 256,
    prompt: `A pixel art sprite sheet, 4 frames of digital glitch effect, each frame 256x256 pixels, total image 1024x256 (4x1 horizontal strip), frame 1: subtle horizontal displacement (1-2 pixel shifts), frame 2: chromatic aberration (red/blue channel separation visible), frame 3: heavy glitch (large blocks displaced, color blocks), frame 4: tearing with scan line breaks, cyan #05d9e8, pink #ff2a6d, purple #d300c5 colors, black background #0a0a14, game VFX sprite sheet.` },

  { id: 'achievement-unlock', path: 'ui/achievement-unlock.png', w: 256, h: 256,
    prompt: `A pixel art VFX, achievement unlock celebration burst, central radial burst of neon green #39ff14 and cyan #05d9e8 particles, small trophy icon visible at center (32x32), starburst rays extending outward in 8 directions, small floating particles dispersing, glowing aura effect (radial gradient using pixel circles), single frame VFX for game feedback, 256x256 aspect ratio, isolated on transparent background.` },
];

// 跳过已存在的 PNG
function getMissingImages() {
  return IMAGES.filter((img) => {
    const fullPath = path.join(ASSETS_DIR, img.path);
    const pngExists = fs.existsSync(fullPath);
    return !pngExists;
  });
}

// 调用 API 生成单张图片
async function generateImage(image, apiKey, retries = 3) {
  const fullPrompt = image.prompt + PALETTE_SUFFIX;

  const body = {
    model: MODEL,
    prompt: fullPrompt,
    n: 1,
    size: `${image.w}x${image.h}`,
  };

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errText.slice(0, 200)}`);
      }

      const result = await response.json();
      const imageData = result.data?.[0];

      if (!imageData) {
        throw new Error(
          `No image data in response: ${JSON.stringify(result).slice(0, 300)}`,
        );
      }

      // 返回 base64 或 URL
      if (imageData.b64_json) {
        return Buffer.from(imageData.b64_json, 'base64');
      } else if (imageData.url) {
        // 下载
        const imgRes = await fetch(imageData.url);
        const arrayBuffer = await imgRes.arrayBuffer();
        return Buffer.from(arrayBuffer);
      } else {
        throw new Error('No b64_json or url in response');
      }
    } catch (err) {
      console.error(`  [尝试 ${attempt}/${retries}] 失败:`, err.message);
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 2000 * attempt));
      } else {
        throw err;
      }
    }
  }
}

// 主函数
async function main() {
  const args = process.argv.slice(2);
  let limit = Infinity;
  let category = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--limit') limit = parseInt(args[++i], 10);
    else if (args[i] === '--category') category = args[++i];
    else if (args[i] === '--api-key') process.env.GPT_IMAGE_API_KEY = args[++i];
  }

  const apiKey = process.env.GPT_IMAGE_API_KEY || API_KEY;
  if (!apiKey) {
    console.error('错误：未提供 API key');
    console.error('  设置环境变量 GPT_IMAGE_API_KEY 或在脚本中修改');
    process.exit(1);
  }

  let toGenerate = getMissingImages();
  if (category) {
    toGenerate = toGenerate.filter((img) => img.path.startsWith(category));
  }
  toGenerate = toGenerate.slice(0, limit);

  console.log(`📦 待生成：${toGenerate.length} 张图片`);
  console.log(`📂 输出目录：${ASSETS_DIR}`);
  console.log(`🔑 API: ${API_URL}`);
  console.log('');

  let success = 0;
  let failed = 0;
  const failedItems = [];

  for (let i = 0; i < toGenerate.length; i++) {
    const img = toGenerate[i];
    const fullPath = path.join(ASSETS_DIR, img.path);
    process.stdout.write(`[${i + 1}/${toGenerate.length}] ${img.id} (${img.w}x${img.h})... `);

    try {
      const buffer = await generateImage(img, apiKey);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, buffer);
      console.log(`✓ ${buffer.length} bytes`);
      success++;

      // API 限速
      if (i < toGenerate.length - 1) {
        await new Promise((r) => setTimeout(r, 1000));
      }
    } catch (err) {
      console.log(`✗ ${err.message}`);
      failed++;
      failedItems.push({ id: img.id, error: err.message });
    }
  }

  console.log('');
  console.log('━'.repeat(50));
  console.log(`✅ 成功：${success}`);
  console.log(`❌ 失败：${failed}`);

  if (failed > 0) {
    console.log('\n失败项：');
    failedItems.forEach((f) => console.log(`  - ${f.id}: ${f.error}`));
    console.log('\n重新运行脚本可重试失败的项');
  }

  // 删除对应的 SVG 占位
  if (success > 0) {
    const svgToDelete = toGenerate
      .filter((img) => img.path in IMAGES.map((i) => i.path))
      .map((img) => {
        const dir = path.dirname(path.join(ASSETS_DIR, img.path));
        const base = path.basename(img.path, '.png');
        return path.join(dir, `${base}.svg`);
      });

    svgToDelete.forEach((svgPath) => {
      if (fs.existsSync(svgPath)) {
        fs.unlinkSync(svgPath);
      }
    });
    console.log('\n🧹 已清理对应的 SVG 占位');
  }
}

main().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
