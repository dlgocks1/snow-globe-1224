(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.KujiArt = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const FONT = "'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif";

  function starPath(cx, cy, outer, inner) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (-90 + i * 36) * (Math.PI / 180);
      pts.push((cx + r * Math.cos(a)).toFixed(2) + " " + (cy + r * Math.sin(a)).toFixed(2));
    }
    return "M" + pts.join("L") + "Z";
  }

  function sparkle(x, y, s, fill) {
    return '<path d="M' + x + " " + (y - s) + "Q" + x + " " + y + " " + (x + s) + " " + y + "Q" + x + " " + y + " " + x + " " + (y + s) +
      "Q" + x + " " + y + " " + (x - s) + " " + y + "Q" + x + " " + y + " " + x + " " + (y - s) + 'Z" fill="' + fill + '"/>';
  }

  function frame(id, bg0, bg1, body) {
    return '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">' +
      '<defs><radialGradient id="bg' + id + '" cx="50%" cy="38%" r="80%"><stop offset="0" stop-color="' + bg0 + '"/><stop offset="1" stop-color="' + bg1 + '"/></radialGradient></defs>' +
      '<rect width="400" height="300" fill="url(#bg' + id + ')"/>' + body + "</svg>";
  }

  const shadow = '<ellipse cx="200" cy="262" rx="120" ry="12" fill="#3a2a1c" opacity=".16"/>';

  function gift() {
    const bow = '<path d="M200 118C170 60 112 74 136 112C150 130 186 124 200 118Z" fill="#e8c26a" stroke="#b98a2e" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M200 118C230 60 288 74 264 112C250 130 214 124 200 118Z" fill="#e8c26a" stroke="#b98a2e" stroke-width="3" stroke-linejoin="round"/>' +
      '<path d="M150 104C160 92 178 96 192 114" fill="none" stroke="#fff3c9" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
      '<path d="M250 104C240 92 222 96 208 114" fill="none" stroke="#fff3c9" stroke-width="3" stroke-linecap="round" opacity=".8"/>' +
      '<circle cx="200" cy="122" r="13" fill="#f3d58a" stroke="#b98a2e" stroke-width="3"/>';
    return frame("gift", "#fff6e0", "#f1d6b4", shadow +
      '<rect x="108" y="148" width="184" height="108" rx="7" fill="#b4233f"/>' +
      '<rect x="248" y="148" width="44" height="108" rx="7" fill="#8f1a31"/>' +
      '<rect x="96" y="124" width="208" height="38" rx="7" fill="#cc3550"/>' +
      '<rect x="96" y="124" width="208" height="10" rx="5" fill="#e0647b" opacity=".6"/>' +
      '<rect x="186" y="124" width="28" height="132" fill="#e8c26a"/>' +
      '<rect x="186" y="124" width="9" height="132" fill="#f6dc9a" opacity=".8"/>' + bow +
      sparkle(72, 80, 14, "#e8c26a") + sparkle(330, 70, 11, "#cc3550") + sparkle(344, 168, 9, "#e8c26a") + sparkle(60, 190, 8, "#cc3550"));
  }

  function voucher() {
    return frame("voucher", "#fff7e2", "#f0dca6", shadow.replace('cy="262"', 'cy="248"') +
      '<g transform="rotate(-4 200 150)">' +
      '<path d="M56 86H344V132A16 16 0 0 0 344 164V210H56V164A16 16 0 0 0 56 132Z" fill="#fffaf0" stroke="#b98a2e" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M66 96H334V126A24 24 0 0 0 334 170V200H66V170A24 24 0 0 0 66 126Z" fill="none" stroke="#e8c26a" stroke-width="2" stroke-dasharray="3 5"/>' +
      '<path d="M262 94V202" stroke="#b98a2e" stroke-width="3" stroke-dasharray="4 7"/>' +
      '<circle cx="146" cy="148" r="46" fill="#fff" stroke="#b4233f" stroke-width="5"/>' +
      '<circle cx="146" cy="148" r="30" fill="none" stroke="#e8c26a" stroke-width="4"/>' +
      '<path d="M88 112V184M80 112V134A8 8 0 0 0 96 134V112M88 134V184" stroke="#6b4a2e" stroke-width="5" stroke-linecap="round" fill="none"/>' +
      '<path d="M204 112C192 124 192 146 204 154V184M204 112V184" stroke="#6b4a2e" stroke-width="5" stroke-linecap="round" fill="none"/>' +
      '<text x="303" y="140" text-anchor="middle" font-family="' + FONT + '" font-weight="800" font-size="24" fill="#b4233f">이용권</text>' +
      '<path d="' + starPath(303, 168, 11, 4.6) + '" fill="#e8c26a" stroke="#b98a2e" stroke-width="2" stroke-linejoin="round"/>' +
      "</g>" + sparkle(60, 56, 12, "#b4233f") + sparkle(346, 52, 10, "#e8c26a") + sparkle(332, 254, 8, "#b4233f"));
  }

  function keyring() {
    let chain = "";
    [88, 106, 124].forEach((y, i) => {
      chain += '<ellipse cx="200" cy="' + y + '" rx="' + (i % 2 ? 6 : 9) + '" ry="' + (i % 2 ? 11 : 8) + '" fill="none" stroke="#9aa3a8" stroke-width="4"/>';
    });
    return frame("keyring", "#f4f0ff", "#d9d4ee", shadow +
      '<circle cx="200" cy="52" r="30" fill="none" stroke="#7d868c" stroke-width="9"/>' +
      '<circle cx="200" cy="52" r="30" fill="none" stroke="#d4dadd" stroke-width="3" stroke-dasharray="30 160" stroke-dashoffset="-20"/>' + chain +
      '<circle cx="200" cy="140" r="8" fill="#9aa3a8"/><circle cx="200" cy="140" r="4" fill="#f4f0ff"/>' +
      '<path d="' + starPath(200, 204, 66, 29) + '" fill="#e8c26a" stroke="#b98a2e" stroke-width="5" stroke-linejoin="round"/>' +
      '<path d="' + starPath(200, 204, 44, 19) + '" fill="#f6dc9a"/>' +
      '<path d="M170 188C176 172 190 164 198 160" fill="none" stroke="#fff8dd" stroke-width="5" stroke-linecap="round" opacity=".9"/>' +
      sparkle(88, 100, 13, "#b4233f") + sparkle(318, 120, 10, "#e8c26a") + sparkle(312, 232, 12, "#b4233f") + sparkle(80, 224, 8, "#e8c26a"));
  }

  function snack() {
    return frame("snack", "#fff5df", "#f6d9a6", shadow +
      '<path d="M112 70L124 60L136 70L148 60L160 70L172 60L184 70L196 60L208 70L220 60L232 70L244 60L256 70L268 60L280 70L288 78L276 252Q200 266 124 252L112 78Z" fill="#e0612e" stroke="#a63f17" stroke-width="4" stroke-linejoin="round"/>' +
      '<path d="M112 70H288V92H112Z" fill="#f08a52" opacity=".7"/>' +
      '<path d="M124 120L276 150V190L124 160Z" fill="#fff0cf" opacity=".95"/>' +
      '<path d="M124 190L276 220V240L124 210Z" fill="#fff0cf" opacity=".55"/>' +
      '<path d="' + starPath(200, 154, 28, 12) + '" fill="#e8c26a" stroke="#b98a2e" stroke-width="3" stroke-linejoin="round" transform="rotate(8 200 154)"/>' +
      '<circle cx="330" cy="226" r="14" fill="#e9b158"/><circle cx="324" cy="222" r="4" fill="#f6d089"/><circle cx="352" cy="204" r="10" fill="#e9b158"/><circle cx="72" cy="214" r="12" fill="#e9b158"/><circle cx="76" cy="210" r="3.5" fill="#f6d089"/>' +
      sparkle(86, 96, 12, "#b4233f") + sparkle(326, 90, 11, "#e8c26a") + sparkle(60, 150, 7, "#e8c26a"));
  }

  function jelly() {
    const wrapped = (cx, cy, rot, body, shine) =>
      '<g transform="rotate(' + rot + " " + cx + " " + cy + ')">' +
      '<path d="M' + (cx - 74) + " " + (cy - 20) + "L" + (cx - 46) + " " + cy + "L" + (cx - 74) + " " + (cy + 20) + 'Z" fill="' + body + '" opacity=".75"/>' +
      '<path d="M' + (cx + 74) + " " + (cy - 20) + "L" + (cx + 46) + " " + cy + "L" + (cx + 74) + " " + (cy + 20) + 'Z" fill="' + body + '" opacity=".75"/>' +
      '<rect x="' + (cx - 52) + '" y="' + (cy - 30) + '" width="104" height="60" rx="30" fill="' + body + '"/>' +
      '<rect x="' + (cx - 40) + '" y="' + (cy - 22) + '" width="60" height="10" rx="5" fill="' + shine + '" opacity=".75"/></g>';
    const gummy = (x, y, r, c) =>
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/><ellipse cx="' + (x - r * 0.35) + '" cy="' + (y - r * 0.4) + '" rx="' + r * 0.35 + '" ry="' + r * 0.2 + '" fill="#fff" opacity=".6"/>';
    return frame("jelly", "#fff1f6", "#f6cfe0", shadow +
      wrapped(150, 120, -12, "#d9467a", "#ffd3e3") + wrapped(250, 178, 10, "#4ba66b", "#d4f5de") + wrapped(140, 214, 4, "#e8a53a", "#fff0c2") +
      gummy(320, 112, 20, "#7b5bc4") + gummy(344, 150, 15, "#d9467a") + gummy(310, 236, 18, "#e8a53a") + gummy(78, 160, 14, "#4ba66b") +
      sparkle(86, 70, 12, "#b4233f") + sparkle(330, 52, 10, "#e8c26a") + sparkle(60, 250, 8, "#e8c26a"));
  }

  function popcorn() {
    const puff = (x, y, r) =>
      '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#fff6d8" stroke="#e4c97a" stroke-width="2"/>' +
      '<circle cx="' + (x - r * 0.3) + '" cy="' + (y - r * 0.3) + '" r="' + r * 0.4 + '" fill="#fffdf0"/>';
    let stripes = "";
    for (let i = 0; i < 6; i++) stripes += '<rect x="' + (102 + i * 33) + '" y="130" width="17" height="130" fill="#fff6e6"/>';
    return frame("popcorn", "#fff6e0", "#f0d2a0", shadow +
      puff(130, 112, 22) + puff(168, 92, 24) + puff(208, 84, 26) + puff(250, 94, 23) + puff(284, 114, 21) + puff(150, 130, 20) + puff(190, 120, 22) + puff(232, 122, 21) + puff(266, 138, 17) + puff(112, 138, 15) +
      '<clipPath id="bucketClip"><path d="M96 130H304L284 258Q200 270 116 258Z"/></clipPath>' +
      '<path d="M96 130H304L284 258Q200 270 116 258Z" fill="#b4233f"/>' +
      '<g clip-path="url(#bucketClip)">' + stripes + '<rect x="96" y="226" width="208" height="44" fill="#000" opacity=".1"/></g>' +
      '<path d="M96 130H304L284 258Q200 270 116 258Z" fill="none" stroke="#7a1229" stroke-width="4" stroke-linejoin="round"/>' +
      '<rect x="88" y="120" width="224" height="20" rx="8" fill="#e8c26a" stroke="#b98a2e" stroke-width="3"/>' +
      '<rect x="98" y="125" width="80" height="5" rx="2.5" fill="#fff3c9" opacity=".8"/>' +
      sparkle(66, 72, 13, "#b4233f") + sparkle(338, 60, 12, "#e8c26a") + sparkle(348, 188, 8, "#b4233f"));
  }

  const BUILDERS = { gift, voucher, keyring, snack, jelly, popcorn };

  function svg(art) {
    return (BUILDERS[art] || BUILDERS.gift)();
  }

  function dataUrl(art) {
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(art));
  }

  function tree() {
    const light = (x, y, c, d) => '<circle class="bulb" cx="' + x + '" cy="' + y + '" r="3.6" fill="' + c + '" style="animation-delay:' + d + 's"/>';
    const ball = (x, y, c) =>
      '<circle cx="' + x + '" cy="' + y + '" r="6.5" fill="' + c + '"/><circle cx="' + (x - 2) + '" cy="' + (y - 2.2) + '" r="1.8" fill="#fff" opacity=".7"/>';
    return '<svg class="tree-svg" viewBox="0 0 200 270" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">' +
      '<ellipse cx="100" cy="252" rx="86" ry="11" fill="#f4eee0" opacity=".85"/>' +
      '<rect x="90" y="214" width="20" height="34" rx="2" fill="#5a3a22"/>' +
      '<g stroke-linejoin="round" stroke-width="7" stroke="#164634">' +
      '<polygon points="100,92 28,214 172,214" fill="#1f5a45"/>' +
      '<polygon points="100,58 42,150 158,150" fill="#256b52"/>' +
      '<polygon points="100,26 58,96 142,96" fill="#2c7a5d"/></g>' +
      '<path d="M44 190Q100 214 156 190" fill="none" stroke="#e8c26a" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>' +
      '<path d="M56 130Q100 152 144 130" fill="none" stroke="#e8c26a" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>' +
      '<path d="M72 80Q100 94 128 80" fill="none" stroke="#e8c26a" stroke-width="3" stroke-dasharray="1 6" stroke-linecap="round"/>' +
      ball(70, 176, "#b4233f") + ball(122, 168, "#e8c26a") + ball(98, 196, "#b4233f") + ball(150, 196, "#e8c26a") + ball(52, 202, "#e8c26a") +
      ball(86, 118, "#e8c26a") + ball(124, 124, "#b4233f") + ball(106, 80, "#b4233f") + ball(94, 56, "#e8c26a") +
      light(60, 160, "#fff3c9", 0) + light(140, 180, "#ff8aa0", 0.5) + light(112, 150, "#fff3c9", 1) + light(78, 142, "#ff8aa0", 0.3) +
      light(96, 100, "#fff3c9", 0.8) + light(118, 104, "#ff8aa0", 0.1) + light(104, 66, "#fff3c9", 0.6) + light(40, 206, "#fff3c9", 0.9) + light(162, 206, "#ff8aa0", 0.2) +
      '<g class="gifts"><rect x="20" y="230" width="30" height="24" rx="2" fill="#b4233f"/><rect x="32" y="230" width="6" height="24" fill="#e8c26a"/><rect x="20" y="238" width="30" height="5" fill="#e8c26a"/>' +
      '<rect x="150" y="236" width="26" height="18" rx="2" fill="#e8c26a"/><rect x="160" y="236" width="6" height="18" fill="#b4233f"/></g>' +
      '<g data-t="s" transform="translate(100 18)"><circle r="26" fill="#000" opacity="0" />' +
      '<path class="star-glow" d="' + starPath(0, 0, 21, 9) + '" fill="#e8c26a" opacity=".35"/>' +
      '<path class="star" d="' + starPath(0, 0, 15, 6.4) + '" fill="#f3d58a" stroke="#c9973a" stroke-width="2" stroke-linejoin="round"/></g></svg>';
  }

  return { svg, dataUrl, tree, starPath };
});
