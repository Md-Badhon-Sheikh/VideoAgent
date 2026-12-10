"""Synthesises the cartoon sound kit and a light background-music loop as WAV files.

Pure Python (no downloads, no numpy), deterministic, so every machine gets the
same sounds. Files go to motion/public/sfx/ and are only made once.
"""
import math
import random
import struct
import wave
from pathlib import Path

RATE = 44100


def _write(path: Path, samples: list[float], rate: int = RATE) -> None:
    peak = max(1e-9, max(abs(s) for s in samples))
    gain = 0.9 / peak
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(s * gain * 32767)) for s in samples))


def _env(i: int, n: int, attack: float = 0.01, power: float = 2.0) -> float:
    t = i / n
    a = min(1.0, t / attack) if attack > 0 else 1.0
    return a * (1 - t) ** power


def _pop() -> list[float]:
    n = int(RATE * 0.13)
    out, ph = [], 0.0
    for i in range(n):
        f = 950 - 650 * (i / n)
        ph += 2 * math.pi * f / RATE
        out.append(math.sin(ph) * _env(i, n, 0.02, 3))
    return out


def _whoosh() -> list[float]:
    rnd = random.Random(1)
    n = int(RATE * 0.38)
    out, lp = [], 0.0
    for i in range(n):
        t = i / n
        k = 0.04 + 0.22 * math.sin(math.pi * t)  # filter opens in the middle
        lp += k * (rnd.uniform(-1, 1) - lp)
        out.append(lp * math.sin(math.pi * t) ** 1.5)
    return out


def _boing() -> list[float]:
    n = int(RATE * 0.45)
    out, ph = [], 0.0
    for i in range(n):
        t = i / RATE
        f = 260 + 380 * (i / n) + 40 * math.sin(2 * math.pi * 18 * t)
        ph += 2 * math.pi * f / RATE
        out.append(math.sin(ph) * _env(i, n, 0.02, 1.6))
    return out


def _splash() -> list[float]:
    rnd = random.Random(7)
    n = int(RATE * 0.6)
    out, lp = [], 0.0
    for i in range(n):
        lp += 0.18 * (rnd.uniform(-1, 1) - lp)
        bubble = 0.3 * math.sin(2 * math.pi * (500 + 300 * math.sin(i / 900)) * i / RATE) if i < n * 0.4 else 0
        out.append((lp + bubble * 0.2) * _env(i, n, 0.005, 2.5))
    return out


def _thud() -> list[float]:
    n = int(RATE * 0.28)
    out, ph = [], 0.0
    for i in range(n):
        f = 120 - 60 * (i / n)
        ph += 2 * math.pi * f / RATE
        out.append(math.sin(ph) * _env(i, n, 0.003, 3))
    return out


def _music(bars: int = 16, bpm: int = 104) -> tuple[list[float], int]:
    """A light, bouncy plucked loop (C major pentatonic) with a soft bass."""
    rate = 22050
    beat = 60 / bpm
    total = int(rate * beat * 4 * bars)
    out = [0.0] * total
    rnd = random.Random(3)
    scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33]
    chords = [130.81, 174.61, 196.00, 130.81]  # C F G C (bass roots)

    def pluck(start: float, freq: float, length: float, vol: float) -> None:
        s = int(start * rate)
        n = int(length * rate)
        for i in range(n):
            if s + i >= total:
                break
            t = i / rate
            v = (math.sin(2 * math.pi * freq * t) + 0.35 * math.sin(4 * math.pi * freq * t)) * math.exp(-t * 7)
            out[s + i] += v * vol

    step = 0
    for bar in range(bars):
        root = chords[bar % 4]
        for b in range(4):
            t0 = (bar * 4 + b) * beat
            pluck(t0, root / 2 if b % 2 == 0 else root, beat * 0.9, 0.55)  # bass
            for half in range(2):  # melody on eighth notes, with rests
                if rnd.random() < 0.72:
                    step = max(0, min(len(scale) - 1, step + rnd.choice([-2, -1, 1, 1, 2])))
                    pluck(t0 + half * beat / 2, scale[step] * 2, beat * 0.6, 0.32)
            # soft shaker
            for k in range(2):
                s = int((t0 + k * beat / 2) * rate)
                for i in range(int(0.04 * rate)):
                    if s + i < total:
                        out[s + i] += rnd.uniform(-1, 1) * 0.06 * (1 - i / (0.04 * rate))
    return out, rate


def _snap() -> list[float]:
    """Rope snapping: a sharp crack with a short twang."""
    rnd = random.Random(11)
    n = int(RATE * 0.3)
    out, ph = [], 0.0
    for i in range(n):
        crack = rnd.uniform(-1, 1) * (1 - i / (RATE * 0.03)) if i < RATE * 0.03 else 0.0
        f = 180 + 60 * math.exp(-i / 2000)
        ph += 2 * math.pi * f / RATE
        out.append(crack + 0.5 * math.sin(ph) * _env(i, n, 0.0, 3))
    return out


def _engine() -> list[float]:
    """Small motorbike engine: a starter cough, then an idling putter that revs."""
    rnd = random.Random(5)
    n = int(RATE * 1.6)
    out, ph = [], 0.0
    for i in range(n):
        t = i / RATE
        rpm = 22 + 40 * min(1.0, max(0.0, (t - 0.35) / 0.6))  # firing pulses per second
        ph += 2 * math.pi * rpm / RATE
        pulse = max(0.0, math.sin(ph)) ** 6
        body = pulse * (math.sin(2 * math.pi * 90 * t) + 0.5 * rnd.uniform(-1, 1))
        fade = min(1.0, t / 0.05) * (1 - max(0.0, (t - 1.3) / 0.3))
        out.append(body * fade)
    return out


KIT = {"pop": _pop, "whoosh": _whoosh, "boing": _boing, "splash": _splash, "thud": _thud,
       "snap": _snap, "engine": _engine}


def ensure_kit(folder: Path) -> None:
    folder.mkdir(parents=True, exist_ok=True)
    for name, make in KIT.items():
        path = folder / f"{name}.wav"
        if not path.exists():
            _write(path, make())
    music = folder / "music.wav"
    if not music.exists():
        samples, rate = _music()
        _write(music, samples, rate)


if __name__ == "__main__":
    ensure_kit(Path(__file__).resolve().parent / "motion" / "public" / "sfx")
    print("sound kit ready")
