(() => {
  "use strict";

  const Game = window.KujiGame;
  const Art = window.KujiArt;
  const CFG = window.KUJI_CONFIG;
  const PHASE = Game.PHASE;

  const STORAGE_KEY = "christmas-kuji.v1";
  const PHOTO_EXTS = ["jpg", "jpeg", "png", "webp"];
  const SHARED_PHOTO = { snack: "d-snack", jelly: "d-jelly" };
  const REVEAL_AT = 0.55;
  const OPENING = CFG.opening && { count: CFG.opening.count, ids: CFG.prizes.filter((p) => p.grade === CFG.opening.grade).map((p) => p.id) };
  const GRADE_LABEL = { A: "A상", B: "B상", C: "C상", D: "D상", L: "라스트원상" };
  const LAST = { id: "last-one", grade: "L", name: CFG.lastOne.name, photo: CFG.lastOne.photo, art: CFG.lastOne.art || "popcorn" };
  const REASON_TEXT = {
    "daily-limit": "오늘의 한 장은 이미 열었어요. 다음 장은 내일 열려요.",
    scratching: "긁던 티켓부터 마저 열어 주세요.",
    closed: "먼저 라스트원상을 열어 주세요."
  };
  const WIN_TEXT = CFG.winText;

  const $ = (sel) => document.querySelector(sel);
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const reduced = () => motion.matches;


  function h(tag, props, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "checked") el.checked = !!v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
    return el;
  }

  const svgEl = (markup) => {
    const t = document.createElement("template");
    t.innerHTML = markup.trim();
    return t.content.firstChild;
  };

  let toastTimer = 0;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }


  const store = {
    memory: null,
    read() {
      try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return this.memory; }
    },
    write(text) {
      this.memory = text;
      try { localStorage.setItem(STORAGE_KEY, text); } catch (e) { /* 저장이 막힌 브라우저는 메모리만 쓴다 */ }
    }
  };


  let game = null;
  let today = "";
  let entered = false;
  const debug = { unlimited: false };
  let lastTarget = null;

  const currentPhase = () => Game.phase(game, today, { unlimited: debug.unlimited });

  function commit(next) {
    game = next;
    store.write(JSON.stringify(game));
    render();
  }


  function photoCandidates(prize) {
    const list = [CFG.photos[prize.photo], CFG.photos[prize.photo]].filter(Boolean);
    list.push(Art.dataUrl(prize.art));
    return list;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  const photoCache = new Map();
  function loadPrizePhoto(prize) {
    if (!photoCache.has(prize.id)) {
      photoCache.set(prize.id, (async () => {
        for (const src of photoCandidates(prize)) {
          try { return { src, img: await loadImage(src) }; } catch (e) { /* 다음 후보 */ }
        }
        return null;
      })());
    }
    return photoCache.get(prize.id);
  }

  const isArt = (src) => src.startsWith("data:");

  function photoImg(prize, loaded) {
    const img = h("img", { src: loaded.src, alt: prize.name, draggable: "false" });
    if (!isArt(loaded.src)) {
      img.classList.add("photo");
      img.style.setProperty("--nw", loaded.img.naturalWidth + "px");
      img.style.setProperty("--nh", loaded.img.naturalHeight + "px");
    }
    return img;
  }


  function initGate() {
    $("#gate-star-path").setAttribute("d", Art.starPath(0, 0, 17, 7.2));
    const form = $("#gate-form");
    const msg = $("#gate-msg");
    for (const input of form.querySelectorAll("input")) {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && (e.isComposing || e.keyCode === 229)) e.preventDefault();
      });
    }
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (Game.matchesRecipient(CFG.recipient, $("#gate-name").value, $("#gate-birthday").value)) {
        form.reset();
        msg.textContent = "";
        enter();
        return;
      }
      msg.textContent = "앗, 문이 열리지 않았어요. 적은 내용을 한 번 더 확인해 주세요.";
      form.classList.remove("shake");
      void form.offsetWidth;
      form.classList.add("shake");
    });
  }

  function enter() {
    entered = true;
    const result = Game.restoreState(store.read(), CFG.prizes);
    game = result.state;
    if (!result.restored) store.write(JSON.stringify(game));
    today = Game.localDateKey(new Date());

    $("#gate").hidden = true;
    $("#gate").inert = true;
    const board = $("#board");
    board.hidden = false;
    board.inert = false;
    render();
    board.querySelector("h1").focus({ preventScroll: true });

    document.addEventListener("visibilitychange", () => { if (!document.hidden) refreshToday(); });
    window.addEventListener("focus", refreshToday);
    scheduleMidnight();
  }


  let midnightTimer = 0;
  function refreshToday() {
    if (!entered) return;
    const now = Game.localDateKey(new Date());
    if (now === today) return;
    today = now;
    render();
  }
  function scheduleMidnight() {
    clearTimeout(midnightTimer);
    midnightTimer = setTimeout(() => { refreshToday(); scheduleMidnight(); }, Game.msUntilNextDay(new Date()) + 1000);
  }


  function render() {
    if (!entered) return;
    const board = $("#board");
    const view = currentPhase() === PHASE.COMPLETE ? finalView() : boardView();
    board.replaceChildren(view);
  }

  function treeEl() {
    const el = h("div", { class: "tree" });
    el.innerHTML = Art.tree();
    el.querySelector('[data-t="s"]').addEventListener("click", onStarClick);
    return el;
  }

  function heroEl(extra) {
    return h("header", { class: "hero" },
      treeEl(),
      h("h1", { tabindex: "-1" }, h("span", { class: "t-small" }, "해찬이의"), " ", h("span", { class: "t-big" }, "크리스마스 선물")),
      extra);
  }

  function bannerEl(phase) {
    const total = game.deck.length;
    const open = () => openStage(Game.scratchingTicket(game));
    const text = {
      [PHASE.READY]: ["오늘의 한 장을 골라 보세요", "하루에 한 장씩 열 수 있어요. 마음에 드는 번호를 눌러 주세요."],
      [PHASE.SCRATCHING]: ["긁던 티켓이 기다리고 있어요", "끝까지 열면 오늘의 선물이 정해져요."],
      [PHASE.WAIT_TOMORROW]: ["오늘의 한 장을 열었어요", "다음 장은 내일 열려요. 열어 본 티켓은 눌러서 다시 볼 수 있어요."],
      [PHASE.LAST_ONE]: [total + "장을 모두 열었어요", "라스트원상이 도착했어요."]
    }[phase];
    return h("div", { class: "banner", "data-phase": phase },
      h("strong", {}, text[0]),
      h("p", {}, text[1]),
      phase === PHASE.SCRATCHING && h("button", { class: "btn btn-primary", type: "button", onclick: open }, "이어서 긁기"),
      phase === PHASE.LAST_ONE && h("button", { class: "btn btn-primary", type: "button", onclick: () => openStage("last") }, "라스트원상 열기"));
  }

  function boardView() {
    const phase = currentPhase();
    const tickets = h("ol", { class: "tickets" });
    for (let n = 0; n < game.deck.length; n++) tickets.append(h("li", {}, ticketEl(n, phase)));
    return h("div", { class: "wrap" },
      heroEl(bannerEl(phase)),
      h("div", { class: "layout" },
        h("section", { "aria-labelledby": "tickets-title" },
          h("h2", { class: "section-title", id: "tickets-title" }, "티켓"),
          phase === PHASE.LAST_ONE && lastTicketEl(),
          tickets),
        lineupEl()));
  }

  function lastTicketEl() {
    return h("button", {
      class: "ticket last-ticket", type: "button", "data-status": "last", "aria-label": "라스트원상 티켓, 눌러서 긁기", onclick: () => openStage("last")
    },
      h("span", { class: "ticket-body", "aria-hidden": "true" },
        h("span", { class: "stub" }, h("b", {}, "★")),
        h("span", { class: "ticket-main" },
          h("span", { class: "ticket-head" }, "크리스마스 쿠지 · 라스트원상"),
          h("span", { class: "foil" }, "긁어 보세요"),
          h("span", { class: "ticket-foot" }, "마지막 장 뒤에 도착했어요"))));
  }

  function ticketEl(n, phase) {
    const status = Game.ticketStatus(game, n);
    const prize = status === "revealed" ? Game.prizeFor(game, n, CFG.prizes) : null;
    const locked = status === "unopened" && phase !== PHASE.READY;
    const label = {
      unopened: n + 1 + "번 티켓, 아직 열지 않았어요",
      scratching: n + 1 + "번 티켓, 긁는 중이에요",
      revealed: n + 1 + "번 티켓, " + (prize && GRADE_LABEL[prize.grade]) + ", 눌러서 다시 보기"
    }[status];
    const strip = {
      unopened: h("span", { class: "foil" }, "긁어 보세요"),
      scratching: h("span", { class: "foil" }, "긁는 중"),
      revealed: h("span", { class: "foil" }, h("span", { class: "grade-chip g-" + (prize && prize.grade), "aria-hidden": "true" }, prize && prize.grade), prize && GRADE_LABEL[prize.grade])
    }[status];
    const foot = { unopened: "긁어서 열기", scratching: "눌러서 이어 긁기", revealed: "눌러서 다시 보기" }[status];
    return h("button", {
      class: "ticket", type: "button", "data-ticket": n, "data-status": status,
      "aria-disabled": locked ? "true" : null, "aria-label": label, onclick: () => onTicket(n)
    },
      h("span", { class: "ticket-body", "aria-hidden": "true" },
        h("span", { class: "stub" }, h("b", {}, n + 1), h("small", {}, "번")),
        h("span", { class: "ticket-main" },
          h("span", { class: "ticket-head" }, "크리스마스 쿠지"),
          strip,
          h("span", { class: "ticket-foot" }, foot))));
  }

  function targetOf(grade, name) {
    if (grade === "L") return "last";
    return game.draws.find((d) => {
      const p = d.revealed && Game.prizeFor(game, d.ticket, CFG.prizes);
      return p && p.grade === grade && p.name === name;
    }).ticket;
  }

  function lineupEl() {
    const rows = Game.lineup(game, CFG.prizes, LAST).map((row) => {
      const isLastRow = row.grade === "L";
      const items = row.items.map((it) => {
        if (it.name === null) {
          return h("li", { class: "hidden-prize" },
            h("span", { class: "tick", "aria-hidden": "true" }, "·"),
            h("span", { "aria-hidden": "true" }, "???" + (it.count > 1 ? " × " + it.count : "")),
            h("span", { class: "sr-only" }, "아직 비밀이에요" + (it.count > 1 ? ", " + it.count + "개" : "")));
        }
        return h("li", { class: "won" },
          h("span", { class: "tick", "aria-hidden": "true" }, "✓"),
          h("button", {
            class: "prize-link", type: "button", "data-target": targetOf(row.grade, it.name),
            "aria-label": it.name + (it.count > 1 ? " " + it.count + "개" : "") + ", 사진 보기",
            onclick: () => openStage(targetOf(row.grade, it.name), "lineup")
          }, h("span", {}, it.name + (it.count > 1 ? " × " + it.count : "")), h("span", { class: "more", "aria-hidden": "true" }, "사진 보기")));
      });
      const count = isLastRow
        ? h("span", { class: "left-count" }, h("span", { class: "sr-only" }, "라스트원상 "), game.lastOneRevealed ? "받았어요" : "마지막에")
        : h("span", { class: "left-count" }, h("span", { class: "sr-only" }, GRADE_LABEL[row.grade] + " "), "남은 ", h("b", {}, row.left), "장");
      return h("div", { class: "prize-row", "data-grade": row.grade },
        h("span", { class: "grade-chip g-" + row.grade, "aria-hidden": "true" }, isLastRow ? "★" : row.grade),
        h("ul", {}, items),
        count);
    });
    return h("aside", { class: "lineup", "aria-labelledby": "lineup-title" },
      h("h2", { class: "section-title", id: "lineup-title" }, "상품 목록"),
      h("p", { class: "note" }, "상품 이름은 티켓을 열면 알려 드려요. 받은 상품을 누르면 사진이 나와요. 라스트원상은 " + game.deck.length + "장을 모두 연 날 만나요."),
      rows);
  }

  function finalView() {
    const lines = Array.isArray(CFG.closingMessage) && CFG.closingMessage.length
      ? CFG.closingMessage
      : ["메리 크리스마스!", "함께해 줘서 고마워요."];
    const cards = [];
    const addCard = (prize, target, extra) => {
      const thumb = h("span", { class: "thumb" });
      loadPrizePhoto(prize).then((r) => { if (r) thumb.append(photoImg(prize, r)); });
      cards.push(h("li", {}, h("button", {
        class: "gcard" + (extra ? " last" : ""), type: "button", "data-target": target, onclick: () => openStage(target),
        "aria-label": GRADE_LABEL[prize.grade] + ", " + prize.name
      }, thumb, h("span", { class: "meta" }, h("span", { class: "grade-chip g-" + prize.grade, "aria-hidden": "true" }, prize.grade === "L" ? "★" : prize.grade), h("span", {}, prize.name)))));
    };
    addCard(LAST, "last", true);
    for (const g of Game.GRADES) {
      for (const p of CFG.prizes.filter((x) => x.grade === g)) addCard(p, game.deck.indexOf(p.id), false);
    }
    return h("div", { class: "wrap final" },
      heroEl(h("section", { class: "message", "aria-label": "크리스마스 메시지" }, lines.map((t) => h("p", {}, t)))),
      h("section", { class: "gallery-wrap", "aria-labelledby": "gallery-title" },
        h("h2", { class: "section-title", id: "gallery-title" }, "받은 선물 ", h("small", {}, "눌러서 크게 보기")),
        h("ul", { class: "gallery" }, cards)));
  }


  function onTicket(n) {
    if (Game.ticketStatus(game, n) !== "unopened") return openStage(n);
    const result = Game.drawTicket(game, n, today, { unlimited: debug.unlimited, opening: OPENING });
    if (!result.ok) return toast(REASON_TEXT[result.reason] || REASON_TEXT.closed);
    if (!result.resumed) commit(result.state);
    openStage(n);
  }


  const stage = $("#stage");
  let session = null;
  let openedFrom = null;

  function teardownSession() {
    if (session) session.destroy();
    session = null;
  }

  function closeStage() {
    if (stage.open) stage.close();
  }

  stage.addEventListener("close", () => {
    teardownSession();
    stage.replaceChildren();
    render();
    const target = lastTarget;
    const btn = typeof target === "number" && $('#board .ticket[data-ticket="' + target + '"]');
    const card = $('#board .gcard[data-target="' + target + '"]');
    const link = openedFrom === "lineup" && $('#board .prize-link[data-target="' + target + '"]');
    const fallback = $("#board h1");
    (link || btn || card || fallback).focus({ preventScroll: false });
  });
  let downOnBackdrop = false;
  stage.addEventListener("pointerdown", (e) => { downOnBackdrop = e.target === stage; });
  stage.addEventListener("click", (e) => { if (e.target === stage && downOnBackdrop) closeStage(); });

  function openStage(target, from) {
    lastTarget = target;
    openedFrom = from || null;
    teardownSession();
    const isLast = target === "last";
    const prize = isLast ? LAST : Game.prizeFor(game, target, CFG.prizes);
    const wasRevealed = isLast ? game.lastOneRevealed : Game.ticketStatus(game, target) === "revealed";
    const big = prize.grade === "A" || prize.grade === "B";

    const title = h("h2", { id: "stage-title" });
    const badge = h("span", { class: "badge" });
    const win = h("div", { class: "window" });
    const hint = h("p", { class: "hint" });
    const msg = h("p", { class: "result-msg" });
    const actions = h("div", { class: "actions" });
    const live = h("p", { class: "sr-only", "aria-live": "polite" });
    const confetti = h("canvas", { class: "confetti", "aria-hidden": "true" });
    const sheet = h("div", { class: "sheet" + (big ? " big" : "") },
      h("div", { class: "sheet-head" }, svgEl('<svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="' + Art.starPath(0, 0, 11, 4.6) + '" fill="#f3d58a"/></svg>'),
        isLast ? "라스트원상" : target + 1 + "번 티켓"),
      h("button", { class: "close", type: "button", "aria-label": "닫기", onclick: closeStage }, "×"),
      h("div", { class: "sheet-body" }, title, badge, win, hint, msg, actions, live));
    stage.replaceChildren(sheet, confetti);
    if (!stage.open) stage.showModal();

    let scratcher = null;

    function showResult(justRevealed) {
      title.textContent = prize.name;
      badge.replaceChildren(h("span", { class: "grade-chip g-" + prize.grade, "aria-hidden": "true" }, prize.grade === "L" ? "★" : prize.grade), GRADE_LABEL[prize.grade]);
      badge.classList.add("show");
      hint.textContent = "";
      msg.textContent = justRevealed ? WIN_TEXT[prize.grade] : isLast ? "라스트원상으로 받은 선물이에요." : target + 1 + "번 티켓에서 받은 선물이에요.";
      live.textContent = GRADE_LABEL[prize.grade] + ". " + prize.name;
      actions.replaceChildren();
      if (!isLast && currentPhase() === PHASE.LAST_ONE) {
        actions.append(
          h("button", { class: "btn btn-primary", type: "button", onclick: () => openStage("last") }, "라스트원상 열기"),
          h("button", { class: "btn btn-ghost", type: "button", onclick: closeStage }, "나중에 열기"));
      } else {
        actions.append(h("button", { class: "btn " + (isLast && justRevealed ? "btn-primary" : "btn-ghost"), type: "button", onclick: closeStage }, isLast && justRevealed ? "마무리 보기" : "닫기"));
      }
      const anchor = scratcher ? scratcher.foil : null;
      loadPrizePhoto(prize).then((r) => {
        if (!r) return;
        const img = photoImg(prize, r);
        if (justRevealed) img.style.animation = "none";
        win.insertBefore(img, anchor && anchor.parentNode === win ? anchor : null);
      });
      if (justRevealed) {
        sheet.classList.add("celebrate");
        celebrate(confetti, win, big);
        const first = actions.querySelector(".btn-primary") || actions.querySelector(".btn");
        if (first) first.focus({ preventScroll: true });
      }
    }

    if (wasRevealed) {
      showResult(false);
      session = { destroy() {} };
      actions.querySelector(".btn").focus();
      return;
    }

    title.textContent = isLast ? "라스트원상이에요. 살살 긁어 보세요" : "살살 긁어 보세요";
    hint.textContent = "손가락이나 마우스로 문질러 보세요.";
    const openAll = h("button", { class: "btn btn-ghost", type: "button", onclick: () => scratcher.finish() }, "한 번에 열기");
    actions.append(openAll);
    scratcher = createScratcher(win, isLast, () => {
      commit(isLast ? Game.revealLastOne(game) : Game.revealTicket(game, target));
      showResult(true);
    });
    loadPrizePhoto(prize).then((r) => { if (r && scratcher) scratcher.setImage(r.img, !isArt(r.src)); });
    session = { destroy() { scratcher.destroy(); } };
    openAll.focus();
  }


  function createScratcher(win, isLast, onDone) {
    const under = h("canvas", { class: "under", "aria-hidden": "true" });
    const foil = h("canvas", { class: "foil-canvas", "aria-hidden": "true" });
    win.append(under, foil);
    const uctx = under.getContext("2d");
    const fctx = foil.getContext("2d");
    const grid = Game.createScratchGrid(24, 18);
    let cw = 0, ch = 0, dpr = 1, image = null, capped = false, done = false, drawing = false, last = null;

    function paintUnder() {
      uctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      uctx.fillStyle = "#fff7e3";
      uctx.fillRect(0, 0, cw, ch);
      if (!image) return;
      let s = Math.min(cw / image.naturalWidth, ch / image.naturalHeight);
      if (capped) s = Math.min(s, 1);
      const dw = image.naturalWidth * s;
      const dh = image.naturalHeight * s;
      uctx.drawImage(image, (cw - dw) / 2, (ch - dh) / 2, dw, dh);
    }

    function paintFoil() {
      const c = fctx;
      c.save();
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.globalCompositeOperation = "source-over";
      const g = c.createLinearGradient(0, 0, cw, ch);
      const stops = isLast
        ? ["#b98a2e", "#f6dc9a", "#d9a944", "#fbe9b0", "#c9973a", "#f3d58a", "#b98a2e"]
        : ["#b3ab93", "#f7f2e2", "#c9c1aa", "#fbf7ea", "#b3ab93", "#efe9d6", "#c4bca4"];
      stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
      c.fillStyle = g;
      c.fillRect(0, 0, cw, ch);
      c.globalAlpha = 0.09;
      c.strokeStyle = "#000";
      c.lineWidth = 1;
      for (let x = -ch; x < cw; x += 6) {
        c.beginPath();
        c.moveTo(x, ch);
        c.lineTo(x + ch, 0);
        c.stroke();
      }
      c.globalAlpha = 1;
      for (let i = 0; i < 320; i++) {
        c.fillStyle = Math.random() < 0.75 ? "rgba(255,255,255," + (0.25 + Math.random() * 0.45) + ")" : "rgba(60,48,30,0.08)";
        const r = 0.6 + Math.random() * 1.6;
        c.fillRect(Math.random() * cw, Math.random() * ch, r, r);
      }
      c.fillStyle = isLast ? "rgba(122,18,41,0.35)" : "rgba(180,35,63,0.28)";
      const step = Math.max(44, cw / 8);
      for (let y = step / 2, row = 0; y < ch; y += step * 0.8, row++) {
        for (let x = (row % 2 ? step : step / 2); x < cw; x += step) {
          const s = 5;
          c.beginPath();
          c.moveTo(x, y - s); c.quadraticCurveTo(x, y, x + s, y); c.quadraticCurveTo(x, y, x, y + s); c.quadraticCurveTo(x, y, x - s, y); c.quadraticCurveTo(x, y, x, y - s);
          c.fill();
        }
      }
      c.lineWidth = 3;
      c.strokeStyle = isLast ? "rgba(122,18,41,0.45)" : "rgba(90,80,60,0.4)";
      c.setLineDash([8, 6]);
      c.strokeRect(7, 7, cw - 14, ch - 14);
      c.setLineDash([]);
      const label = isLast ? "라스트원상" : "여기를 긁어 보세요";
      const fs = Math.max(15, Math.round(cw * 0.05));
      c.font = "800 " + fs + "px 'Apple SD Gothic Neo','Noto Sans KR','Malgun Gothic',sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      const tw = c.measureText(label).width + fs * 1.8;
      const th = fs * 2.1;
      c.fillStyle = "rgba(251,242,220,0.88)";
      c.beginPath();
      if (c.roundRect) c.roundRect(cw / 2 - tw / 2, ch / 2 - th / 2, tw, th, th / 2);
      else c.rect(cw / 2 - tw / 2, ch / 2 - th / 2, tw, th);
      c.fill();
      c.fillStyle = "#7a1229";
      c.fillText(label, cw / 2, ch / 2 + 1);
      c.restore();
    }

    function resize() {
      const nw = win.clientWidth;
      const nh = win.clientHeight;
      const nd = window.devicePixelRatio || 1;
      if (!nw || !nh || (nw === cw && nh === ch && nd === dpr)) return;
      const first = cw === 0;
      let snap = null;
      if (!first) {
        snap = document.createElement("canvas");
        snap.width = foil.width;
        snap.height = foil.height;
        snap.getContext("2d").drawImage(foil, 0, 0);
      }
      cw = nw; ch = nh; dpr = nd;
      for (const cv of [foil, under]) {
        cv.width = Math.round(cw * dpr);
        cv.height = Math.round(ch * dpr);
      }
      if (snap) {
        fctx.setTransform(1, 0, 0, 1, 0, 0);
        fctx.drawImage(snap, 0, 0, foil.width, foil.height);
      } else {
        paintFoil();
      }
      paintUnder();
    }

    const ro = new ResizeObserver(() => { if (!done) resize(); });
    ro.observe(win);
    resize();

    const brush = (e) => Math.max(14, Math.min(26, cw * 0.05)) * (e && e.pointerType === "touch" ? 1.3 : 1);
    function point(e) {
      const r = foil.getBoundingClientRect();
      return { x: ((e.clientX - r.left) * cw) / r.width, y: ((e.clientY - r.top) * ch) / r.height };
    }
    function scratch(a, b, radius) {
      fctx.save();
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      fctx.globalCompositeOperation = "destination-out";
      fctx.lineCap = "round";
      fctx.lineJoin = "round";
      fctx.lineWidth = radius * 2;
      fctx.beginPath();
      fctx.moveTo(a.x, a.y);
      fctx.lineTo(b.x, b.y);
      fctx.stroke();
      fctx.beginPath();
      fctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
      fctx.fill();
      fctx.restore();
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (radius / 2)));
      for (let i = 0; i <= n; i++) grid.mark(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, radius, cw, ch);
      if (grid.progress() >= REVEAL_AT) finish();
    }

    foil.addEventListener("pointerdown", (e) => {
      if (done || (e.pointerType === "mouse" && e.button !== 0)) return;
      e.preventDefault();
      foil.setPointerCapture(e.pointerId);
      drawing = true;
      last = point(e);
      scratch(last, last, brush(e));
    });
    foil.addEventListener("pointermove", (e) => {
      if (!drawing || done) return;
      const p = point(e);
      scratch(last, p, brush(e));
      last = p;
    });
    const stop = () => { drawing = false; };
    foil.addEventListener("pointerup", stop);
    foil.addEventListener("pointercancel", stop);

    function finish() {
      if (done) return;
      done = true;
      drawing = false;
      ro.disconnect();
      onDone();
      foil.classList.add("is-fading");
      const remove = () => { foil.remove(); under.remove(); };
      if (reduced()) remove();
      else setTimeout(remove, 900);
    }

    return {
      foil,
      finish,
      setImage(img, cap) { image = img; capped = !!cap; if (!done && cw) paintUnder(); },
      destroy() { done = true; ro.disconnect(); }
    };
  }


  let confettiRaf = 0;
  function celebrate(canvas, win, big) {
    if (reduced()) return;
    cancelAnimationFrame(confettiRaf);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const c = canvas.getContext("2d");
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const colors = ["#e8c26a", "#f3d58a", "#b4233f", "#fbf2dc", "#2f7a5d", "#ff8aa0"];
    const parts = [];
    const rand = (a, b) => a + Math.random() * (b - a);
    const add = (x, y, vx, vy) => parts.push({
      x, y, vx, vy, rot: rand(0, 6.28), vr: rand(-0.3, 0.3), w: rand(6, 11), h: rand(4, 8),
      color: colors[Math.floor(rand(0, colors.length))], star: Math.random() < 0.22
    });
    const r = win.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const burst = (x, y, n, power, spread, angle) => {
      for (let i = 0; i < n; i++) {
        const a = angle + rand(-spread, spread);
        const v = rand(power * 0.4, power);
        add(x, y, Math.cos(a) * v, Math.sin(a) * v);
      }
    };
    burst(cx, cy, big ? 90 : 55, big ? 13 : 9, Math.PI, -Math.PI / 2);
    if (big) {
      burst(0, H, 90, 22, 0.35, -Math.PI / 2 + 0.55);
      burst(W, H, 90, 22, 0.35, -Math.PI / 2 - 0.55);
    }
    let rain = big ? 110 : 0;
    let prev = performance.now();
    const loop = (now) => {
      const dt = Math.min(2.5, (now - prev) / 16.67);
      prev = now;
      c.clearRect(0, 0, W, H);
      for (let k = 0; rain > 0 && k < 3; k++, rain--) add(rand(0, W), -12, rand(-1.5, 1.5), rand(1, 4));
      for (const p of parts) {
        p.vy += 0.32 * dt;
        p.vx *= Math.pow(0.985, dt);
        p.vy *= Math.pow(0.99, dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        c.fillStyle = p.color;
        if (p.star) {
          c.beginPath();
          c.moveTo(0, -p.w / 1.4); c.lineTo(p.w / 3, 0); c.lineTo(0, p.w / 1.4); c.lineTo(-p.w / 3, 0);
          c.closePath();
          c.fill();
        } else {
          c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        }
        c.restore();
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].y > H + 30) parts.splice(i, 1);
      if (parts.length || rain > 0) confettiRaf = requestAnimationFrame(loop);
      else c.clearRect(0, 0, W, H);
    };
    confettiRaf = requestAnimationFrame(loop);
  }


  let starClicks = [];
  function onStarClick() {
    const now = performance.now();
    starClicks = starClicks.filter((t) => now - t <= 3000);
    starClicks.push(now);
    if (starClicks.length >= 5) {
      starClicks = [];
      openDebug();
    }
  }

  function debugRevealNext() {
    const opts = { unlimited: true };
    let s = game;
    let target = null;
    const p = Game.phase(s, today, opts);
    if (p === PHASE.COMPLETE) return toast("이미 모두 열었어요.");
    if (p === PHASE.LAST_ONE) {
      target = "last";
      s = Game.revealLastOne(s);
    } else if (p === PHASE.SCRATCHING) {
      target = Game.scratchingTicket(s);
      s = Game.revealTicket(s, target);
    } else {
      target = Game.nextUnopened(s);
      s = Game.revealTicket(Game.drawTicket(s, target, today, opts).state, target);
    }
    commit(s);
    openStage(target);
    celebrate(stage.querySelector(".confetti"), stage.querySelector(".window"), false);
  }

  function openDebug() {
    const panel = $("#debug");
    let armTimer = 0;
    const close = () => { clearTimeout(armTimer); panel.hidden = true; panel.replaceChildren(); };
    const reset = h("button", { class: "btn btn-danger", type: "button" }, "처음부터 다시");
    reset.addEventListener("click", () => {
      if (!reset.classList.contains("armed")) {
        reset.classList.add("armed");
        reset.textContent = "정말 지울까요? 한 번 더 누르세요";
        armTimer = setTimeout(() => { reset.classList.remove("armed"); reset.textContent = "처음부터 다시"; }, 4000);
        return;
      }
      clearTimeout(armTimer);
      closeStage();
      commit(Game.createState(CFG.prizes));
      reset.classList.remove("armed");
      reset.textContent = "처음부터 다시";
      toast("새로 섞었어요.");
    });
    const toggle = h("input", { type: "checkbox", checked: debug.unlimited, onchange: (e) => { debug.unlimited = e.target.checked; render(); } });
    panel.replaceChildren(
      h("label", {}, toggle, "무제한 뽑기"),
      h("button", { class: "btn btn-ghost", type: "button", onclick: debugRevealNext }, "다음 장 바로 공개"),
      reset,
      h("button", { class: "btn btn-ghost", type: "button", onclick: close }, "닫기"));
    panel.hidden = false;
    toggle.focus();
  }


  function initSky() {
    const sky = $(".sky");
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 64; i++) {
      const s = 1 + Math.random() * 2;
      const star = document.createElement("i");
      star.style.cssText = "left:" + (Math.random() * 100).toFixed(1) + "%;top:" + (Math.random() * 78).toFixed(1) + "%;width:" + s.toFixed(1) +
        "px;height:" + s.toFixed(1) + "px;opacity:" + (0.35 + Math.random() * 0.5).toFixed(2) + ";--d:" + (3 + Math.random() * 4).toFixed(1) + "s;--delay:-" + (Math.random() * 6).toFixed(1) + "s";
      frag.append(star);
    }
    sky.prepend(frag);
  }

  function initSnow() {
    const cv = $("#snow");
    const ctx = cv.getContext("2d");
    let flakes = [], raf = 0, W = 0, H = 0;
    function size() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth; H = window.innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = W < 600 ? 36 : 70;
      while (flakes.length < n) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: 0.8 + Math.random() * 2.2, v: 0.3 + Math.random() * 0.9, p: Math.random() * 6.28 });
      flakes.length = n;
    }
    function frame(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      for (const f of flakes) {
        f.y += f.v;
        if (f.y > H + 4) { f.y = -4; f.x = Math.random() * W; }
        ctx.beginPath();
        ctx.arc(f.x + Math.sin(t / 1600 + f.p) * 14, f.y, f.r, 0, 6.28);
        ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    }
    function sync() {
      cancelAnimationFrame(raf);
      ctx.clearRect(0, 0, W, H);
      if (!reduced()) raf = requestAnimationFrame(frame);
    }
    size();
    sync();
    window.addEventListener("resize", size);
    motion.addEventListener("change", sync);
  }

  initSky();
  initSnow();
  initGate();
})();
