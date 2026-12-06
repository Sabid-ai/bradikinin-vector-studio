#!/usr/bin/env python3
"""Compute balanced 4-way shard frame range START-END for Remotion --frames."""
import json
import math
import sys
from pathlib import Path

script_path = Path(sys.argv[1])
shard_idx = int(sys.argv[2])
total_shards = int(sys.argv[3]) if len(sys.argv) > 3 else 4

data = json.loads(script_path.read_text(encoding="utf-8"))
total_frames = int(data["timeline"]["total_frames"])
per = math.ceil(total_frames / total_shards)
start = shard_idx * per
end = min(total_frames - 1, (shard_idx + 1) * per - 1)
print(f"{start}-{end}")
