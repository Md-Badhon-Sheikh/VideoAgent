"""Free cartoon pictures from Pollinations.ai (no key needed).

Without a key the free limit is about one picture every 45 seconds, so a
6-scene video takes about 5 minutes. A free key from enter.pollinations.ai
(POLLINATIONS_API_KEY in .env) can raise the limit.
"""
import re
import time
from pathlib import Path
from urllib.parse import quote

import requests

from config import env

URL = "https://image.pollinations.ai/prompt/{prompt}"
DEFAULT_STYLE = ("2D cartoon animation style, vibrant colors, clean bold outlines, soft lighting, "
                 "cute expressive characters, detailed background, high quality illustration")
_last_call = 0.0


def _min_gap() -> float:
    return 0.0 if env("POLLINATIONS_API_KEY") else 46.0


def generate_image(scene_prompt: str, character: str, seed: int, dest: Path) -> Path | None:
    """Draws one cartoon scene. Returns None if the service keeps failing."""
    global _last_call
    style = env("CARTOON_STYLE", DEFAULT_STYLE)
    prompt = f"{style}. {character}. {scene_prompt}. No text, no letters, no words, no watermark."
    params = {"width": 768, "height": 1408, "nologo": "true", "seed": str(seed)}
    if env("POLLINATIONS_MODEL"):
        params["model"] = env("POLLINATIONS_MODEL")
    headers = {"User-Agent": "VideoAgent"}
    if env("POLLINATIONS_API_KEY"):
        headers["Authorization"] = f"Bearer {env('POLLINATIONS_API_KEY')}"

    for attempt in range(1, 7):
        wait = _min_gap() - (time.time() - _last_call)
        if wait > 0:
            print(f"      ফ্রি লিমিটের জন্য {wait:.0f}s অপেক্ষা...")
            time.sleep(wait)
        try:
            r = requests.get(URL.format(prompt=quote(prompt)), params=params,
                             headers=headers, timeout=180)
        except requests.RequestException as e:
            print(f"      ! ছবি আনতে সমস্যা ({e}), আবার চেষ্টা...")
            _last_call = time.time()
            continue
        _last_call = time.time()
        if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
            dest.write_bytes(r.content)
            return dest
        retry = re.search(r"[Rr]etry after (\d+)", r.text)
        delay = int(retry.group(1)) + 2 if retry else 15
        _last_call = 0.0  # a failed call: wait only the delay the service asks for
        print(f"      ! ছবি সার্ভিস ব্যস্ত ({r.status_code}), {delay}s পর আবার চেষ্টা ({attempt}/6)")
        time.sleep(delay)
    return None
