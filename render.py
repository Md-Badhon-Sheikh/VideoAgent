"""Builds the 1080x1920 video with FFmpeg: clips, voice, music, Bengali subtitles."""
import random
import subprocess
from pathlib import Path

from config import ASSETS_DIR, env, env_bool, ffmpeg

W, H, FPS = 1080, 1920, 30
SCENE_PAUSE = 0.25  # seconds of silence after each scene
FONT = "Nirmala UI"  # Windows font with Bengali support


def _run(args: list[str], cwd: Path | None = None) -> None:
    result = subprocess.run(
        [ffmpeg(), "-y", "-hide_banner", "-loglevel", "error", *args],
        cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace",
    )
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg error:\n{result.stderr[-2000:]}")


# ---------- subtitles ----------

def _ass_time(t: float) -> str:
    t = max(t, 0)
    h, rem = divmod(t, 3600)
    m, s = divmod(rem, 60)
    return f"{int(h)}:{int(m):02d}:{s:05.2f}"


def _ass_text(text: str) -> str:
    return text.replace("\\", "").replace("{", "(").replace("}", ")").replace("\n", " ")


def _split_words(text: str, max_words: int = 4, max_chars: int = 26) -> list[str]:
    """Splits a sentence into evenly sized subtitle lines (no lonely last word)."""
    words = text.split()
    if not words:
        return []
    n = max(-(-len(words) // max_words), -(-len(text) // max_chars))
    n = min(n, len(words))
    size = -(-len(words) // n)
    return [" ".join(words[i:i + size]) for i in range(0, len(words), size)]


def write_subtitles(path: Path, cues: list[tuple[float, float, str]], title: str) -> None:
    """cues: (start, end, sentence) on the full-video timeline."""
    lines = [
        "[Script Info]", "ScriptType: v4.00+", f"PlayResX: {W}", f"PlayResY: {H}",
        "WrapStyle: 0", "ScaledBorderAndShadow: yes", "",
        "[V4+ Styles]",
        "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, "
        "BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, "
        "BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
        f"Style: Sub,{FONT},82,&H00FFFFFF,&H000000FF,&H00000000,&H80000000,"
        "-1,0,0,0,100,100,0,0,1,7,2,2,90,90,560,1",
        f"Style: Title,{FONT},66,&H00FFFFFF,&H000000FF,&H30000000,&H00000000,"
        "-1,0,0,0,100,100,0,0,3,18,0,8,80,80,250,1",
        "", "[Events]",
        "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ]
    if title and env_bool("SHOW_TITLE", True) and cues:
        end = cues[-1][1] + SCENE_PAUSE
        lines.append(f"Dialogue: 1,{_ass_time(0)},{_ass_time(end)},Title,,0,0,0,,{_ass_text(title)}")
    for start, end, sentence in cues:
        chunks = _split_words(sentence)
        total_chars = sum(len(c) for c in chunks) or 1
        t = start
        for chunk in chunks:
            d = (end - start) * len(chunk) / total_chars
            lines.append(
                f"Dialogue: 0,{_ass_time(t)},{_ass_time(t + d)},Sub,,0,0,0,,{_ass_text(chunk)}"
            )
            t += d
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")


# ---------- video ----------

def make_segment(clip: Path | None, duration: float, out: Path) -> None:
    vf = (f"scale={W}:{H}:force_original_aspect_ratio=increase,crop={W}:{H},"
          f"fps={FPS},setsar=1,format=yuv420p")
    if clip:
        inputs = ["-stream_loop", "-1", "-i", str(clip)]
    else:  # no stock clip: slow moving gradient background
        colors = random.choice([("0x0f2027", "0x2c5364"), ("0x1a1a2e", "0x16213e"),
                                ("0x232526", "0x414345"), ("0x141e30", "0x243b55")])
        inputs = ["-f", "lavfi", "-i",
                  f"gradients=s={W}x{H}:r={FPS}:c0={colors[0]}:c1={colors[1]}:speed=0.008"]
    _run([*inputs, "-t", f"{duration:.3f}", "-vf", vf, "-an",
          "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", str(out)])


MOVES = ["zoom_in", "pan_right", "zoom_out", "pan_up", "pan_left"]


def make_image_segment(image: Path, duration: float, out: Path, move: str,
                       watermark_crop: float = 0.06) -> None:
    """Turns a still cartoon picture into a moving shot (slow zoom or pan)."""
    frames = max(int(round(duration * FPS)), 1)
    d = frames
    z_max = 1.18
    center_x, center_y = "iw/2-(iw/zoom/2)", "ih/2-(ih/zoom/2)"
    if move == "zoom_out":
        z, x, y = f"{z_max}-{z_max - 1}*on/{d}", center_x, center_y
    elif move == "pan_right":
        z, x, y = f"{z_max}", f"(iw-iw/zoom)*on/{d}", center_y
    elif move == "pan_left":
        z, x, y = f"{z_max}", f"(iw-iw/zoom)*(1-on/{d})", center_y
    elif move == "pan_up":
        z, x, y = f"{z_max}", center_x, f"(ih-ih/zoom)*(1-on/{d})"
    else:  # zoom_in
        z, x, y = f"1+{z_max - 1}*on/{d}", center_x, center_y
    vf = (
        f"crop=iw:ih*{1 - watermark_crop}:0:0,"  # cut the free-service watermark at the bottom
        f"scale={W * 2}:{H * 2}:force_original_aspect_ratio=increase,crop={W * 2}:{H * 2},"
        f"zoompan=z='{z}':x='{x}':y='{y}':d={d}:s={W}x{H}:fps={FPS},"
        "setsar=1,format=yuv420p"
    )
    _run(["-i", str(image), "-vf", vf, "-frames:v", str(frames), "-an",
          "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", str(out)])


def join_audio(parts: list[Path], out: Path) -> None:
    args, filters = [], []
    for i, p in enumerate(parts):
        args += ["-i", str(p)]
        filters.append(f"[{i}:a]aresample=48000,apad=pad_dur={SCENE_PAUSE}[a{i}]")
    concat = "".join(f"[a{i}]" for i in range(len(parts)))
    graph = ";".join(filters) + f";{concat}concat=n={len(parts)}:v=0:a=1[out]"
    _run([*args, "-filter_complex", graph, "-map", "[out]", str(out)])


def final_render(job: Path, segments: list[Path], voice: Path, subs: Path, out: Path) -> None:
    concat_list = job / "segments.txt"
    concat_list.write_text("".join(f"file '{s.name}'\n" for s in segments), encoding="utf-8")
    _run(["-f", "concat", "-safe", "0", "-i", concat_list.name, "-c", "copy", "video_only.mp4"],
         cwd=job)

    music_files = list((ASSETS_DIR / "music").glob("*.mp3")) if (ASSETS_DIR / "music").exists() else []
    args = ["-i", "video_only.mp4", "-i", voice.name]
    if music_files:
        args += ["-stream_loop", "-1", "-i", str(random.choice(music_files))]
        volume = env("MUSIC_VOLUME", "0.10")
        audio = (f"[2:a]volume={volume}[m];"
                 "[1:a][m]amix=inputs=2:duration=first:normalize=0[a]")
    else:
        audio = "[1:a]anull[a]"
    graph = f"[0:v]ass={subs.name}[v];{audio}"
    _run([*args, "-filter_complex", graph, "-map", "[v]", "-map", "[a]",
          "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
          "-r", str(FPS), "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
          "-shortest", "-movflags", "+faststart", out.name], cwd=job)
