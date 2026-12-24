#!/usr/bin/env python3
"""用八上夏季紙藝公路，產生八下的冬季紙藝公路。

play/summer-road/index.html 已經是單一學期的公路，這支程式把章節、顏色、
布景和文字換成八下的冬天，輸出到 play/winter-road/index.html。

八下自己的東西放在另外兩個檔，改內容不必動這支程式：
    play/winter-road/data.js       20 站的學習目標、關鍵字和小檢核
    play/winter-road/landmarks.js  20 個站點模型、雪人、小鎮和雪山

引擎（play/seasons-road/index.html）改版之後，依序執行：

    python3 scripts/build-summer-road.py
    python3 scripts/build-winter-road.py

只要有要替換的地方找不到，程式就會停下來並說明，不會產生壞掉的頁面。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / "play" / "summer-road" / "index.html"
OUT = ROOT / "play" / "winter-road" / "index.html"

# fork / merge 是支線離開、匯回主幹道的位置，剛好落在主幹道曲線的控制點上，所以是 1/15 的倍數。
CHAPTERS = [
    # 章, 圖示, 名稱, 短名, 邊(1 右 / -1 左), fork, merge, 拱門色, 屋頂色, 路牌關鍵字
    (1, "🧪", "化學反應", "化學反應", 1, 1, 2, "0x3d8fd6", "0xfdfcf8", ["反應的現象", "質量守恆", "反應式", "莫耳"]),
    (2, "🎇", "氧化還原反應", "氧化還原", -1, 3, 4, "0xe8803c", "0xfdfcf8", ["金屬活性", "氧化與還原", "煉鐵", "漂白與抗氧化"]),
    (3, "🌈", "電解質與酸鹼鹽", "酸鹼鹽", 1, 5, 6, "0x8f79d6", "0xfdfcf8", ["電解質與離子", "酸和鹼", "pH 值", "酸鹼中和"]),
    (4, "⏱️", "反應速率與平衡", "速率與平衡", -1, 8, 9, "0x2fa3a8", "0xfdfcf8", ["影響速率的因素", "催化劑", "可逆反應", "動態平衡"]),
    (5, "🧶", "有機化合物", "有機化合物", 1, 10, 11, "0xdd4b3e", "0xfdfcf8", ["有機物", "烷醇酸酯", "聚合物與纖維", "肥皂去汙"]),
    (6, "🛷", "力與壓力", "力與壓力", -1, 12, 13, "0x3f9a63", "0xfdfcf8", ["力的平衡", "摩擦力", "壓力", "浮力"]),
]

html = SOURCE.read_text(encoding="utf-8")


def fail(msg):
    raise SystemExit(f"✗ {msg}\n  （八上公路可能改過，請更新 scripts/build-winter-road.py）")


def sub(old, new, count=1):
    """把 old 換成 new；出現次數和預期不同就停下來。"""
    global html
    n = html.count(old)
    if n != count:
        fail(f"預期出現 {count} 次、實際 {n} 次：{old[:90]!r}")
    html = html.replace(old, new)


def cut(start, end, new=""):
    """把 start（含）到 end（不含）整段換成 new。"""
    global html
    if html.count(start) != 1:
        fail(f"找不到唯一的起點：{start[:90]!r}")
    i = html.index(start)
    j = html.find(end, i + len(start))
    if j < 0:
        fail(f"找不到終點：{end[:90]!r}")
    html = html[:i] + new + html[j:]


# ---------- 1. 頁面文字 ----------
sub("<title>阿豪自然 · 夏季紙藝公路（八上）</title>", "<title>阿豪自然 · 冬季紙藝公路（八下）</title>")
sub("由 scripts/build-summer-road.py 產生", "由 scripts/build-winter-road.py 產生")
sub("阿豪自然夏季紙藝公路 3D 互動場景（八上理化）", "阿豪自然冬季紙藝公路 3D 互動場景（八下理化）")
sub("☀️ 八上夏</div>", "❄️ 八下冬</div>")
sub("基本測量 → 物質的基本結構</div>", "化學反應 → 力與壓力</div>")
sub("八上理化 Ch.1 · 站點 1-1</div>", "八下理化 Ch.1 · 站點 1-1</div>")
sub(">長度、質量與時間</h1>", ">常見的化學反應</h1>")
sub('id="hud-prog">0/70<', 'id="hud-prog">0/56<')
sub("搜尋八上關鍵字，例如：密度、回聲、比熱", "搜尋八下關鍵字，例如：莫耳、催化劑、浮力")
filters = [f'<button type="button" class="sf-btn" data-sf="g8-ch{c[0]}">{c[1]} {c[0]} {c[2]}</button>' for c in CHAPTERS]
cut('<button type="button" class="sf-btn" data-sf="g8-ch1">', '\n    </div>\n    <div class="modal-list"', "\n      ".join(filters))
sub("☀️ 八上夏季紙藝公路</div>", "❄️ 八下冬季紙藝公路</div>")
sub("開車去海邊，學完八上！", "開車去雪山，學完八下！")
sub("🚗 出發去海邊", "🚗 出發去雪山")
sub("夏日主幹道", "冬日主幹道", 6)
sub("☀️ 冬日主幹道", "❄️ 冬日主幹道", 2)
sub("Ch.1～6 → 🏖️", "Ch.1～6 → 🏔️")
sub("'☀️ 八上 ' + activeCh.code", "'❄️ 八下 ' + activeCh.code")
sub("const l1 = '☀️ ' + fk.code;", "const l1 = '❄️ ' + fk.code;")
sub("☀️ 回到公路起點", "❄️ 回到公路起點")
sub("☀️ 點車前的路就會前進！", "❄️ 點車前的路就會前進！")
sub("const gr = '八上 ';", "const gr = '八下 ';")
sub("'2 上課本 '", "'2 下課本 '")
sub("./maps/g8-1-ch1.jpg", "./maps/g8-2-ch1.jpg")
sub('<a class="st-btn season-g8" href="../winter-road/"><span>❄️ 八下</span></a><a class="st-btn season-g8" href="../seasons-road/"><span>🌸🍁 七上．九上</span></a>',
    '<a class="st-btn season-g8" href="../summer-road/"><span>☀️ 八上</span></a><a class="st-btn season-g8" href="../seasons-road/"><span>🌸🍁 七上．九上</span></a>')

# ---------- 2. 章節資料 ----------
sub("const STORAGE_KEY = 'ahao-summer-road';", "const STORAGE_KEY = 'ahao-winter-road';")
sub("SUMMER_STATIONS = window.SUMMER_STATIONS", "WINTER_STATIONS = window.WINTER_STATIONS")
rows = []
for i, (n, emoji, title, short, side, f, m, arch, roof, _) in enumerate(CHAPTERS):
    if i + 1 < len(CHAPTERS):
        nx = CHAPTERS[i + 1]
        hint = f"下一章：Ch.{nx[0]} {nx[2]}"
    else:
        hint = "🎉 前面就是雪山小鎮！"
    rows.append(f"    'g8-ch{n}': {{ id:'g8-ch{n}', grade:'g8', subjectLabel:'八下理化 ', code:'Ch.{n}', emoji:'{emoji}', "
                f"title:'第 {n} 章 {title}', short:'{short}', side:{side}, forkT:{f}/15, mergeT:{m}/15, "
                f"archColor:{arch}, archRoof:{roof}, nextHint:'{hint}', stations:WINTER_STATIONS['g8-ch{n}'] }}")
cut("    'g8-ch1': { id:'g8-ch1'", "\n  };\n  const UNLOCKED_CH_IDS", ",\n".join(rows))
words = {f"g8-ch{c[0]}": c[9] for c in CHAPTERS}
cut("  const FORK_SIGN_KEYWORDS = ", "\n", "  const FORK_SIGN_KEYWORDS = " + json.dumps(words, ensure_ascii=False) + ";")

# ---------- 3. 公路和地面 ----------
cut("  const END_Z = -275;", "\n", "  const END_Z = -247;                       // 公路終點，再過去是雪山小鎮和冰湖")
cut("    // 冬日主幹道：起點 z=10", "    function makeBranchLoop(", """    // 冬日主幹道：起點 z=10，終點在雪山小鎮
    mainCurve = new THREE.CatmullRomCurve3([
      [0, 10],
      [0.5, -3], [-0.3, -22],      // Ch.1 右
      [-0.9, -32], [0.2, -51],     // Ch.2 左
      [0.8, -62], [-0.2, -91],     // Ch.3 右
      [0.1, BRIDGE_Z],             // 冰河木橋
      [-0.9, -114], [0.3, -133],   // Ch.4 左
      [0.8, -144], [-0.4, -173],   // Ch.5 右
      [-0.9, -184], [0.3, -213],   // Ch.6 左
      [0, -230], [0, END_Z]
    ].map(p => new THREE.Vector3(p[0], 0, p[1])));

""")
sub("} else if(mode === 3){", "} else if(mode <= 3){ // 2 站的章節也用短的支線")
sub("const grassCol = new THREE.Color(0x7cc95f)", "const snowCol = new THREE.Color(0xc6dbec)")
sub("const sandCol = new THREE.Color(0xf2d79b)", "const lakeCol = new THREE.Color(0xb4d6e8)")
sub("tmpCol.copy(grassCol).lerp(sandCol, mix);", "tmpCol.copy(snowCol).lerp(lakeCol, mix);")
sub("// 草地 → 沙灘", "// 雪地 → 冰湖")
sub("// 靠海變平", "// 靠近冰湖變平")
sub("paperMat(0xf4e8d2, { map: roadTex })", "paperMat(0xe2cda8, { map: roadTex })")
sub("const curbColor = 0x6cc5d6;", "const curbColor = 0x7fb9de;")
sub("const dashColor = 0xf5b63c;", "const dashColor = 0xdd4b3e;")
sub("// 25 個站點模型、祭典攤位、沙灘和海（landmarks.js）", "// 20 個站點模型、小鎮、冰湖和雪山（landmarks.js）")
sub("const seaTex = makeWaterStreamTexture(); seaTex.repeat.set(14, 6);", "const iceTex = makeWaterStreamTexture(); iceTex.repeat.set(14, 3);")
sub("addPaperCutEdges, seaTex };", "addPaperCutEdges, iceTex };")
sub("window.SUMMER_LANDMARKS", "window.WINTER_LANDMARKS", 2)

# ---------- 4. 冬天的顏色和植物 ----------
sub("SKY_COLOR = new THREE.Color(0x9bd9f2)", "SKY_COLOR = new THREE.Color(0xa9cfe9)")
sub("FOG_COLOR = new THREE.Color(0xb9e6f2)", "FOG_COLOR = new THREE.Color(0xc4dff0)")
sub("HEMI_GROUND = new THREE.Color(0x4a8f86)", "HEMI_GROUND = new THREE.Color(0x7d9cc0)")
sub("SUN_COLOR = new THREE.Color(0xfff2c4)", "SUN_COLOR = new THREE.Color(0xffedd2)")
sub("FILL_COLOR = new THREE.Color(0x9fe3f0)", "FILL_COLOR = new THREE.Color(0xa9c8f5)")
sub("ctx.fillStyle = '#4fc3d9';", "ctx.fillStyle = '#b5def0';")
sub("ctx.fillStyle = '#3fb2cb';", "ctx.fillStyle = '#a3d2e9';")
sub("'summer': { back: '#3d9152', mid: '#5fbf69', hi: '#97dc83', dot: '#ffe25a' }",
    "'winter': { back: '#6f9fb8', mid: '#c3dfec', hi: '#ffffff', dot: '#dd4b3e' }")
sub("palettes['summer']", "palettes['winter']")
sub("makeCutoutBushTexture('summer')", "makeCutoutBushTexture('winter')")
sub("c1:'#2f8f4e', c2:'#57b865', c3:'#9bdc7a', dots:'#eaffc4'", "c1:'#7ba6c0', c2:'#bcdcea', c3:'#ffffff', dots:'#ffffff'")
sub("c1:'#3e805e', c2:'#5ca87c', c3:'#87cf9f', dots:'#d9f5de'", "c1:'#2f7d5e', c2:'#5ba585', c3:'#f4fbff', dots:'#ffffff'")
sub("paperMat(0x6ea874)", "paperMat(0xf4f9fd)")
sub("? 'leafy' : 'pine', sc)", "? 'pine' : 'leafy', sc)")
sub("const flowerColors = [0xffc928, 0xffffff, 0xff8f6b, 0xffd84a, 0x7fd0f0];", "const flowerColors = [0xdd4b3e, 0xffffff, 0xe86a5a, 0x9fdcf2, 0xffd84a];")

# 飄雪：小小的六角雪片，數量多一點
sub("const count = 100;", "const count = 220;")
sub("new THREE.PlaneGeometry(0.13, 0.09)", "new THREE.CircleGeometry(0.06, 6)")
sub("color: 0xfff6c8, side: THREE.DoubleSide, transparent: true, opacity: 0.85", "color: 0xffffff, side: THREE.DoubleSide, transparent: true, opacity: 0.92")

# ---------- 5. 最後檢查：不能留下八上或夏天的東西 ----------
allowed = html.replace("☀️ 八上</span>", "").replace("../summer-road/", "")
for bad in ["八上", "夏", "☀️", "🏖️", "SUMMER_", "summer", "g8-1-ch", "沙灘", "海邊", "大海", "grassCol", "sandCol", "seaTex"]:
    if bad in allowed:
        i = allowed.index(bad)
        fail(f"產生的頁面還留著「{bad}」：…{allowed[max(0, i - 60):i + 60]!r}…")

OUT.write_text(html, encoding="utf-8")
print(f"✓ {OUT.relative_to(ROOT)}（{len(html.encode()) // 1024} KB）")
