"""Turn the supplied logo into a cropped transparent PNG for the header."""
from pathlib import Path
from PIL import Image
import numpy as np

root = Path(__file__).resolve().parents[1]
src = Path(
    r"C:\Users\nihar\.cursor\projects\c-Users-nihar-OneDrive-Desktop-P-Projects-Porfolio\assets"
    r"\Gemini_Generated_Image_cdbd8e2097fd9dc3-f7e85e3e-bfcf-479c-bedf-5ec5008615e2.png"
)

im = Image.open(src).convert("RGB")
a = np.asarray(im).astype(np.float32)
# distance from white -> alpha (soft edge), keeps colours from the original
dist = 255.0 - a.min(axis=2)
alpha = np.clip((dist - 6) / 40.0, 0, 1)
# un-premultiply against white to avoid white fringes
alpha_safe = np.maximum(alpha, 1e-3)[..., None]
rgb = 255.0 - (255.0 - a) / alpha_safe
rgb = np.clip(rgb, 0, 255)
rgba = np.dstack([rgb, alpha * 255.0]).astype(np.uint8)
out = Image.fromarray(rgba, "RGBA")

bbox = Image.fromarray((alpha * 255).astype(np.uint8)).point(lambda v: 255 if v > 40 else 0).getbbox()
pad = 6
bbox = (max(bbox[0] - pad, 0), max(bbox[1] - pad, 0), min(bbox[2] + pad, out.width), min(bbox[3] + pad, out.height))
out = out.crop(bbox)
print("cropped size", out.size)
out.save(root / "assets" / "img" / "logo.png", optimize=True)
