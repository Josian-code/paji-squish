"""Generate smaller shared textures for the web version. Requires Pillow with WebP."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1] / 'docs'
OUT = ROOT / 'web'
OUT.mkdir(exist_ok=True)

for key in ('table', 'garnishes', 'trinkets', 'pockets', 'film', 'liner', 'catalog'):
    src = ROOT / 'assets' / 'skins' / (key + '.png')
    if key == 'catalog':
        src = ROOT / 'detail' / 'assets' / 'catalog.png'
    with Image.open(src) as original:
        art = original.convert('RGBA')
    if key == 'catalog':
        # The album displays 3 tiles across. 120 pixels per tile covers a mobile row.
        art = art.resize((1200, 1200), Image.Resampling.LANCZOS)
        art.putalpha(art.getchannel('A').point(lambda a: round(a / 17) * 17))
    # The bag encodes surface normals in RG. Avoid chroma subsampling here.
    out = OUT / (key + '.webp')
    art.save(out, lossless=key in ('film', 'liner'), method=5, quality=91)
    print(out.name, out.stat().st_size)
