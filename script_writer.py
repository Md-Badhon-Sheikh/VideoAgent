"""Writes the video script (narration, captions, titles) with Gemini or Claude."""
import json
from pathlib import Path
from typing import TypeVar

from pydantic import BaseModel, Field

from config import env

T = TypeVar("T", bound=BaseModel)


class Scene(BaseModel):
    narration: str = Field(description="1-2 short spoken sentences for this scene")
    footage_query: str = Field(default="", description="2-4 English words for stock footage search")
    image_prompt: str = Field(default="", description="English description of the cartoon picture for this scene")


class VideoScript(BaseModel):
    title: str = Field(description="Short headline shown on screen, max 8 words")
    character: str = Field(default="", description="English look of the main cartoon character, same in every scene")
    scenes: list[Scene]
    caption: str = Field(description="Facebook/Instagram caption, no hashtags")
    hashtags: list[str] = Field(description="Hashtags without the # sign")
    youtube_title: str
    youtube_description: str
    tags: list[str]


PROMPT = """You write scripts for short vertical videos (Facebook Reels, Instagram Reels, YouTube Shorts).

Topic: {topic}
{background}Channel style: {style}
Write narration, title, caption and YouTube text in: {language}

Rules:
- 5 to 7 scenes. Total narration 70-110 words (about 30-45 seconds when spoken).
- Scene 1 is a strong one-sentence hook that makes people keep watching.
- The last scene is a short call to action (follow the page, comment an opinion).
- Each scene's narration is 1-2 short, natural spoken sentences. No emojis, hashtags or symbols in narration.
- Only state facts you are confident are true. Do not invent statistics, dates, quotes or news details.
- title: short on-screen headline, max 8 words.
- caption: 1-3 lines for Facebook/Instagram, emojis allowed, no hashtags.
- hashtags: 5-8 relevant hashtags without the # sign.
- youtube_title: max 90 characters, end with #Shorts.
- youtube_description: 2-4 lines.
- tags: 5-10 YouTube tags.
{visual_rules}"""

STOCK_RULES = """- footage_query: 2-4 simple English words describing generic stock footage that fits the scene
  (e.g. "city traffic night", "farmer rice field"). Never names of people, brands or logos.
- Leave character and image_prompt empty.
"""

CARTOON_RULES = """- This is a cartoon video. Invent one friendly main character (a Bangladeshi person, child or animal)
  and describe their fixed look in `character` in English: age, gender, hair, clothes and colours, 15-30 words.
- image_prompt (English, 20-40 words): what we see in that scene: the character's action and expression,
  the place (Bangladeshi setting when it fits), important objects, camera angle.
  Do not repeat the character description, do not mention the art style, and never put text, letters,
  numbers, logos or real famous people in the picture.
- Leave footage_query empty.
"""


def ask_structured(prompt: str, schema: type[T]) -> T:
    """Sends a prompt to the configured AI and returns a validated object."""
    provider = env("AI_PROVIDER", "gemini").lower()
    if provider == "claude":
        import anthropic

        if not env("ANTHROPIC_API_KEY"):
            raise RuntimeError(".env-এ ANTHROPIC_API_KEY দেওয়া নেই।")
        client = anthropic.Anthropic()  # reads ANTHROPIC_API_KEY
        response = client.messages.parse(
            model=env("CLAUDE_MODEL", "claude-opus-5-5"),
            max_tokens=16000,
            messages=[{"role": "user", "content": prompt}],
            output_format=schema,
        )
        if response.stop_reason == "refusal":
            raise RuntimeError("Claude এই অনুরোধে উত্তর দিতে রাজি হয়নি। অন্য টপিক দিন।")
        return response.parsed_output

    from google import genai
    from google.genai import types

    key = env("GEMINI_API_KEY")
    if not key:
        raise RuntimeError(".env-এ GEMINI_API_KEY দেওয়া নেই।")
    client = genai.Client(api_key=key)
    response = client.models.generate_content(
        model=env("GEMINI_MODEL", "gemini-flash-latest"),
        contents=prompt,
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            response_schema=schema,
            temperature=0.9,
        ),
    )
    if isinstance(response.parsed, schema):
        return response.parsed
    return schema.model_validate_json(response.text)


def write_script(topic: str, background: str = "", style: str = "stock") -> VideoScript:
    prompt = PROMPT.format(
        topic=topic,
        background=f"Background facts (use only these, add nothing else): {background}\n" if background else "",
        style=env("CHANNEL_STYLE", "informative and friendly"),
        language=env("LANGUAGE", "Bengali (Bangladesh)"),
        visual_rules=CARTOON_RULES if style == "cartoon" else STOCK_RULES,
    )
    return ask_structured(prompt, VideoScript)


def load_script(path: Path) -> VideoScript:
    return VideoScript.model_validate(json.loads(Path(path).read_text(encoding="utf-8")))
