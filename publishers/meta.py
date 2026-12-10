"""Facebook Page Reels and Instagram Reels via the Meta Graph API (free).

Your own Page and Instagram account work while the Meta app is in Development
mode, because you are the app's admin, so no App Review is needed.
"""
import time
from pathlib import Path

import requests

from config import env


def _graph() -> str:
    return f"https://graph.facebook.com/{env('GRAPH_API_VERSION', 'v23.0')}"


def _check(r: requests.Response) -> dict:
    try:
        data = r.json()
    except ValueError:
        r.raise_for_status()
        return {}
    if r.status_code >= 400 or "error" in data:
        err = data.get("error", {})
        raise RuntimeError(f"Meta API error {r.status_code}: {err.get('message', data)}")
    return data


def _upload_binary(url: str, token: str, video: Path) -> dict:
    size = video.stat().st_size
    with open(video, "rb") as f:
        r = requests.post(
            url,
            headers={"Authorization": f"OAuth {token}", "offset": "0", "file_size": str(size)},
            data=f,
            timeout=600,
        )
    return _check(r)


# ---------- Facebook Page Reel ----------

def post_facebook_reel(video: Path, description: str) -> dict:
    page_id, token = env("FB_PAGE_ID"), env("FB_PAGE_ACCESS_TOKEN")
    if not page_id or not token:
        raise RuntimeError(".env-এ FB_PAGE_ID / FB_PAGE_ACCESS_TOKEN নেই। `python agent.py setup-meta` চালান।")
    url = f"{_graph()}/{page_id}/video_reels"

    start = _check(requests.post(url, data={"upload_phase": "start", "access_token": token}, timeout=60))
    video_id, upload_url = start["video_id"], start["upload_url"]
    _upload_binary(upload_url, token, video)
    _check(requests.post(url, data={
        "upload_phase": "finish",
        "video_id": video_id,
        "video_state": "PUBLISHED",
        "description": description,
        "access_token": token,
    }, timeout=60))
    return {"video_id": video_id, "url": f"https://www.facebook.com/reel/{video_id}"}


# ---------- Instagram Reel ----------

def post_instagram_reel(video: Path, caption: str) -> dict:
    ig_id, token = env("IG_USER_ID"), env("FB_PAGE_ACCESS_TOKEN")
    if not ig_id or not token:
        raise RuntimeError(".env-এ IG_USER_ID / FB_PAGE_ACCESS_TOKEN নেই। `python agent.py setup-meta` চালান।")

    container = _check(requests.post(f"{_graph()}/{ig_id}/media", data={
        "media_type": "REELS",
        "upload_type": "resumable",
        "caption": caption,
        "share_to_feed": "true",
        "access_token": token,
    }, timeout=60))
    container_id = container["id"]
    _upload_binary(container["uri"], token, video)

    # Instagram processes the video before it can be published.
    for _ in range(60):
        status = _check(requests.get(f"{_graph()}/{container_id}", params={
            "fields": "status_code,status", "access_token": token}, timeout=30))
        code = status.get("status_code")
        if code == "FINISHED":
            break
        if code in ("ERROR", "EXPIRED"):
            raise RuntimeError(f"Instagram ভিডিও প্রসেস করতে পারেনি: {status.get('status')}")
        time.sleep(10)
    else:
        raise RuntimeError("Instagram প্রসেসিং ১০ মিনিটেও শেষ হয়নি। পরে আবার `post` চালান।")

    published = _check(requests.post(f"{_graph()}/{ig_id}/media_publish", data={
        "creation_id": container_id, "access_token": token}, timeout=60))
    media_id = published["id"]
    link = _check(requests.get(f"{_graph()}/{media_id}", params={
        "fields": "permalink", "access_token": token}, timeout=30)).get("permalink", "")
    return {"media_id": media_id, "url": link}


# ---------- one-time setup ----------

def exchange_long_lived(user_token: str) -> str:
    data = _check(requests.get(f"{_graph()}/oauth/access_token", params={
        "grant_type": "fb_exchange_token",
        "client_id": env("META_APP_ID"),
        "client_secret": env("META_APP_SECRET"),
        "fb_exchange_token": user_token,
    }, timeout=30))
    return data["access_token"]


def list_pages(user_token: str) -> list[dict]:
    data = _check(requests.get(f"{_graph()}/me/accounts", params={
        "fields": "id,name,access_token,instagram_business_account{id,username}",
        "access_token": user_token,
    }, timeout=30))
    return data.get("data", [])


def whoami() -> dict:
    token = env("FB_PAGE_ACCESS_TOKEN")
    if not token or not env("FB_PAGE_ID"):
        raise RuntimeError("Page সেটআপ হয়নি। `python agent.py setup-meta` চালান।")
    page = _check(requests.get(f"{_graph()}/{env('FB_PAGE_ID')}", params={
        "fields": "name", "access_token": token}, timeout=30))
    result = {"page": page.get("name")}
    if env("IG_USER_ID"):
        ig = _check(requests.get(f"{_graph()}/{env('IG_USER_ID')}", params={
            "fields": "username", "access_token": token}, timeout=30))
        result["instagram"] = ig.get("username")
    return result
