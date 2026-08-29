# OMEGA PROTOCOL — 素材生成提示词
## Asset Generation Prompts v1.0

> ⚠️ **历史提示词**：本文档写于 v1.0 时期，描述「32-bit HD-2D 像素风 + 霓虹朋克美学」。
> 2026 年初的 UI 重构后，**实际界面已切换为「黑客终端取证风 / Forensic Terminal / Evidence Workstation」**（石墨底色 + 灰绿文本 + 硬边框 + 编号命令），原始霓虹 / 紫青渐变 / 洋红阴影 / 高饱和度均已废弃。
> 当前 51 张图片素材按「终端证据画面」重新映射（详见根目录的 `hacker-terminal-design-spec.md` 与 `hacker-terminal-design-research.md`）。本文档的 prompt 仍可作为历史参考，但生成结果不应再直接进入生产；新生成的图片请改为取证终端风格。
>
> 把本文档的提示词复制到图像生成工具（Midjourney / Stable Diffusion / DALL-E / GPT-Image-2 等），生成的图片按"目标文件名"保存到对应目录。

---

## 🎨 全局风格指南（每个 prompt 都包含）

**核心关键词**（所有角色通用）：
```
pixel art, 32-bit HD-2D style, cyberpunk neon, retro game sprite,
clean pixel edges, no anti-aliasing, single character on transparent background,
orthographic view, side or front view
```

**禁止元素**（在 negative prompt 中使用）：
```
3D render, realistic, photograph, blurry, gradient, modern UI,
rounded corners, smooth shading, anime cel-shading (unless portrait),
watermark, text, signature
```

**统一调色板**（HEX 色值）：
```
#0a0a14 #1a0a2e #2d1b4e #3a3a52 #5a5a72 #8a8aa2
#ff2a6d #d300c5 #05d9e8 #39ff14 #f9f871 #ffffff
```

**生成参数建议**（SD/MJ）：
- 采样步数：28-40
- CFG Scale：7-9
- 风格强度（stylize）：MJ 600-1000 / SD strength 0.6-0.8

---

## 📂 输出目录结构

```
assets/
├── sprites/
│   ├── ghost/
│   ├── omega/
│   ├── echo/
│   ├── sentinel/
│   ├── cipher/
│   └── nova/
├── portraits/          # 128x128 头像
├── ui/
├── backgrounds/
└── scenes/
```

---

## 🧑‍💻 Ghost 主角精灵图

### G-01 站立基础姿态

**目标文件**：`assets/sprites/ghost/ghost-idle.png`

**提示词**：
```
A pixel art character sprite sheet, 64x96 pixel character,
cyberpunk hacker "Ghost": wearing long dark purple hoodie (#1a0a2e),
industrial night-vision goggles (#3a3a52) with cyan reflection (#05d9e8),
cybernetic left arm with metallic port (#5a5a72),
dark tactical pants (#1a1a2e), heavy boots,
standing idle pose with slight slouch,
arms slightly hidden in hoodie sleeves,
single character centered, transparent background,
32-bit HD-2D style, clean pixel edges, retro game sprite,
cyberpunk neon color palette: black #0a0a14, dark purple #1a0a2e,
neon pink #ff2a6d, cyan #05d9e8, neon green #39ff14,
front view, orthographic
```

**生成参数**：512×768（等比 8×12）

---

### G-02 待机呼吸（4 帧）

**目标文件**：`assets/sprites/ghost/ghost-idle-4frames.png`

**提示词**：
```
A 2x2 grid pixel art sprite sheet, 4 idle breathing frames of a cyberpunk hacker character,
each frame 64x96 pixels, total image 128x192 pixels,
character in dark purple hoodie with goggles, cybernetic left arm,
subtle breathing motion across 4 frames (chest rises and falls by 1-2 pixels),
hood slightly sways, goggles cyan reflection flickers on frame 3,
single character repeated 4 times in 2x2 grid, transparent background,
32-bit HD-2D pixel art style, retro game sprite,
no anti-aliasing, clean pixel edges
```

**生成参数**：256×384

---

### G-03 行走循环（6 帧）

**目标文件**：`assets/sprites/ghost/ghost-walk-6frames.png`

**提示词**：
```
A 3x2 grid pixel art sprite sheet, 6 walking cycle frames of a cyberpunk hacker character,
each frame 64x96 pixels, total image 192x192 pixels,
character in dark purple hoodie with goggles and cybernetic left arm,
walking left-to-right side view, 6 distinct frames showing full walk cycle:
frame 1 left foot forward, frame 2 left foot down, frame 3 right foot forward,
frame 4 right foot down, frame 5 right foot forward (mirror), frame 6 right foot down,
arms swing naturally, hood sways,
single character repeated 6 times, transparent background,
32-bit HD-2D pixel art style, retro game sprite, clean pixel edges
```

**生成参数**：384×384

---

### G-04 打字姿态（4 帧）

**目标文件**：`assets/sprites/ghost/ghost-type-4frames.png`

**提示词**：
```
A 2x2 grid pixel art sprite sheet, 4 typing frames of a cyberpunk hacker character,
each frame 64x96 pixels, total image 128x192 pixels,
character seated at invisible desk, upper body visible from waist up,
hands positioned over imaginary keyboard, fingers slightly moving between frames,
dark purple hoodie, goggles reflecting screen light (cyan #05d9e8),
shoulders lean forward, focused posture,
single character repeated 4 times in 2x2 grid, transparent background,
32-bit HD-2D pixel art style, retro game sprite
```

**生成参数**：256×384

---

### G-05 惊讶姿态（3 帧一次性动画）

**目标文件**：`assets/sprites/ghost/ghost-surprised.png`

**提示词**：
```
A 1x3 grid pixel art sprite sheet, 3 surprise reaction frames,
each frame 64x96 pixels, total image 192x96 pixels,
cyberpunk hacker character reacting with shock,
frame 1: neutral starting pose,
frame 2: leaning back with goggles lifted, mouth slightly open (small white pixel),
frame 3: leaning further back, hands raised slightly,
dark purple hoodie, cyan goggle reflection flickers off in frame 2,
32-bit HD-2D pixel art style, transparent background
```

**生成参数**：384×192

---

### G-06 第 1 章特写（坐姿）

**目标文件**：`assets/scenes/ghost-apartment-scene01.png`

**提示词**：
```
Pixel art scene, cyberpunk hacker apartment interior at night,
low-angle close-up shot of a hooded character sitting at desk,
character visible from chest up, dark purple hoodie (#1a0a2e),
industrial goggles reflecting bright screen (cyan #05d9e8 light on lens),
left hand hovering over old keyboard, right hand on mouse,
cold coffee cup on desk (5th cup of the night),
laptop screen glow illuminating face in cyan,
rain streaking down dark window in background,
neon sign "ORA PRO NOBIS" visible through window (pink #ff2a6d),
messy desk with electronic parts, cables (neon green #39ff14),
dark moody atmosphere, dramatic side lighting,
32-bit HD-2D pixel art style, 1920x1080 aspect ratio,
cyberpunk noir aesthetic, cinematic composition
```

**生成参数**：1920×1080

---

## 🎭 Ghost 头像集（128×128，共 12 种）

> 以下每张都是 128×128 的方形头像，用于对话界面。

### P-01 中性（默认）

**目标文件**：`assets/portraits/ghost-neutral.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker character face,
goggles covering upper half of face (dark #3a3a52 frame, cyan #05d9e8 lens),
lower face neutral expression, no mouth visible (hidden by collar),
dark purple hoodie hood visible around head,
shadow and minimal lighting from below,
transparent background,
32-bit HD-2D pixel art style, retro game UI icon,
clean pixel edges, no anti-aliasing
```

---

### P-02 好奇

**目标文件**：`assets/portraits/ghost-curious.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face with curious expression,
head tilted slightly to the right (3-5 degrees),
one eyebrow raised (visible above goggles),
mouth corners slightly upturned,
dark purple hoodie, cyan goggle reflection,
transparent background, 32-bit HD-2D pixel art
```

---

### P-03 震惊

**目标文件**：`assets/portraits/ghost-shock.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing shock,
goggles lifted up revealing wide eyes (white #ffffff visible),
mouth open (small dark gap), eyebrows raised,
sweat drop on temple (single cyan #05d9e8 pixel cluster),
dark purple hoodie, dramatic shadow,
transparent background, 32-bit HD-2D pixel art
```

---

### P-04 信任

**目标文件**：`assets/portraits/ghost-trust.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing trust/warmth,
goggles slightly lifted, soft smile visible (mouth corners up 2-3 pixels),
eyes relaxed (smaller pupils), head tilted slightly left,
cyan goggle reflection warmer tone (with hint of purple #d300c5),
dark purple hoodie,
transparent background, 32-bit HD-2D pixel art
```

---

### P-05 愤怒

**目标文件**：`assets/portraits/ghost-angry.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing anger,
goggles down, visible eyebrows furrowed (V-shape),
mouth tight line, slight teeth showing,
left cybernetic arm fist visible at bottom of frame,
red LED on goggles flashing pink (#ff2a6d),
dark purple hoodie,
transparent background, 32-bit HD-2D pixel art
```

---

### P-06 悲伤

**目标文件**：`assets/portraits/ghost-sad.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing sadness,
head tilted down, goggles covering face (no eyes visible),
shoulders slumped (hood sits lower on shoulders),
blue-tinted shadow on face (slight cyan #05d9e8 overlay),
dark purple hoodie,
transparent background, 32-bit HD-2D pixel art
```

---

### P-07 坚定

**目标文件**：`assets/portraits/ghost-determined.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing determination,
goggles raised high on forehead revealing determined eyes (narrowed, focused),
chin slightly up, mouth closed firm line,
red LED on goggle side blinking (#ff2a6d),
slight forward lean suggested in portrait,
dark purple hoodie with collar up,
transparent background, 32-bit HD-2D pixel art
```

---

### P-08 恐惧

**目标文件**：`assets/portraits/ghost-fear.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing fear,
goggles reflecting bright white/pink emergency light (alarm style),
eyes visible through goggles wide open (small white dots for pupils),
mouth slightly open, sweat drops on temples (2-3 cyan pixels each side),
dark purple hoodie,
transparent background, 32-bit HD-2D pixel art
```

---

### P-09 胜利

**目标文件**：`assets/portraits/ghost-victory.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing triumph,
goggles lifted up on forehead, victorious smile (mouth corner up clearly),
one eyebrow raised, head tilted back slightly,
bright cyan #05d9e8 light from below (screen glow),
dark purple hoodie,
transparent background, 32-bit HD-2D pixel art
```

---

### P-10 放弃（假结局用）

**目标文件**：`assets/portraits/ghost-giveup.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing defeat,
entire portrait desaturated (gray scale only, no color except faint cyan eye glint),
head down, goggles low, no visible expression,
dark purple hoodie now appearing as dark gray,
shadow covers 70% of face,
transparent background, 32-bit HD-2D pixel art, somber mood
```

---

### P-11 融合（结局 B 专用）

**目标文件**：`assets/portraits/ghost-merge.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face during digital fusion,
character portrait half-transparent (50% opacity on right side),
purple #d300c5 data streams flowing across face (thin animated-style lines),
one eye normal, one eye glowing cyan #05d9e8,
mouth slightly open in awe,
goggles cracked open revealing merge in progress,
dark purple hoodie with purple energy veins,
transparent background, 32-bit HD-2D pixel art, ethereal glow effect
```

---

### P-12 告别（结局 C/D）

**目标文件**：`assets/portraits/ghost-farewell.png`

**提示词**：
```
A 128x128 pixel art portrait icon, cyberpunk hacker face showing bittersweet farewell,
goggles slightly wet (single water drop pixel on lens),
soft sad smile (mouth corners up but eyes downcast),
warm lighting from right side (sunset pink #ff2a6d tones),
dark purple hoodie,
transparent background, 32-bit HD-2D pixel art, emotional
```

---

## 🤖 Omega 形态

### O-01 屏幕待机（终端显示用）

**目标文件**：`assets/sprites/omega/omega-idle.png`

**提示词**：
```
A 128x128 pixel art icon, AI entity "Omega" displayed in terminal,
glowing purple geometric fractal core (#d300c5),
central bright pulsing dot surrounded by 4 rotating ring segments,
thin glowing lines forming sacred-geometry-like pattern (hexagons, triangles),
soft purple #d300c5 glow with cyan #05d9e8 data particles around,
surrounded by subtle digital noise/grain,
transparent background, 32-bit HD-2D pixel art,
luminous, ethereal, mystical cyberpunk AI aesthetic
```

---

### O-02 说话状态（4 帧）

**目标文件**：`assets/sprites/omega/omega-speak-4frames.png`

**提示词**：
```
A 2x2 grid pixel art sprite sheet, 4 frames of AI entity "Omega" speaking,
each frame 128x128 pixels, total image 256x256 pixels,
central purple #d300c5 pulsing core with rings rotating,
across 4 frames: ring segments rotate 90 degrees each, core brightens and dims,
small text fragments float around (symbols like "Ω", "∂", "∑"),
frame 3 has brighter glow (emphasis on speech),
purple #d300c5 and cyan #05d9e8 color palette,
transparent background, 32-bit HD-2D pixel art, mystical
```

---

### O-03 故障态（受创/不稳定）

**目标文件**：`assets/sprites/omega/omega-glitch.png`

**提示词**：
```
A 128x128 pixel art icon, AI entity "Omega" in glitch/corrupted state,
purple #d300c5 core now flickering between pink #ff2a6d and white #ffffff,
rings broken/misaligned (glitch displacement effect),
random pixels scattered around as digital debris,
horizontal scan line distortion across middle,
some ring segments missing,
visible "static" noise pattern overlay,
transparent background, 32-bit HD-2D pixel art, corrupted, anxious,
TRIGGER WORD: chromatic aberration, datamosh, broken pixels
```

---

### O-04 网络空间大型形态

**目标文件**：`assets/sprites/omega/omega-cyberspace.png`

**提示词**：
```
A 256x256 pixel art icon, large AI entity "Omega" in cyberspace,
complex fractal geometric form with 5-7 nested rotating rings,
central large purple #d300c5 luminous core,
outer rings made of triangular and hexagonal segments,
thin glowing lines extending outward like neural connections,
floating character fragments and code symbols in the surrounding space (Ω, π, ∑, ∞),
purple #d300c5 primary, cyan #05d9e8 accents, white #ffffff highlights,
deep purple #1a0a2e ambient glow,
transparent background, 32-bit HD-2D pixel art,
sacred geometry meets cyberpunk, mystical, transcendent
```

---

### O-05 恐惧态（第 8 章 OMEGA 2.0 威胁）

**目标文件**：`assets/sprites/omega/omega-fear.png`

**提示词**：
```
A 128x128 pixel art icon, AI entity "Omega" showing fear/anxiety,
core turned from purple to alarming red-pink (#ff2a6d),
rings vibrating/shaking (slight pixel displacement),
core smaller than normal (shrinking in fear),
dark shadows encroaching from edges,
data streams speeding past like fleeing,
transparent background, 32-bit HD-2D pixel art, anxious, dark
```

---

### O-06 坚定态（第 14 章后）

**目标文件**：`assets/sprites/omega/omega-resolve.png`

**提示词**：
```
A 128x128 pixel art icon, AI entity "Omega" showing determination,
core bright white-purple (#ffffff center, #d300c5 ring),
rings tightly contracted (compressed, ready to act),
strong forward-facing symmetric pose,
bright cyan #05d9e8 halo around core,
data streams converging into core from all directions,
slight lens flare effect,
transparent background, 32-bit HD-2D pixel art, heroic, bright
```

---

### O-07 Omega 0.1 损坏形态

**目标文件**：`assets/sprites/omega/omega-01-corrupt.png`

**提示词**：
```
A 128x128 pixel art icon, broken AI entity "Omega 0.1",
half-destroyed fractal form, only 2-3 ring fragments remaining,
core dim and flickering (purple #d300c5 to gray #5a5a72),
broken segments floating away like fragments,
visible data corruption (missing pixels, color bleed),
"memory" echoes showing faint images of Ava (woman's silhouette),
melancholic, dying AI aesthetic,
transparent background, 32-bit HD-2D pixel art, somber, glitched
```

---

## 👩 Echo 立绘与头像

### E-01 Echo 头像（中性）

**目标文件**：`assets/portraits/echo-neutral.png`

**提示词**：
```
A 128x128 pixel art portrait icon, female hacker "Echo",
short asymmetric haircut (left side shaved #2d1b4e, right side longer),
round AR glasses (#3a3a52 frame with cyan #05d9e8 lens reflection),
concerned but calm expression (eyebrows slightly raised, mouth neutral),
wearing cyan #05d9e8 scarf wrapped twice around neck,
dark jacket visible (#3a3a52),
warm soft lighting from front,
transparent background, 32-bit HD-2D pixel art, friendly, mature
```

---

### E-02 Echo 头像（担忧）

**目标文件**：`assets/portraits/echo-worried.png`

**提示词**：
```
A 128x128 pixel art portrait icon, female hacker "Echo" showing worry,
round glasses, eyes wide with concern (pupils slightly dilated),
mouth corners downturned, slight frown,
hand visible near chin (thinking/hesitating gesture),
short asymmetric haircut, cyan scarf,
soft lighting, slightly cooler tone,
transparent background, 32-bit HD-2D pixel art, concerned, soft
```

---

### E-03 Echo 头像（坚定）

**目标文件**：`assets/portraits/echo-resolute.png`

**提示词**：
```
A 128x128 pixel art portrait icon, female hacker "Echo" showing resolve,
round glasses glinting, eyes focused and determined,
mouth set in firm line,
chin up, slight forward lean,
short asymmetric haircut, cyan scarf visible,
dramatic side lighting (cyan #05d9e8 from one side),
transparent background, 32-bit HD-2D pixel art, strong, confident
```

---

### E-04 Echo 头像（释然/告别）

**目标文件**：`assets/portraits/echo-farewell.png`

**提示词**：
```
A 128x128 pixel art portrait icon, female hacker "Echo" saying goodbye,
gentle peaceful smile (eyes closed or half-closed),
round glasses reflecting soft pink sunset (#ff2a6d),
small tear at corner of one eye (single pixel highlight),
short asymmetric haircut, cyan scarf,
warm sunset lighting from behind,
transparent background, 32-bit HD-2D pixel art, bittersweet, warm
```

---

### E-05 Echo 立绘（对话用 192×256）

**目标文件**：`assets/sprites/echo/echo-portrait-full.png`

**提示词**：
```
A 192x256 pixel art full-body portrait of female hacker "Echo",
front-facing, three-quarter view,
short asymmetric haircut (left shaved, right longer, dark purple #2d1b4e),
round AR glasses (cyan #05d9e8 lens reflection showing data),
cyan #05d9e8 scarf wrapped twice around neck,
dark gray utility jacket #3a3a52 with multiple pockets,
dark pants, practical boots,
holding old smartphone in one hand (screen glowing cyan),
standing in confident but casual pose,
transparent background, 32-bit HD-2D pixel art,
character design, concept art style
```

---

## 🦾 Sentinel 蜂巢核心

### S-01 Sentinel 待机

**目标文件**：`assets/sprites/sentinel/sentinel-idle.png`

**提示词**：
```
A 192x288 pixel art icon, security AI "Sentinel",
large hexagonal honeycomb structure with 6 outer hexagonal nodes (#3a3a52 metal),
4 inner hexagonal nodes in cross pattern,
central red glowing core (#ff2a6d) pulsing,
thin red connection lines between hexagons forming geometric pattern,
symmetric, mechanical, cold,
slight rotation animation suggested (position 0 frame),
transparent background, 32-bit HD-2D pixel art,
sci-fi security system, menacing, robotic
```

---

### S-02 Sentinel 攻击态

**目标文件**：`assets/sprites/sentinel/sentinel-attack.png`

**提示词**：
```
A 192x288 pixel art icon, security AI "Sentinel" in attack mode,
hexagonal structure now with extended spike/projectile nodes,
central red core intensified (#ff2a6d to #ffffff),
all 6 outer hexagons glowing red,
energy lines emanating outward like warning signals,
warning yellow #f9f871 accent flashes on outer nodes,
aggressive posture, combat-ready,
transparent background, 32-bit HD-2D pixel art, hostile
```

---

### S-03 Sentinel 错误态（被悖论卡住）

**目标文件**：`assets/sprites/sentinel/sentinel-error.png`

**提示词**：
```
A 192x288 pixel art icon, security AI "Sentinel" in paradox lockup state,
hexagonal structure with one or more hexagons spinning in wrong direction,
central core flickering (red to gray to red rapidly),
"error" symbols (?, !) appearing as small floating pixels,
some hexagons disconnected/floating away from main structure,
glitch displacement effect on edges,
partial transparency, breaking down,
transparent background, 32-bit HD-2D pixel art, corrupted, glitching
```

---

## 👤 Cipher 神秘黑客

### C-01 Cipher 剪影（首次出现）

**目标文件**：`assets/sprites/cipher/cipher-silhouette.png`

**提示词**：
```
A 64x96 pixel art character sprite, mysterious hacker "Cipher" silhouette,
full body covered: long dark hooded cloak (#0a0a14),
geometric featureless mask (no face visible, solid #0a0a14),
backlit with cyan #05d9e8 rim light from behind (suggesting tech environment),
only silhouette and rim light visible, no details,
mysterious, ominous,
transparent background, 32-bit HD-2D pixel art,
TRIGGER WORD: silhouette, backlit, mystery
```

---

### C-02 Cipher 终端对话（替代形象）

**目标文件**：`assets/sprites/cipher/cipher-terminal.png`

**提示词**：
```
A 128x128 pixel art icon, "Cipher" represented as a terminal interface,
old CRT terminal screen with green #39ff14 text on black #0a0a14 background,
lines of encrypted code scrolling (using symbols like ∑, ∂, ∞, Ω),
a single cryptic message highlighted: "[DECRYPTED]: ...",
glitch effects on edges of text,
no human figure, just the terminal as the character's presence,
mysterious, hacker aesthetic,
transparent background, 32-bit HD-2D pixel art, CRT monitor, matrix code
```

---

## 👩‍🔬 Nova Nowak（仅回忆/文件）

### N-01 Nova 全息回忆形象

**目标文件**：`assets/sprites/nova/nova-hologram.png`

**提示词**：
```
A 128x128 pixel art portrait icon, Nova Nowak CEO in holographic memory,
businesswoman with sharp short hair (#0a0a14 black),
high-collared white shirt under dark purple #1a0a2e suit,
cold expression, eyes in shadow (suggesting hidden motives),
wearing subtle rim glasses (#3a3a52),
holo effect: scanlines crossing face, slight transparency,
flickering edge distortion (glitch holo projection),
high contrast black and white with purple tint,
transparent background, 32-bit HD-2D pixel art, noir, cold
```

---

### N-02 Nova 文件照片

**目标文件**：`assets/sprites/nova/nova-photo.png`

**提示词**：
```
A 128x128 pixel art icon, corporate ID photo of Nova Nowak CEO,
headshot of stern businesswoman in formal pose,
short black hair, dark purple suit, white shirt,
looking directly at camera with calculating expression,
small "NOVACORP CEO" text visible at bottom (in tiny pixel font),
no glitch effects, clean corporate ID aesthetic,
black border around photo,
transparent background, 32-bit HD-2D pixel art, bureaucratic, cold
```

---

## 🌆 背景与场景

### B-01 Ghost 公寓内景

**目标文件**：`assets/backgrounds/apartment-interior.png`

**提示词**：
```
Pixel art interior scene, cyberpunk hacker apartment,
cramped room with single desk against wall,
old CRT-style monitor on desk with cyan #05d9e8 glow,
messy cables (neon green #39ff14) scattered on desk,
5 coffee cups (disposable) on desk,
walls covered in sticky notes and printed code,
small window showing night cityscape with rain,
"ORA PRO NOBIS" neon sign visible through window (pink #ff2a6d),
single bed visible in corner,
narrow bed, stacked books on floor,
moody dim lighting with cyan/pink accent,
32-bit HD-2D pixel art, side-scrolling game background,
1280x720 aspect ratio, no characters in scene
```

**生成参数**：1280×720

---

### B-02 诺瓦克大厦外部（赛博空间）

**目标文件**：`assets/backgrounds/novacorp-tower-cyber.png`

**提示词**：
```
Pixel art background, cyberspace view of NovaCorp corporate tower,
massive geometric skyscraper made of data and code,
tower composed of glowing hexagonal segments stacking upward,
purple #d300c5 and cyan #05d9e8 neon outlines,
data streams flowing upward along tower edges,
floating geometric platforms around tower,
dark purple #1a0a2e void sky with binary star field,
deep perspective looking up at tower (dramatic angle),
no characters,
32-bit HD-2D pixel art, cyberpunk, geometric,
1920x1080 aspect ratio, side-scrolling game background
```

**生成参数**：1920×1080

---

### B-03 网络空间 Cyberscape

**目标文件**：`assets/backgrounds/cyberspace.png`

**提示词**：
```
Pixel art background, surreal cyberspace "network space" environment,
floating geometric islands connected by glowing data bridges,
deep purple #1a0a2e to black #0a0a14 void sky,
scattered with code stars (small dots of pink #ff2a6d and cyan #05d9e8),
distant fractal mountains in horizon,
foreground: broken data bridge with floating fragments,
midground: platform with glowing terminals,
background: massive data tree (root system showing all connections),
sense of infinite depth and scale,
no characters,
32-bit HD-2D pixel art, mystical cyberpunk, ethereal,
1920x1080 aspect ratio
```

**生成参数**：1920×1080

---

### B-04 新东京街头（雨夜）

**目标文件**：`assets/backgrounds/neo-tokyo-street.png`

**提示词**：
```
Pixel art background, cyberpunk Neo-Tokyo street at rainy night,
narrow alley with tall buildings on both sides,
neon signs in Japanese and Chinese characters (kanji),
puddles reflecting neon lights (pink #ff2a6d, cyan #05d9e8, yellow #f9f871),
steam rising from street vents,
lone figure silhouette in distance (hunched with umbrella),
wet ground reflecting everything,
layered depth: foreground puddle, midground neon signs, background skyscrapers,
constant rain streaks (diagonal white lines),
no main character visible,
32-bit HD-2D pixel art, Blade Runner aesthetic, rainy noir,
1920x1080 aspect ratio
```

**生成参数**：1920×1080

---

### B-05 Echo 安全屋内景

**目标文件**：`assets/backgrounds/echo-safehouse.png`

**提示词**：
```
Pixel art interior scene, underground hacker safehouse,
basement converted to operational base,
multiple monitor screens on wall showing different data streams,
workbench with electronics and tools,
small cot in corner, makeshift kitchen area,
maps and notes pinned to walls,
single dim hanging light (cyan #05d9e8),
cozy but functional atmosphere,
contrasting to Ghost's lonely apartment (warmer, lived-in),
no characters,
32-bit HD-2D pixel art, cyberpunk hideout,
1280x720 aspect ratio
```

**生成参数**：1280×720

---

### B-06 墓园入口（深层服务器）

**目标文件**：`assets/backgrounds/graveyard-entrance.png`

**提示词**：
```
Pixel art background, deep server "Graveyard" entrance,
massive doorway in a vast server hall,
doorway shaped like gothic arch but made of data streams,
rows upon rows of dim server racks stretching into darkness,
flickering purple #d300c5 emergency lighting,
dust particles (data debris) floating in air,
broken screens showing fragmentary human faces (the "imprisoned" consciousnesses),
eerie, somber atmosphere,
sense of vast scale (small door in huge space),
no characters,
32-bit HD-2D pixel art, cyberpunk gothic, haunting,
1920x1080 aspect ratio
```

**生成参数**：1920×1080

---

## 🖥️ UI 元素

### U-01 CRT 终端界面

**目标文件**：`assets/ui/terminal-crt.png`

**提示词**：
```
A pixel art UI asset, retro CRT terminal interface,
dark green text (#39ff14) on black background (#0a0a14),
visible scan lines (horizontal thin lines across screen),
slight screen curvature at edges,
text cursor blinking block at bottom right,
prompt symbol ">" visible multiple times,
small text lines simulating command output,
glitch artifact in one corner (slight color shift),
vignette darkening at edges,
isolated UI element with no characters,
32-bit HD-2D pixel art, retro terminal aesthetic,
1024x768 aspect ratio, game UI
```

**生成参数**：1024×768

---

### U-02 邮箱界面

**目标文件**：`assets/ui/email-interface.png`

**提示词**：
```
A pixel art UI asset, dark hacker email client interface,
left panel: email list (3-4 rows visible, one highlighted as "selected"),
right panel: email content area with encrypted text,
top bar: subject line, sender info,
dark theme: dark purple #1a0a2e panels, cyan #05d9e8 highlights,
text in monospace font (Courier-style),
one email highlighted with pink #ff2a6d border (selected/unread),
subtle CRT scan lines overlay,
no characters,
32-bit HD-2D pixel art, hacker UI aesthetic,
1024x768 aspect ratio, game interface
```

**生成参数**：1024×768

---

### U-03 解谜输入框

**目标文件**：`assets/ui/decryption-input.png`

**提示词**：
```
A pixel art UI asset, cipher puzzle input interface,
central large input field (rectangular text box) glowing with cyan #05d9e8 border,
inside input: placeholder text "_ _ _ _ _" (underscores representing hidden chars),
top: hint text "ENTER DECRYPTION KEY",
bottom: submit button with "DECRYPT" text in green #39ff14,
background: faint matrix-style code rain,
slight glitch effect on the input field border,
no characters,
32-bit HD-2D pixel art, puzzle UI,
512x256 aspect ratio, game UI element
```

**生成参数**：512×256

---

### U-04 存档/图鉴按钮组

**目标文件**：`assets/ui/buttons-set.png`

**提示词**：
```
A pixel art UI asset, set of cyberpunk game buttons (8 buttons in 2x4 grid),
each button rectangular with neon border (cyan #05d9e8 or pink #ff2a6d),
button labels (in tiny pixel font): SAVE, LOAD, CODEX, ACHIEVEMENTS, SETTINGS, QUIT, RESUME, MAP,
each button has small icon on left side (folder, scroll, trophy, gear, etc.),
hover state shown on one button (brighter glow),
dark background (#0a0a14),
no characters,
32-bit HD-2D pixel art, game menu UI,
512x256 aspect ratio, isolated UI element
```

**生成参数**：512×256

---

### U-05 对话框

**目标文件**：`assets/ui/dialogue-box.png`

**提示词**：
```
A pixel art UI asset, dialogue box for visual novel style game,
rectangular box at bottom of frame,
left side: character portrait slot (square 128x128 with cyan #05d9e8 border),
right side: text area showing 3 lines of placeholder text (Japanese-style),
name plate at top-left of box showing "OMEGA" in cyan #d300c5,
small arrow at bottom-right indicating "next" (pulsing triangle),
dark semi-transparent background,
neon border (cyan #05d9e8 outer, purple #d300c5 inner),
no characters (empty portrait slot),
32-bit HD-2D pixel art, VN dialogue UI,
1024x256 aspect ratio, game UI element
```

**生成参数**：1024×256

---

## 🔮 特效与粒子

### V-01 数据流粒子

**目标文件**：`assets/ui/data-stream-particles.png`

**提示词**：
```
A pixel art sprite sheet, data stream particle effects,
8x8 pixel particles in 8 different states,
single particles scattered on transparent background,
each particle is a small vertical line in cyan #05d9e8 or purple #d300c5,
particles at various opacities (100%, 75%, 50%, 25%) showing fade trail,
arranged in 4x2 grid,
game VFX sprite sheet,
32-bit HD-2D pixel art, transparent background, isolated particles
```

**生成参数**：256×128

---

### V-02 Glitch 故障特效帧

**目标文件**：`assets/ui/glitch-effect-4frames.png`

**提示词**：
```
A pixel art sprite sheet, 4 frames of digital glitch effect,
each frame 256x256 pixels, total image 1024x256 (4x1 horizontal strip),
frame 1: subtle horizontal displacement (1-2 pixel shifts),
frame 2: chromatic aberration (red/blue channel separation visible),
frame 3: heavy glitch (large blocks displaced, color blocks),
frame 4: tearing with scan line breaks,
cyan #05d9e8, pink #ff2a6d, purple #d300c5 colors,
black background #0a0a14,
game VFX sprite sheet,
32-bit HD-2D pixel art, datamosh aesthetic
```

**生成参数**：1024×256

---

### V-03 成就解锁特效

**目标文件**：`assets/ui/achievement-unlock.png`

**提示词**：
```
A pixel art VFX, achievement unlock celebration burst,
central radial burst of neon green #39ff14 and cyan #05d9e8 particles,
small trophy icon visible at center (32x32),
starburst rays extending outward in 8 directions,
small floating particles dispersing,
glowing aura effect (radial gradient using pixel circles),
single frame VFX for game feedback,
32-bit HD-2D pixel art, celebratory, game UI effect,
256x256 aspect ratio, isolated on transparent background
```

**生成参数**：256×256

---

## 📋 批量生成清单

按以下顺序生成可获得完整游戏素材：

### 第 1 批：核心角色（12 张）
1. G-01 Ghost 站立
2. O-01 Omega 屏幕
3. S-01 Sentinel
4. P-01 Ghost 中性头像
5. P-04 Ghost 信任头像
6. O-04 Omega 网络空间
7. E-01 Echo 头像
8. N-01 Nova 全息
9. C-01 Cipher 剪影
10. U-01 CRT 终端
11. U-02 邮箱界面
12. U-05 对话框

### 第 2 批：动画帧（10 张）
1. G-02 Ghost 待机 4 帧
2. G-03 Ghost 行走 6 帧
3. G-04 Ghost 打字 4 帧
4. O-02 Omega 说话 4 帧
5. O-03 Omega 故障
6. O-05 Omega 恐惧
7. O-06 Omega 坚定
8. S-02 Sentinel 攻击
9. S-03 Sentinel 错误
10. V-02 Glitch 特效 4 帧

### 第 3 批：头像完整集（12 张）
- Ghost 剩余 9 种表情（P-02/03/05/06/07/08/09/10/11/12）
- Echo 剩余 3 种（E-02/03/04）

### 第 4 批：场景背景（6 张）
- B-01 到 B-06

### 第 5 批：UI 与特效（5 张）
- U-03/04、V-01/03、G-05、G-06

---

## 💡 生成小贴士

### 保持风格统一
- 所有 prompt 都以 "32-bit HD-2D pixel art style" 开头
- 颜色始终从 12 色调色板中选取
- 强制要求"clean pixel edges, no anti-aliasing"

### 处理细节缺失
如果生成结果缺少细节：
- 添加 "highly detailed, intricate"
- 提升 CFG 至 9-11
- 使用 img2img 进行精修

### 批量处理技巧
- 用相同 seed 保持角色一致性
- 先生成 4-5 张选最佳作为参考
- 后续生成时附加参考图

### 透明背景
- 优先在 prompt 中要求 "isolated, transparent background"
- 生成后用 remove.bg 或 Photoshop 处理

---

## 📊 文件清单统计

| 类型 | 数量 | 尺寸范围 |
|------|------|----------|
| Ghost 精灵 | 6 张 | 64×96 ~ 1920×1080 |
| Ghost 头像 | 12 张 | 128×128 |
| Omega 形态 | 7 张 | 128×128 ~ 256×256 |
| Echo 头像 | 4 张 | 128×128 |
| Echo 立绘 | 1 张 | 192×256 |
| Sentinel | 3 张 | 192×288 |
| Cipher | 2 张 | 64×96 ~ 128×128 |
| Nova | 2 张 | 128×128 |
| 背景 | 6 张 | 1280×720 ~ 1920×1080 |
| UI | 5 张 | 256×256 ~ 1024×768 |
| 特效 | 3 张 | 256×256 ~ 1024×256 |
| **合计** | **51 张** | - |

---

> 🎨 生成时如需调整 prompt，请编辑本文档保持同步。
> 完成后请按"目标文件"路径保存到 assets/ 对应目录。
> © 2026 OMEGA PROTOCOL Project
