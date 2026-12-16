(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.KujiGame = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const STATE_VERSION = 1;
  const GRADES = ["A", "B", "C", "D"];
  const PHASE = Object.freeze({
    READY: "ready",
    SCRATCHING: "scratching",
    WAIT_TOMORROW: "waitTomorrow",
    LAST_ONE: "lastOne",
    COMPLETE: "complete"
  });
  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;


  function shuffle(items, rng) {
    const next = rng || Math.random;
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  }

  function createState(prizes, rng) {
    return {
      version: STATE_VERSION,
      deck: shuffle(prizes.map((p) => p.id), rng),
      draws: [],
      lastOneRevealed: false
    };
  }


  function sanitizeState(raw, prizes) {
    if (!raw || typeof raw !== "object" || raw.version !== STATE_VERSION) return null;
    if (!Array.isArray(raw.deck) || raw.deck.length !== prizes.length) return null;
    const expected = prizes.map((p) => p.id).sort();
    const actual = raw.deck.map(String).sort();
    if (expected.some((id, i) => id !== actual[i])) return null;
    if (raw.deck.some((id) => typeof id !== "string")) return null;
    if (!Array.isArray(raw.draws) || raw.draws.length > raw.deck.length) return null;

    const seen = new Set();
    const draws = [];
    for (const d of raw.draws) {
      if (!d || typeof d !== "object") return null;
      if (!Number.isInteger(d.ticket) || d.ticket < 0 || d.ticket >= raw.deck.length) return null;
      if (typeof d.date !== "string" || !DATE_RE.test(d.date)) return null;
      if (typeof d.revealed !== "boolean") return null;
      if (seen.has(d.ticket)) return null;
      seen.add(d.ticket);
      draws.push({ ticket: d.ticket, date: d.date, revealed: d.revealed });
    }
    const open = draws.filter((d) => !d.revealed);
    if (open.length > 1) return null;
    if (open.length === 1 && draws[draws.length - 1] !== open[0]) return null;

    if (typeof raw.lastOneRevealed !== "boolean") return null;
    const allRevealed = draws.length === raw.deck.length && open.length === 0;
    if (raw.lastOneRevealed && !allRevealed) return null;

    return { version: STATE_VERSION, deck: raw.deck.slice(), draws, lastOneRevealed: raw.lastOneRevealed };
  }

  function restoreState(json, prizes, rng) {
    if (typeof json === "string") {
      try {
        const state = sanitizeState(JSON.parse(json), prizes);
        if (state) return { state, restored: true };
      } catch (e) {
      }
    }
    return { state: createState(prizes, rng), restored: false };
  }


  function ticketStatus(state, ticket) {
    const d = state.draws.find((x) => x.ticket === ticket);
    if (!d) return "unopened";
    return d.revealed ? "revealed" : "scratching";
  }

  function allTicketsRevealed(state) {
    return state.draws.length === state.deck.length && state.draws.every((d) => d.revealed);
  }

  function phase(state, today, opts) {
    const unlimited = !!(opts && opts.unlimited);
    if (state.lastOneRevealed) return PHASE.COMPLETE;
    if (allTicketsRevealed(state)) return PHASE.LAST_ONE;
    if (state.draws.some((d) => !d.revealed)) return PHASE.SCRATCHING;
    if (!unlimited && state.draws.some((d) => d.date === today)) return PHASE.WAIT_TOMORROW;
    return PHASE.READY;
  }

  function scratchingTicket(state) {
    const d = state.draws.find((x) => !x.revealed);
    return d ? d.ticket : null;
  }

  function nextUnopened(state) {
    for (let t = 0; t < state.deck.length; t++) if (ticketStatus(state, t) === "unopened") return t;
    return null;
  }

  function prizeFor(state, ticket, prizes) {
    return prizes.find((p) => p.id === state.deck[ticket]) || null;
  }

  function gradeStats(state, prizes) {
    const stats = {};
    for (const g of GRADES) stats[g] = { total: 0, left: 0 };
    for (const p of prizes) if (stats[p.grade]) { stats[p.grade].total++; stats[p.grade].left++; }
    for (const d of state.draws) {
      if (!d.revealed) continue;
      const p = prizeFor(state, d.ticket, prizes);
      if (p && stats[p.grade]) stats[p.grade].left--;
    }
    return stats;
  }

  function revealedPrizes(state, prizes) {
    return state.draws.filter((d) => d.revealed).map((d) => prizeFor(state, d.ticket, prizes)).filter(Boolean);
  }

  function lineup(state, prizes, lastOne) {
    const won = revealedPrizes(state, prizes);
    const rows = GRADES.map((grade) => {
      const ofGrade = prizes.filter((p) => p.grade === grade);
      const wonHere = won.filter((p) => p.grade === grade);
      const hidden = ofGrade.length - wonHere.length;
      const unique = new Set(ofGrade.map((p) => p.name)).size === ofGrade.length;
      const items = [];
      if (unique) {
        for (const p of wonHere) items.push({ name: p.name, count: 1 });
        for (let i = 0; i < hidden; i++) items.push({ name: null, count: 1 });
      } else {
        for (const p of wonHere) {
          const same = items.find((x) => x.name === p.name);
          if (same) same.count++;
          else items.push({ name: p.name, count: 1 });
        }
        if (hidden > 0) items.push({ name: null, count: hidden });
      }
      return { grade, total: ofGrade.length, left: hidden, items };
    });
    rows.push({
      grade: "L", total: 1, left: state.lastOneRevealed ? 0 : 1,
      items: [{ name: state.lastOneRevealed ? lastOne.name : null, count: 1 }]
    });
    return rows;
  }


  function openingDeck(state, ticket, opening) {
    if (!opening || state.draws.length >= opening.count || opening.ids.includes(state.deck[ticket])) return state.deck;
    const from = state.deck.findIndex((id, t) => opening.ids.includes(id) && ticketStatus(state, t) === "unopened");
    if (from < 0) return state.deck;
    const deck = state.deck.slice();
    [deck[ticket], deck[from]] = [deck[from], deck[ticket]];
    return deck;
  }

  function drawTicket(state, ticket, today, opts) {
    if (!Number.isInteger(ticket) || ticket < 0 || ticket >= state.deck.length) {
      return { ok: false, reason: "invalid", state };
    }
    const current = phase(state, today, opts);
    const status = ticketStatus(state, ticket);
    if (current === PHASE.SCRATCHING && status === "scratching") {
      return { ok: true, resumed: true, state };
    }
    if (status === "revealed") return { ok: false, reason: "already-opened", state };
    if (current === PHASE.SCRATCHING) return { ok: false, reason: "scratching", state };
    if (current === PHASE.WAIT_TOMORROW) return { ok: false, reason: "daily-limit", state };
    if (current !== PHASE.READY) return { ok: false, reason: "closed", state };
    const next = Object.assign({}, state, {
      deck: openingDeck(state, ticket, opts && opts.opening),
      draws: state.draws.concat([{ ticket, date: today, revealed: false }])
    });
    return { ok: true, resumed: false, state: next };
  }

  function revealTicket(state, ticket) {
    if (ticketStatus(state, ticket) !== "scratching") return state;
    return Object.assign({}, state, {
      draws: state.draws.map((d) => (d.ticket === ticket ? { ticket: d.ticket, date: d.date, revealed: true } : d))
    });
  }

  function revealLastOne(state) {
    if (!allTicketsRevealed(state) || state.lastOneRevealed) return state;
    return Object.assign({}, state, { lastOneRevealed: true });
  }


  function normalizeName(input) {
    return String(input == null ? "" : input).normalize("NFC").replace(/[\s​-‍﻿]+/g, "");
  }

  function daysIn(month) {
    return [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
  }

  function parseBirthday(input) {
    const s = String(input == null ? "" : input).normalize("NFKC").replace(/\s+/g, "");
    const m =
      /^(\d{1,2})월(\d{1,2})일?$/.exec(s) ||
      /^(\d{1,2})[/.\-](\d{1,2})$/.exec(s) ||
      /^(\d{2})(\d{2})$/.exec(s);
    if (!m) return null;
    const month = Number(m[1]);
    const day = Number(m[2]);
    if (month < 1 || month > 12 || day < 1 || day > daysIn(month)) return null;
    return { month, day };
  }

  function matchesRecipient(recipient, nameInput, birthdayInput) {
    const birthday = parseBirthday(birthdayInput);
    const name = normalizeName(nameInput);
    const nameOk = name !== "" && name === normalizeName(recipient.name);
    const dayOk = !!birthday && birthday.month === recipient.birthMonth && birthday.day === recipient.birthDay;
    return nameOk && dayOk;
  }


  const pad = (n) => String(n).padStart(2, "0");

  function localDateKey(date) {
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function msUntilNextDay(date) {
    const next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1, 0, 0, 0, 0);
    return next.getTime() - date.getTime();
  }


  function createScratchGrid(cols, rows) {
    const cells = new Uint8Array(cols * rows);
    let cleared = 0;
    return {
      mark(x, y, radius, width, height) {
        const cw = width / cols;
        const ch = height / rows;
        const c0 = Math.max(0, Math.floor((x - radius) / cw));
        const c1 = Math.min(cols - 1, Math.floor((x + radius) / cw));
        const r0 = Math.max(0, Math.floor((y - radius) / ch));
        const r1 = Math.min(rows - 1, Math.floor((y + radius) / ch));
        for (let r = r0; r <= r1; r++) {
          for (let c = c0; c <= c1; c++) {
            const i = r * cols + c;
            if (cells[i]) continue;
            const dx = (c + 0.5) * cw - x;
            const dy = (r + 0.5) * ch - y;
            if (dx * dx + dy * dy <= radius * radius) {
              cells[i] = 1;
              cleared++;
            }
          }
        }
      },
      progress() {
        return cleared / cells.length;
      }
    };
  }

  return {
    STATE_VERSION, GRADES, PHASE,
    shuffle, createState, sanitizeState, restoreState,
    ticketStatus, allTicketsRevealed, phase, scratchingTicket, nextUnopened, prizeFor, gradeStats, revealedPrizes, lineup,
    drawTicket, revealTicket, revealLastOne,
    normalizeName, parseBirthday, matchesRecipient,
    localDateKey, msUntilNextDay, createScratchGrid
  };
});
