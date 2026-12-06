#!/usr/bin/env python3
"""Render 3 frames per scene (20%, 50%, 80%) and stitch labeled contact sheets with S01..S15 stamped OUTSIDE the frame margin.
Supports --from-video <final_video.mp4> for ~2s extraction during full_render packaging.
"""
import json
import subprocess
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

def main():
    script_path = Path(sys.argv[1])
    from_video = None
    if "--from-video" in sys.argv:
        from_video = Path(sys.argv[sys.argv.index("--from-video") + 1])

    ep_dir = script_path.parent
    entry = ep_dir / "src" / "index.ts"
    qa_dir = ep_dir / "qa"
    stills_dir = qa_dir / "stills"
    stills_dir.mkdir(parents=True, exist_ok=True)

    data = json.loads(script_path.read_text(encoding="utf-8"))
    fps = float(data.get("fps", 30))
    scenes = data["scenes"]

    still_rows = []
    for scene in scenes:
        sid = scene["id"]
        sf = int(scene["start_frame"])
        df = int(scene["duration_frames"])
        sample_frames = [
            sf + int(df * 0.20),
            sf + int(df * 0.50),
            sf + int(df * 0.80),
        ]
        row_paths = []
        for idx, fr in enumerate(sample_frames):
            out_img = stills_dir / f"{sid}_{idx}.jpg"
            if from_video and from_video.exists():
                t_sec = fr / fps
                subprocess.run([
                    "ffmpeg", "-y", "-ss", f"{t_sec:.3f}", "-i", str(from_video),
                    "-frames:v", "1", "-q:v", "3", str(out_img)
                ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            elif not out_img.exists():
                subprocess.run([
                    "npx", "remotion", "still", str(entry), "EpisodeMain", str(out_img),
                    "--frame", str(fr), "--image-format=jpeg", "--jpeg-quality=90", "--log=error"
                ], check=True)
            row_paths.append((fr, out_img))
        still_rows.append((sid, scene["title"], row_paths))
        print(f"  [still] {sid}: frames {sample_frames}", flush=True)

    thumb_w, thumb_h = 560, 315
    margin_left = 135
    margin_top = 42
    pad = 16
    row_header_h = 26

    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 20)
        font_sm = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
    except Exception:
        font = ImageFont.load_default()
        font_sm = font

    parts = [
        ("contact_sheet_part1.png", still_rows[:8]),
        ("contact_sheet_part2.png", still_rows[8:]),
    ]

    for fname, rows in parts:
        W = margin_left + 3 * thumb_w + 4 * pad
        H = margin_top + len(rows) * (thumb_h + row_header_h + pad) + pad
        canvas = Image.new("RGB", (W, H), (8, 11, 16))
        draw = ImageDraw.Draw(canvas)
        draw.text((20, 10), f"Bradikinin Vector Studio v7 — Gate B Contact Sheet ({fname})", fill=(184, 205, 226), font=font)

        for r_idx, (sid, title, items) in enumerate(rows):
            y0 = margin_top + r_idx * (thumb_h + row_header_h + pad)
            draw.text((16, y0 + row_header_h + thumb_h // 2 - 14), sid, fill=(243, 230, 207), font=font)
            draw.text((margin_left + pad, y0 + 4), f"{sid} — {title}", fill=(160, 182, 204), font=font_sm)

            for c_idx, (fr, img_path) in enumerate(items):
                x0 = margin_left + pad + c_idx * (thumb_w + pad)
                im = Image.open(img_path).convert("RGB").resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
                canvas.paste(im, (x0, y0 + row_header_h))
                draw.rectangle([x0 - 1, y0 + row_header_h - 1, x0 + thumb_w, y0 + row_header_h + thumb_h], outline=(42, 56, 74), width=1)
                pct = ["20%", "50%", "80%"][c_idx]
                draw.text((x0 + thumb_w - 135, y0 + 5), f"{pct} (f{fr})", fill=(120, 145, 170), font=font_sm)

        out_sheet = qa_dir / fname
        canvas.save(out_sheet, "PNG", optimize=True)
        print(f"Saved {out_sheet} ({W}x{H})", flush=True)

if __name__ == "__main__":
    main()
