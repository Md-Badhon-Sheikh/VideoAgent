"""Finds what Bangladesh is talking about today (free sources, no key needed).

Facebook has no API for trending topics, so we use sources that track the same
conversations: Google Trends (Bangladesh) and Bangla news RSS feeds.
"""
import xml.etree.ElementTree as ET
from dataclasses import dataclass

import requests
from pydantic import BaseModel, Field

from config import TOPICS_DONE_FILE, env

HEADERS = {"User-Agent": "Mozilla/5.0 (VideoAgent)"}
GOOGLE_TRENDS = "https://trends.google.com/trending/rss?geo={geo}"
HT = "{https://trends.google.com/trending/rss}"


@dataclass
class Trend:
    title: str
    context: str  # related headlines, used as background facts
    source: str


def google_trends(geo: str = "BD", limit: int = 20) -> list[Trend]:
    r = requests.get(GOOGLE_TRENDS.format(geo=geo), headers=HEADERS, timeout=30)
    r.raise_for_status()
    trends = []
    for item in ET.fromstring(r.content).iter("item"):
        title = (item.findtext("title") or "").strip()
        news = [
            (n.findtext(f"{HT}news_item_title") or "").strip()
            for n in item.findall(f"{HT}news_item")
        ]
        traffic = item.findtext(f"{HT}approx_traffic") or ""
        if title:
            trends.append(Trend(title, " | ".join(x for x in news if x), f"Google Trends {traffic}"))
    return trends[:limit]


def news_feed(url: str, limit: int = 20) -> list[Trend]:
    r = requests.get(url, headers=HEADERS, timeout=30)
    r.raise_for_status()
    items = []
    for item in ET.fromstring(r.content).iter("item"):
        title = (item.findtext("title") or "").strip()
        if title:
            items.append(Trend(title, "", url.split("/")[2]))
    return items[:limit]


def collect() -> list[Trend]:
    """All candidate topics from every source that responds."""
    found: list[Trend] = []
    try:
        found += google_trends(env("TRENDS_GEO", "BD"))
    except Exception as e:
        print(f"   ! Google Trends পাওয়া যায়নি: {e}")
    feeds = env("NEWS_FEEDS", "https://www.prothomalo.com/feed/")
    for url in [u.strip() for u in feeds.split(",") if u.strip()]:
        try:
            found += news_feed(url)
        except Exception as e:
            print(f"   ! নিউজ ফিড পাওয়া যায়নি ({url}): {e}")
    return found


# ---------- AI picks the best topic ----------

class TopicChoice(BaseModel):
    topic: str = Field(description="Video topic in the content language, one line")
    background: str = Field(description="Only facts stated in the given headlines, 1-3 lines")
    reason: str = Field(description="Why this works as a cartoon reel, one line")


PICK_PROMPT = """You choose today's topic for a short cartoon-style Facebook Reel.
Channel style: {style}
Write the topic and background in: {language}

Trending right now in Bangladesh (title :: related headlines):
{items}

Already used topics (do not repeat):
{done}

Choose ONE topic that:
- many people are curious about today, and
- works well as a friendly cartoon explainer (tips, how-to, explainer, interesting facts, sports, festival, weather, technology, lifestyle).
Never choose: deaths, accidents, disasters with victims, crimes, violence, politics, elections, religion,
or any story about a specific private person. Cartoons would be disrespectful or misleading there.
In background, only use facts written in the headlines above. Do not add anything else.
"""


def pick_topic(trends: list[Trend]) -> TopicChoice:
    done = TOPICS_DONE_FILE.read_text(encoding="utf-8")[-3000:] if TOPICS_DONE_FILE.exists() else "(none)"
    items = "\n".join(f"- {t.title} :: {t.context[:300]}" for t in trends)
    prompt = PICK_PROMPT.format(
        style=env("CHANNEL_STYLE", "informative and friendly"),
        language=env("LANGUAGE", "Bengali (Bangladesh)"),
        items=items, done=done,
    )
    from script_writer import ask_structured
    return ask_structured(prompt, TopicChoice)
