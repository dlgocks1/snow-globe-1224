(() => {
  "use strict";
  const KEY = "christmas-kuji.key", G = window.KujiGame;
  const gate = document.querySelector("#gate"), form = document.querySelector("#gate-form"), msg = document.querySelector("#gate-msg");
  const nameEl = document.querySelector("#gate-name"), dayEl = document.querySelector("#gate-birthday"), btn = form.querySelector("button");
  const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))), un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const save = (v) => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch (e) {} };
  let data = null, busy = false;
  const load = () => data || (data = fetch("data.bin").then((r) => { if (!r.ok) throw new Error("load"); return r.arrayBuffer(); }).then((b) => new Uint8Array(b)).catch((e) => { data = null; throw e; }));
  async function derive(bytes, text) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(text), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: bytes.slice(0, 16), iterations: 600000 }, base, { name: "AES-GCM", length: 256 }, true, ["decrypt"]);
  }
  async function open(bytes, key) {
    const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(16, 28) }, key, bytes.slice(28));
    const cfg = JSON.parse(new TextDecoder().decode(plain));
    for (const n of Object.keys(cfg.photos)) cfg.photos[n] = URL.createObjectURL(new Blob([un64(cfg.photos[n])], { type: "image/jpeg" }));
    window.KUJI_CONFIG = cfg;
    await new Promise((ok, no) => { const s = document.createElement("script"); s.src = "app.js"; s.onload = ok; s.onerror = no; document.body.append(s); });
    form.removeEventListener("submit", submit);
    nameEl.value = cfg.recipient.name;
    dayEl.value = cfg.recipient.birthMonth + "/" + cfg.recipient.birthDay;
    form.requestSubmit();
  }
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    busy = true; btn.disabled = true; msg.textContent = "확인하고 있어요…";
    try {
      const day = G.parseBirthday(dayEl.value), name = G.normalizeName(nameEl.value), bytes = await load();
      let key = null;
      try { if (day && name) { key = await derive(bytes, name + "|" + day.month + "|" + day.day); await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.slice(16, 28) }, key, bytes.slice(28)); } } catch (x) { key = null; }
      if (!key) { msg.textContent = "음, 이름이나 생일이 조금 다른 것 같아요. 다시 입력해 주세요."; return; }
      await open(bytes, key);
      save(b64(await crypto.subtle.exportKey("raw", key)));
      msg.textContent = "";
    } catch (x) { msg.textContent = "연결이 불안정해요. 다시 시도해 주세요."; }
    finally { busy = false; btn.disabled = false; }
  }
  for (const el of [nameEl, dayEl]) el.addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.isComposing || e.keyCode === 229)) e.preventDefault(); });
  form.addEventListener("submit", submit);
  const saved = read();
  if (!saved) { load().catch(() => {}); return; }
  gate.style.visibility = "hidden";
  (async () => {
    let bytes;
    try { bytes = await load(); } catch (x) { msg.textContent = "연결이 불안정해요. 새로고침해 주세요."; return; }
    try { await open(bytes, await crypto.subtle.importKey("raw", un64(saved), "AES-GCM", true, ["decrypt"])); } catch (x) { save(null); }
  })().finally(() => { gate.style.visibility = ""; });
})();
