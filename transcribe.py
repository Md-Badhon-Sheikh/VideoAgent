"""Bengali transcript with timings for an audio file, using Gemini (GEMINI_API_KEY in .env).

    python transcribe.py Audio/02.mp3 Audio/03.mp3      # writes Audio/transcripts/02.json, ...

Each JSON holds a short description of the audio, the speakers, and segments
[{start, end, speaker, text, sound}] in seconds. Segment edges are then nudged
onto the real pauses in the audio (FFmpeg silencedetect) so subtitles stay in sync.
"""
import json
import re
import subprocess
import sys
import time
from pathlib import Path

from config import BASE_DIR, env, ffmpeg

FALLBACK_MODELS = ["gemini-3.7-flash", "gemini-3.5-flash", "gemini-3.6-flash"]

PROMPT = """এই অডিওটা মনোযোগ দিয়ে শুনুন। এটা বাংলা, হয়তো আঞ্চলিক ভাষায়।
শুধু JSON দিন, এই আকারে:
{"description": "অডিওটা কী নিয়ে, কে বলছে, কী ধরনের (ওয়াজ/কৌতুক/গল্প/কথোপকথন), মেজাজ কেমন, পেছনে কোনো শব্দ বা মিউজিক আছে কিনা",
 "title_suggestion": "৩-৪ শব্দের মজার বাংলা টাইটেল",
 "speakers": [{"id": "S1", "who": "বক্তার বর্ণনা (পুরুষ/মহিলা, বয়স, ভূমিকা)"}],
 "segments": [{"start": 0.0, "end": 1.2, "speaker": "S1", "text": "হুবহু যা বলা হয়েছে, আঞ্চলিক উচ্চারণসহ বাংলা লিপিতে", "sound": "কান্না/হাসি/অন্য শব্দ থাকলে, না থাকলে খালি"}]}
নিয়ম:
- segments ছোট বাক্যাংশে ভাগ করুন (১.৫ থেকে ৪ সেকেন্ড), একটা সাবটাইটেল বক্সে যতটুকু ধরে।
- সময় সেকেন্ডে, দশমিকের পর ২ ঘর, যতটা সম্ভব নিখুঁত। কোনো অংশ বাদ দেবেন না।
- কথা না থাকলে শুধু শব্দের জন্য segment দেবেন না।"""


def _silences(path: Path) -> list[tuple[float, float]]:
    out = subprocess.run(
        [ffmpeg(), "-hide_banner", "-i", str(path), "-af", "silencedetect=noise=-32dB:d=0.15", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    ).stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", out)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", out)]
    return list(zip(starts, ends))


def _snap(segments: list[dict], silences: list[tuple[float, float]], reach: float = 0.35) -> None:
    """Moves a segment start to the end of a nearby pause, and an end to the start of one."""
    for seg in segments:
        for s, e in silences:
            if abs(seg["start"] - e) <= reach:
                seg["start"] = round(e, 2)
            if abs(seg["end"] - s) <= reach:
                seg["end"] = round(s, 2)
    for a, b in zip(segments, segments[1:]):  # no overlaps
        if a["end"] > b["start"]:
            a["end"] = b["start"]


def _ask(client, models: list[str], contents, config, genai_errors) -> dict:
    """Tries each model in turn; waits and retries while the server is busy (429/5xx)."""
    last_error = None
    for model in models:
        for attempt, wait in enumerate((0, 8, 20, 40)):
            if wait:
                print(f"  সার্ভার ব্যস্ত, {wait}s পর আবার চেষ্টা ({model}, {attempt + 1}/4)...")
                time.sleep(wait)
            try:
                resp = client.models.generate_content(model=model, contents=contents, config=config)
                return json.loads(resp.text)
            except (genai_errors.ServerError, genai_errors.ClientError) as e:
                last_error = e
                if getattr(e, "code", None) not in (429, 500, 503, 504):
                    break  # not a "busy" error: go to the next model
    raise RuntimeError(f"Gemini থেকে লেখা পাওয়া গেল না: {last_error}")


def transcribe(path: Path) -> dict:
    from google import genai
    from google.genai import errors as genai_errors
    from google.genai import types

    key = env("GEMINI_API_KEY")
    if not key:
        raise RuntimeError(".env-এ GEMINI_API_KEY নেই। aistudio.google.com/apikey থেকে ফ্রি key নিয়ে বসান।")
    client = genai.Client(api_key=key)
    mime = "audio/mpeg" if path.suffix.lower() == ".mp3" else f"audio/{path.suffix.lower().lstrip('.')}"
    models = [env("GEMINI_MODEL", "gemini-3.8-flash")] + [m for m in FALLBACK_MODELS if m != env("GEMINI_MODEL")]
    contents = [types.Part.from_bytes(data=path.read_bytes(), mime_type=mime), PROMPT]
    config = types.GenerateContentConfig(response_mime_type="application/json", temperature=0.1)
    data = _ask(client, models, contents, config, genai_errors)
    data["segments"] = sorted(data.get("segments", []), key=lambda s: s["start"])
    _snap(data["segments"], _silences(path))
    data["file"] = path.name
    return data


def main(paths: list[str]) -> None:
    out_dir = BASE_DIR / "Audio" / "transcripts"
    out_dir.mkdir(parents=True, exist_ok=True)
    for p in paths:
        path = Path(p)
        if not path.is_absolute():
            path = BASE_DIR / path
        print(f"লেখা বের করা হচ্ছে: {path.name}")
        data = transcribe(path)
        dest = out_dir / f"{path.stem}.json"
        dest.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"  ✓ {len(data['segments'])}টা অংশ -> {dest}")


if __name__ == "__main__":
    main(sys.argv[1:])
