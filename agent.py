"""Video agent: makes a short vertical video and posts it to Facebook, Instagram and YouTube.

Commands:
  python agent.py make "টপিক"            make a video (saved in Videos/, details in output/<time>/)
  python agent.py make --trending         pick today's trending topic and make a video
  python agent.py make "টপিক" --style stock  stock-footage video instead of cartoon
  python agent.py make --script file.json use your own script instead of AI
  python agent.py trends                  show today's trending topics and the AI's pick
  python agent.py post [latest|video.mp4|output-folder]  post a made video (skips platforms already done)
  python agent.py auto                    trending topic (or topics.txt), make, and post if AUTO_POST=true
  python agent.py setup-meta              one-time: get Page token + Instagram id into .env
  python agent.py youtube-login           one-time: log in to YouTube
  python agent.py check                   check settings and logins
"""
import argparse
import json
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path

from config import (ENV_FILE, OUTPUT_DIR, TOPICS_DONE_FILE, TOPICS_FILE, VIDEOS_DIR, YT_TOKEN,
                    env, env_bool, ffmpeg)


def _save_json(path: Path, data) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


# ---------------- make ----------------

def make_video(topic: str, script_file: str | None = None, background: str = "",
               style: str | None = None) -> Path:
    import random

    from cartoon import generate_image
    from footage import find_clip
    from render import (MOVES, SCENE_PAUSE, final_render, join_audio, make_image_segment,
                        make_segment, write_subtitles)
    from script_writer import load_script, write_script
    from voice import speak

    style = (style or env("VIDEO_STYLE", "cartoon")).lower()
    job = OUTPUT_DIR / datetime.now().strftime("%Y%m%d_%H%M%S")
    work = job / "work"
    work.mkdir(parents=True, exist_ok=True)

    print(f"[1/4] স্ক্রিপ্ট তৈরি হচ্ছে ({style}): {topic or script_file}")
    script = load_script(Path(script_file)) if script_file else write_script(topic, background, style)
    _save_json(job / "script.json", script.model_dump())

    label = "কার্টুন ছবি" if style == "cartoon" else "ফুটেজ"
    print(f"[2/4] ভয়েস আর {label} ({len(script.scenes)}টি দৃশ্য)")
    if style == "cartoon":
        (job / "images").mkdir(exist_ok=True)
        print("   (ফ্রি সার্ভিসে প্রতিটা ছবির মাঝে ~৪৫ সেকেন্ড লাগে, একটু সময় লাগবে)")
    seed = random.randint(1, 999_999)  # same seed in every scene keeps the look consistent
    audio_parts, segments, cues, used_clips = [], [], [], set()
    t = 0.0
    for i, scene in enumerate(script.scenes, start=1):
        mp3 = work / f"voice_{i:02d}.mp3"
        duration, scene_cues = speak(scene.narration, mp3)
        audio_parts.append(mp3)
        cues += [(t + s, t + e, text) for s, e, text in scene_cues]
        scene_len = duration + SCENE_PAUSE
        seg = work / f"seg_{i:02d}.mp4"

        image = None
        if style == "cartoon" and scene.image_prompt:
            image = generate_image(scene.image_prompt, script.character, seed,
                                   job / "images" / f"scene_{i:02d}.jpg")
        if image:
            make_image_segment(image, scene_len, seg, MOVES[(i - 1) % len(MOVES)])
            source = "কার্টুন"
        else:
            query = scene.footage_query or scene.image_prompt[:40]
            clip = find_clip(query, used_clips, work / f"clip_{i:02d}.mp4") if query else None
            make_segment(clip, scene_len, seg)
            source = f"ফুটেজ: {query}" if clip else "ব্যাকগ্রাউন্ড"
        segments.append(seg)
        print(f"   দৃশ্য {i}: {scene_len:.1f}s  {source}")
        t += scene_len

    print("[3/4] সাবটাইটেল আর অডিও")
    voice = job / "voice.wav"
    join_audio(audio_parts, voice)
    subs = job / "subs.ass"
    write_subtitles(subs, cues, script.title)
    for seg in segments:  # move segments next to the concat list
        seg.replace(job / seg.name)
    segments = [job / s.name for s in segments]

    print("[4/4] ফাইনাল ভিডিও রেন্ডার হচ্ছে...")
    final = job / "final.mp4"
    final_render(job, segments, voice, subs, final)
    for leftover in [*segments, job / "video_only.mp4", job / "segments.txt", voice]:
        leftover.unlink(missing_ok=True)
    shutil.rmtree(work, ignore_errors=True)

    VIDEOS_DIR.mkdir(parents=True, exist_ok=True)
    video_file = VIDEOS_DIR / f"{job.name}_{_safe_name(script.title)}.mp4"
    shutil.move(str(final), str(video_file))

    _save_json(job / "meta.json", {
        "topic": topic, "style": style, "background": background,
        "video_file": str(video_file),
        "created": datetime.now().isoformat(timespec="seconds"),
        "duration_sec": round(t, 1), "posted": {},
    })
    print(f"\nভিডিও তৈরি: {video_file}")
    return job


def _safe_name(title: str, limit: int = 50) -> str:
    """Video title as a Windows-safe file name (Bengali kept)."""
    name = re.sub(r'[\\/:*?"<>|।,!\'‘’“”]+', "", title).strip()
    name = re.sub(r"\s+", "-", name)
    return name[:limit].strip("-") or "video"


def _video_of(job: Path) -> Path:
    meta_file = job / "meta.json"
    if meta_file.exists():
        saved = _load_json(meta_file).get("video_file")
        if saved and Path(saved).exists():
            return Path(saved)
    return job / "final.mp4"


# ---------------- post ----------------

def _resolve_job(arg: str | None) -> Path:
    if arg and arg != "latest":
        path = Path(arg)
        path = path if path.is_absolute() else Path.cwd() / path
        if path.suffix.lower() == ".mp4":  # a video from the Videos folder
            for job in OUTPUT_DIR.glob("*"):
                if _video_of(job).resolve() == path.resolve():
                    return job
            raise RuntimeError(f"এই ভিডিওর তথ্য (script/meta) পাওয়া যায়নি: {path.name}")
        return path
    jobs = sorted(p for p in OUTPUT_DIR.glob("*") if _video_of(p).exists())
    if not jobs:
        raise RuntimeError("কোনো তৈরি ভিডিও পাওয়া যায়নি।")
    return jobs[-1]


def post_video(job_arg: str | None) -> bool:
    job = _resolve_job(job_arg)
    video, meta_file = _video_of(job), job / "meta.json"
    if not video.exists():
        raise RuntimeError(f"ভিডিও ফাইল পাওয়া যায়নি: {video}")
    meta, script = _load_json(meta_file), _load_json(job / "script.json")
    hashtags = " ".join("#" + h.lstrip("#").replace(" ", "") for h in script["hashtags"])
    caption = f"{script['caption']}\n\n{hashtags}".strip()
    platforms = [p.strip() for p in env("PLATFORMS", "facebook,instagram,youtube").split(",") if p.strip()]

    all_ok = True
    for platform in platforms:
        if platform in meta["posted"]:
            print(f"- {platform}: আগেই পোস্ট হয়েছে, বাদ দেওয়া হলো")
            continue
        print(f"- {platform}: আপলোড হচ্ছে...")
        try:
            if platform == "facebook":
                from publishers.meta import post_facebook_reel
                result = post_facebook_reel(video, caption)
            elif platform == "instagram":
                from publishers.meta import post_instagram_reel
                result = post_instagram_reel(video, caption)
            elif platform == "youtube":
                from publishers.youtube import upload_short
                description = f"{script['youtube_description']}\n\n{hashtags}"
                result = upload_short(video, script["youtube_title"], description, script["tags"])
            else:
                print(f"  অজানা প্ল্যাটফর্ম: {platform}")
                continue
        except Exception as e:
            all_ok = False
            print(f"  ব্যর্থ: {e}")
            continue
        result["at"] = datetime.now().isoformat(timespec="seconds")
        meta["posted"][platform] = result
        _save_json(meta_file, meta)
        print(f"  সফল: {result.get('url', result)}")
    return all_ok


# ---------------- auto ----------------

def next_topic() -> str | None:
    if not TOPICS_FILE.exists():
        return None
    lines = TOPICS_FILE.read_text(encoding="utf-8").splitlines()
    for i, line in enumerate(lines):
        topic = line.strip()
        if topic and not topic.startswith("#"):
            del lines[i]
            TOPICS_FILE.write_text("\n".join(lines) + "\n", encoding="utf-8")
            _mark_done(topic)
            return topic
    return None


def _mark_done(topic: str) -> None:
    with open(TOPICS_DONE_FILE, "a", encoding="utf-8") as f:
        f.write(f"{datetime.now():%Y-%m-%d %H:%M}  {topic}\n")


def trending_topic(show_all: bool = False):
    """Picks today's best trending topic. Returns TopicChoice or None."""
    from trends import collect, pick_topic

    print("আজকের ট্রেন্ডিং টপিক খোঁজা হচ্ছে...")
    candidates = collect()
    if not candidates:
        return None
    if show_all:
        for c in candidates:
            print(f"  - {c.title}   [{c.source}]")
    choice = pick_topic(candidates)
    print(f"\nবাছাই করা টপিক: {choice.topic}\nকারণ: {choice.reason}\n")
    return choice


def auto() -> bool:
    topic, background = None, ""
    if env("TOPIC_SOURCE", "trending").lower() == "trending":
        try:
            choice = trending_topic()
            if choice:
                topic, background = choice.topic, choice.background
                _mark_done(topic)
        except Exception as e:
            print(f"ট্রেন্ডিং টপিক পাওয়া যায়নি ({e}), topics.txt থেকে নেওয়া হচ্ছে।")
    if not topic:
        topic = next_topic()
    if not topic:
        print("কোনো টপিক পাওয়া যায়নি। topics.txt-এ টপিক যোগ করুন।")
        return False
    job = make_video(topic, background=background)
    if env_bool("AUTO_POST"):
        return post_video(str(job))
    print("\nAUTO_POST=false, তাই পোস্ট করা হয়নি। ভিডিও দেখে ঠিক থাকলে চালান:")
    print("  python agent.py post latest")
    return True


# ---------------- setup / check ----------------

def setup_meta() -> None:
    from dotenv import set_key

    from publishers.meta import exchange_long_lived, list_pages

    if not env("META_APP_ID") or not env("META_APP_SECRET"):
        raise RuntimeError("আগে .env-এ META_APP_ID আর META_APP_SECRET দিন।")
    print("Graph API Explorer থেকে পাওয়া User Access Token এখানে পেস্ট করুন")
    print("(এটা শুধু এই টার্মিনালে দেবেন, অন্য কোথাও শেয়ার করবেন না):")
    short_token = input("> ").strip()
    long_token = exchange_long_lived(short_token)
    pages = list_pages(long_token)
    if not pages:
        raise RuntimeError("কোনো Page পাওয়া যায়নি। টোকেনে pages_show_list পারমিশন আছে কিনা দেখুন।")
    for i, p in enumerate(pages, 1):
        ig = p.get("instagram_business_account") or {}
        print(f"  {i}. {p['name']}  (Instagram: {ig.get('username', 'লিংক নেই')})")
    choice = int(input("কোন Page? নম্বর দিন: ").strip() or "1")
    page = pages[choice - 1]
    set_key(str(ENV_FILE), "FB_PAGE_ID", page["id"])
    set_key(str(ENV_FILE), "FB_PAGE_ACCESS_TOKEN", page["access_token"])
    ig = page.get("instagram_business_account") or {}
    if ig.get("id"):
        set_key(str(ENV_FILE), "IG_USER_ID", ig["id"])
    print(f"সেভ হয়েছে: {page['name']}" + (f" + Instagram @{ig['username']}" if ig.get("id") else
          "  (Instagram লিংক নেই; Page-এর সাথে Instagram Professional অ্যাকাউন্ট লিংক করুন)"))


def check() -> None:
    def line(ok, label, note=""):
        print(f"  [{'OK' if ok else '--'}] {label} {note}")

    print("সেটিংস চেক:")
    try:
        line(True, "FFmpeg", ffmpeg())
    except RuntimeError as e:
        line(False, "FFmpeg", str(e))
    provider = env("AI_PROVIDER", "gemini").lower()
    key = env("ANTHROPIC_API_KEY") if provider == "claude" else env("GEMINI_API_KEY")
    line(bool(key), f"AI ({provider}) API key")
    line(bool(env("PEXELS_API_KEY")), "Pexels key", "(না থাকলে রঙিন ব্যাকগ্রাউন্ড হবে)")
    platforms = env("PLATFORMS", "facebook,instagram,youtube")
    if "facebook" in platforms or "instagram" in platforms:
        try:
            from publishers.meta import whoami
            line(True, "Meta", str(whoami()))
        except Exception as e:
            line(False, "Meta", str(e))
    if "youtube" in platforms:
        try:
            from publishers.youtube import get_credentials
            get_credentials()
            line(True, "YouTube লগইন")
        except Exception as e:
            line(False, "YouTube লগইন", str(e))
    line(env_bool("AUTO_POST"), "AUTO_POST", "(false = পোস্টের আগে আপনি দেখে নেবেন)")


def main() -> int:
    parser = argparse.ArgumentParser(description="FB / Instagram / YouTube video agent")
    sub = parser.add_subparsers(dest="cmd", required=True)
    p_make = sub.add_parser("make")
    p_make.add_argument("topic", nargs="?", default="")
    p_make.add_argument("--script")
    p_make.add_argument("--style", choices=["cartoon", "stock"])
    p_make.add_argument("--trending", action="store_true")
    p_post = sub.add_parser("post")
    p_post.add_argument("job", nargs="?", default="latest")
    sub.add_parser("auto")
    sub.add_parser("trends")
    sub.add_parser("setup-meta")
    sub.add_parser("youtube-login")
    sub.add_parser("check")
    args = parser.parse_args()

    try:
        if args.cmd == "make":
            if args.trending:
                choice = trending_topic()
                if not choice:
                    raise RuntimeError("ট্রেন্ডিং টপিক পাওয়া যায়নি।")
                _mark_done(choice.topic)
                make_video(choice.topic, background=choice.background, style=args.style)
            else:
                if not args.topic and not args.script:
                    parser.error('টপিক দিন, যেমন: python agent.py make "বর্ষাকালে সুস্থ থাকার ৫টি উপায়"')
                make_video(args.topic, args.script, style=args.style)
        elif args.cmd == "trends":
            trending_topic(show_all=True)
        elif args.cmd == "post":
            return 0 if post_video(args.job) else 1
        elif args.cmd == "auto":
            return 0 if auto() else 1
        elif args.cmd == "setup-meta":
            setup_meta()
        elif args.cmd == "youtube-login":
            from publishers.youtube import get_credentials
            get_credentials(interactive=True)
            print(f"YouTube লগইন সেভ হয়েছে: {YT_TOKEN.name}")
        elif args.cmd == "check":
            check()
    except Exception as e:
        print(f"\nসমস্যা: {e}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
