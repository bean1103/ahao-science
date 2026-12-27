# 探究實作屋街町底圖

`science-house/img/town/` 的圖都由這裡的程式算出來（Blender 的 Python 套件 `bpy`，沒有用外部素材）。

- `core.py`：形狀、材質、相機、燈光
- `props.py`：人物、燈籠、植栽、實驗器材
- `town.py`：六棟房子裡面的擺設、街道、背景民宅。`land` 是橫式，`port` 是直式
- `sprites.py`：會走路的人（8 個方向）；`icons.py`：門牌上的小圖示
- `outfits.py`：學生自己的人物，8 套衣服 × 2 種髮型（名稱在 `science-house/js/core/outfits.js`）
- `pack.py`：轉成 webp，並產生 `science-house/js/core/townData.js`

改完執行 `scripts/town/build.sh`（四核心電腦約半小時）。先看草稿：`python town.py land 24 20 /tmp/land`，不到一分鐘。

某一冊完工時，把 `town.py` 裡對應的 `build_*` 換成完工的擺設再重算即可；門牌上的「建造中」會自己變成星星進度。
相機角度（`AZ`、`EL`）改了，`science-house/js/core/town.js` 開頭的角度也要一起改。
