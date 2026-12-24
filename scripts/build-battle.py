#!/usr/bin/env python3
"""用八下對戰群島的引擎，產生其他學期的對戰頁和島嶼自習所。

八下的 play/g8-2-battle/index.html 是「引擎」：介面、連線、自己練習都在裡面。
這支程式把引擎裡的八下題庫、島嶼名稱和標題換成 data/battle/<學期>.json 的內容，
輸出到 play/<學期>-battle/index.html。
同時把所有學期的題庫登記到引擎的 EXTRA_BANKS，並由引擎重新產生 practice/index.html（島嶼自習所），
讓自習所也列出這些學期。

八下引擎改版（例如新介面）之後，重新執行一次，其他學期就會跟著更新：

    python3 scripts/build-battle.py            # 產生所有 data/battle/*.json
    python3 scripts/build-battle.py g7-1       # 只產生七上

只要引擎裡某個要替換的地方找不到，程式就會停下來並說明，不會產生壞掉的頁面。
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ENGINE = ROOT / "play" / "g8-2-battle" / "index.html"
SITE = "https://bean1103.github.io/ahao-science/"


def js(v):
    return json.dumps(v, ensure_ascii=False)


def build(slug):
    bank = json.loads((ROOT / "data" / "battle" / f"{slug}.json").read_text(encoding="utf-8"))
    html = ENGINE.read_text(encoding="utf-8")
    # 題號就是陣列順序；拿掉題目時，後面的題目用 k 保留原題號，學生的練習紀錄和錯題本才不會錯位
    qs = [dict(q, id=q.get("k", i)) for i, q in enumerate(bank["questions"])]
    bid, short = bank["id"], bank["short"]

    def sub(pattern, repl, count_min=1, flags=0, literal=True):
        nonlocal html
        if literal:
            n = html.count(pattern)
            html = html.replace(pattern, repl)
        else:
            html, n = re.subn(pattern, lambda m: repl, html, flags=flags)
        if n < count_min:
            sys.exit(f"[{slug}] 引擎裡找不到要替換的內容：{pattern[:60]!r}（引擎可能改版了，請更新 build-battle.py）")
        return n

    # 題庫與島嶼
    sub(r"^var QUESTIONS = \[.*\];$", f"var QUESTIONS = {js(qs)};", flags=re.M, literal=False)
    sub(r"^var ISLANDS=\[\n.*?\n\];$", "var ISLANDS=" + js(bank["islands"]) + ";", flags=re.M | re.S, literal=False)

    # 設定區
    sub('var JOIN_URL = "' + SITE + 'play/g8-2-battle/";', f'var JOIN_URL = "{SITE}play/{slug}-battle/";')

    # 內建題庫的代號（也用來分開每個學期在瀏覽器裡的練習紀錄與錯題本）
    sub("'g8b'", f"'{bid}'", count_min=5)
    sub("bank=g8b", f"bank={bid}", count_min=0)

    # 標題與文字
    sub("八下自然 對戰群島", bank["title"], count_min=3)
    sub("八下自然（內建）", bank["name"])
    sub("八下自然（我的版本）", f"{short}自然（我的版本）")
    sub("g:'8-2'", f"g:'{bank['sem']}'")
    sub("S[0]==='8-2'", f"S[0]==='{bank['sem']}'")
    sub(re.escape("阿豪老師的平板即時對戰｜六座島、256 題，全班一起搶答！"), bank["sub"], count_min=2, literal=False)
    sub("內建八下題庫", f"內建{short}題庫", count_min=2)
    sub("內建的八下題庫", f"內建的{short}題庫")

    out = ROOT / "play" / f"{slug}-battle" / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")
    left = [m.start() for m in re.finditer("八下", html)]
    print(f"{slug}: {len(qs)} 題、{len(bank['islands'])} 座島 → {out.relative_to(ROOT)}"
          + (f"（還有 {len(left)} 處「八下」字樣，多半是年級選單，請確認）" if left else ""))


def register_and_study():
    """把 data/battle/*.json 登記到引擎的 EXTRA_BANKS，再由引擎產生島嶼自習所。"""
    extras = []
    for p in sorted((ROOT / "data" / "battle").glob("*.json")):
        b = json.loads(p.read_text(encoding="utf-8"))
        extras.append({"id": b["id"], "name": b["name"], "g": b["sem"], "n": len(b["questions"]),
                       "src": f"data/battle/{p.name}"})
    html = ENGINE.read_text(encoding="utf-8")
    html, n = re.subn(r"^var EXTRA_BANKS = .*;$", lambda m: "var EXTRA_BANKS = " + js(extras) + ";", html, flags=re.M)
    if n != 1:
        sys.exit("引擎裡找不到 var EXTRA_BANKS 這一行")
    ENGINE.write_text(html, encoding="utf-8")
    study = html.replace("<title>八下自然 對戰群島</title>", "<title>島嶼自習所｜阿豪自然</title>", 1)
    study, n = re.subn(r'^var MODE = "battle";$', 'var MODE = "study";', study, flags=re.M)
    if n != 1 or "島嶼自習所｜阿豪自然" not in study:
        sys.exit("無法由引擎產生 practice/index.html")
    (ROOT / "practice" / "index.html").write_text(study, encoding="utf-8")
    print(f"自習所：登記 {len(extras)} 份其他學期題庫 → practice/index.html")


if __name__ == "__main__":
    register_and_study()
    slugs = sys.argv[1:] or sorted(p.stem for p in (ROOT / "data" / "battle").glob("*.json"))
    for s in slugs:
        build(s)
