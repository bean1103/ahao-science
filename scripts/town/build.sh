#!/bin/bash
# 重算探究實作屋街町的底圖、人物和門牌圖示。用法：scripts/town/build.sh [暫存資料夾]
set -e
here=$(cd "$(dirname "$0")" && pwd)
tmp=${1:-$(mktemp -d)}
[ -x "$tmp/venv/bin/python" ] || { python3.13 -m venv "$tmp/venv"; "$tmp/venv/bin/pip" install -q bpy==5.2.6 pillow; }
py="$tmp/venv/bin/python"
"$py" "$here/sprites.py" "$tmp/sprites.png"
"$py" "$here/icons.py" "$tmp/icons.png"
mkdir -p "$tmp/me"
"$py" "$here/outfits.py" photos "$tmp/me/photos.png"
for o in uniform skirt lab sport rain explorer maker space; do
  for h in short pony; do "$py" "$here/outfits.py" sheet $o $h "$tmp/me/$o-$h.png"; done
done
"$py" "$here/town.py" land 48 40 "$tmp/land"
"$py" "$here/town.py" port 48 40 "$tmp/port"
"$py" "$here/pack.py" "$tmp" "$here/../../science-house"
