"""Free vertical stock clips from the Pexels API."""
from pathlib import Path

import requests

from config import env

SEARCH_URL = "https://api.pexels.com/videos/search"


def _search(query: str, key: str) -> list[dict]:
    r = requests.get(
        SEARCH_URL,
        headers={"Authorization": key},
        params={"query": query, "orientation": "portrait", "per_page": 15},
        timeout=30,
    )
    r.raise_for_status()
    return r.json().get("videos", [])


def find_clip(query: str, used_ids: set, dest: Path) -> Path | None:
    """Downloads a portrait clip for the query. None if no key or nothing found."""
    key = env("PEXELS_API_KEY")
    if not key:
        return None
    queries = [query]
    if " " in query:
        queries.append(query.split()[0])
    for q in queries:
        try:
            videos = _search(q, key)
        except requests.RequestException as e:
            print(f"   ! Pexels খোঁজা ব্যর্থ ({q}): {e}")
            return None
        for video in videos:
            if video["id"] in used_ids:
                continue
            files = [
                f for f in video.get("video_files", [])
                if f.get("file_type") == "video/mp4"
                and f.get("width") and f.get("height")
                and f["height"] >= f["width"] and f["height"] >= 1280
            ]
            if not files:
                continue
            best = min(files, key=lambda f: abs(f["height"] - 1920))
            with requests.get(best["link"], stream=True, timeout=120) as r:
                r.raise_for_status()
                with open(dest, "wb") as out:
                    for part in r.iter_content(1024 * 256):
                        out.write(part)
            used_ids.add(video["id"])
            return dest
    return None
