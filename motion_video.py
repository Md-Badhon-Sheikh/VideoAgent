"""2D cartoon motion-graphics video (Remotion) from a story JSON.

    python motion_video.py                      # renders examples/sample_motion.json
    python motion_video.py my_story.json        # renders your own story

Two modes:
- TTS mode (default): each line is spoken by edge-tts, one voice per character.
- Own-audio mode: set "audio" to an mp3/wav; scenes get "start" (and optional
  "end") and lines get "start"/"end" in seconds on that audio. No TTS is used.

Steps: each dialogue line -> edge-tts voice (one voice per character) ->
timings resolved to frames -> props JSON -> `npx remotion render` -> Videos/.
See examples/sample_motion.json for the story format.
"""
import asyncio
import json
import re
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

import edge_tts

from config import BASE_DIR, VIDEOS_DIR, ffmpeg
from sfx import ensure_kit
from voice import audio_duration

MOTION_DIR = BASE_DIR / "motion"
PUBLIC_DIR = MOTION_DIR / "public"
FPS = 30
LEAD_IN = 0.35  # seconds before the first line of each scene
LINE_GAP = 0.25  # seconds between lines
TAIL = 0.6  # seconds after the last line of a scene

DEFAULT_VOICES = {
    "narrator": {"voice": "bn-BD-PradeepNeural", "rate": "+5%", "pitch": "+0Hz"},
}


def _safe_name(title: str, limit: int = 50) -> str:
    name = re.sub(r'[\\/:*?"<>|।,!\'‘’“”]+', "", title).strip()
    name = re.sub(r"\s+", "-", name)
    return name[:limit] or "video"


async def _tts(text: str, voice: dict, out: Path) -> None:
    com = edge_tts.Communicate(text, voice["voice"], rate=voice.get("rate", "+0%"),
                               pitch=voice.get("pitch", "+0Hz"))
    await com.save(str(out))


_TIME = re.compile(r"^\s*(?:(start|end)|L(\d+)(\.end)?)?\s*([+-]\s*\d+(?:\.\d+)?)?\s*$")


def _resolve(spec, lines: list[dict], scene_len: float | None) -> float:
    """Time in seconds from the scene start. Accepts 1.2, "L1", "L1+0.4", "L0.end-0.2", "end-0.5"."""
    if isinstance(spec, (int, float)):
        return float(spec)
    m = _TIME.match(str(spec))
    if not m:
        raise ValueError(f"সময় বোঝা যায়নি: {spec!r}")
    anchor, idx, is_end, offset = m.groups()
    base = 0.0
    if anchor == "end":
        if scene_len is None:
            raise ValueError("'end' শুধু দৃশ্যের দৈর্ঘ্য জানার পর ব্যবহার করা যায়")
        base = scene_len
    elif idx is not None:
        line = lines[int(idx)]
        base = line["start_s"] + (line["dur_s"] if is_end else 0)
    return base + (float(offset.replace(" ", "")) if offset else 0.0)


def _f(seconds: float) -> int:
    return max(0, round(seconds * FPS))


def _audio_scene(scene: dict, nxt: dict | None, audio_len: float, start: float) -> tuple[list[dict], float]:
    """Own-audio mode: lines carry absolute times on the audio track; `start` is
    where this scene really begins (scenes run back to back from 0)."""
    end = float(scene.get("end", nxt["start"] if nxt else audio_len))
    lines = []
    for line in scene.get("lines", []):
        ls, le = float(line["start"]), float(line["end"])
        lines.append({**line, "speaker": line.get("speaker", "narrator"),
                      "start_s": ls - start, "dur_s": le - ls, "file": None})
    return lines, end


def build_props(story: dict, build_dir: Path) -> dict:
    voices = {**DEFAULT_VOICES, **story.get("voices", {})}
    rel = build_dir.relative_to(PUBLIC_DIR).as_posix()
    own_audio = None
    if story.get("audio"):
        src = Path(story["audio"])
        if not src.is_absolute():
            src = BASE_DIR / src
        own_audio = build_dir / f"voice{src.suffix.lower()}"
        shutil.copyfile(src, own_audio)
        audio_len = audio_duration(own_audio)
        print(f"  নিজের অডিও: {src.name} ({audio_len:.1f}s)")
    scenes_out = []
    frame_cursor = 0  # own-audio mode: keep scene cuts locked to the audio timeline
    for si, scene in enumerate(story["scenes"]):
        print(f"  দৃশ্য {si + 1}/{len(story['scenes'])}: {scene.get('tag', '')}")
        if own_audio:
            nxt = story["scenes"][si + 1] if si + 1 < len(story["scenes"]) else None
            lines, s_end = _audio_scene(scene, nxt, audio_len, frame_cursor / FPS)
            scene_frames = _f(s_end) - frame_cursor
            frame_cursor += scene_frames
            scene_len = scene_frames / FPS
        else:
            cursor = LEAD_IN
            lines = []
            for li, line in enumerate(scene.get("lines", [])):
                speaker = line.get("speaker", "narrator")
                voice = voices.get(speaker, voices["narrator"])
                mp3 = build_dir / f"s{si:02d}_l{li:02d}.mp3"
                asyncio.run(_tts(line["text"], voice, mp3))
                dur = audio_duration(mp3)
                lines.append({**line, "speaker": speaker, "start_s": cursor, "dur_s": dur, "file": f"{rel}/{mp3.name}"})
                cursor += dur + LINE_GAP
            scene_len = max(cursor - LINE_GAP + TAIL, float(scene.get("min_seconds", 0)))

        def t(spec):
            return _f(_resolve(spec, lines, scene_len))

        actors, sfx = [], []
        for a in scene.get("actors", []):
            out = {k: v for k, v in a.items() if k not in ("enterAt", "exitAt", "moves", "moods", "poses")}
            out["enterAt"] = t(a.get("enterAt", 0))
            if "exitAt" in a:
                out["exitAt"] = t(a["exitAt"])
            enter = a.get("enter", "pop")
            if enter in ("slide-left", "slide-right", "drop"):
                sfx.append({"name": "whoosh", "at": out["enterAt"] - 2, "volume": 0.35})
            elif enter == "pop" and a.get("kind") not in ("pad", "hujur", "audience", "bed"):
                sfx.append({"name": "pop", "at": out["enterAt"], "volume": 0.25})
            moves = []
            for mv in a.get("moves", []):
                at = t(mv["at"])
                dur = _f(mv.get("dur", 0.6))
                moves.append({**mv, "at": at, "dur": dur})
                if mv.get("arc"):
                    sfx.append({"name": "boing", "at": at - 1, "volume": 0.45})
                    sfx.append({"name": "thud", "at": at + dur - 1, "volume": 0.6})
            if moves:
                out["moves"] = moves
            if a.get("moods"):
                out["moods"] = [{"at": t(m["at"]), "mood": m["mood"]} for m in a["moods"]]
            if a.get("poses"):
                out["poses"] = [{"at": t(m["at"]), "pose": m["pose"]} for m in a["poses"]]
            for key in ("stampAt", "snapAt", "levelAt", "signAt", "signUntil", "wetAt"):
                if key in a:
                    out[key] = t(a[key])
            if "snapAt" in a:
                sfx.append({"name": "snap", "at": out["snapAt"] - 1, "volume": 0.5})
            if "stampAt" in a:
                sfx.append({"name": "thud", "at": out["stampAt"] + 2, "volume": 0.5})
            actors.append(out)

        bubbles = []
        for b in scene.get("bubbles", []):
            at = t(b["at"])
            bubbles.append({**b, "at": at, "dur": _f(b.get("dur", 1.5))})
            sfx.append({"name": "pop", "at": at - 1, "volume": 0.4})
        for s in scene.get("sfx", []):
            sfx.append({"name": s["name"], "at": t(s["at"]), "volume": s.get("volume", 0.5)})
        if own_audio:
            k = float(story.get("sfx_volume", 0.6))
            for s in sfx:
                s["volume"] = round(s["volume"] * k, 3)

        scenes_out.append({
            "tag": scene.get("tag", ""),
            "bg": scene.get("bg", "pond"),
            "bank": bool(scene.get("bank", False)),
            "scroll": bool(scene.get("scroll", False)),
            **({"tint": scene["tint"]} if "tint" in scene else {}),
            "durationInFrames": _f(scene_len),
            "lines": [{"speaker": l["speaker"], "text": l["text"], "highlight": l.get("highlight", []),
                       "start": _f(l["start_s"]), "dur": _f(l["dur_s"]), "audio": l["file"],
                       **({"quote": l["quote"]} if "quote" in l else {}),
                       **({"box": l["box"]} if "box" in l else {})} for l in lines],
            "actors": actors,
            "bubbles": bubbles,
            "sfx": sfx,
        })
    return {
        "title": story["title"],
        "look": story.get("look", "classic"),
        "music": "sfx/music.wav" if story.get("music", not own_audio) else None,
        "musicVolume": float(story.get("music_volume", 0.1)),
        "voiceover": f"{rel}/{own_audio.name}" if own_audio else None,
        "voiceVolume": float(story.get("audio_volume", 1.0)),
        "scenes": scenes_out,
    }


def render(story_path: Path) -> Path:
    story = json.loads(story_path.read_text(encoding="utf-8"))
    if not (MOTION_DIR / "node_modules").exists():
        raise RuntimeError("motion/node_modules নেই। motion ফোল্ডারে গিয়ে `npm install` চালান।")
    npx = shutil.which("npx") or shutil.which("npx.cmd")
    if not npx:
        raise RuntimeError("Node.js (npx) পাওয়া যায়নি। nodejs.org থেকে Node.js ইনস্টল করুন।")

    stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    build_dir = PUBLIC_DIR / "build" / stamp
    build_dir.mkdir(parents=True, exist_ok=True)
    print("১) সাউন্ড কিট তৈরি...")
    ensure_kit(PUBLIC_DIR / "sfx")
    print("২) ভয়েস আর টাইমিং...")
    props = build_props(story, build_dir)
    props_file = build_dir / "props.json"
    props_file.write_text(json.dumps(props, ensure_ascii=False, indent=1), encoding="utf-8")
    total = sum(s["durationInFrames"] for s in props["scenes"]) / FPS
    print(f"   মোট দৈর্ঘ্য: {total:.1f} সেকেন্ড")

    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    out = VIDEOS_DIR / f"{stamp}_{_safe_name(story['title'])}.mp4"
    tmp = build_dir / "render.mp4"  # ASCII path for the renderer, moved afterwards
    print("৩) Remotion দিয়ে রেন্ডার (কয়েক মিনিট লাগতে পারে)...")
    result = subprocess.run(
        [npx, "remotion", "render", "src/index.ts", "Story", str(tmp), f"--props={props_file}",
         "--codec=h264", "--crf=18", "--audio-codec=aac", "--overwrite", "--log=error"],
        cwd=MOTION_DIR,
    )
    if result.returncode != 0 or not tmp.exists():
        raise RuntimeError("Remotion রেন্ডার ব্যর্থ হয়েছে, উপরের error দেখুন।")
    print("৪) আওয়াজ ঠিক করা (social media loudness)...")
    norm = subprocess.run(
        [ffmpeg(), "-y", "-hide_banner", "-loglevel", "error", "-i", str(tmp), "-c:v", "copy",
         "-af", "loudnorm=I=-15:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "192k",
         "-movflags", "+faststart", str(out)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if norm.returncode != 0:
        print(f"   ! loudness ঠিক করা গেল না, আসল অডিও রাখা হলো: {norm.stderr[-300:]}")
        shutil.move(str(tmp), str(out))
    else:
        tmp.unlink(missing_ok=True)
    print(f"✅ ভিডিও তৈরি: {out}")
    return out


if __name__ == "__main__":
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else BASE_DIR / "examples" / "sample_motion.json"
    render(path)
