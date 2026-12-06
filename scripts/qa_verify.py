#!/usr/bin/env python3
"""Gate C Mandatory Final QA + Muxing (Bradikinin Vector Studio v7).
Fails the build if ANY check below is false in qa/qa_report.json.
"""
import json
import re
import subprocess
import sys
from pathlib import Path
import numpy as np
from PIL import Image

SECRET_PATTERNS = [
    re.compile(r"sk-fish-[A-Za-z0-9_-]{12,}"),
    re.compile(r"ghp_[A-Za-z0-9]{20,}"),
    re.compile(r"token=[A-Za-z0-9_-]{24,}"),
    re.compile(r"(FISH_AUDIO_API_KEY|FREESOUND_API_KEY)\s*=\s*['\"][^'\"$]{12,}['\"]"),
]

def run_capture(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, check=True)

def main():
    if len(sys.argv) < 2:
        print("Usage: qa_verify.py <path/to/script.json> [--video-raw path] [--skip-mux]")
        sys.exit(2)

    script_path = Path(sys.argv[1])
    ep_dir = script_path.parent
    repo_root = ep_dir.parent.parent
    qa_dir = ep_dir / "qa"
    out_dir = ep_dir / "output"
    qa_dir.mkdir(parents=True, exist_ok=True)
    out_dir.mkdir(parents=True, exist_ok=True)

    video_raw = out_dir / "video_raw.mp4"
    if "--video-raw" in sys.argv:
        video_raw = Path(sys.argv[sys.argv.index("--video-raw") + 1])
    skip_mux = "--skip-mux" in sys.argv

    data = json.loads(script_path.read_text(encoding="utf-8"))
    master_wav = ep_dir / "audio" / "master_mix.wav"
    final_mp4 = out_dir / "final_video.mp4"

    errors = []
    checks = {}

    # 1. Run Gate 0, Gate A, Gate B audits and record results
    g0 = subprocess.run(["python3", str(repo_root / "scripts" / "lint_script.py"), str(script_path)], capture_output=True, text=True)
    checks["gate_0_lint_passed"] = (g0.returncode == 0)
    if g0.returncode != 0:
        errors.append(f"Gate 0 lint failed: {g0.stdout.strip()}")

    ga = subprocess.run(["npx", "tsx", str(ep_dir / "src" / "qa" / "geometryAudit.ts")], cwd=str(repo_root), capture_output=True, text=True)
    checks["gate_a_geometry_passed"] = (ga.returncode == 0)
    if ga.returncode != 0:
        errors.append(f"Gate A geometry failed: {ga.stdout.strip()}")

    gb = subprocess.run(["npx", "tsx", str(ep_dir / "src" / "qa" / "geometryAudit.ts"), "--post-anim"], cwd=str(repo_root), capture_output=True, text=True)
    checks["gate_b_spline_passed"] = (gb.returncode == 0)
    if gb.returncode != 0:
        errors.append(f"Gate B spline sweep failed: {gb.stdout.strip()}")

    # 2. Mux video_raw.mp4 + master_mix.wav -> output/final_video.mp4
    if not skip_mux:
        if not video_raw.exists():
            errors.append(f"Missing video_raw.mp4 at {video_raw}")
        if not master_wav.exists():
            errors.append(f"Missing master_mix.wav at {master_wav}")
        if video_raw.exists() and master_wav.exists():
            subprocess.run([
                "ffmpeg", "-y",
                "-i", str(video_raw),
                "-i", str(master_wav),
                "-map", "0:v:0", "-map", "1:a:0",
                "-c:v", "copy",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
                "-movflags", "+faststart",
                "-shortest",
                str(final_mp4),
            ], check=True)

    # 3. Inspect final_video.mp4 streams via ffprobe
    if not final_mp4.exists():
        errors.append(f"Missing final_video.mp4 at {final_mp4}")
    else:
        probe = json.loads(run_capture([
            "ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(final_mp4)
        ]).stdout)
        v_stream = next((s for s in probe["streams"] if s["codec_type"] == "video"), None)
        a_stream = next((s for s in probe["streams"] if s["codec_type"] == "audio"), None)

        if not v_stream or not a_stream:
            errors.append("final_video.mp4 missing video or audio stream")
        else:
            w, h = int(v_stream["width"]), int(v_stream["height"])
            v_codec = v_stream["codec_name"]
            pix_fmt = v_stream["pix_fmt"]
            num, den = map(int, v_stream["r_frame_rate"].split("/"))
            fps = num / den
            v_dur = float(v_stream.get("duration") or probe["format"]["duration"])
            a_dur = float(a_stream.get("duration") or probe["format"]["duration"])
            av_diff = abs(v_dur - a_dur)
            a_codec = a_stream["codec_name"]
            a_sr = int(a_stream["sample_rate"])
            a_ch = int(a_stream["channels"])
            nb_frames = int(v_stream.get("nb_frames") or round(v_dur * fps))
            expected_frames = int(data["timeline"]["total_frames"])

            checks["video"] = {
                "width": w, "height": h, "codec": v_codec, "pix_fmt": pix_fmt,
                "fps": round(fps, 3), "duration_sec": round(v_dur, 3),
                "nb_frames": nb_frames, "expected_frames": expected_frames,
            }
            checks["audio"] = {
                "codec": a_codec, "sample_rate": a_sr, "channels": a_ch,
                "duration_sec": round(a_dur, 3), "av_diff_sec": round(av_diff, 3),
            }

            if (w, h) != (1920, 1080):
                errors.append(f"Resolution {w}x{h} != 1920x1080")
            if v_codec != "h264" or pix_fmt != "yuv420p":
                errors.append(f"Video format {v_codec}/{pix_fmt} != h264/yuv420p")
            if abs(fps - 30.0) > 0.05:
                errors.append(f"FPS {fps:.3f} != 30.0")
            if not (270.0 <= v_dur <= 330.0):
                errors.append(f"Runtime {v_dur:.2f}s outside 270-330s")
            if abs(nb_frames - expected_frames) > 2:
                errors.append(f"Frame count mismatch: {nb_frames} vs expected {expected_frames}")
            if a_codec != "aac" or a_sr != 48000 or a_ch != 2:
                errors.append(f"Audio stream {a_codec}/{a_sr}Hz/{a_ch}ch != aac/48000/2")
            if av_diff > 0.20:
                errors.append(f"A/V duration diff {av_diff:.3f}s > 0.20s")

        # 4. Audio loudness (-14.0 ± 0.8 LUFS) & max_volume <= -1.0 dB
        ln_res = subprocess.run([
            "ffmpeg", "-i", str(final_mp4),
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json,volumedetect",
            "-f", "null", "-",
        ], capture_output=True, text=True)
        m_ln = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", ln_res.stderr, re.S)
        m_max = re.search(r"max_volume:\s*([-\d.]+)\s*dB", ln_res.stderr)
        int_lufs = float(json.loads(m_ln.group(0))["input_i"]) if m_ln else -99.0
        max_db = float(m_max.group(1)) if m_max else 0.0
        checks["loudness"] = {"integrated_lufs": round(int_lufs, 2), "max_volume_db": round(max_db, 2)}
        if not (-14.8 <= int_lufs <= -13.2):
            errors.append(f"Integrated loudness {int_lufs:.2f} LUFS outside -14.0 ± 0.8 LUFS")
        if max_db > -1.0:
            errors.append(f"Audio peak max_volume {max_db:.2f} dB > -1.0 dB")

        # 5. True Dead-Air Silence Check (mean_volume <= -60.0 dB in every dead_air_window)
        da_results = []
        for w in data["timeline"].get("dead_air_windows", []):
            st = float(w["global_start_sec"]) + 0.05
            en = float(w["global_end_sec"]) - 0.05
            da_run = subprocess.run([
                "ffmpeg", "-ss", f"{st:.3f}", "-to", f"{en:.3f}",
                "-i", str(final_mp4), "-af", "volumedetect", "-f", "null", "-",
            ], capture_output=True, text=True)
            mm = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", da_run.stderr)
            mean_db = float(mm.group(1)) if mm else -91.0
            da_results.append({"id": w["id"], "mean_volume_db": round(mean_db, 2)})
            if mean_db > -60.0:
                errors.append(f"Dead-air window '{w['id']}' mean_volume {mean_db:.2f} dB > -60.0 dB")
        checks["dead_air_silence"] = da_results

        # 6. Visual Sanity / Blank-Frame Guard: 1 mid-scene frame per scene, 0.015 <= mean_luma <= 0.45
        luma_samples = []
        tmp_frame = qa_dir / "_qa_mid_frame.png"
        for s in data["scenes"]:
            mid_sec = float(s["start_sec"]) + 0.5 * float(s["duration_sec"])
            subprocess.run([
                "ffmpeg", "-y", "-ss", f"{mid_sec:.3f}", "-i", str(final_mp4),
                "-frames:v", "1", "-q:v", "2", str(tmp_frame)
            ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            arr = np.asarray(Image.open(tmp_frame).convert("L"), dtype=np.float32) / 255.0
            mean_luma = float(np.mean(arr))
            luma_samples.append({"scene_id": s["id"], "t_sec": round(mid_sec, 2), "mean_luma": round(mean_luma, 4)})
            if not (0.015 <= mean_luma <= 0.45):
                errors.append(f"Visual sanity failure on {s['id']} (t={mid_sec:.1f}s): mean_luma={mean_luma:.4f} outside [0.015, 0.45]")
        if tmp_frame.exists():
            tmp_frame.unlink()
        checks["visual_luma_guard"] = luma_samples

    # 7. Zero Leaked Secrets Scan across repo text files
    leaked = []
    skip_dirs = {"node_modules", ".git", "__pycache__"}
    text_exts = {".py", ".ts", ".tsx", ".json", ".yml", ".yaml", ".md", ".txt", ".srt"}
    for p in repo_root.rglob("*"):
        if any(part in skip_dirs for part in p.parts) or not p.is_file() or p.suffix not in text_exts:
            continue
        if p.name == "qa_verify.py":
            continue
        txt = p.read_text(encoding="utf-8", errors="ignore")
        for pat in SECRET_PATTERNS:
            if pat.search(txt):
                leaked.append(str(p.relative_to(repo_root)))
                break
    checks["secret_leak_scan"] = {"leaked_files": leaked}
    if leaked:
        errors.append(f"Potential API secret leaked in tracked files: {leaked}")

    report = {
        "gate": "gate_c_final_qa",
        "passed": len(errors) == 0,
        "checks": checks,
        "errors": errors,
    }
    report_path = qa_dir / "qa_report.json"
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))
    sys.exit(0 if report["passed"] else 1)

if __name__ == "__main__":
    main()
