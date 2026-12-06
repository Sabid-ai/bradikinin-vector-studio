#!/usr/bin/env python3
"""Spatial 2-Pass Linear -14 LUFS Audio Mastering for Bradikinin Vector Studio (v7)."""
import json
import math
import re
import subprocess
import sys
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt, sosfilt_zi

SR = 48000

def run_cmd(cmd, capture=False):
    if capture:
        return subprocess.run(cmd, capture_output=True, text=True, check=True)
    res = subprocess.run(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"FFmpeg failed ({res.returncode}): {res.stderr[-800:]}")
    return None

def build_evolving_dminor_drone(script_data: dict, out_wav: Path):
    """Stream-synthesize deterministic 48kHz stereo evolving D-minor drone + low-passed pink room air (<30MB RAM)."""
    dur = float(script_data["timeline"]["total_duration_sec"])
    total_samples = int(round(dur * SR))
    chunk = SR * 8  # 8-second chunks

    scenes = script_data["scenes"]
    t_knots = [0.0] + [s["start_sec"] + 0.5 * s["duration_sec"] for s in scenes] + [dur]
    v_knots = [float(scenes[0]["tension"])] + [float(s["tension"]) for s in scenes] + [float(scenes[-1]["tension"])]
    dead_air = script_data["timeline"].get("dead_air_windows", [])

    rng = np.random.default_rng(20260707)
    sos_pink = butter(2, 240.0 / (SR * 0.5), btype="low", output="sos")
    sos_hp = butter(2, 32.0 / (SR * 0.5), btype="high", output="sos")
    zi_pl = sosfilt_zi(sos_pink) * 0.0
    zi_pr = sosfilt_zi(sos_pink) * 0.0
    zi_hl = sosfilt_zi(sos_hp) * 0.0
    zi_hr = sosfilt_zi(sos_hp) * 0.0

    # Target -16 dBFS peak amplitude (~0.158)
    master_gain = 0.20

    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)

        pos = 0
        while pos < total_samples:
            m = min(chunk, total_samples - pos)
            t = (np.arange(pos, pos + m, dtype=np.float64)) / SR
            tension = np.interp(t, t_knots, v_knots)

            breath_l = 0.86 + 0.14 * np.sin(2 * np.pi * 0.075 * t)
            breath_r = 0.86 + 0.14 * np.sin(2 * np.pi * 0.071 * t + 0.9)

            d2_l = np.sin(2 * np.pi * 73.42 * t) + 0.30 * np.sin(2 * np.pi * 73.55 * t + 0.4)
            d2_r = np.sin(2 * np.pi * 73.42 * t + 0.25) + 0.30 * np.sin(2 * np.pi * 73.29 * t + 1.1)

            mid_swell = np.clip((tension - 0.35) / 0.55, 0.0, 1.0)
            a2 = 0.36 * mid_swell * np.sin(2 * np.pi * 110.0 * t + 0.3 * np.sin(2 * np.pi * 0.05 * t))
            f3 = 0.22 * (mid_swell ** 1.2) * np.sin(2 * np.pi * 174.61 * t + 0.2)

            eb_env = np.zeros(m, dtype=np.float64)
            for w in dead_air:
                st = max(0.0, float(w["global_start_sec"]) - 8.5)
                en = float(w["global_start_sec"])
                mask = (t >= st) & (t < en)
                if np.any(mask):
                    ramp = np.clip((t[mask] - st) / max(0.5, en - st), 0.0, 1.0)
                    eb_env[mask] = np.maximum(eb_env[mask], ramp)
            eb3 = 0.025 * eb_env * np.sin(2 * np.pi * 155.56 * t)

            air_l, zi_pl = sosfilt(sos_pink, rng.standard_normal(m), zi=zi_pl)
            air_r, zi_pr = sosfilt(sos_pink, rng.standard_normal(m), zi=zi_pr)

            sig_l = 0.34 * d2_l * breath_l + 0.22 * a2 + 0.16 * f3 + eb3 + 0.45 * air_l
            sig_r = 0.34 * d2_r * breath_r + 0.22 * a2 + 0.16 * f3 - 0.85 * eb3 + 0.45 * air_r

            sig_l, zi_hl = sosfilt(sos_hp, sig_l, zi=zi_hl)
            sig_r, zi_hr = sosfilt(sos_hp, sig_r, zi=zi_hr)

            inter = np.empty(m * 2, dtype=np.int16)
            inter[0::2] = np.clip(sig_l * master_gain * 32767.0, -32768, 32767).astype(np.int16)
            inter[1::2] = np.clip(sig_r * master_gain * 32767.0, -32768, 32767).astype(np.int16)
            wf.writeframes(inter.tobytes())
            pos += m

def main():
    script_path = Path(sys.argv[1])
    ep_dir = script_path.parent
    audio_dir = ep_dir / "audio"
    data = json.loads(script_path.read_text(encoding="utf-8"))

    total_dur = float(data["timeline"]["total_duration_sec"])
    dead_air = data["timeline"].get("dead_air_windows", [])

    # 1. Synthesize evolving D-minor sub-drone
    drone_wav = audio_dir / "bed_dminor.wav"
    print("1/5 Generating evolving D-minor sub-drone + pink room air...", flush=True)
    build_evolving_dminor_drone(data, drone_wav)

    # 2. Build Dry & Close Voice Bus (1.5x mandatory vocal boost + limiter)
    print("2/5 Rendering Voice Bus (EQ + 3:1 comp + mandatory 1.5x vocal boost)...", flush=True)
    voice_clips = [vc for s in data["scenes"] for vc in s.get("voice_clips", [])]

    voice_bus_wav = audio_dir / "_tmp_voice_bus.wav"
    v_inputs, v_filters, v_labels = [], [], []
    for i, vc in enumerate(voice_clips):
        v_inputs += ["-i", str(ep_dir / vc["file"])]
        ms = int(round(float(vc["global_start_sec"]) * 1000))
        v_filters.append(
            f"[{i}:a]aformat=sample_rates={SR}:channel_layouts=stereo,"
            f"adelay={ms}|{ms},apad=whole_dur={total_dur:.3f}[v{i}]"
        )
        v_labels.append(f"[v{i}]")

    v_filter_complex = (
        ";".join(v_filters)
        + f";{''.join(v_labels)}amix=inputs={len(voice_clips)}:duration=first:normalize=0:dropout_transition=0,"
        + "highpass=f=85,"
        + "equalizer=f=500:t=q:w=1.2:g=-1.5,"
        + "equalizer=f=3000:t=q:w=1.2:g=2.0,"
        + "equalizer=f=6800:t=q:w=2.0:g=-2.5,"
        + "acompressor=threshold=-18dB:ratio=3:attack=8:release=120,"
        + "volume=1.5,alimiter=limit=0.95:level=0,"
        + f"atrim=0:{total_dur:.3f}[vout]"
    )
    run_cmd([
        "ffmpeg", "-y", *v_inputs,
        "-filter_complex", v_filter_complex,
        "-map", "[vout]", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(voice_bus_wav),
    ])

    # 3. Build Quiet Bed Bus
    print("3/5 Rendering Quiet Bed Bus (drone + Freesound BGM, carved 2-4kHz, ducked)...", flush=True)
    bed_bus_wav = audio_dir / "_tmp_bed_bus.wav"
    bgm_files = sorted((audio_dir / "bgm").glob("*.mp3"))
    bgm_main = bgm_files[0] if bgm_files else None
    rev_start = data["scenes"][-3]["start_sec"]

    bed_filter = f"[0:a]aformat=sample_rates={SR}:channel_layouts=stereo,highpass=f=30,volume=-8dB[d0];"
    if bgm_main:
        bed_inputs = ["-i", str(drone_wav), "-stream_loop", "-1", "-i", str(bgm_main)]
        bed_filter += (
            f"[1:a]aformat=sample_rates={SR}:channel_layouts=stereo,atrim=0:{total_dur:.3f},"
            f"highpass=f=35,lowpass=f=3600,equalizer=f=3000:t=q:w=1.0:g=-4.0,volume=-18dB[b1];"
            f"[d0][b1]amix=inputs=2:duration=first:normalize=0:dropout_transition=0,"
            f"equalizer=f=3000:t=q:w=1.0:g=-4.0,"
            f"volume='if(gte(t,{rev_start:.2f}),0.34,0.22)':eval=frame,"
            f"afade=t=in:st=0:d=0.4,afade=t=out:st={max(0.0, total_dur-4.0):.2f}:d=0.6,"
            f"atrim=0:{total_dur:.3f}[bedout]"
        )
    else:
        bed_inputs = ["-i", str(drone_wav)]
        bed_filter += f"[d0]equalizer=f=3000:t=q:w=1.0:g=-4.0,volume=-14dB,atrim=0:{total_dur:.3f}[bedout]"

    run_cmd([
        "ffmpeg", "-y", *bed_inputs,
        "-filter_complex", bed_filter,
        "-map", "[bedout]", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(bed_bus_wav),
    ])

    # 4. Spatial House SFX Bus
    print("4/5 Rendering Spatial House SFX Bus (-15ms pre-roll, L/R pan, hallway reverb)...", flush=True)
    sfx_events = data["timeline"].get("sfx_events", [])
    sfx_bus_wav = audio_dir / "_tmp_sfx_bus.wav"
    s_inputs, s_filters, s_labels = [], [], []
    for ev in sfx_events:
        sf_path = ep_dir / ev["file"]
        if not sf_path.exists():
            continue
        idx = len(s_labels)
        s_inputs += ["-i", str(sf_path)]
        t_start = max(0.0, float(ev["global_sec"]) - 0.015)
        ms = int(round(t_start * 1000))
        pan = max(-0.45, min(0.45, float(ev.get("pan", 0.0))))
        l_gain = round(math.sqrt(0.5 * (1.0 - pan)) * 1.414, 3)
        r_gain = round(math.sqrt(0.5 * (1.0 + pan)) * 1.414, 3)
        gain_db = float(ev.get("gain_db", -15.0))
        max_len = 7.5 if any(k in ev["id"] for k in ("rain", "car", "wind")) else 3.2
        fade_st = max(0.15, max_len - 0.6)
        s_filters.append(
            f"[{idx}:a]aformat=sample_rates={SR}:channel_layouts=mono,"
            f"atrim=0:{max_len:.2f},afade=t=in:st=0:d=0.02,afade=t=out:st={fade_st:.2f}:d=0.55,"
            f"highpass=f=70,lowpass=f=7500,volume={gain_db:.1f}dB,"
            f"pan=stereo|c0={l_gain}*c0|c1={r_gain}*c0,"
            f"adelay={ms}|{ms},apad=whole_dur={total_dur:.3f}[s{idx}]"
        )
        s_labels.append(f"[s{idx}]")

    s_filter_complex = (
        ";".join(s_filters)
        + f";{''.join(s_labels)}amix=inputs={len(s_labels)}:duration=first:normalize=0:dropout_transition=0,"
        + "aecho=0.82:0.74:42|78:0.20|0.11,lowpass=f=5600,"
        + f"atrim=0:{total_dur:.3f}[sout]"
    )
    run_cmd([
        "ffmpeg", "-y", *s_inputs,
        "-filter_complex", s_filter_complex,
        "-map", "[sout]", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(sfx_bus_wav),
    ])

    # 5. Combine + 2-Pass Linear -14 LUFS + Post-Limiter (0.88) + Exact Dead-Air Mute Gate
    print("5/5 Running 2-Pass Linear -14 LUFS Mastering + Post-Limiter + Dead-Air Mute Gate...", flush=True)
    raw_mix_wav = audio_dir / "_tmp_raw_mix.wav"
    run_cmd([
        "ffmpeg", "-y",
        "-i", str(voice_bus_wav),
        "-i", str(bed_bus_wav),
        "-i", str(sfx_bus_wav),
        "-filter_complex",
        f"[0:a][1:a][2:a]amix=inputs=3:duration=first:normalize=0:dropout_transition=0,atrim=0:{total_dur:.3f}[mix]",
        "-map", "[mix]", "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(raw_mix_wav),
    ])

    p1 = run_cmd([
        "ffmpeg", "-i", str(raw_mix_wav),
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
        "-f", "null", "-",
    ], capture=True)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", p1.stderr, re.S)
    if not m:
        raise RuntimeError("Failed to parse loudnorm pass 1 JSON")
    stats = json.loads(m.group(0))
    print(f"  Pass 1 measured: I={stats['input_i']} LUFS, TP={stats['input_tp']} dBTP, LRA={stats['input_lra']}", flush=True)

    mute_filters = [
        f"volume=enable='between(t,{float(w['global_start_sec']):.3f},{float(w['global_end_sec']):.3f})':volume=0"
        for w in dead_air
    ]
    mute_chain = ("," + ",".join(mute_filters)) if mute_filters else ""

    master_wav = audio_dir / "master_mix.wav"
    pass2_af = (
        f"loudnorm=I=-14:TP=-1.5:LRA=11:"
        f"measured_I={stats['input_i']}:measured_TP={stats['input_tp']}:"
        f"measured_LRA={stats['input_lra']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}:linear=true,"
        f"alimiter=limit=0.88:level=0{mute_chain}"
    )
    run_cmd([
        "ffmpeg", "-y", "-i", str(raw_mix_wav),
        "-af", pass2_af,
        "-ar", str(SR), "-ac", "2", "-c:a", "pcm_s16le",
        str(master_wav),
    ])

    # Sample-accurate dead-air mute gate (guarantees <= -90 dB across exact [st, en] with 15ms anti-click ramps)
    if dead_air:
        with wave.open(str(master_wav), "rb") as rf:
            params = rf.getparams()
            raw = np.frombuffer(rf.readframes(rf.getnframes()), dtype=np.int16).copy().reshape(-1, 2)
        ramp_n = int(0.015 * SR)
        for w in dead_air:
            s0 = max(0, int(round(float(w["global_start_sec"]) * SR)))
            s1 = min(len(raw), int(round(float(w["global_end_sec"]) * SR)))
            if s0 > ramp_n:
                fade_out = np.linspace(1.0, 0.0, ramp_n, dtype=np.float32)[:, None]
                raw[s0 - ramp_n:s0] = np.round(raw[s0 - ramp_n:s0].astype(np.float32) * fade_out).astype(np.int16)
            raw[s0:s1] = 0
            if s1 + ramp_n <= len(raw):
                fade_in = np.linspace(0.0, 1.0, ramp_n, dtype=np.float32)[:, None]
                raw[s1:s1 + ramp_n] = np.round(raw[s1:s1 + ramp_n].astype(np.float32) * fade_in).astype(np.int16)
        with wave.open(str(master_wav), "wb") as wf:
            wf.setparams(params)
            wf.writeframes(raw.tobytes())

    v_chk = run_cmd([
        "ffmpeg", "-i", str(master_wav),
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json,volumedetect",
        "-f", "null", "-",
    ], capture=True)
    m2 = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", v_chk.stderr, re.S)
    final_ln = json.loads(m2.group(0)) if m2 else {}
    m_max = re.search(r"max_volume:\s*([-\d.]+)\s*dB", v_chk.stderr)
    max_db = float(m_max.group(1)) if m_max else 0.0

    print(f"  Master verified: I={final_ln.get('input_i')} LUFS, TP={final_ln.get('input_tp')} dBTP, max_volume={max_db:.2f} dB", flush=True)
    for w in dead_air:
        st, en = float(w["global_start_sec"]), float(w["global_end_sec"])
        da_chk = run_cmd([
            "ffmpeg", "-ss", f"{st + 0.02:.3f}", "-to", f"{en - 0.02:.3f}",
            "-i", str(master_wav), "-af", "volumedetect", "-f", "null", "-",
        ], capture=True)
        m_mean = re.search(r"mean_volume:\s*([-\d.]+)\s*dB", da_chk.stderr)
        mean_db = float(m_mean.group(1)) if m_mean else -91.0
        print(f"  Dead-air '{w['id']}' [{st:.2f}s..{en:.2f}s]: mean_volume={mean_db:.1f} dB", flush=True)

    for tmp in (voice_bus_wav, bed_bus_wav, sfx_bus_wav, raw_mix_wav):
        if tmp.exists():
            tmp.unlink()
    print(f"Master complete -> {master_wav}", flush=True)

if __name__ == "__main__":
    main()
