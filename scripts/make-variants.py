"""Generate responsive WebP variants (480w, 960w) for public/artworks/*.webp.
Re-run after adding artwork images: python3 scripts/make-variants.py"""
from pathlib import Path
from PIL import Image
src = Path(__file__).resolve().parent.parent / 'public' / 'artworks'
for f in sorted(src.glob('*.webp')):
    if f.stem.endswith(('-480', '-960')): continue
    im = Image.open(f)
    for w in (480, 960):
        out = f.with_name(f'{f.stem}-{w}.webp')
        if im.width <= w: continue
        if out.exists() and out.stat().st_mtime >= f.stat().st_mtime: continue
        h = round(im.height * w / im.width)
        im.convert('RGB').resize((w, h), Image.LANCZOS).save(out, 'WEBP', quality=80, method=6)
        print(out.name, out.stat().st_size)
