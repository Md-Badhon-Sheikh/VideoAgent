"""YouTube Shorts upload via YouTube Data API v3 (free quota: about 6 uploads a day).

Until your Google Cloud project passes YouTube's API audit, every video
uploaded through the API stays private. Apply for the audit to post publicly.
"""
from pathlib import Path

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload

from config import YT_CLIENT_SECRET, YT_TOKEN, env, env_bool

SCOPES = ["https://www.googleapis.com/auth/youtube.upload"]


def get_credentials(interactive: bool = False) -> Credentials:
    creds = None
    if YT_TOKEN.exists():
        creds = Credentials.from_authorized_user_file(str(YT_TOKEN), SCOPES)
    if creds and creds.valid:
        return creds
    if creds and creds.expired and creds.refresh_token:
        try:
            creds.refresh(Request())
            YT_TOKEN.write_text(creds.to_json(), encoding="utf-8")
            return creds
        except Exception:
            creds = None
    if not interactive:
        raise RuntimeError("YouTube লগইন নেই বা মেয়াদ শেষ। `python agent.py youtube-login` চালান।")
    if not YT_CLIENT_SECRET.exists():
        raise RuntimeError("client_secret.json পাওয়া যায়নি। README-র YouTube অংশ দেখুন।")
    flow = InstalledAppFlow.from_client_secrets_file(str(YT_CLIENT_SECRET), SCOPES)
    creds = flow.run_local_server(port=0)
    YT_TOKEN.write_text(creds.to_json(), encoding="utf-8")
    return creds


def upload_short(video: Path, title: str, description: str, tags: list[str]) -> dict:
    youtube = build("youtube", "v3", credentials=get_credentials())
    status = {
        "privacyStatus": env("YOUTUBE_PRIVACY", "public"),
        "selfDeclaredMadeForKids": False,
    }
    if env_bool("YOUTUBE_AI_DISCLOSURE"):
        status["containsSyntheticMedia"] = True
    body = {
        "snippet": {
            "title": title[:100],
            "description": description[:4900],
            "tags": tags[:15],
            "categoryId": env("YOUTUBE_CATEGORY_ID", "22"),
        },
        "status": status,
    }
    request = youtube.videos().insert(
        part="snippet,status",
        body=body,
        media_body=MediaFileUpload(str(video), mimetype="video/mp4", chunksize=-1, resumable=True),
    )
    response = None
    while response is None:
        _, response = request.next_chunk()
    video_id = response["id"]
    return {"video_id": video_id, "url": f"https://youtube.com/shorts/{video_id}",
            "privacy": response.get("status", {}).get("privacyStatus")}
