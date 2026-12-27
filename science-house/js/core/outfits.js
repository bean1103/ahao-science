/**
 * outfits.js｜街町上自己的人物：選衣服和髮型，選好記在這台裝置
 * 走路圖 img/town/me/<衣服>-<髮型>.webp、正面照 me/photos.webp 由 scripts/town/outfits.py 產生，順序要和那邊的 OUTFITS 一樣
 */
(function (global) {
  const SH = (global.ScienceHouse = global.ScienceHouse || {});
  const KEY = "ahao_science_house_outfit_v1";
  const LIST = [
    ["uniform", "制服"],
    ["skirt", "裙裝制服"],
    ["lab", "實驗衣"],
    ["sport", "運動服"],
    ["rain", "雨衣"],
    ["explorer", "探險裝"],
    ["maker", "工匠裝"],
    ["space", "太空衣"],
  ].map(([id, name], i) => ({ id, name, i }));
  const HAIR = [
    ["short", "短髮"],
    ["pony", "辮子"],
  ].map(([id, name], i) => ({ id, name, i }));

  const pick = (list, id) => list.find((x) => x.id === id) || list[0];
  let saved = {};
  try {
    saved = JSON.parse(global.localStorage.getItem(KEY)) || {};
  } catch (_) {
    // 無痕模式：這次照樣能換，只是不會記住
  }
  const now = { wear: pick(LIST, saved.wear), hair: pick(HAIR, saved.hair) };

  function change(part, item) {
    now[part] = item;
    try {
      global.localStorage.setItem(KEY, JSON.stringify({ wear: now.wear.id, hair: now.hair.id }));
    } catch (_) {
      // 同上
    }
    refresh();
  }

  const photo = (el, wear, hair) => (el.style.backgroundPosition = `${(wear.i / (LIST.length - 1)) * 100}% ${hair.i * 100}%`);
  let refresh = () => {};

  function init() {
    const btn = document.getElementById("btnOutfit");
    const overlay = document.getElementById("outfitOverlay");
    const choice = (box, item, part, html) => {
      const b = document.createElement("button");
      b.type = "button";
      b.innerHTML = html;
      b.addEventListener("click", () => change(part, item));
      box.appendChild(b);
      return { b, item, part };
    };
    const hairs = HAIR.map((h) => choice(document.getElementById("outfitHair"), h, "hair", h.name));
    const wears = LIST.map((w) => choice(document.getElementById("outfitGrid"), w, "wear", `<span class="outfit-photo"></span>${w.name}`));
    refresh = () => {
      photo(btn.querySelector(".outfit-photo"), now.wear, now.hair);
      wears.forEach(({ b, item }) => photo(b.querySelector(".outfit-photo"), item, now.hair));
      hairs.concat(wears).forEach(({ b, item, part }) => b.setAttribute("aria-pressed", String(now[part] === item)));
    };
    refresh();

    const close = () => overlay.classList.add("hidden");
    btn.addEventListener("click", () => overlay.classList.remove("hidden"));
    ["closeOutfit", "outfitDone"].forEach((id) => document.getElementById(id).addEventListener("click", close));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
    global.addEventListener("keydown", (e) => {
      if (e.code === "Escape") close();
    });
  }
  global.addEventListener("DOMContentLoaded", init);

  SH.Outfits = {
    /** 目前這身打扮的走路圖（img/town/ 底下的檔名） */
    sheet: () => `me/${now.wear.id}-${now.hair.id}`,
  };
})(window);
