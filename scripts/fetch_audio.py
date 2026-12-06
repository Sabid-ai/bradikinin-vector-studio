#!/usr/bin/env python3
"""Parallel Fish Audio (s3-pro-free Deep Voice) + CC0-first Freesound API v2 fetcher.
Reads FISH_AUDIO_API_KEY and FREESOUND_API_KEY strictly from environment variables.
NEVER writes API keys to disk, logs, or manifests.
"""
import concurrent.futures
import json
import os
import re
import sys
import threading
import time
from pathlib import Path
import requests

FISH_TTS_URL = "https://api.fish.audio/v1/tts"
FISH_MODEL = "s3-pro-free"
FISH_VOICE_ID = "e422370a73e4439b8ccc10d58b78819b"
FREESOUND_SEARCH_URL = "https://freesound.org/apiv2/search/text/"

EXCLUDED_WORDS = re.compile(
    r"\b(vhs|crt|tape|glitch|scream|screaming|jumpscare|jump\s*scare|laugh|voice|speech|dialogue|dubstep|edm|techno|trap|beat|drums)\b",
    re.I,
)

def synthesize_fish(cid: str, text: str, speed: float, out_path: Path, api_key: str, retries: int = 3):
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
        "model": FISH_MODEL,
    }
    payload = {
        "text": text,
        "reference_id": FISH_VOICE_ID,
        "format": "mp3",
        "normalize": True,
        "prosody": {"speed": round(float(speed), 2)},
    }
    for attempt in range(1, retries + 1):
        resp = requests.post(FISH_TTS_URL, headers=headers, json=payload, timeout=90)
        if resp.status_code == 200 and len(resp.content) > 4000:
            out_path.write_bytes(resp.content)
            return cid, len(resp.content)
        time.sleep(1.5 * attempt)
    raise RuntimeError(f"Fish Audio synthesis failed for {cid} (last HTTP {resp.status_code})")

def search_freesound(query: str, api_key: str, min_dur: float, max_dur: float, used_ids: set, lock: threading.Lock):
    for lic_filter in ('license:"Creative Commons 0"', 'license:"Attribution"'):
        params = {
            "query": query,
            "filter": f'{lic_filter} duration:[{min_dur} TO {max_dur}]',
            "fields": "id,name,duration,previews,license,username,url",
            "page_size": 15,
            "sort": "rating_desc",
            "token": api_key,
        }
        r = requests.get(FREESOUND_SEARCH_URL, params=params, timeout=25)
        if r.status_code != 200:
            continue
        for item in r.json().get("results", []):
            sid = item.get("id")
            name = item.get("name", "")
            if EXCLUDED_WORDS.search(name):
                continue
            previews = item.get("previews") or {}
            dl_url = previews.get("preview-hq-mp3") or previews.get("preview-lq-mp3")
            if not dl_url:
                continue
            with lock:
                if sid in used_ids:
                    continue
                used_ids.add(sid)
            return item, dl_url
    return None, None

def main():
    if len(sys.argv) < 2:
        print("Usage: fetch_audio.py <path/to/script.json> [--only-clip ID]")
        sys.exit(2)

    script_path = Path(sys.argv[1])
    only_clip = sys.argv[sys.argv.index("--only-clip") + 1] if "--only-clip" in sys.argv else None
    fish_key = os.environ.get("FISH_AUDIO_API_KEY", "").strip()
    fs_key = os.environ.get("FREESOUND_API_KEY", "").strip()
    if not fish_key:
        raise SystemExit("ERROR: FISH_AUDIO_API_KEY env var required")
    if not fs_key and not only_clip:
        raise SystemExit("ERROR: FREESOUND_API_KEY env var required")

    ep_dir = script_path.parent
    voice_dir = ep_dir / "audio" / "voice"
    sfx_dir = ep_dir / "audio" / "sfx"
    bgm_dir = ep_dir / "audio" / "bgm"
    for d in (voice_dir, sfx_dir, bgm_dir):
        d.mkdir(parents=True, exist_ok=True)

    data = json.loads(script_path.read_text(encoding="utf-8"))

    # 1. Parallel Fish Audio TTS (4 workers)
    tts_tasks = []
    for scene in data["scenes"]:
        speed = scene["tts_speed"]
        items = scene.get("narration_segments") or [{"clip_id": scene["id"], "text": scene["narration"]}]
        for item in items:
            cid = item["clip_id"]
            if only_clip and cid != only_clip:
                continue
            out_mp3 = voice_dir / f"{cid}.mp3"
            if out_mp3.exists() and not only_clip:
                print(f"  [cached] {out_mp3.name}", flush=True)
                continue
            tts_tasks.append((cid, item["text"], speed, out_mp3))

    if tts_tasks:
        print(f"=== Synthesizing {len(tts_tasks)} Fish Audio clips (s3-pro-free, 4 workers) ===", flush=True)
        with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
            futs = [ex.submit(synthesize_fish, cid, txt, spd, p, fish_key) for cid, txt, spd, p in tts_tasks]
            for f in concurrent.futures.as_completed(futs):
                cid, nb = f.result()
                print(f"  [TTS OK] {cid}.mp3 ({nb} bytes)", flush=True)

    if only_clip:
        return

    # 2. Parallel Freesound API v2 BGM + SFX (4 workers)
    print("=== Fetching CC0-first Freesound BGM & House SFX ===", flush=True)
    used_ids = set()
    id_lock = threading.Lock()
    manifest = {"bgm": [], "sfx": []}

    bgm_jobs = [
        ("dark_ambient_01", "dark ambient drone quiet night eerie", 40, 240),
        ("dark_ambient_02", "night room tone quiet subtle dark atmosphere", 30, 240),
    ]
    def fetch_bgm(job):
        bid, q, dmin, dmax = job
        item, url = search_freesound(q, fs_key, dmin, dmax, used_ids, id_lock)
        if not item:
            item, url = search_freesound("dark ambient drone", fs_key, 20, 300, used_ids, id_lock)
        if not item:
            raise RuntimeError(f"No Freesound BGM found for {bid}")
        r = requests.get(url, timeout=45)
        r.raise_for_status()
        (bgm_dir / f"{bid}.mp3").write_bytes(r.content)
        return {
            "id": bid,
            "freesound_id": item["id"],
            "name": item["name"],
            "username": item["username"],
            "license": item["license"],
            "url": item.get("url", f"https://freesound.org/s/{item['id']}/"),
            "duration": item["duration"],
            "file": f"audio/bgm/{bid}.mp3",
        }

    fallbacks = {
        "rain": "soft rain window", "door": "door latch click", "bed": "cloth rustle",
        "wood": "wood creak", "lamp": "light switch click", "curtain": "curtain fabric",
        "wind": "wind night quiet", "collar": "small metal clink", "cloth": "fabric rustle",
        "stair": "stair creak", "chain": "metal chain clink", "object": "thud wood floor",
        "switch": "light switch", "bulb": "electric buzz", "car": "car passing road",
        "sigh": "sigh breath quiet", "glass": "glass tap click", "scrape": "wood scratch",
        "filament": "glass pop click",
    }

    sfx_jobs = []
    for scene in data["scenes"]:
        for cue in scene.get("sfx_plan", []):
            sfx_jobs.append((scene["id"], cue))

    def fetch_sfx(job):
        scene_id, cue = job
        sfx_id = cue["id"]
        q = cue["query"]
        item, url = search_freesound(q, fs_key, 0.25, 14.0, used_ids, id_lock)
        if not item:
            for k, fb in fallbacks.items():
                if k in sfx_id or k in q.lower():
                    item, url = search_freesound(fb, fs_key, 0.2, 18.0, used_ids, id_lock)
                    if item:
                        break
        if not item:
            item, url = search_freesound("wooden creak", fs_key, 0.2, 14.0, used_ids, id_lock)
        if not item:
            raise RuntimeError(f"No Freesound SFX found for {sfx_id}")
        r = requests.get(url, timeout=45)
        r.raise_for_status()
        (sfx_dir / f"{sfx_id}.mp3").write_bytes(r.content)
        return {
            "id": sfx_id,
            "scene_id": scene_id,
            "freesound_id": item["id"],
            "name": item["name"],
            "username": item["username"],
            "license": item["license"],
            "url": item.get("url", f"https://freesound.org/s/{item['id']}/"),
            "duration": item["duration"],
            "file": f"audio/sfx/{sfx_id}.mp3",
            "pan": cue.get("pan", 0.0),
            "gain_db": cue.get("gain_db", -15),
        }

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        bgm_futs = [ex.submit(fetch_bgm, j) for j in bgm_jobs]
        sfx_futs = [ex.submit(fetch_sfx, j) for j in sfx_jobs]
        for f in bgm_futs:
            e = f.result()
            manifest["bgm"].append(e)
            print(f"  [BGM OK] {e['id']}.mp3 <- #{e['freesound_id']} (CC0={'zero' in e['license'].lower()})", flush=True)
        for f in sfx_futs:
            e = f.result()
            manifest["sfx"].append(e)
            print(f"  [SFX OK] {e['id']}.mp3 <- #{e['freesound_id']} (CC0={'zero' in e['license'].lower()})", flush=True)

    manifest_path = sfx_dir / "freesound_manifest.json"
    manifest_path.write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"Saved clean manifest: {len(manifest['bgm'])} BGM, {len(manifest['sfx'])} SFX", flush=True)

if __name__ == "__main__":
    main()
