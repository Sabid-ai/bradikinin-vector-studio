#!/usr/bin/env python3
"""Automated Fish Audio TTS Sanity Guard: verifies 110-175 WPM, zero cutoffs, peak safety."""
import json
import re
import subprocess
import sys
from pathlib import Path

def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ], text=True).strip()
    return float(out)

def detect_volumes(path: Path):
    proc = subprocess.run([
        "ffmpeg", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"
    ], capture_output=True, text=True)
    m_max = re.search(r"max_volume:\s*([-\d.]+)\s*dB", proc.stderr)
    m_mean = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", proc.stderr)
    return (
        float(m_max.group(1)) if m_max else -99.0,
        float(m_mean.group(1)) if m_mean else -99.0,
    )

def count_words(text: str) -> int:
    return len(re.findall(r"[A-Za-z0-9']+", text))

def main():
    script_path = Path(sys.argv[1])
    voice_dir = script_path.parent / "audio" / "voice"
    data = json.loads(script_path.read_text(encoding="utf-8"))

    clips, errors = [], []
    total_speech_sec = 0.0
    for scene in data["scenes"]:
        items = scene.get("narration_segments") or [{"clip_id": scene["id"], "text": scene["narration"]}]
        for item in items:
            cid = item["clip_id"]
            mp3 = voice_dir / f"{cid}.mp3"
            if not mp3.exists():
                errors.append(f"Missing {mp3.name}")
                continue
            dur = ffprobe_duration(mp3)
            total_speech_sec += dur
            words = count_words(item["text"])
            wpm = (words / dur) * 60.0 if dur > 0 else 0.0
            max_db, mean_db = detect_volumes(mp3)
            ok = True
            if dur < 1.5:
                errors.append(f"{cid}: short ({dur:.2f}s)")
                ok = False
            if not (110.0 <= wpm <= 175.0):
                errors.append(f"{cid}: WPM {wpm:.1f} outside 110-175 (words={words}, dur={dur:.2f}s)")
                ok = False
            if max_db >= -0.05:
                errors.append(f"{cid}: peak clipping ({max_db:.2f} dB)")
                ok = False
            if mean_db < -42.0:
                errors.append(f"{cid}: abnormally quiet ({mean_db:.2f} dB)")
                ok = False
            clips.append({"clip_id": cid, "words": words, "duration_sec": round(dur, 3), "wpm": round(wpm, 1), "max_db": round(max_db, 2), "mean_db": round(mean_db, 2), "ok": ok})

    report = {"check": "tts_sanity_check", "passed": len(errors) == 0, "clip_count": len(clips), "total_speech_sec": round(total_speech_sec, 2), "clips": clips, "errors": errors}
    print(json.dumps(report, indent=2))
    sys.exit(0 if report["passed"] else 1)

if __name__ == "__main__":
    main()
