import pathlib, sys
from PIL import Image
src = pathlib.Path(sys.argv[1]); dst = pathlib.Path('/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208/screenshots')
dst.mkdir(exist_ok=True)
for old in dst.glob('*.jpg'): old.unlink()
for name in ['1-cover','2-attack','3-goal','4-fulltime']:
    im = Image.open(src / f'{name}.png').convert('RGB')
    out = dst / f'{name}.jpg'
    q = 86
    im.save(out, quality=q)
    while out.stat().st_size > 262144 and q > 40:
        q -= 6; im.save(out, quality=q)
    print(name, out.stat().st_size, 'q', q)
