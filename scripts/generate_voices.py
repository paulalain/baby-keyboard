"""Generate the spoken animal names (audio/*.mp3) with a natural neural voice.

Reads the ANIMALS list from app.js, so adding an animal there and re-running this
script is enough.

Usage:
    python3 -m venv .venv && .venv/bin/pip install edge-tts
    .venv/bin/python scripts/generate_voices.py [--voice fr-FR-VivienneMultilingualNeural] [--force]
"""
import argparse
import asyncio
import re
import unicodedata
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "audio"


def slug(name: str) -> str:
    """Must match voiceSlug() in app.js."""
    s = unicodedata.normalize("NFD", name.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z]+", "-", s).strip("-")


def animal_names() -> list:
    src = (ROOT / "app.js").read_text(encoding="utf-8")
    block = src.split("const ANIMALS = [", 1)[1].split("];", 1)[0]
    return re.findall(r"^\s*\['[^']+', '([^']+)', \[", block, re.M)


async def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--voice", default="fr-FR-VivienneMultilingualNeural")
    ap.add_argument("--rate", default="-8%")
    ap.add_argument("--pitch", default="+4Hz")
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()

    OUT.mkdir(exist_ok=True)
    for name in animal_names():
        path = OUT / f"{slug(name)}.mp3"
        if path.exists() and not args.force:
            continue
        # The exclamation mark gives a lively, child-friendly intonation
        text = name[0].upper() + name[1:] + " !"
        await edge_tts.Communicate(text, args.voice, rate=args.rate, pitch=args.pitch).save(str(path))
        print("✓", path.name)


asyncio.run(main())
