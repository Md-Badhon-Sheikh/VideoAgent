"""Settings loaded from .env, plus helpers to find FFmpeg."""
import glob
import os
import shutil
import sys
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
ENV_FILE = BASE_DIR / ".env"
OUTPUT_DIR = BASE_DIR / "output"
ASSETS_DIR = BASE_DIR / "assets"
TOPICS_FILE = BASE_DIR / "topics.txt"
TOPICS_DONE_FILE = BASE_DIR / "topics_done.txt"
YT_CLIENT_SECRET = BASE_DIR / "client_secret.json"
YT_TOKEN = BASE_DIR / "youtube_token.json"

load_dotenv(ENV_FILE)

# All finished videos are saved here (change with VIDEOS_DIR in .env).
VIDEOS_DIR = Path(os.getenv("VIDEOS_DIR", "").strip() or BASE_DIR / "Videos")

# Bengali text in the Windows console
try:
    sys.stdout.reconfigure(encoding="utf-8")
    sys.stderr.reconfigure(encoding="utf-8")
except Exception:
    pass


def env(name: str, default: str = "") -> str:
    return (os.getenv(name) or default).strip()


def env_bool(name: str, default: bool = False) -> bool:
    value = env(name)
    if not value:
        return default
    return value.lower() in ("1", "true", "yes", "on")


def _find_tool(name: str) -> str:
    found = shutil.which(name)
    if found:
        return found
    custom = env("FFMPEG_DIR")
    if custom and (Path(custom) / f"{name}.exe").exists():
        return str(Path(custom) / f"{name}.exe")
    pattern = os.path.join(
        os.environ.get("LOCALAPPDATA", ""), "Microsoft", "WinGet", "Packages",
        "*FFmpeg*", "**", "bin", f"{name}.exe",
    )
    matches = glob.glob(pattern, recursive=True)
    if matches:
        return matches[0]
    raise RuntimeError(
        f"{name} পাওয়া যায়নি। FFmpeg ইনস্টল করুন, অথবা .env-এ FFMPEG_DIR দিন।"
    )


def ffmpeg() -> str:
    return _find_tool("ffmpeg")


def ffprobe() -> str:
    return _find_tool("ffprobe")
