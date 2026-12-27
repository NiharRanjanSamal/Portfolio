"""Decode a saved CDP Page.captureScreenshot response into an image file.

usage: python save-cdp-shot.py <cdp-response.json> <out-file>
"""
import base64
import json
import sys
from pathlib import Path

src, dst = Path(sys.argv[1]), Path(sys.argv[2])
raw = src.read_text(encoding="utf-8")
data = json.loads(raw)
data = data.get("result", data)
dst.parent.mkdir(parents=True, exist_ok=True)
dst.write_bytes(base64.b64decode(data["data"]))
print("saved", dst, dst.stat().st_size)
