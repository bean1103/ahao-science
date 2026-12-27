"""pack.py｜把算好的 PNG 轉成 webp，並把各點位置寫成 townData.js。python pack.py 來源資料夾 science-house資料夾"""
import glob, json, os, sys
from PIL import Image

src, site = sys.argv[1:3]
out = f'{site}/img/town'
for n in ('land', 'port'):
    Image.open(f'{src}/{n}.png').convert('RGB').save(f'{out}/{n}.webp', quality=80, method=6)
for n, m in (('sprites', 'people'), ('icons', 'icons')):
    Image.open(f'{src}/{n}.png').save(f'{out}/{m}.webp', quality=80, method=6)

os.makedirs(f'{out}/me', exist_ok=True)
for f in glob.glob(f'{src}/me/*.png'):  # 自己的人物（outfits.py）
    Image.open(f).save(f"{out}/me/{os.path.basename(f)[:-4]}.webp", quality=80, method=6)


def short(o):
    if isinstance(o, list): return [short(x) for x in o]
    if isinstance(o, dict): return {k: short(v) for k, v in o.items()}
    return round(o, 2) if isinstance(o, float) else o


js = '''/**
 * townData.js｜開頂街町底圖上各點的位置（公尺，左上角是 0,0）。由 scripts/town/build.sh 產生，不要手改。
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  SH.TownData = {
'''
for n in ('land', 'port'):
    d = short(json.load(open(f'{src}/{n}.json')))
    js += f"    {n}: {{ w: {d['w']}, h: {d['h']}, safe: {json.dumps(d['safe'])}, houses: [\n"
    js += ''.join(f'      {json.dumps(h)},\n' for h in d['houses']) + '    ] },\n'
open(f'{site}/js/core/townData.js', 'w').write(js + '  };\n})(window);\n')
