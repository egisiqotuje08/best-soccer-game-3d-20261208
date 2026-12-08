import pathlib, sys
from PIL import Image
REPO = pathlib.Path('/home/hatch/workspace/makefun/builds/best-soccer-game-3d-20261208')
RUN = pathlib.Path('/home/hatch/workspace/goals/kampanye-bounty-make-fun-davlermid/hidden_files/run-20261208-0748')
rnd = sys.argv[1]
shots = sorted((REPO / 'screenshots').glob('*.jpg'))
assert len(shots) >= 3, shots
cover = Image.open(shots[0]).convert('RGB')
W = 768
cover = cover.resize((W, round(cover.height * W / cover.width)))
small_w = W // len(shots[1:])
smalls = []
for s in shots[1:]:
    im = Image.open(s).convert('RGB')
    smalls.append(im.resize((small_w, round(im.height * small_w / im.width))))
H = cover.height + max(i.height for i in smalls)
sheet = Image.new('RGB', (W, H), (10, 10, 10))
sheet.paste(cover, (0, 0))
x = 0
for im in smalls:
    sheet.paste(im, (x, cover.height)); x += small_w
out = RUN / f'soccer3d-sheet-{rnd}.jpg'
sheet.save(out, quality=84)
print('sheet', out, sheet.size)
lines = []
vendored = []
for p in sorted((REPO / 'game').rglob('*')):
    if p.is_file():
        rel = p.relative_to(REPO)
        if 'vendor' in p.parts:
            vendored.append(f"{rel} ({p.stat().st_size} bytes)")
            continue
        lines.append(f"{rel} ({p.stat().st_size} bytes)")
        if p.suffix in ('.js', '.html'):
            decls = []
            for ln in p.read_text(errors='ignore').splitlines():
                s = ln.strip()
                if s.startswith(('function ', 'const ', 'let ', 'var ', 'class ', '//', '/*', '*', 'export ')) and len(s) > 3:
                    decls.append('  ' + s[:120])
                if len(decls) >= 6: break
            lines += decls
lines.append(f"Vendored libraries (counted, not outlined): {len(vendored)} files")
lines += ['  ' + v for v in vendored]
ol = RUN / f'soccer3d-outline-{rnd}.txt'
ol.write_text('\n'.join(lines))
print('outline', ol, len(lines), 'lines')
