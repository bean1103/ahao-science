#!/usr/bin/env python3
"""用四季紙藝公路的引擎，產生八上的夏季紙藝公路。

play/seasons-road/index.html 是「引擎」：開車、支線、學習面板、搜尋、統整圖都在裡面。
這支程式把七上、九上的內容和站點模型拿掉，換成八上的章節、夏天的顏色和布景，
輸出到 play/summer-road/index.html。

八上自己的東西放在另外兩個檔，改內容不必動這支程式：
    play/summer-road/data.js       25 站的學習目標、關鍵字和小檢核
    play/summer-road/landmarks.js  25 個站點模型、祭典攤位、沙灘和海
    play/summer-road/cars.js       學生可以選的車

四季公路的引擎改版之後，重新執行一次，八上就會跟著更新：

    python3 scripts/build-summer-road.py

只要引擎裡某個要替換的地方找不到，程式就會停下來並說明，不會產生壞掉的頁面。
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = ROOT / "play" / "seasons-road" / "index.html"
OUT = ROOT / "play" / "summer-road" / "index.html"

# 章節設定：fork / merge 是支線離開、匯回主幹道的位置（主幹道曲線的 0～1），
# 每章剛好落在 MAIN_CURVE 的控制點上，所以是 1/15 的倍數。
CHAPTERS = [
    # 章, 圖示, 名稱, 短名, 邊(1 右 / -1 左), fork, merge, 拱門色, 屋頂色, 路牌關鍵字
    (1, "⚖️", "基本測量", "基本測量", 1, 1, 2, "0x3d9be0", "0xffd84a", ["長度與質量", "估計值", "體積測量", "密度"]),
    (2, "🧊", "物質的世界", "物質世界", -1, 3, 4, "0xf59a3c", "0xe8553d", ["物質三態", "物理與化學變化", "混合物分離", "濃度"]),
    (3, "🥁", "波動與聲音", "波與聲音", 1, 5, 6, "0xe8553d", "0xffd84a", ["橫波與縱波", "頻率與波長", "音調響度音色", "回聲"]),
    (4, "🌈", "光", "光", -1, 8, 9, "0x8f79d6", "0xffd84a", ["光的直進", "反射與面鏡", "折射與透鏡", "色散與顏色"]),
    (5, "🍧", "溫度與熱", "溫度與熱", 1, 10, 11, "0x2fb0b8", "0xf58fb0", ["溫度計", "熱量與比熱", "熔化與沸騰", "傳導對流輻射"]),
    (6, "🧪", "元素與化合物", "元素化合", -1, 12, 13, "0x4fae62", "0xffd84a", ["元素與化合物", "原子結構", "週期表", "化學式"]),
]

html = ENGINE.read_text(encoding="utf-8")


def fail(msg):
    raise SystemExit(f"✗ {msg}\n  （四季公路的引擎可能改過，請更新 scripts/build-summer-road.py）")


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
sub("<title>阿豪自然 · 四季紙藝公路（七上春 × 九上秋）</title>", "<title>阿豪自然 · 夏季紙藝公路（八上）</title>\n<!-- 由 scripts/build-summer-road.py 產生，請改 data.js、landmarks.js 或產生程式，不要直接改這個檔 -->")
sub("阿豪自然四季紙藝公路 3D 互動場景（七上春季與九上秋季連續公路）", "阿豪自然夏季紙藝公路 3D 互動場景（八上理化）")
sub("🌸 七上春 × 🍁 九上秋</div>", "☀️ 八上夏</div>")
sub("七上 Ch.1～6 ⇄ 九上 Ch.1～7</div>", "基本測量 → 元素與化合物</div>")
sub('id="hud-prog">0/114<', 'id="hud-prog">0/70<')
sub(">🌸 七上主幹道<", ">☀️ 夏日主幹道<")
sub("七上生物 Ch.1 · 站點 1-1</div>", "八上理化 Ch.1 · 站點 1-1</div>")
sub(">多采多姿的生命世界</h1>", ">長度、質量與時間</h1>")
sub("搜尋七上＋九上全 13 章關鍵字或學習目標（如：顯微鏡、光合作用、牛頓定律、潮汐）", "搜尋八上關鍵字，例如：密度、回聲、比熱")
filters = ['<button type="button" class="sf-btn active" data-sf="all">全部 6 章</button>']
filters += [f'<button type="button" class="sf-btn" data-sf="g8-ch{c[0]}">{c[1]} {c[0]} {c[2]}</button>' for c in CHAPTERS]
cut('<button type="button" class="sf-btn active" data-sf="all">', '\n    </div>\n    <div class="modal-list"', "\n      ".join(filters))
cut('<div class="w-kicker">', '<div class="w-actions">', """<div class="w-kicker">☀️ 八上夏季紙藝公路</div>
    <h1>開車去海邊，學完八上！</h1>
    <div class="w-steps">
      <div class="w-step"><span>🛣️</span><span>點車前的路前進，後方倒車</span></div>
      <div class="w-step"><span>🪧</span><span>到路口，點左右轉進章節</span></div>
      <div class="w-step"><span>🎯</span><span>到站先看目標，再點關鍵字</span></div>
      <div class="w-step"><span>🗺️</span><span>每章最後有一張統整圖</span></div>
    </div>
    """)
sub("🚗 啟動四季紙藝小車", "🚗 出發去海邊")
sub('src="./maps/g7-1-ch1.jpg"', 'src="./maps/g8-1-ch1.jpg"')
sub("🌸 點小車前方的路面前進、後方倒車，到叉路點左右轉入；也可按住 ▲ 或點上方「🍁 九上秋」！", "☀️ 點車前的路就會前進！")
sub(".st-btn.season-g7.active{", ".st-btn.season-g8{border-color:rgba(255,216,74,.55);color:#ffe9a0;text-decoration:none}\n.st-btn.season-g7.active{")

# ---------- 2. 章節資料 ----------
sub('<script src="https://cdn.jsdelivr.net/npm/three@0.145.0/build/three.min.js"></script>',
    '<script src="https://cdn.jsdelivr.net/npm/three@0.145.0/build/three.min.js"></script>\n<script src="./data.js"></script>\n<script src="./landmarks.js"></script>\n<script src="./cars.js"></script>')
sub("const STORAGE_KEY = 'ahao-seasons-road';", "const STORAGE_KEY = 'ahao-summer-road';")
rows = []
for i, (n, emoji, title, short, side, f, m, arch, roof, _) in enumerate(CHAPTERS):
    if i + 1 < len(CHAPTERS):
        nx = CHAPTERS[i + 1]
        hint = f"下一章：Ch.{nx[0]} {nx[2]}"
    else:
        hint = "🎉 前面就是大海！"
    rows.append(f"    'g8-ch{n}': {{ id:'g8-ch{n}', grade:'g8', subjectLabel:'八上理化 ', code:'Ch.{n}', emoji:'{emoji}', "
                f"title:'第 {n} 章 {title}', short:'{short}', side:{side}, forkT:{f}/15, mergeT:{m}/15, "
                f"archColor:{arch}, archRoof:{roof}, nextHint:'{hint}', stations:SUMMER_STATIONS['g8-ch{n}'] }}")
cut("  const G7_CH1_STATIONS = [", "  const CHAPTER_FORKS = ",
    "  const SUMMER_STATIONS = window.SUMMER_STATIONS; // data.js\n  const CHAPTERS = {\n" + ",\n".join(rows)
    + "\n  };\n  const UNLOCKED_CH_IDS = Object.keys(CHAPTERS);\n\n")
sub("const gr = ch.grade === 'g7' ? '七上 ' : '九上 ';", "const gr = '八上 ';")
cut("  const SEASON_BOUNDARY_Z = ", "\n\n", "  const BRIDGE_T = 7/15, BRIDGE_Z = -102.5; // 第 3、4 章之間的小溪木橋\n  const END_Z = -275;                       // 公路終點，再過去是沙灘和海")
cut("      // Import any prior progress from standalone G7 / G9 pages", "      const raw = localStorage.getItem(STORAGE_KEY);")
sub("(Seamless migration from old G7 & G9 keys!)", "")
words = {f"g8-ch{c[0]}": c[9] for c in CHAPTERS}
cut("  const FORK_SIGN_KEYWORDS = ", "\n", "  const FORK_SIGN_KEYWORDS = " + json.dumps(words, ensure_ascii=False) + ";")
sub("    const isG9 = ch.grade === 'g9';\n", "")
sub("(isG9 ? '🍁 ' : '🌸 ') + fk.code", "'☀️ ' + fk.code")

# ---------- 3. 公路和地面 ----------
cut("    // 1) Continuous Seasons Main Avenue", "    function makeBranchLoop(", """    // 夏日主幹道：起點 z=10，終點在海邊
    mainCurve = new THREE.CatmullRomCurve3([
      [0, 10],
      [0.5, -3], [-0.3, -22],      // Ch.1 右
      [-0.9, -32], [0.2, -51],     // Ch.2 左
      [0.8, -62], [-0.2, -91],     // Ch.3 右
      [0.1, BRIDGE_Z],             // 小溪木橋
      [-0.9, -114], [0.3, -149],   // Ch.4 左
      [0.8, -160], [-0.4, -195],   // Ch.5 右
      [-0.9, -206], [0.3, -241],   // Ch.6 左
      [0, -258], [0, END_Z]
    ].map(p => new THREE.Vector3(p[0], 0, p[1])));

""")
cut("    branchCurves['g7-ch1'] = ", "    // Flatten road corridors", "    UNLOCKED_CH_IDS.forEach(id => { branchCurves[id] = makeBranchLoop(id, CHAPTERS[id].stations.length - 1); });\n\n")
sub("new THREE.PlaneGeometry(240, 620, 60, 140)", "new THREE.PlaneGeometry(240, 420, 60, 105)")
sub("vz = gPos.getZ(i) - 230;", "vz = gPos.getZ(i) - 150;")
sub("ground.position.set(0, 0, -230);", "ground.position.set(0, 0, -150);")
sub("const springGrassCol = new THREE.Color(0x78bf7c);", "const grassCol = new THREE.Color(0x7cc95f);")
sub("const autumnGrassCol = new THREE.Color(0xd99b2e);", "const sandCol = new THREE.Color(0xf2d79b);")
sub("        const factor = Math.min(1, (minRoadDist - 9.5) / 13);", "        const factor = Math.min(1, (minRoadDist - 9.5) / 13) * Math.max(0, Math.min(1, (vz - END_Z - 4) / 16)); // 靠海變平")
sub("      // Smooth Spring->Autumn ground blend around z = -196 .. -210!\n      const mix = Math.max(0, Math.min(1, (-196 - vz) / 14));\n      tmpCol.copy(springGrassCol).lerp(autumnGrassCol, mix);",
    "      const mix = Math.max(0, Math.min(1, (END_Z + 14 - vz) / 9)); // 草地 → 沙灘\n      tmpCol.copy(grassCol).lerp(sandCol, mix);")
cut("    // Build Roads (Main Avenue + all 13 Chapter Branches)", "    // Cross-Season Gateway:", """    buildRoadFromCurve(mainCurve, 260, 3.1, 0.08, roadTex, true);
    UNLOCKED_CH_IDS.forEach(id => buildRoadFromCurve(branchCurves[id], CHAPTERS[id].stations.length > 5 ? 104 : 90, 2.85, 0.09, roadTex, true));

""")
cut("    const sakuraTex = makePaperTexture(", "    const waterTex = ")
cut("    // Cross-Season Gateway:", "    // Chapter Fork Gates", "    buildCreekBridge(waterTex, bridgeTex);\n\n")
cut("    // Dual-Season Pop-up Foliage", "    // Retro Travel Explorer Car", """    buildFoliage();

    // 25 個站點模型、祭典攤位、沙灘和海（landmarks.js）
    UNLOCKED_CH_IDS.forEach(id => { stationAnchors[id] = stationAnchors[id] || []; });
    const seaTex = makeWaterStreamTexture(); seaTex.repeat.set(14, 6);
    const landmarkApi = { THREE, paperMat, addStationBase, stationAnchors, animated: animatedLandmarks, car: () => carGroup && carGroup.position,
      mainCurve, bridgeZ: BRIDGE_Z, endZ: END_Z, scene, mountPopUp, addPaperCutEdges, seaTex };
    window.SUMMER_LANDMARKS.stations(landmarkApi);
    UNLOCKED_CH_IDS.forEach(id => buildStationLandmarkMap(id, CHAPTERS[id].stations.length - 1));
    window.SUMMER_LANDMARKS.scenery(landmarkApi);

""")
sub("roadTex, withDashes, theme){", "roadTex, withDashes){")
sub("const curbColor = theme === 'spring' ? 0xe596aa : 0xd9bf8e;", "const curbColor = 0x6cc5d6;")
sub("const dashColor = theme === 'spring' ? 0x4dab9a : 0xcfa974;", "const dashColor = 0xf5b63c;")
sub("'g7-ch1') ensureMapTexture()", "'g8-ch1') ensureMapTexture()")

# ---------- 4. 夏天的顏色和植物 ----------
cut("  const SPRING_SKY = ", "  // Pure-WebGL 2-Pass Tilt-Shift", """  const SKY_COLOR = new THREE.Color(0x9bd9f2);
  const FOG_COLOR = new THREE.Color(0xb9e6f2);
  const HEMI_GROUND = new THREE.Color(0x4a8f86);
  const SUN_COLOR = new THREE.Color(0xfff2c4);
  const FILL_COLOR = new THREE.Color(0x9fe3f0);

""")
sub("SPRING_SKY.clone()", "SKY_COLOR.clone()")
sub("SPRING_FOG.getHex(), 0.0094", "FOG_COLOR.getHex(), 0.0082")
sub("SPRING_HEMI_GROUND.getHex(), 0.50", "HEMI_GROUND.getHex(), 0.56")
sub("SPRING_SUN.getHex()", "SUN_COLOR.getHex()")
sub("SPRING_FILL.getHex()", "FILL_COLOR.getHex()")
cut("  // Storybook Autumn Village Helpers", "  // Hand-Cut 2.5D Layered Cardstock Bush Texture")
cut("  // Warm Radial Diorama Glow Halo Sprite", "  // Automatically attach fine dark hand-cut")
cut("  function makePaperTexture(", "  function makeWaterStreamTexture(")
cut("  function createAutumnBush(", "  // Cross-Season Gateway at z")
cut("  // Cross-Season Gateway at z", "    const stream = new THREE.CatmullRomCurve3([", "  function buildCreekBridge(waterTex, bridgeTex){\n    const Z0 = BRIDGE_Z;\n")
sub("(SEASON_BOUNDARY_T)", "(BRIDGE_T)", 2)
cut("    // Storybook Autumn Village clustered cleanly", "  function buildChapterForks(", "  }\n\n")
sub("ctx.fillStyle = '#4e9699';", "ctx.fillStyle = '#4fc3d9';")
sub("ctx.fillStyle = '#418588';", "ctx.fillStyle = '#3fb2cb';")
sub("""      'autumn-warm': { back: '#b8431e', mid: '#df6b2d', hi: '#f4a93e', dot: '#fff1c8' },
      'autumn-teal': { back: '#375c48', mid: '#4e7d60', hi: '#73a684', dot: '#f5b84b' },
      'spring-blossom': { back: '#4d8f62', mid: '#6eb87f', hi: '#9bd8a4', dot: '#ff9eb8' }""",
    "      'summer': { back: '#3d9152', mid: '#5fbf69', hi: '#97dc83', dot: '#ffe25a' }")
sub("palettes[variant] || palettes['autumn-warm']", "palettes[variant] || palettes['summer']")
sub("makeCutoutBushTexture('spring-blossom')", "makeCutoutBushTexture('summer')")
sub("'sakura': { bark:'#6b4234', barkHi:'#8c5b48', c1:'#e3749a', c2:'#fba5c2', c3:'#ffd4e4', dots:'#fff8fb' }",
    "'leafy':  { bark:'#6b4234', barkHi:'#8c5b48', c1:'#2f8f4e', c2:'#57b865', c3:'#9bdc7a', dots:'#eaffc4' }")
cut("      'maple':  { bark:", "    };\n    const pal = palettes[kind] || palettes['maple'];")
sub("palettes[kind] || palettes['maple']", "palettes[kind] || palettes['leafy']")
sub("kind === 'sakura' || kind === 'pine' ? 0x6ea874 : 0xb8863c", "0x6ea874")
sub("(kind === 'ginkgo')\n          ? [[128,92,56],[82,132,44],[174,132,44],[104,174,40],[152,174,40],[128,144,54]]\n          : [[", "[[")
cut("  function createSakuraTree(", "  function createPaperFlower(")
cut("  function buildDualSeasonFoliage(", "    const allCurves = ", "  function buildFoliage(){\n    const flowerColors = [0xffc928, 0xffffff, 0xff8f6b, 0xffd84a, 0x7fd0f0];\n")
cut("          const isAutumn = pos.z", "          const sc = ")
cut("          let tree;\n", "          tree.rotation.y = ", "          const tree = createSlottedCardTree(((i + (side > 0 ? 1 : 0)) % 3 !== 0) ? 'leafy' : 'pine', sc);\n")
cut("          const dec = isAutumn", "          scene.add(mountPopUp(dec,", "          const dec = createPaperFlower(flowerColors[i % flowerColors.length]);\n")
cut("  /* ===== ALL 22 G7 SPRING LANDMARKS ===== */", "  // Lazy-Loaded Road-Center Textbook Summary Spread")
sub("buildDualSeasonParticles", "buildDriftingParticles", 2)
sub("springPetalsMesh = null, autumnLeavesMesh = null,", "driftMesh = null,")
sub("color: 0xffb7cc, side: THREE.DoubleSide, transparent: true, opacity: 0.88", "color: 0xfff6c8, side: THREE.DoubleSide, transparent: true, opacity: 0.85")
sub("springPetalsMesh = new THREE.InstancedMesh(geoS, matS, count);\n    scene.add(springPetalsMesh);", "driftMesh = new THREE.InstancedMesh(geoS, matS, count);\n    scene.add(driftMesh);")
cut("    const geoA = new THREE.PlaneGeometry(0.28, 0.22);", "    for(let i=0;i<count;i++){")
sub("      autumnLeavesMesh.setColorAt(i, palette[i % palette.length]);\n", "")
sub("    if(autumnLeavesMesh.instanceColor) autumnLeavesMesh.instanceColor.needsUpdate = true;\n    scene.add(autumnLeavesMesh);\n", "")
sub("if(springPetalsMesh && autumnLeavesMesh && dummyObj){", "if(driftMesh && dummyObj){")
sub("""        if(springPetalsMesh.visible) springPetalsMesh.setMatrixAt(i, dummyObj.matrix);
        if(autumnLeavesMesh.visible) autumnLeavesMesh.setMatrixAt(i, dummyObj.matrix);
      }
      if(springPetalsMesh.visible) springPetalsMesh.instanceMatrix.needsUpdate = true;
      if(autumnLeavesMesh.visible) autumnLeavesMesh.instanceMatrix.needsUpdate = true;""",
    """        driftMesh.setMatrixAt(i, dummyObj.matrix);
      }
      driftMesh.instanceMatrix.needsUpdate = true;""")
cut("    // Seamless Spring -> Autumn Atmosphere", "    const navKey = ", """    if(sunLight){
      sunLight.target.position.set(carGroup.position.x, 0, carGroup.position.z);
      sunLight.position.set(carGroup.position.x + 24, 30, carGroup.position.z + 22);
    }
    updatePaperMascots(dt, now);

""")

# 顏色依螢幕上看到的色碼算，夏天的紙張才會鮮豔（四季公路沒有換算，看起來偏粉）
sub("""      color: colorHex,
      roughness: opts.roughness !== undefined""", """      color: new THREE.Color(colorHex).convertSRGBToLinear(),
      roughness: opts.roughness !== undefined""")
sub("new THREE.Color(0x7cc95f)", "new THREE.Color(0x7cc95f).convertSRGBToLinear()")
sub("new THREE.Color(0xf2d79b)", "new THREE.Color(0xf2d79b).convertSRGBToLinear()")
sub("SKY_COLOR = new THREE.Color(0x9bd9f2)", "SKY_COLOR = new THREE.Color(0x9bd9f2).convertSRGBToLinear()")
sub("FOG_COLOR = new THREE.Color(0xb9e6f2)", "FOG_COLOR = new THREE.Color(0xb9e6f2).convertSRGBToLinear()")

# ---------- 5. 主幹道只有四季公路的一半長，主幹道上的 t 值大約加倍 ----------
sub("const step = onMain ? 0.022 : 0.08;", "const step = onMain ? 0.042 : 0.08;")
sub("drive.road === 'main' ? 0.14 : 0.24", "drive.road === 'main' ? 0.26 : 0.24")
sub("drive.road === 'main' ? 0.56 : 1.3", "drive.road === 'main' ? 1.05 : 1.3")
sub("drive.speed = Math.min(0.045, drive.speed * 0.45);", "drive.speed = Math.min(0.08, drive.speed * 0.8);")
sub("if(bestD < 0.022) newFork = bestI;", "if(bestD < 0.032) newFork = bestI;")
sub("(drive.road === 'main' ? 180 : 65)", "(drive.road === 'main' ? 95 : 65)")
sub("(drive.road === 'main' ? 190 : 110)", "(drive.road === 'main' ? 100 : 110)")
sub("Math.abs(drive.t - ch.forkT) > 0.05){", "Math.abs(drive.t - ch.forkT) > 0.1){")
sub("ch.forkT - 0.015)", "ch.forkT - 0.03)")
sub("ch.mergeT + 0.018)", "ch.mergeT + 0.03)")
sub("decorateCurve(mainCurve, 84,", "decorateCurve(mainCurve, 48,")
sub("Math.abs(p.z - SEASON_BOUNDARY_Z) < 11) return true;", "Math.abs(p.z - BRIDGE_Z) < 11 || p.z < END_Z + 14) return true;")
sub("Math.abs(u - fk.t) < 0.025", "Math.abs(u - fk.t) < 0.045")
sub("mergeT) < 0.022", "mergeT) < 0.04")

# ---------- 6. 導覽、學習面板、搜尋 ----------
sub("let activeSeason = 'g7'; // 'g7' (Spring) or 'g9' (Autumn)", "let activeSeason = 'g8';")
sub("  let lastSeasonSign = 'g7';\n", "")
sub("let activeChId = 'g7-ch1';", "let activeChId = 'g8-ch1';")
cut("  function jumpToSeason(grade){", "  function updateLoop(", """  function jumpToStart(){
    closeDrawer();
    drive.autoQueue = [];
    drive.road = 'main';
    drive.t = 0.012;
    drive.lateral = 0;
    drive.speed = 0;
    showToast('☀️ 回到公路起點');
    renderTopNav();
  }

""")
sub("      jumpToSeason(activeSeason);", "      jumpToStart();")
sub("    activeSeason = ch.grade;\n    lastSeasonSign = ch.grade;\n", "")
sub("        activeSeason = CHAPTERS[chId].grade; lastSeasonSign = activeSeason; lastNavKey = null;", "        lastNavKey = null;")
cut("      if(activeSeason === 'g7'){", "    } else if(activeCh){", """      const pct = drive.t * 100;
      document.getElementById('road-fill').style.width = pct.toFixed(1) + '%';
      document.getElementById('road-zone').textContent = newFork >= 0 ? CHAPTER_FORKS[newFork].code : '☀️ 夏日主幹道';
      document.getElementById('road-dist').textContent = 'Ch.1～6 → 🏖️';
      rdots.forEach((dot, i)=>{
        const fk = CHAPTER_FORKS[i];
        if(!fk){ dot.style.display = 'none'; return; }
        dot.style.display = '';
        dot.style.left = (fk.t * 100).toFixed(1) + '%';
        dot.classList.toggle('reached', drive.t >= fk.t - 0.03);
        dot.classList.toggle('current', i === newFork);
      });
""")
sub("(activeCh.grade === 'g7' ? '🌸 七上 ' : '🍁 九上 ') + activeCh.code", "'☀️ 八上 ' + activeCh.code")
cut("""      html += '<button class="st-btn season-g7' + (""", "      ids.forEach(chId=>{", """      UNLOCKED_CH_IDS.forEach(chId=>{""")
sub("UNLOCKED_CH_IDS.forEach(chId=>{      ids.forEach(chId=>{", "UNLOCKED_CH_IDS.forEach(chId=>{")
cut("      const otherGrade = ch.grade", "    }\n\n    nav.innerHTML = html;", "")
sub("    }\n\n    nav.innerHTML = html;", """    }
    if(drive.road === 'main') html += '<span class="season-sep" aria-hidden="true"></span><a class="st-btn season-g8" href="../seasons-road/"><span>🌸🍁 七上．九上</span></a>';

    nav.innerHTML = html;""")
sub("        if(btn.dataset.season){ jumpToSeason(btn.dataset.season); return; }\n", "")
sub("nav.querySelectorAll('.st-btn').forEach(btn=>{", "nav.querySelectorAll('button.st-btn').forEach(btn=>{")
sub("🗺️ 原版課本統整", "🗺️ 章節統整")
sub("ch.grade === 'g7' ? 'G7 自然講義' : 'G9 自然講義'", "'G8 自然講義'")
sub("ch.grade === 'g7' ? '1 上課本 ' : '3 上課本 '", "'2 上課本 '")
sub("<p><b>📖 課本定義：</b>' + escapeHtml(k.def) + '</p><p><b>🌿 舉例與對照：</b>' + escapeHtml(k.example) + '</p><p><b>📌 重點提醒：</b>' + escapeHtml(k.tip) + '</p></details>'",
    "<p>' + escapeHtml(k.def) + '</p></details>'")
cut("    if(activeSearchFilter === 'grade-g7')", "\n\n    chList.forEach", "    if(activeSearchFilter !== 'all') chList = [activeSearchFilter];")
sub("按 ← / → 或倒車返回「四季主幹道」", "按 ← / → 或倒車回主幹道")
sub("路中央章節統整圖：按 ←/→ 放大檢視，或繼續前進回主幹道", "點一下放大章節統整圖")
sub("四季主幹道", "夏日主幹道", 3)
cut("  // Support Direct URL Parameters:", "    if(paramCh &&", """  // 網址可以直接指定章節：?ch=g8-ch1 ～ g8-ch6
  try{
    const paramCh = new URLSearchParams(window.location.search).get('ch');
""")
cut("    } else if(paramSeason === 'g9'", "  }catch(e){}\n\n  renderTopNav();", "    }\n")

# 手機直拿時畫面窄，鏡頭往站點那側多偏一點，模型才不會被切掉
sub("(activeCh.stations[closestStationIdx].side || 0) * 1.15;", "(activeCh.stations[closestStationIdx].side || 0) * (camera.aspect < 0.8 ? 3.4 : 1.15);")
sub("new THREE.PlaneGeometry(0.24, 0.16)", "new THREE.PlaneGeometry(0.13, 0.09)")

# 畫面上直接看到的句子都控制在 15 字以內
sub("<div class=\"search-item-desc\">' + escapeHtml(g.text)", "<div class=\"search-item-desc\">' + escapeHtml(g.s || g.text)")
sub("<div class=\"search-item-desc\">' + escapeHtml(k.def)", "<div class=\"search-item-desc\">' + escapeHtml(k.ds || k.def)")
sub("showToast(ch.emoji + ' ' + turnDir + '進入「' + ch.subjectLabel + ch.title + '」支線！');", "showToast(ch.emoji + ' ' + turnDir + '：' + ch.code + ' ' + ch.short);")
sub("showToast(ch.emoji + ' 前往「' + ch.subjectLabel + ch.title + '」支線！');", "showToast(ch.emoji + ' 前往 ' + ch.code + ' ' + ch.short);")
sub("showToast('🛣️ 已從 ' + ch.code + ' 支線匯回主幹道！（' + ch.nextHint + '）');", "showToast('🛣️ ' + ch.nextHint);")
sub("'按 → 或點 ▶ 轉入「' + ch.title + '（' + firstCode + '～' + lastSec + '）」'", "'點 ▶ 轉入「' + ch.short + '」'")
sub("'按 ← 或點 ◀ 轉入「' + ch.title + '（' + firstCode + '～' + lastSec + '）」'", "'點 ◀ 轉入「' + ch.short + '」'")
sub("      const firstCode = ch.stations[0].code;\n      const lastSec = ch.stations[ch.stations.length - 2].code;\n", "")
sub("'按 ← / → 或點 ◀ ▶ 進入「' + st.short + '」'", "'點 ◀ ▶ 看「' + st.short + '」'")
sub("按 ← / → 或倒車回主幹道", "點 ◀ ▶ 回主幹道")

sub("showToast('🗺️ 正在開往路中央的 ' + ch.subjectLabel + ch.code + ' 統整地圖！');", "showToast('🗺️ 開往 ' + ch.code + ' 統整圖');")
sub("👆 點圖片可開啟全螢幕縮放檢視；橫向滑動或點上方分區鈕可局部放大細看", "👆 點圖放大，可左右滑")
sub("🎯 已勾選學習目標！（進度自動儲存）", "🎯 完成一個學習目標！")
sub("答對了！可以順手把這條學習目標打勾喔 ✓", "答對了！把目標打勾吧 ✓")

# ---------- 選車：車身放在 cars.js，選好的車記在 state.car ----------
cut("  function buildPaperCar(){", "  function buildDriftingParticles(){", """  const carApi = { get THREE(){ return THREE; }, paperMat, addPaperCutEdges };
  function buildPaperCar(){
    carGroup = new THREE.Group();
    scene.add(carGroup);
    setCar(state.car);
  }
  function setCar(id){
    const car = window.SUMMER_CARS.get(id);
    state.car = car.id;
    document.getElementById('btn-car').setAttribute('aria-label', '換車，現在是' + car.name);
    if(!carGroup) return;
    carGroup.traverse(o => { if(o.geometry) o.geometry.dispose(); });
    carGroup.clear();
    carBodyMesh = new THREE.Group();
    carGroup.add(carBodyMesh);
    wheelMeshes = window.SUMMER_CARS.build(car.id, carApi, carGroup, carBodyMesh);
    addPaperCutEdges(carGroup, 24);
  }
  let carPhotos = null;
  function openGarage(){
    if(!carPhotos){
      carPhotos = {};
      try{ if(typeof THREE !== 'undefined') carPhotos = window.SUMMER_CARS.photos(carApi); }catch(e){}
    }
    document.getElementById('car-list').innerHTML = window.SUMMER_CARS.LIST.map(c =>
      '<button type="button" class="car-card" data-car="' + c.id + '" aria-pressed="' + (c.id === state.car) + '">'
      + (carPhotos[c.id] ? '<img src="' + carPhotos[c.id] + '" alt="">' : '<span class="car-ph">🚗</span>') + '<b>' + c.name + '</b></button>').join('');
    document.getElementById('garage').classList.add('open');
    document.querySelector('.car-card[aria-pressed="true"]').focus();
  }
  function closeGarage(){ document.getElementById('garage').classList.remove('open'); }

""")
sub("    if(carGroup) addPaperCutEdges(carGroup, 24);\n", "")
sub("mapViewedByCh:{}, welcomed:false };", "mapViewedByCh:{}, welcomed:false, car:'jeep' };")
sub("        base.welcomed = !!parsed.welcomed;", "        base.welcomed = !!parsed.welcomed;\n        if(parsed.car) base.car = parsed.car;")
sub('    <button class="hud-btn dof-pill on" id="btn-dof"', '    <button class="hud-btn dof-pill" id="btn-car" type="button" title="換一台車">🚗<span>換車</span></button>\n    <button class="hud-btn dof-pill on" id="btn-dof"')
sub("🚗 出發去海邊</button>", '🚗 出發去海邊</button>\n      <button class="btn-pick" id="btn-pick" type="button">🎨 先選一台車</button>')
sub("<!-- In-page Toast -->", """<!-- 選車 -->
<div id="garage" role="dialog" aria-modal="true" aria-labelledby="garage-title">
  <div class="garage-box">
    <div class="garage-head"><h2 id="garage-title">🎨 選一台車</h2><button class="icon-close" id="btn-close-garage" type="button" aria-label="關閉選車">✕</button></div>
    <div class="car-list" id="car-list"></div>
  </div>
</div>

<!-- In-page Toast -->""")
sub("/* Season Switcher Pills", """/* 選車 */
#garage{position:fixed;inset:0;z-index:400;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(14,30,36,.62)}
#garage.open{display:flex}
.garage-box{width:min(620px,100%);max-height:calc(100dvh - 32px);overflow:auto;background:var(--panel);border:1px solid var(--line-hover);border-radius:20px;padding:16px}
.garage-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:12px}
.garage-head h2{margin:0;font-size:20px;color:var(--ink)}
.car-list{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
@media(max-width:520px){.car-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
.car-card{display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 6px 10px;border-radius:14px;border:3px solid transparent;background:linear-gradient(#bfe8f4 55%,#a5dc86 55%) border-box;color:#1d3a2a;font:inherit;cursor:pointer}
.car-card img{width:100%;aspect-ratio:7/5;object-fit:contain}
.car-card .car-ph{font-size:52px}
.car-card b{font-size:16px}
.car-card[aria-pressed="true"]{border-color:var(--gold)}
.car-card:focus-visible{outline:3px solid #fff;outline-offset:2px}
.w-actions{flex-wrap:wrap;gap:8px}
.btn-pick{width:100%;min-height:44px;border-radius:10px;border:1.5px solid var(--gold);background:transparent;color:var(--gold);font:inherit;font-weight:700;cursor:pointer}

/* Season Switcher Pills""")
sub("  window.addEventListener('keydown', (e)=>{\n", """  document.getElementById('btn-car').addEventListener('click', openGarage);
  document.getElementById('btn-pick').addEventListener('click', openGarage);
  document.getElementById('btn-close-garage').addEventListener('click', closeGarage);
  document.getElementById('garage').addEventListener('click', (e)=>{
    if(e.target.id === 'garage'){ closeGarage(); return; }
    const card = e.target.closest('[data-car]');
    if(!card) return;
    setCar(card.dataset.car);
    state.welcomed = true; saveState();
    welcomeCard.classList.add('hidden');
    closeGarage();
    showToast('🚗 換成' + window.SUMMER_CARS.get(state.car).name + '！');
  });

  window.addEventListener('keydown', (e)=>{
    if(document.getElementById('garage').classList.contains('open')){ if(e.key === 'Escape') closeGarage(); return; }
""")

sub("scrollbar-width:none;justify-content:center;gap:3px", "scrollbar-width:none;justify-content:safe center;gap:3px")  # 放不下時從頭顯示，Ch.1 才不會被切掉

# ---------- 7. 最後檢查：不能留下七上、九上或已刪掉的東西 ----------
allowed = html.replace("🌸🍁 七上．九上", "")
for bad in ["七上", "九上", "四季主", "'g7", "'g9", "G7_", "G9_", "SEASON_BOUNDARY", "SPRING_", "AUTUMN_", "jumpToSeason",
            "lastSeasonSign", "autumnLeavesMesh", "springPetalsMesh", "sakuraTex", "createLampPost", "createWarmGlowSprite", "13 章"]:
    if bad in allowed:
        i = allowed.index(bad)
        fail(f"產生的頁面還留著「{bad}」：…{allowed[max(0, i - 60):i + 60]!r}…")

OUT.write_text(html, encoding="utf-8")
print(f"✓ {OUT.relative_to(ROOT)}（{len(html.encode()) // 1024} KB）")
