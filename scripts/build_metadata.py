#!/usr/bin/env python3
"""Generate YouTube chapters, A/B title options, description, and Freesound CC credits."""
import json
import sys
from pathlib import Path

def fmt_ts(sec: float) -> str:
    s = int(round(max(0.0, sec)))
    m, s = divmod(s, 60)
    return f"{m}:{s:02d}"

def main():
    script_path = Path(sys.argv[1])
    ep_dir = script_path.parent
    out_dir = ep_dir / "output"
    out_dir.mkdir(parents=True, exist_ok=True)

    data = json.loads(script_path.read_text(encoding="utf-8"))
    manifest_path = ep_dir / "audio" / "sfx" / "freesound_manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8")) if manifest_path.exists() else {"bgm": [], "sfx": []}

    chapters = []
    for s in data["scenes"]:
        chapters.append({"time": fmt_ts(s["start_sec"]), "title": s["title"]})

    # Clean attribution lines (separate CC-BY required credits from CC0 acknowledgements)
    cc_by_lines = []
    cc0_lines = []
    for item in manifest.get("bgm", []) + manifest.get("sfx", []):
        lic = item.get("license", "")
        line = f"- \"{item['name']}\" by {item['username']} ({item['url']}) — {lic}"
        if "zero" in lic.lower():
            cc0_lines.append(line)
        else:
            cc_by_lines.append(line)

    credits_parts = [
        "=== AUDIO CREDITS & LICENSES ===",
        "Voiceover: Synthesized via Fish Audio (s3-pro-free, Deep Voice).",
        "Original Procedural Score: Evolving D-Minor Sub-Drone synthesized in-house.",
        "Visuals: 100% Procedural 2D SVG Vector Animation built in Remotion (zero stock media, zero AI image gen).",
        "",
    ]
    if cc_by_lines:
        credits_parts.append("Freesound CC-BY Attribution:")
        credits_parts.extend(cc_by_lines)
        credits_parts.append("")
    if cc0_lines:
        credits_parts.append("Freesound CC0 (Public Domain) House Foley & Ambience:")
        credits_parts.extend(cc0_lines)

    credits_txt = "\n".join(credits_parts) + "\n"
    (out_dir / "credits.txt").write_text(credits_txt, encoding="utf-8")

    chapter_block = "\n".join(f"{c['time']} {c['title']}" for c in chapters)
    description = (
        "It is 2:47 a.m., and your bedroom door is cracked two inches open.\n"
        "Do not step onto the dark oak floorboards to push it shut. Turn your bedside lamp on, open the curtains wide, and never look away from the two crossing beams.\n\n"
        "Chapters:\n"
        f"{chapter_block}\n\n"
        "Did you spot the hidden detail before the lamp clicked on in Rule Two?\n\n"
        + credits_txt
    )

    metadata = {
        "slug": data["slug"],
        "duration_sec": data["timeline"]["total_duration_sec"],
        "ending_type": data["ending_type"],
        "mid_turn": data["mid_turn"],
        "anchor": data["anchor"],
        "title_options": [
            "If Your Bedroom Door Is Cracked Open at 2:47 A.M., Leave Both Lights On",
            "Rules for Sleeping When Your Bedroom Door Opens at 2:47 A.M.",
            "If You Hear a Tiny Click Inside Your Bedside Lamp at 3 A.M., Don't Close Your Eyes",
        ],
        "chapters": chapters,
        "description": description,
        "tags": [
            "rules horror", "survival horror briefing", "nighttime horror", "limbo style animation",
            "minimalist horror", "2am horror", "scary stories", "animated horror",
        ],
        "freesound_attribution_count": len(cc_by_lines),
        "freesound_cc0_count": len(cc0_lines),
    }

    (out_dir / "metadata.json").write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_dir / 'metadata.json'} and {out_dir / 'credits.txt'}")

if __name__ == "__main__":
    main()
