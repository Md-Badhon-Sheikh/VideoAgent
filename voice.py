"""Bengali voice-over with edge-tts (free, no key) and sentence timings for subtitles."""
import asyncio
import subprocess
from pathlib import Path

import edge_tts

from config import env, ffprobe


async def _speak(text: str, out_mp3: Path) -> list[tuple[float, float, str]]:
    communicate = edge_tts.Communicate(
        text,
        env("TTS_VOICE", "bn-BD-NabanitaNeural"),
        rate=env("TTS_RATE", "+5%"),
        boundary="SentenceBoundary",
    )
    cues = []
    with open(out_mp3, "wb") as f:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] in ("SentenceBoundary", "WordBoundary"):
                start = chunk["offset"] / 10_000_000
                end = (chunk["offset"] + chunk["duration"]) / 10_000_000
                cues.append((start, end, chunk["text"]))
    return cues


def audio_duration(path: Path) -> float:
    out = subprocess.run(
        [ffprobe(), "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(path)],
        capture_output=True, text=True, check=True,
    )
    return float(out.stdout.strip())


def speak(text: str, out_mp3: Path) -> tuple[float, list[tuple[float, float, str]]]:
    """Returns (duration in seconds, [(start, end, sentence), ...])."""
    cues = asyncio.run(_speak(text, out_mp3))
    duration = audio_duration(out_mp3)
    if not cues:
        cues = [(0.0, duration, text)]
    return duration, cues
