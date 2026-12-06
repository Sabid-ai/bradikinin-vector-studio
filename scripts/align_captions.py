#!/usr/bin/env python3
"""Word-level caption alignment via faster-whisper tiny.en + exact audio-first frame timing + SRT export."""
import json
import math
import re
import subprocess
import sys
from pathlib import Path
import numpy as np

def decode_pcm16k(path: Path) -> np.ndarray:
    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path),
        "-f", "f32le", "-ac", "1", "-ar", "16000", "pipe:1"
    ])
    return np.frombuffer(raw, dtype=np.float32)


FPS = 30
MAX_CHARS_LINE = 42
MAX_LINES = 2
MIN_DWELL_SEC = 1.10
GAP_FRAMES = 2
MAX_CPS = 21.0

def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output([
        "ffprobe", "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path)
    ], text=True).strip()
    return float(out)

def wrap_lines(text: str, max_chars: int = MAX_CHARS_LINE):
    words = text.split()
    lines = []
    cur = ""
    for w in words:
        cand = f"{cur} {w}".strip() if cur else w
        if len(cand) <= max_chars:
            cur = cand
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines

def chunk_script_words(script_words):
    """Group script words into balanced 1-2 line captions (<= 42 chars/line, <= 78 chars total)."""
    chunks = []
    cur = []
    for idx, w in enumerate(script_words):
        cand = cur + [(idx, w)]
        cand_text = " ".join(x[1] for x in cand)
        lines = wrap_lines(cand_text, MAX_CHARS_LINE)
        # Prefer natural punctuation breaks once chunk has decent length
        prev_ends_sent = bool(cur) and bool(re.search(r"[.!?—]$", cur[-1][1]))
        prev_ends_clause = bool(cur) and bool(re.search(r"[,;:]$", cur[-1][1])) and len(" ".join(x[1] for x in cur)) >= 28
        if len(lines) > MAX_LINES or len(cand_text) > 78 or (prev_ends_sent and len(cur) >= 3) or (prev_ends_clause and len(cand_text) > 54):
            if cur:
                chunks.append(cur)
                cur = [(idx, w)]
            else:
                chunks.append(cand)
                cur = []
        else:
            cur = cand
    if cur:
        chunks.append(cur)
    # Merge tiny orphan trailing chunk (< 2 words) if it fits
    if len(chunks) >= 2 and len(chunks[-1]) <= 2:
        merged = chunks[-2] + chunks[-1]
        if len(wrap_lines(" ".join(x[1] for x in merged), MAX_CHARS_LINE)) <= MAX_LINES:
            chunks[-2] = merged
            chunks.pop()
    return chunks

def align_words_to_whisper(script_words, whisper_words, clip_dur):
    """Map every script word index to (start, end) seconds using monotonic Whisper alignment + proportional fallback."""
    n = len(script_words)
    if n == 0:
        return []
    if not whisper_words:
        # Proportional character fallback
        weights = [max(2, len(w)) for w in script_words]
        tot = sum(weights)
        t = 0.0
        out = []
        for wt in weights:
            dt = clip_dur * (wt / tot)
            out.append((t, t + dt))
            t += dt
        return out

    # Normalize tokens for fuzzy alignment
    def norm(s):
        return re.sub(r"[^a-z0-9]", "", s.lower())

    w_norm = [norm(w["word"]) for w in whisper_words]
    m = len(whisper_words)

    # Simple monotonic greedy/lookahead alignment
    mapped = [None] * n
    wi = 0
    for si, sw in enumerate(script_words):
        sn = norm(sw)
        best = None
        for k in range(wi, min(m, wi + 6)):
            if w_norm[k] == sn or (len(sn) >= 3 and (sn in w_norm[k] or w_norm[k] in sn)):
                best = k
                break
        if best is not None:
            mapped[si] = (whisper_words[best]["start"], whisper_words[best]["end"])
            wi = best + 1

    # Interpolate any unmapped words cleanly
    for i in range(n):
        if mapped[i] is not None:
            continue
        # Find nearest previous and next mapped
        p = next((j for j in range(i - 1, -1, -1) if mapped[j] is not None), None)
        q = next((j for j in range(i + 1, n) if mapped[j] is not None), None)
        t0 = mapped[p][1] if p is not None else 0.0
        t1 = mapped[q][0] if q is not None else clip_dur
        if t1 <= t0:
            t1 = min(clip_dur, t0 + 0.15)
        span = (q if q is not None else n) - ((p + 1) if p is not None else 0)
        pos = i - ((p + 1) if p is not None else 0)
        step = (t1 - t0) / max(1, span)
        mapped[i] = (t0 + pos * step, t0 + (pos + 1) * step)

    return mapped

def fmt_srt_time(sec: float) -> str:
    ms = int(round(max(0.0, sec) * 1000))
    h, rem = divmod(ms, 3600000)
    m, rem = divmod(rem, 60000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

def main():
    script_path = Path(sys.argv[1])
    ep_dir = script_path.parent
    voice_dir = ep_dir / "audio" / "voice"
    out_dir = ep_dir / "output"
    out_dir.mkdir(parents=True, exist_ok=True)

    data = json.loads(script_path.read_text(encoding="utf-8"))

    # Load faster-whisper tiny.en on CPU
    print("Loading faster-whisper tiny.en...", flush=True)
    from faster_whisper import WhisperModel
    model = WhisperModel("tiny.en", device="cpu", compute_type="int8")

    # Tight calibrated padding so total duration lands ~312-318s (inside 270-330s)
    pad_overrides = {
        "S01": (0.25, 0.35),
        "S11": (0.20, 0.50),
        "S12": (0.35, 0.70),
        "S13": (0.35, 0.75),
        "S14": (0.35, 1.00),
        "S15": (0.35, 3.85),
    }

    cursor_frame = 0
    dead_air_windows = []
    all_captions = []
    all_sfx_events = []

    for scene in data["scenes"]:
        sid = scene["id"]
        pb, pa = pad_overrides.get(sid, (0.15, 0.35))
        scene["padding_before_sec"] = pb
        scene["padding_after_sec"] = pa

        scene_start_frame = cursor_frame
        scene_start_sec = scene_start_frame / FPS
        voice_placements = []
        scene_captions = []

        segments = scene.get("narration_segments")
        if segments:
            # Split clip around exact dead-air silence (S11a + dead_air + S11b)
            gap_sec = float(scene.get("dead_air_gap_sec", 1.8))
            t_local = pb
            dead_air_start_local = None
            dead_air_end_local = None

            for idx, seg in enumerate(segments):
                cid = seg["clip_id"]
                mp3 = voice_dir / f"{cid}.mp3"
                dur = ffprobe_duration(mp3)
                voice_placements.append({
                    "clip_id": cid,
                    "file": f"audio/voice/{cid}.mp3",
                    "local_start_sec": round(t_local, 3),
                    "global_start_sec": round(scene_start_sec + t_local, 3),
                    "duration_sec": round(dur, 3),
                    "speed": scene["tts_speed"],
                })

                # Transcribe word timestamps
                w_segs, _ = model.transcribe(decode_pcm16k(mp3), word_timestamps=True, beam_size=1)
                w_words = []
                for ws in w_segs:
                    for ww in (ws.words or []):
                        w_words.append({"word": ww.word.strip(), "start": float(ww.start), "end": float(ww.end)})

                s_words = seg["text"].split()
                word_spans = align_words_to_whisper(s_words, w_words, dur)
                chunks = chunk_script_words(s_words)
                seg_cues = []
                for ch in chunks:
                    w0, w1 = ch[0][0], ch[-1][0]
                    st = t_local + word_spans[w0][0]
                    en = t_local + word_spans[w1][1]
                    txt = " ".join(x[1] for x in ch)
                    lines = wrap_lines(txt, MAX_CHARS_LINE)
                    seg_cues.append({"start": st, "end": en, "text": txt, "lines": lines})

                # Enforce min dwell, gap, and clip upper bound
                clip_max_local = t_local + dur
                for ci, c in enumerate(seg_cues):
                    c["end"] = max(c["end"], c["start"] + max(MIN_DWELL_SEC, len(c["text"]) / MAX_CPS))
                    if ci + 1 < len(seg_cues):
                        max_end = seg_cues[ci + 1]["start"] - (GAP_FRAMES / FPS)
                        if max_end > c["start"] + 0.55:
                            c["end"] = min(c["end"], max_end)
                        else:
                            c["end"] = max(c["start"] + 0.55, seg_cues[ci + 1]["start"] - (GAP_FRAMES / FPS))
                            seg_cues[ci + 1]["start"] = c["end"] + (GAP_FRAMES / FPS)
                    else:
                        c["end"] = min(c["end"], clip_max_local)
                    scene_captions.append(c)

                t_local += dur
                if idx == 0:
                    dead_air_start_local = t_local + 0.05
                    dead_air_end_local = dead_air_start_local + gap_sec
                    dead_air_windows.append({
                        "id": f"{sid}_mid_turn_dead_air",
                        "scene_id": sid,
                        "local_start_sec": round(dead_air_start_local, 3),
                        "local_end_sec": round(dead_air_end_local, 3),
                        "global_start_sec": round(scene_start_sec + dead_air_start_local, 3),
                        "global_end_sec": round(scene_start_sec + dead_air_end_local, 3),
                        "duration_sec": round(gap_sec, 3),
                    })
                    t_local = dead_air_end_local + 0.05

            scene_dur_sec = t_local + pa
            scene["dead_air_local_start_sec"] = round(dead_air_start_local, 3)
            scene["dead_air_local_end_sec"] = round(dead_air_end_local, 3)
        else:
            cid = sid
            mp3 = voice_dir / f"{cid}.mp3"
            dur = ffprobe_duration(mp3)
            t_local = pb
            voice_placements.append({
                "clip_id": cid,
                "file": f"audio/voice/{cid}.mp3",
                "local_start_sec": round(t_local, 3),
                "global_start_sec": round(scene_start_sec + t_local, 3),
                "duration_sec": round(dur, 3),
                "speed": scene["tts_speed"],
            })

            w_segs, _ = model.transcribe(decode_pcm16k(mp3), word_timestamps=True, beam_size=1)
            w_words = []
            for ws in w_segs:
                for ww in (ws.words or []):
                    w_words.append({"word": ww.word.strip(), "start": float(ww.start), "end": float(ww.end)})

            s_words = scene["narration"].split()
            word_spans = align_words_to_whisper(s_words, w_words, dur)
            chunks = chunk_script_words(s_words)
            seg_cues = []
            for ch in chunks:
                w0, w1 = ch[0][0], ch[-1][0]
                st = t_local + word_spans[w0][0]
                en = t_local + word_spans[w1][1]
                txt = " ".join(x[1] for x in ch)
                lines = wrap_lines(txt, MAX_CHARS_LINE)
                seg_cues.append({"start": st, "end": en, "text": txt, "lines": lines})

            clip_max_local = t_local + dur + 0.15
            for ci, c in enumerate(seg_cues):
                c["end"] = max(c["end"], c["start"] + max(MIN_DWELL_SEC, len(c["text"]) / MAX_CPS))
                if ci + 1 < len(seg_cues):
                    max_end = seg_cues[ci + 1]["start"] - (GAP_FRAMES / FPS)
                    if max_end > c["start"] + 0.55:
                        c["end"] = min(c["end"], max_end)
                    else:
                        c["end"] = max(c["start"] + 0.55, seg_cues[ci + 1]["start"] - (GAP_FRAMES / FPS))
                        seg_cues[ci + 1]["start"] = c["end"] + (GAP_FRAMES / FPS)
                else:
                    c["end"] = min(c["end"], clip_max_local)
                scene_captions.append(c)

            scene_dur_sec = pb + dur + pa

            if scene.get("end_dead_air_sec"):
                ed = float(scene["end_dead_air_sec"])
                da_start = scene_dur_sec - ed
                da_end = scene_dur_sec
                dead_air_windows.append({
                    "id": f"{sid}_ending_dead_air",
                    "scene_id": sid,
                    "local_start_sec": round(da_start, 3),
                    "local_end_sec": round(da_end, 3),
                    "global_start_sec": round(scene_start_sec + da_start, 3),
                    "global_end_sec": round(scene_start_sec + da_end, 3),
                    "duration_sec": round(ed, 3),
                })
                scene["dead_air_local_start_sec"] = round(da_start, 3)
                scene["dead_air_local_end_sec"] = round(da_end, 3)

        dur_frames = int(math.ceil(scene_dur_sec * FPS))
        scene_dur_sec = dur_frames / FPS

        scene["start_frame"] = scene_start_frame
        scene["duration_frames"] = dur_frames
        scene["start_sec"] = round(scene_start_sec, 3)
        scene["duration_sec"] = round(scene_dur_sec, 3)
        scene["voice_clips"] = voice_placements

        # Finalize captions with frames + global timestamps
        finalized_caps = []
        for c in scene_captions:
            ls = max(0.0, min(c["start"], scene_dur_sec - 0.2))
            le = max(ls + 0.3, min(c["end"], scene_dur_sec - 0.05))
            # Never overlap dead air in S15
            if scene.get("end_dead_air_sec") and le > scene["dead_air_local_start_sec"] - 0.15:
                le = max(ls + 0.3, scene["dead_air_local_start_sec"] - 0.15)
            cap_obj = {
                "local_start_sec": round(ls, 3),
                "local_end_sec": round(le, 3),
                "start_frame": scene_start_frame + int(round(ls * FPS)),
                "end_frame": scene_start_frame + int(round(le * FPS)),
                "global_start_sec": round(scene_start_sec + ls, 3),
                "global_end_sec": round(scene_start_sec + le, 3),
                "text": c["text"],
                "lines": c["lines"],
                "is_peak": bool(scene["tension"] >= 0.90),
            }
            finalized_caps.append(cap_obj)
            all_captions.append(cap_obj)
        scene["captions"] = finalized_caps

        # Finalize SFX timestamps (clamp cleanly inside scene & outside dead-air)
        resolved_sfx = []
        for cue in scene.get("sfx_plan", []):
            off = float(cue.get("offset_sec", 2.0))
            if cue.get("anchor_before_dead_air_sec") and scene.get("dead_air_local_start_sec"):
                off = max(0.5, scene["dead_air_local_start_sec"] - float(cue["anchor_before_dead_air_sec"]))
            elif cue.get("anchor_before_end_dead_air_sec") and scene.get("dead_air_local_start_sec"):
                off = max(0.5, scene["dead_air_local_start_sec"] - float(cue["anchor_before_end_dead_air_sec"]))
            else:
                off = min(off, max(0.2, scene_dur_sec - 1.2))
            sfx_ev = {
                "id": cue["id"],
                "scene_id": sid,
                "file": f"audio/sfx/{cue['id']}.mp3",
                "local_sec": round(off, 3),
                "global_sec": round(scene_start_sec + off, 3),
                "pan": float(cue.get("pan", 0.0)),
                "gain_db": float(cue.get("gain_db", -15.0)),
                "impact_physics": bool(cue.get("impact_physics", False)),
            }
            resolved_sfx.append(sfx_ev)
            all_sfx_events.append(sfx_ev)
        scene["sfx"] = resolved_sfx

        cursor_frame += dur_frames
        print(f"  [{sid}] frames {scene_start_frame}..{cursor_frame-1} ({scene_dur_sec:.2f}s), {len(finalized_caps)} captions, {len(resolved_sfx)} SFX", flush=True)

    total_frames = cursor_frame
    total_sec = total_frames / FPS
    data["timeline"] = {
        "fps": FPS,
        "total_frames": total_frames,
        "total_duration_sec": round(total_sec, 3),
        "dead_air_windows": dead_air_windows,
        "sfx_events": all_sfx_events,
    }
    script_path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")

    # Export output/subtitles.srt
    srt_lines = []
    for i, c in enumerate(all_captions, 1):
        srt_lines.append(str(i))
        srt_lines.append(f"{fmt_srt_time(c['global_start_sec'])} --> {fmt_srt_time(c['global_end_sec'])}")
        srt_lines.append("\n".join(c["lines"]))
        srt_lines.append("")
    (out_dir / "subtitles.srt").write_text("\n".join(srt_lines), encoding="utf-8")

    print(f"\nDONE: total_frames={total_frames} ({total_sec:.2f}s = {int(total_sec//60)}:{total_sec%60:05.2f}), captions={len(all_captions)}, dead_air_windows={len(dead_air_windows)}")
    if not (270.0 <= total_sec <= 330.0):
        print(f"WARNING: total_sec {total_sec:.2f} outside 270-330s!", file=sys.stderr)
        sys.exit(1)

if __name__ == "__main__":
    main()
