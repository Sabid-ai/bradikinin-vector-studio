#!/usr/bin/env python3
"""Gate 0: Pre-TTS Script Lint for Bradikinin Vector Studio (v7)."""
import json
import re
import sys
from pathlib import Path

BANNED_JARGON = [
    "hertz", "infrasound", "frequency", "frequencies", "waveform", "waveforms",
    "resonance", "acoustic", "optical", "containment", "protocol", "protocols",
    "deviation", "exhalations", "lockstep", "plumb", "municipal", "composure",
    "anomaly", "entity", "phenomenon", "perimeter", "vector", "calibration",
    "electromagnetic", "decibel", "decibels", "bioluminescent", "subsonic",
]

BANNED_CATCHPHRASES = [
    "thank you for your cooperation",
    "apologies. that phrasing was unapproved",
    "stay safe",
]

def split_sentences(text: str):
    return [s.strip() for s in re.split(r'[.!?]+', text) if s.strip()]

def count_words(text: str):
    return len(re.findall(r"[A-Za-z0-9']+", text))

def main():
    if len(sys.argv) < 2:
        print("Usage: lint_script.py <path/to/script.json> [series_log.json]")
        sys.exit(2)

    script_path = Path(sys.argv[1])
    series_log_path = Path(sys.argv[2]) if len(sys.argv) > 2 else script_path.parent.parent / "series_log.json"

    data = json.loads(script_path.read_text(encoding="utf-8"))
    errors, warnings = [], []
    scenes = data.get("scenes", [])
    if not (14 <= len(scenes) <= 16):
        errors.append(f"Expected 14-16 scenes, found {len(scenes)}")

    hidden_logic = (data.get("hidden_logic") or "").strip()
    if len(hidden_logic) < 20:
        errors.append("hidden_logic is missing or too short")

    easter_egg = data.get("easter_egg") or {}
    if not easter_egg.get("scene_id") or not easter_egg.get("description"):
        errors.append("easter_egg must specify scene_id and description")
    else:
        ee_idx = next((i + 1 for i, s in enumerate(scenes) if s["id"] == easter_egg["scene_id"]), None)
        if ee_idx not in (2, 3, 4):
            errors.append(f"easter_egg must be planted in Scenes 02-04, got {ee_idx}")

    clues = data.get("clues", [])
    if len(clues) < 2:
        errors.append(f"Expected >= 2 planted clues, found {len(clues)}")

    scene_index_map = {s["id"]: i + 1 for i, s in enumerate(scenes)}
    reveal_ids = {s["id"] for s in scenes[-3:]}
    for clue in clues:
        for field in ("id", "planted_in", "paid_off_in", "visual_prop"):
            if not clue.get(field):
                errors.append(f"Clue missing '{field}': {clue}")
        p_idx = scene_index_map.get(clue.get("planted_in"))
        if p_idx is None or not (2 <= p_idx <= 9):
            errors.append(f"Clue {clue.get('id')} planted_in '{clue.get('planted_in')}' invalid")
        if clue.get("paid_off_in") not in reveal_ids:
            errors.append(f"Clue {clue.get('id')} paid_off_in must be in {reveal_ids}")

    if series_log_path.exists():
        log = json.loads(series_log_path.read_text(encoding="utf-8"))
        prev_eps = [e for e in log.get("episodes", []) if e.get("slug") != data.get("slug")]
        if prev_eps:
            last = prev_eps[-1]
            for k in ("ending_type", "anchor", "mid_turn"):
                if last.get(k) and last.get(k) == data.get(k):
                    errors.append(f"{k} '{data.get(k)}' repeats previous episode '{last.get('slug')}'")

    all_text_parts, all_sentences = [], []
    long_sentences, reveal_words = 0, 0
    for idx, scene in enumerate(scenes):
        segments = scene.get("narration_segments")
        text = " ".join(seg["text"] for seg in segments) if segments else scene.get("narration", "")
        all_text_parts.append(text)
        if idx >= len(scenes) - 3:
            reveal_words += count_words(text)
        low = text.lower()
        for word in BANNED_JARGON:
            if re.search(rf"\b{re.escape(word)}\b", low):
                errors.append(f"Banned jargon '{word}' in {scene['id']}")
        for phrase in BANNED_CATCHPHRASES:
            if phrase in low:
                errors.append(f"Banned catchphrase '{phrase}' in {scene['id']}")
        for sent in split_sentences(text):
            wc = count_words(sent)
            all_sentences.append(wc)
            if wc > 24:
                long_sentences += 1
                warnings.append(f"Long sentence ({wc}w) in {scene['id']}")

    total_words = count_words(" ".join(all_text_parts))
    avg_sentence_len = sum(all_sentences) / max(1, len(all_sentences))
    if not (650 <= total_words <= 800):
        errors.append(f"Total word count {total_words} outside 650-800")
    if avg_sentence_len > 18.0:
        errors.append(f"Average sentence length {avg_sentence_len:.2f} > 18")
    if not (90 <= reveal_words <= 120):
        errors.append(f"Reveal word count {reveal_words} outside 90-120")

    split_scenes = [s for s in scenes if s.get("narration_segments") and len(s["narration_segments"]) >= 2]
    if not split_scenes:
        errors.append("Missing mid-point split clip scene (XXa + XXb)")
    else:
        for s in split_scenes:
            gap = s.get("dead_air_gap_sec", 0)
            if not (1.2 <= gap <= 2.4):
                errors.append(f"Split scene {s['id']} dead_air_gap_sec={gap} outside 1.2-2.4s")

    if not any(s.get("beat_type") == "false_relief" for s in scenes):
        errors.append("Missing mandatory false_relief scene")

    for s in scenes:
        spd = s.get("tts_speed", 0)
        if not (0.92 <= spd <= 0.95):
            errors.append(f"Scene {s['id']} tts_speed={spd} outside 0.92-0.95")

    report = {
        "gate": "gate_0_lint",
        "passed": len(errors) == 0,
        "total_scenes": len(scenes),
        "total_words": total_words,
        "reveal_words": reveal_words,
        "avg_sentence_words": round(avg_sentence_len, 2),
        "long_sentences_over_24w": long_sentences,
        "clues_count": len(clues),
        "warnings": warnings,
        "errors": errors,
    }
    print(json.dumps(report, indent=2))
    sys.exit(0 if report["passed"] else 1)

if __name__ == "__main__":
    main()
