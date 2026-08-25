"""
OMEGA PROTOCOL - 批量生成游戏素材
从 docs/asset-prompts.md 解析提示词，调用 gpt-image-2 生成 PNG
"""
import json
import os
import re
import sys
import time
from pathlib import Path

import requests
from PIL import Image
from io import BytesIO

BASE_URL = "https://api.relaycore.cn"
API_KEY = os.environ.get("RELAY_API_KEY", "")
MODEL = "gpt-image-2"
ROOT = Path(__file__).resolve().parent.parent
PROMPTS_DOC = ROOT / "docs" / "asset-prompts.md"
OUT_DIR = ROOT / "assets"
STATE_FILE = Path(__file__).resolve().parent / ".asset-gen-state.json"

STYLE = (
    "pixel art, 32-bit HD-2D style, cyberpunk neon, retro game sprite, "
    "clean pixel edges, no anti-aliasing, cyberpunk neon color palette: "
    "black #0a0a14, dark purple #1a0a2e, neon pink #ff2a6d, cyan #05d9e8, neon green #39ff14"
)


def parse_prompts():
    """解析文档，返回 [(rel_path, prompt, size_hint), ...]"""
    text = PROMPTS_DOC.read_text(encoding="utf-8")
    items = []
    # 按 ### 分段
    sections = re.split(r"^### ", text, flags=re.M)
    for sec in sections:
        m_target = re.search(r"\*\*目标文件\*\*：`([^`]+)`", sec)
        if not m_target:
            continue
        rel_path = m_target.group(1)
        # 提示词 = 目标文件之后的第一个 ``` 代码块
        after = sec[m_target.end():]
        m_code = re.search(r"```\n(.*?)```", after, flags=re.S)
        if not m_code:
            continue
        prompt = m_code.group(1).strip()
        # 尺寸提示
        m_size = re.search(r"生成参数\*\*：(\d+)×(\d+)", after)
        if m_size:
            w, h = int(m_size.group(1)), int(m_size.group(2))
        else:
            # 背景类默认 1536x1024，其他默认 1024x1024
            w, h = (1536, 1024) if "/backgrounds/" in rel_path or "/scenes/" in rel_path else (1024, 1024)
        items.append((rel_path, prompt, (w, h)))
    return items


def gpt_size(w, h):
    """映射到 gpt-image-2 支持的尺寸"""
    if w > h:
        return "1536x1024"
    if h > w:
        return "1024x1536"
    return "1024x1024"


def generate_one(prompt, size, out_path: Path, retries=3):
    for attempt in range(1, retries + 1):
        try:
            resp = requests.post(
                f"{BASE_URL}/v1/images/generations",
                headers={
                    "Authorization": f"Bearer {API_KEY}",
                    "Content-Type": "application/json",
                },
                json={
                    "model": MODEL,
                    "prompt": prompt,
                    "size": size,
                    "n": 1,
                },
                timeout=300,
            )
            resp.raise_for_status()
            data = resp.json()
            item = data["data"][0]
            if "b64_json" in item:
                img_bytes = base64.b64decode(item["b64_json"])
            else:
                img_bytes = requests.get(item["url"], timeout=120).content
            out_path.parent.mkdir(parents=True, exist_ok=True)
            img = Image.open(BytesIO(img_bytes)).convert("RGBA")
            img.save(out_path)
            return True
        except Exception as e:
            print(f"    attempt {attempt} failed: {e}")
            time.sleep(5 * attempt)
    return False


def load_state():
    if STATE_FILE.exists():
        return json.loads(STATE_FILE.read_text())
    return {}


def save_state(state):
    STATE_FILE.write_text(json.dumps(state, indent=1))


def main():
    global API_KEY
    if not API_KEY:
        API_KEY = sys.argv[1] if len(sys.argv) > 1 else ""
    if not API_KEY:
        print("usage: python generate-assets-gptimage.py <API_KEY> [--only prefix]")
        sys.exit(1)

    only = None
    if "--only" in sys.argv:
        only = sys.argv[sys.argv.index("--only") + 1]

    items = parse_prompts()
    print(f"parsed {len(items)} assets")
    state = load_state()
    done = failed = skipped = 0

    for i, (rel, prompt, size) in enumerate(items):
        if only and only not in rel:
            skipped += 1
            continue
        out = ROOT / rel
        if state.get(rel) == "ok" and out.exists():
            skipped += 1
            continue
        full_prompt = prompt
        if "transparent" not in prompt.lower():
            full_prompt = prompt
        print(f"[{i+1}/{len(items)}] {rel} ({gpt_size(*size)})")
        ok = generate_one(full_prompt, gpt_size(*size), out)
        if ok:
            state[rel] = "ok"
            done += 1
            print("    ok")
        else:
            state[rel] = "failed"
            failed += 1
            print("    FAILED")
        save_state(state)

    print(f"\ndone: {done} generated, {failed} failed, {skipped} skipped")


if __name__ == "__main__":
    import base64
    main()
