#!/usr/bin/env python3
"""Fetch/verify all Freesound BGM & SFX with polite retry/backoff and write clean freesound_manifest.json."""
import json
import os
import re
import sys
import time
from pathlib import Path
import requests

FREESOUND_SEARCH_URL = "https://freesound.org/apiv2/search/text/"
EXCLUDED_WORDS = re.compile(
    r"\b(vhs|crt|tape|glitch|scream|screaming|jumpscare|jump\s*scare|laugh|voice|speech|dialogue|dubstep|edm|techno|trap|beat|drums)\b",
    re.I,
)

def search_freesound(query: str, api_key: str, min_dur: float, max_dur: float, used_ids: set):
    for lic_filter in ('license:"Creative Commons 0"', 'license:"Attribution"'):
        params = {
            "query": query,
            "filter": f'{lic_filter} duration:[{min_dur} TO {max_dur}]',
            "fields": "id,name,duration,previews,license,username,url",
            "page_size": 15,
            "sort": "rating_desc",
            "token": api_key,
        }
        for attempt in range(4):
            r = requests.get(FREESOUND_SEARCH_URL, params=params, timeout=30)
            if r.status_code == 429:
                time.sleep(2.5 * (attempt + 1))
                continue
            if r.status_code == 200:
                for item in r.json().get("results", []):
                    sid = item.get("id")
                    if sid in used_ids:
                        continue
                    if EXCLUDED_WORDS.search(item.get("name", "")):
                        continue
                    previews = item.get("previews") or {}
                    dl_url = previews.get("preview-hq-mp3") or previews.get("preview-lq-mp3")
                    if dl_url:
                        used_ids.add(sid)
                        return item, dl_url
                break
            time.sleep(1.0)
    return None, None

def main():
    script_path = Path(sys.argv[1])
    fs_key = os.environ.get("FREESOUND_API_KEY", "").strip()
    if not fs_key:
        raise SystemExit("FREESOUND_API_KEY required")

    ep_dir = script_path.parent
    sfx_dir = ep_dir / "audio" / "sfx"
    bgm_dir = ep_dir / "audio" / "bgm"
    data = json.loads(script_path.read_text(encoding="utf-8"))

    used_ids = set()
    manifest = {"bgm": [], "sfx": []}

    bgm_jobs = [
        ("dark_ambient_01", "dark ambient drone quiet night eerie", 40, 240),
        ("dark_ambient_02", "night room tone quiet subtle dark atmosphere", 30, 240),
    ]
    for bid, q, dmin, dmax in bgm_jobs:
        item, url = search_freesound(q, fs_key, dmin, dmax, used_ids)
        if not item:
            item, url = search_freesound("dark ambient drone", fs_key, 20, 300, used_ids)
        out = bgm_dir / f"{bid}.mp3"
        r = requests.get(url, timeout=45)
        r.raise_for_status()
        out.write_bytes(r.content)
        manifest["bgm"].append({
            "id": bid, "freesound_id": item["id"], "name": item["name"],
            "username": item["username"], "license": item["license"],
            "url": item.get("url", f"https://freesound.org/s/{item['id']}/"),
            "duration": item["duration"], "file": f"audio/bgm/{bid}.mp3",
        })
        print(f"  [BGM] {bid} <- #{item['id']} (CC0={'zero' in item['license'].lower()})", flush=True)
        time.sleep(0.5)

    fallbacks = {
        "rain": "rain window", "door": "door latch", "bed": "cloth rustle",
        "wood": "wood creak", "lamp": "light switch", "curtain": "curtain fabric",
        "wind": "night wind", "collar": "metal jingle", "cloth": "fabric rustle",
        "stair": "stair creak", "chain": "metal clink", "object": "wood thud",
        "switch": "switch click", "bulb": "electric hum", "car": "car passing",
        "sigh": "quiet breath", "glass": "glass clink", "scrape": "wood scratch",
        "filament": "glass click",
    }

    for scene in data["scenes"]:
        for cue in scene.get("sfx_plan", []):
            sfx_id = cue["id"]
            item, url = search_freesound(cue["query"], fs_key, 0.2, 16.0, used_ids)
            if not item:
                for k, fb in fallbacks.items():
                    if k in sfx_id or k in cue["query"].lower():
                        item, url = search_freesound(fb, fs_key, 0.15, 20.0, used_ids)
                        if item:
                            break
            if not item:
                item, url = search_freesound("click", fs_key, 0.15, 10.0, used_ids)
            out = sfx_dir / f"{sfx_id}.mp3"
            r = requests.get(url, timeout=45)
            r.raise_for_status()
            out.write_bytes(r.content)
            manifest["sfx"].append({
                "id": sfx_id, "scene_id": scene["id"], "freesound_id": item["id"],
                "name": item["name"], "username": item["username"], "license": item["license"],
                "url": item.get("url", f"https://freesound.org/s/{item['id']}/"),
                "duration": item["duration"], "file": f"audio/sfx/{sfx_id}.mp3",
                "pan": cue.get("pan", 0.0), "gain_db": cue.get("gain_db", -15),
            })
            print(f"  [SFX] {sfx_id} <- #{item['id']} ({item['name'][:36]}, CC0={'zero' in item['license'].lower()})", flush=True)
            time.sleep(0.45)

    (sfx_dir / "freesound_manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")
    print(f"Manifest saved: {len(manifest['bgm'])} BGM, {len(manifest['sfx'])} SFX")

if __name__ == "__main__":
    main()
