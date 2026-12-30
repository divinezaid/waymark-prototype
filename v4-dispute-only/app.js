const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- The agent: a kilometre stone ----------
   In the panel it is drawn again in one line while it thinks. Beside its work, the small mark changes shape.
   Both start and end as the resting stone. ".beat" marks the part whose loop we wait for. */
const OUT = "M5.5 36V18.5a14.5 14.5 0 0 1 29 0V36a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 36Z";
const mark = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + OUT + '" fill="#fff" stroke="#FF6B00" stroke-width="3"/><path d="M5.5 18.5a14.5 14.5 0 0 1 29 0Z" fill="#FF6B00"/></svg><i class="shape beat"><b></b></i>';
const stone = '<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#FF6B00" stroke-width="3"><clipPath id="inside"><path d="' + OUT + '"/></clipPath><path class="ghost" d="' + OUT + '"/><path d="' + OUT + '" fill="#fff" stroke="none"/><g clip-path="url(#inside)" stroke="none" fill="#FF6B00"><rect class="lid" x="4" y="2" width="32" height="16.5"/></g><path class="ink beat" d="' + OUT + '" pathLength="100" stroke-linecap="round"/></svg>';
const by = (html, cls = "note", extra = "", think = false) => `<div class="by" ${extra}><span class="mark ${think ? "think" : ""}" title="From the agent">${mark}</span><div class="${cls}">${html}</div></div>`;
const label = ([c, t]) => `<span class="label ${c}">${t}</span>`;

/* ---------- State ---------- */
const fresh = () => ({
  stage: "need",            // need → ready → sent | accepted | lost
  proof: null,              // right | wrong
  bad: false,               // wrong file waiting for a decision
  date: null, awb: null, message: false, noProof: false,
  reply: null,              // the merchant's own text once edited
  editing: false, fixing: false, options: false, late: false,
  open: "dispute", talk: [], working: "", events: [], t0: Date.now(),
  log: [["Saw the dispute open on order #1047", "9:41"], ["Read the bank's reason: product not received", "9:41"], ["Attached your order record and payment", "9:42"]],
});
let S = fresh(), job = 0;
try { const saved = JSON.parse(sessionStorage.waymark); if (saved?.log) S = { ...saved, working: "", reading: null, writing: null, sending: null, hold: false, keep: null, talk: saved.talk.filter(m => !m.thinking) }; } catch {}
const save = () => { try { sessionStorage.waymark = JSON.stringify(S); } catch {} };
const event = name => S.events.push([Math.round((Date.now() - S.t0) / 1000), name]);
const route = () => location.hash.startsWith("#/disputes") ? "dispute" : "home";

const draft = () => {
  let t = "Order #1047 (Chanderi dress, ₹3,800) was placed on 8 Nov 2026";
  if (S.proof === "right") t += ` and delivered on ${S.date} 2026 with OTP verification (Shiprocket AWB ${S.awb}).`;
  else if (S.proof === "wrong") t += ". The courier's page shows it as delivered.";
  else t += " and paid by card.";
  if (S.message) t += " The customer confirmed by message that it arrived.";
  return t + ` Attached: ${attached().map(a => a[0].toLowerCase()).join(", ")}.`;
};
const reply = () => S.reply ?? draft();
const attached = () => [["Order record"], ["Payment record"],
  ...(S.proof ? [["Proof of delivery", S.proof === "right" ? "shiprocket-1047.png" : "shiprocket-1074.png"]] : []),
  ...(S.message ? [["Customer's message", "instagram-rohan.png"]] : [])];

/* ---------- Updating the page ----------
   Existing elements stay in place and only what changed is touched, so nothing jumps or restarts.
   data-key says "this is the same thing as before". data-grow lets it open, close and resize smoothly. */
/* Rule: one thing moves at a time. Inside one update: old things close, then space opens, then new content fades in.
   update() returns how long that takes, and quietAt says when the page is still again. */
const EASE = "cubic-bezier(.32,.72,0,1)", TIME = 360, FADE = 450;
let quietAt = 0, hurry = false, penned = false;            // penned: this update brings text that will be written, so no fade
const still = () => calm.matches || hurry;
const fade = (el, delay = 0) => still() || el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE, delay, easing: "ease-out", fill: "backwards" });
const flat = el => ({ height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", marginTop: `-${parseFloat(getComputedStyle(el.parentElement).rowGap) || 0}px`, overflow: "clip" });
const full = (el, h = el.offsetHeight) => { const c = getComputedStyle(el); return { height: h + "px", opacity: 1, paddingTop: c.paddingTop, paddingBottom: c.paddingBottom, marginTop: "0px", overflow: "clip" }; };
const move = (el, frames, duration, delay = 0) => (el._move = el.animate(frames, { duration, delay, easing: EASE, fill: "backwards" }));

function update(root, html, delay = 0) {
  const before = new Map([...root.querySelectorAll("[data-grow]")].map(e => [e, e.offsetHeight])), entered = [], next = document.createElement("template");
  next.innerHTML = html;
  closing = 0; closeAfter = delay;
  children(root, next.content, entered);
  if (still()) return 0;
  let t = delay + (closing ? TIME : 0);
  root.querySelectorAll("[data-grow]").forEach(e => !e._leaving && e._move?.cancel());
  const added = new Set(entered), grown = [];
  for (const e of root.querySelectorAll("[data-grow]")) {
    if (e._leaving || e.parentElement.closest("[data-grow]")?._leaving) continue;
    const was = before.get(e), now = e.offsetHeight;
    if (added.has(e)) grown.push([e, flat(e), { ...full(e, now), opacity: penned ? 1 : 0 }]);
    else if (was !== undefined && Math.abs(was - now) > 1) grown.push([e, { height: was + "px", overflow: "clip" }, { height: now + "px", overflow: "clip" }]);
  }
  grown.forEach(([e, a, b]) => move(e, [a, b], TIME, t));
  if (grown.length) t += TIME;
  const shown = penned ? [] : entered.filter(e => !e.classList.contains("wait"));
  shown.forEach(e => fade(e, t));
  if (shown.length) t += FADE;
  quietAt = Math.max(quietAt, performance.now() + t);
  return t;
}
let closing = 0, closeAfter = 0;
function children(a, b, entered) {
  const live = [...a.childNodes].filter(n => !n._leaving), used = new Set();
  const pairs = [...b.childNodes].map(n => {
    const k = n.dataset?.key, m = live.find(l => !used.has(l) && l.nodeName === n.nodeName && l.dataset?.key === k);
    if (m) used.add(m);
    return [m, n];
  });
  live.forEach(n => used.has(n) || leave(n));
  let at = null;
  for (const [m, n] of pairs) {
    const el = m || document.importNode(n, true);
    if (m) same(m, n, entered); else if (el.nodeType === 1) entered.push(el);
    let ref = at ? at.nextSibling : a.firstChild;
    while (ref?._leaving) ref = ref.nextSibling;
    if (ref !== el) a.insertBefore(el, ref);
    at = el;
  }
}
function same(a, b, entered) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (!a._writing) children(a, b, entered);
}
function leave(n) {
  if (n.nodeType !== 1 || n.dataset.grow === undefined || still()) return n.remove();
  const from = full(n), to = flat(n);
  n._move?.cancel(); n._leaving = true; n.inert = true; n.removeAttribute("id");
  closing++;
  move(n, [from, to], TIME, closeAfter).onfinish = () => n.remove();
}

/* ---------- Work, shown where the merchant is looking ---------- */
/* Pace, in milliseconds. Writing runs at reading speed, so nothing has to wait to be read. */
const PACE = { letter: 30, listLetter: 20 };
/* One full loop of the thinking animation, so it always lands on the resting stone before the writing starts. */
const loop = where => hurry ? Promise.resolve() : new Promise(done => {
  const el = still() ? null : $(where + " .think .beat, " + where + ".think .beat");
  const end = () => { resting.delete(end); el?.removeEventListener("animationiteration", end); done(); };
  resting.add(end); el?.addEventListener("animationiteration", end); setTimeout(end, el ? 3600 : 900);
});
const resting = new Set(), wake = () => resting.forEach(r => r());
const rest = ms => hurry ? Promise.resolve() : new Promise(r => { const go = () => { resting.delete(go); r(); }; resting.add(go); setTimeout(go, ms); });
/* Still means still: the planned time has passed and no opening, closing or fading is left running. */
const busyNow = () => performance.now() < quietAt || document.getAnimations().some(a => a.playState === "running" && a.effect.getTiming().iterations !== Infinity && !a.effect.target?.closest("dialog"));
/* A covered window can freeze animations, so it never waits more than 1.5 s past the plan. */
const settle = async () => { const from = performance.now(); while (!hurry && busyNow() && performance.now() < Math.max(from, quietAt) + 1500) await rest(Math.max(16, quietAt - performance.now())); };
const pause = async (ms, id) => { await settle(); await rest(ms); if (id !== job) throw "stopped"; };
/* While the agent works, everything around it stays as it was: note, questions, controls. */
const run = async f => {
  const id = ++job; boot = null; S.keep = S.keep || { note: note(), asks: asks() }; S.hold = true;
  try { await f(id); } catch (e) { if (e !== "stopped") throw e; }
  if (id === job && hurry) { hurry = false; document.body.classList.remove("still"); fade($("#main")); }
};
const seen = sel => { const r = $(sel).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 80; };
const scrolled = () => new Promise(r => { addEventListener("scrollend", r, { once: true }); setTimeout(r, still() ? 0 : 900); });
const view = async (sel, id) => { if (seen(sel)) return; const end = scrolled(); $(sel).scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); await end; await pause(0, id); };
/* Writes an element's text left to right. The full text keeps its space, so lines never jump. */
const inView = el => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };
/* bars: the text had grey lines in its place while the agent was thinking. The writing replaces them, left to right. */
async function pen(el, alive, ms = PACE.letter, bars = false) {
  if (!el) return;
  const text = el.textContent;
  if (still() || !inView(el)) return;
  const done = new Text(), rest = Object.assign(document.createElement("span"), { className: bars ? "bars left" : "unwritten", textContent: text });
  el._writing = true; el.replaceChildren(done, rest);
  await settle();
  const t0 = performance.now(); let n = 0;
  while (n < text.length && alive() && !hurry) {
    await new Promise(next => { const t = setTimeout(next, 120); requestAnimationFrame(() => { clearTimeout(t); next(); }); });   // the timer keeps it going in a covered window
    const k = Math.min(text.length, Math.floor((performance.now() - t0) / ms) + 1);
    if (k !== n) { n = k; done.data = text.slice(0, n); rest.textContent = text.slice(n); }
  }
  el._writing = false; el.textContent = text;
}
/* Update the page, then write one piece of it. */
const say = async (draw, find, alive, ms, bars) => { penned = true; draw(); penned = false; await pen(find(), alive, ms, bars); };
const SHOT = {
  right: `Shiprocket · ${AWB}<b>Delivered</b>12 Nov 2026, 2:32 pm · OTP verified`,
  wrong: "Shiprocket · Order #1074<b>Delivered</b>1▒ Nov 2026, ▒:▒▒ pm",
  chat: "Instagram · Rohan Mehta<b>\"Got it, the colour is lovely!\"</b>12 Nov 2026",
};
const FOUND = {
  right: () => [["✓", "Delivered, OTP verified"], ["✓", `Delivered on ${S.date || MISREAD_DATE}, after the 8 Nov order`], ["✓", `Tracking number ${S.awb || AWB}`]],
  wrong: () => [["✓", "Marked as delivered"], ["✕", "Order number is #1074. This dispute is #1047."], ["?", "I can't read the delivery date."]],
  chat: () => [["✓", "He says it arrived"]],
};
const LOOKING = { right: ["Checking the delivery status", "Checking the date", "Checking the tracking number"], wrong: ["Checking the delivery status", "Checking the order number", "Checking the date"], chat: ["Reading the message"] };
/* Each finding has its place from the start: first a grey line, then the result in the same spot. The panel says what is being checked. */
const findings = k => {
  const { done, doing } = S.reading || { done: Infinity };
  return `<ul class="checks">${FOUND[k]().map(([m, t], i) => `<li class="${i < done ? "" : i === doing ? "doing" : "wait"}" ${i < done ? "" : 'aria-hidden="true"'}><span class="m ${m === "✕" ? "bad" : "no"}">${m}</span><span class="t"><span class="${i < done ? "" : "bars"}">${esc(t)}</span></span></li>`).join("")}</ul>`;
};
const reading = k => S.reading?.k === k;
const thinking = () => S.reading?.doing >= 0;

const show = async (id, ms = 0) => { render(); await pause(ms, id); };
const write1 = async (id, find, ms, bars) => { await say(render, find, () => id === job, ms, bars); if (id !== job) throw "stopped"; };
async function read(k, id) {
  S.reading = { k, done: 0, doing: -1 }; S.working = k === "chat" ? "Reading the message" : "Reading your screenshot";
  await show(id); await view(k === "chat" ? "[data-key=msg]" : "[data-key=proof]", id);
  for (let i = 0; i < LOOKING[k].length; i++) {
    S.reading.doing = i; S.working = LOOKING[k][i]; render(); await loop("#main"); await pause(0, id);
    S.reading.doing = -1; S.reading.done = i + 1; await write1(id, () => document.querySelectorAll(".checks .t > span")[i], PACE.letter, true);
  }
}
async function write(id, logs) {
  S.stage = "ready"; S.writing = {}; S.working = "Writing your reply";
  await show(id); await view("#made-reply", id);
  S.writing.think = true; render(); await loop("#made-reply"); await pause(0, id);
  S.writing = { text: true }; await write1(id, () => $("#made-reply .words span"), PACE.letter, true);
  S.writing = null;
  await finish(id, logs);
}
/* Around the work, one after another: controls, note, log, questions. */
async function finish(id, logs) {
  S.hold = false; await show(id);
  if (S.keep.note !== note()) { S.keep.note = null; await write1(id, () => $("[data-key=note] .note span")); }
  for (const l of logs) { S.log.push(l); await write1(id, () => $(`#side [data-key="${CSS.escape(l[0])}"] .txt > span`), PACE.listLetter); }
  S.working = ""; await write1(id, () => $("#side [data-key=wait] .txt > span"), PACE.listLetter);
  S.keep = null; render();
}

/* Sending: the work closes, then the route fills in one stop at a time, then the agent says what is left to do. */
async function sendOff(id) {
  const go = async change => { Object.assign(S.sending, change); await show(id); };
  const work = $("[data-key=work]"); work.inert = true; work.dataset.grow = "";
  await settle();
  if (scrollY > 1) { const end = scrolled(); scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" }); await end; await pause(0, id); }
  S.sending = { n: 1, doing: -1, road: 0 }; S.keep.asks = []; S.working = "Your reply is going out"; await show(id);
  for (const i of [1, 2]) {
    await go({ road: i });
    S.sending.doing = i; render(); await settle(); await loop("#path"); await pause(0, id);
    await go({ doing: -1, n: i + 1 });
  }
  await go({ road: 3 });
  for (const n of [4, 5, 6]) await go({ n });
  S.sending.note = true; await write1(id, () => $("[data-key=after] .note span"));
  S.sending.logged = true; await write1(id, () => $('#side [data-key="You sent the reply"] .txt > span'), PACE.listLetter);
  Object.assign(S, { sending: null, working: "", hold: false, keep: null }); render();
}

/* ---------- First load: the agent brings in today, then yesterday ---------- */
let boot = null;
async function load() {
  const b = boot = { today: 0, before: 0, say: "Checking what's new today" }, alive = () => boot === b;
  const step = async (ms, change) => { await settle(); await rest(ms); if (!alive()) return false; change(); renderSide(); return true; };
  const list = async (key, count) => {
    for (let n = 1; n <= count; n++) { b[key] = n; b.busy = false; await say(renderSide, () => document.querySelectorAll(`#side [data-list=${key}] .txt > span`)[n - 1], alive, PACE.listLetter, true); if (!alive()) return false; }
    return true;
  };
  await rest(0);                                            // let the page itself appear first
  if (!await step(0, () => b.busy = "today") || !(await loop(".who"), alive())) return;
  if (!await list("today", document.querySelectorAll("#side [data-list=today] .txt").length)) return;
  if (route() === "home") {
    if (!await step(0, () => { b.say = "Going over yesterday"; b.busy = "before"; }) || !(await loop(".who"), alive())) return;
    if (!await list("before", YESTERDAY.length)) return;
  }
  await step(0, () => boot = null);
}

/* As soon as the merchant does something, the list is simply there. */
function endLoad() {
  if (!boot) return;
  boot = null; document.body.classList.add("still"); hurry = true; renderSide(); hurry = false; void document.body.offsetHeight;
  requestAnimationFrame(() => hurry || document.body.classList.remove("still"));
}

/* ---------- Home ---------- */
function disputeCase() {
  const when = S.late ? "6 hours left" : "2 days left", due = S.late ? "Closes today at 6 pm." : "Closes Thu 6 pm.";
  const base = { id: "dispute", name: "Dispute", amount: "₹3,800", red: when, open: "Open dispute" };
  if (S.stage === "ready") return { ...base, label: ["yellow", "Ready to send"], open: "Review reply",
    say: `${due} Your reply is ready${S.proof ? " with your proof of delivery" : ", without proof of delivery"}. Nothing is sent until you review it.`,
    parts: [[1, "Order record"], [1, "Payment"], [S.proof ? 1 : 0, "Proof of delivery"], [0, "Your review"]] };
  return { ...base, label: ["yellow", "Needs proof"],
    say: `${due} With no reply, the ₹3,800 is lost and the ₹76 fee stays deducted. Rohan's bank filed it as "product not received". These are usually won with proof of delivery.`,
    parts: [[1, "Order record"], [1, "Payment"], [0, "Proof of delivery"]] };
}
const caseRow = c => {
  const on = S.open === c.id;
  return `<div class="case" data-key="case-${c.id}"><button class="case-top" data-do="toggle" data-id="${c.id}" aria-expanded="${on}"><span class="name">${c.name}</span>${c.amount ? `<span class="amt">${c.amount}</span>` : ""}${c.red ? label(["red", c.red]) : `<span class="small">${c.when}</span>`}${label(c.label)}<span class="chev"></span></button>
  ${on ? `<div class="case-body" data-key="body" data-grow>${by(c.say)}<div class="parts">${c.parts.map(([ok, t]) => ok ? `<span><span class="yes">✓</span> ${t}</span>` : `<span class="no">○ ${t}</span>`).join("")}</div><button class="btn sm" data-do="open" data-id="${c.id}">${c.open}</button></div>` : ""}</div>`;
};
function home() {
  const mine = ["need", "ready"].includes(S.stage), total = MONEY.reduce((a, m) => a + m.w, 0);
  const elsewhere = { sent: ["blue", "Bank deciding", "You sent the reply on 24 Nov"], accepted: ["blue", "Closed", "You accepted the dispute on 24 Nov"], lost: ["red", "Lost", "Decided 2 Dec"] }[S.stage];
  return `${top()}<h1 hidden>Home</h1>
  <section class="card money" aria-label="Your money"><div class="small">Available balance</div><b class="total">₹2,14,380</b><div class="bar">${MONEY.map(m => `<i class="${m.c}" style="flex:${m.w / total}"></i>`).join("")}</div>
  <div class="keys">${MONEY.map(m => `<span><i class="${m.c}"></i>${m.k}<b>${m.v}</b></span>`).join("")}</div></section>
  <h2>Needs you</h2><section class="card">${[...(mine ? [disputeCase()] : []), ...OTHER_CASES].map(caseRow).join("")}</section>
  ${elsewhere ? `<h2>${S.stage === "sent" ? "Waiting on others" : "Closed"}</h2><section class="card"><button class="case-top" data-do="open" data-id="dispute"><span class="name">Dispute</span><span class="amt">₹3,800</span><span class="small">${elsewhere[2]}</span>${label(elsewhere)}</button></section>` : ""}`;
}
const top = () => `<div class="top"><div class="search">Search payments, orders, disputes…</div><span class="shop">Ochre Lane</span></div>`;

/* ---------- Dispute ---------- */
const PILL = () => ({ sent: ["blue", S.sending?.n < 3 ? "Sending" : "Sent · bank deciding"], accepted: ["blue", "Closed"], lost: ["red", "Lost"] }[S.stage] || ["red", S.late ? "Closes in 6 hours · today 6 pm" : "Closes in 2 days · Thu 6 pm"]);
function note() {
  if (S.stage === "ready") return S.proof === "right"
    ? "Your screenshot shows a delivery with OTP verification, the strongest proof for this reason. I've filled in the reply below. Check it before you send; you can't change it afterwards."
    : S.proof === "wrong" ? "I attached the file because you said it's the right one. I left the delivery date out of the reply, because I can't read it."
    : "This reply has no proof of delivery, so it's weaker. But the case isn't lost by default. Check it before you send; you can't change it afterwards.";
  if (S.late) return "6 hours left, and only proof of delivery is missing. At 6 pm today the ₹3,800 is lost.";
  return "Rohan's bank filed this as \"product not received\". Disputes like this are usually won with proof of delivery: the courier's delivery page, or a screenshot of it. I've attached what Waymark already has.";
}
const line = (key, ok, name, sub, right, under = "") => `<div class="row" data-key="${key}" data-grow><span class="${ok ? "yes" : "no"}">${ok ? "✓" : "○"}</span><div><b>${name}</b><div class="small">${sub}</div></div><span class="small side-note">${right}</span>${under ? `<div class="under" data-key="under">${under}</div>` : ""}</div>`;

function proofRow() {
  if (S.proof === "right" || reading("right")) {
    const hold = S.hold ? "hold" : "";
    return line("proof", S.proof === "right", "Proof of delivery", "shiprocket-1047.png · uploaded 11:00", `<button class="link ${hold}" data-do="pick">Replace</button>`,
      `<div class="pair" data-key="right"><button class="shot" data-do="zoom">${SHOT.right}<em class="${hold}">Open screenshot</em></button>
      ${by(`${findings("right")}
      ${S.fixing ? `<form class="fix" data-form="fix"><label>Delivery date<input name="date" value="${esc(S.date)}"></label><label>Tracking number<input name="awb" value="${esc(S.awb)}"></label><button class="btn sm">Save</button><button type="button" class="btn quiet sm" data-do="fix">Cancel</button></form>`
        : `<button class="link ${hold}" data-do="fix">Correct something</button>`}`, "", 'id="made-check"', thinking())}</div>`);
  }
  if (S.proof === "wrong") return line("proof", true, "Proof of delivery", "shiprocket-1074.png · order #1074 on the page", '<button class="link" data-do="pick">Replace</button>');
  if (S.bad || reading("wrong")) {
    const hold = S.hold ? "hold" : "";
    return line("proof", false, "Proof of delivery", hold ? "shiprocket-1074.png · uploaded 11:00" : "shiprocket-1074.png · not attached", "Your upload",
      `<div class="pair" data-key="wrong"><div class="shot">${SHOT.wrong}</div>${by(findings("wrong"), "", "", thinking())}</div>
      <div class="tools ${hold}"><button class="btn sm" data-do="pick">Upload a different file</button><button class="btn quiet sm" data-do="insist">This is the right file</button></div>`);
  }
  return line("proof", false, "Proof of delivery", S.noProof ? "Not added" : "Needed. The courier's delivery page, or a screenshot of it", S.noProof ? "" : "Required",
    `<button class="drop" data-do="pick" ${S.hold ? "disabled" : ""}><b>Add a screenshot or PDF</b><span class="small">Shiprocket, Delhivery or any courier's delivery page</span></button>
    ${S.noProof || S.options ? "" : '<div class="tools"><button class="link" data-do="options">I can\'t find it</button></div>'}`);
}
function options() {
  return `<div class="group" data-key="options" data-grow><h2 id="options">Without proof of delivery</h2>${by("This reason is hard to win without it, because the bank only has Rohan's word and your order record. You can:")}
  <section class="card options">
    <div class="option"><div><b>Keep looking</b><div class="small">Your courier keeps delivery records. Search its panel for order #1047, or ask for the delivery page.</div></div><button class="btn quiet sm" data-do="pick">Add proof</button></div>
    <div class="option"><div><b>Send what you have</b><div class="small">Your order and payment records. Weaker, but the case isn't lost by default.</div></div><button class="btn quiet sm" data-do="without">Prepare reply</button></div>
    <div class="option"><div><b>Accept the dispute</b><div class="small">Close it now. The ₹3,800 and the ₹76 fee stay deducted, and you can't reopen it.</div></div><button class="btn quiet sm" data-do="accept">Accept…</button></div>
  </section><p class="small">If you do nothing, the dispute is lost ${S.late ? "today" : "on Thu 26 Nov"} at 6 pm. That's the same as accepting it.</p></div>`;
}
/* After sending: the reply's route. Reached stops are filled, the line runs to where it is now, and what follows is shown last.
   Waymark carries the reply, not the agent, so this is blue and not the orange stone. */
const ROUTE = [
  { when: "21 Nov", what: "Dispute opened" },
  { when: "24 Nov, 11:02 am", doing: "Sending your reply to Waymark", what: 'You sent your reply. <button class="link" data-do="view">View it</button>' },
  { when: "24 Nov, 11:02 am", doing: "Passing it to Rohan's bank", what: "Waymark passed it to Rohan's bank" },
  { when: "Next · no date given", what: "<b>Rohan's bank decides</b>", now: true },
  { when: "If you win", what: "₹3,800 comes back to your balance.", end: true },
  { when: "If you lose", what: "₹3,800 and the ₹76 fee stay deducted.", end: true },
];
function path() {
  const { n, doing, road } = S.sending || { n: ROUTE.length, doing: -1, road: 3 };
  return `<div class="group" data-key="path" data-grow><h2>What happens next</h2><section class="card" id="path"><ol class="route">${ROUTE.map((s, i) => {
    const busy = i === doing, on = i < n || busy;
    return `<li class="${s.end ? "end-of" : i < n ? s.now ? "now" : "done" : ""}" ${on ? "" : 'aria-hidden="true"'}>${s.end ? "" : `<i class="stop ${busy ? "think" : ""}"><b class="beat"></b></i>`}${i < 3 ? `<i class="road ${i < road ? "on" : ""}"></i>` : ""}<span class="small ${on ? "" : "wait"}">${s.when}</span><span class="what ${on ? "" : "wait"}"><span data-key="${busy ? "doing" : "done"}">${busy || (!on && s.doing) ? s.doing : s.what}</span></span></li>`;
  }).join("")}</ol></section></div>`;
}
function dispute() {
  const head = `${top()}<div class="small crumb"><a href="#/">Home</a> / Disputes / DSP-310</div><div class="head"><h1>Dispute on order #1047</h1>${label(PILL())}</div>`;
  if (S.stage === "lost") return `${head}<section class="card lost"><div class="sum">−₹3,876</div><div class="small">₹3,800 + ₹76 fee · stays deducted</div><p>Rohan's bank sided with him. The reason Waymark passed on: the proof didn't show the delivery address.</p><p class="small">Decided 2 Dec · No appeal offered</p><div class="tools"><button class="link" data-do="view">View what you sent</button></div></section>`;
  const facts = `<dl class="card facts">${[["Amount", "₹3,800"], ["Fee", "₹76"], ["Bank's reason", "Product not received"], ["Customer", "Rohan Mehta"], ["Paid", "8 Nov · card"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;
  if (S.stage === "accepted") return `${head}${facts}${by("You accepted the dispute on 24 Nov. The ₹3,800 and the ₹76 fee stay deducted. Nothing is left to do.")}`;
  if (S.stage === "sent") return `${head}${facts}${path()}
    ${!S.sending || S.sending.note ? `<div data-key="after" data-grow>${by("<span>There's nothing for you to do now. The bank decides, and Waymark hasn't given a date. I'll tell you as soon as something changes.</span>")}</div>` : ""}
    ${S.sending ? '<div class="foot" data-key="skip"><button class="link" data-do="skip">Skip to the result</button></div>' : ""}`;

  const ready = S.stage === "ready";
  const rows = [line("order", true, "Order record", "Chanderi dress · placed 8 Nov", "From Waymark"), line("pay", true, "Payment record", "Card · ₹3,800", "From Waymark")];
  const msg = line("msg", S.message, "Message from the customer", S.message ? "instagram-rohan.png · says it arrived" : reading("chat") ? "instagram-rohan.png" : "Optional. A chat where he says it arrived", S.message ? "Your upload" : reading("chat") ? "" : `<button class="btn quiet sm" data-do="pickmsg" ${S.hold ? "disabled" : ""}>Add</button>`,
    reading("chat") ? `<div class="pair" data-key="chat"><div class="shot">${SHOT.chat}</div>${by(findings("chat"), "", "", thinking())}</div>` : "");
  const said = S.keep?.note || note();
  const all = S.late && !S.proof ? [proofRow(), ...rows, msg] : [...rows, proofRow(), msg];
  return `${head}${facts}<div class="group" data-key="work"><div data-key="note" data-grow>${by(`<span data-key="${said.slice(0, 30).replace(/"/g, "")}">${said}</span>`)}</div>
  <h2>Your evidence</h2><section class="card">${all.join("")}</section>
  ${S.options ? options() : ""}
  ${ready ? `<div class="group" data-key="reply" data-grow><h2>Your reply</h2><section class="card reply" id="made-reply">${S.editing
      ? `<div data-key="edit"><textarea id="text" aria-label="Your reply">${esc(reply())}</textarea><div class="tools"><button class="btn sm" data-do="saveedit">Save</button><button class="btn quiet sm" data-do="canceledit">Cancel</button></div></div>`
      : `<div data-key="read">${S.reply === null ? by(`<p class="words"><span class="${S.writing && !S.writing.text ? "bars" : ""}">${esc(reply())}</span></p>`, S.writing?.think ? "busy" : "", "", !!S.writing?.think) : `<p>${esc(reply())}</p>`}<div class="tools ${S.hold ? "hold" : ""}"><button class="link" data-do="edit">Edit reply</button><span class="small">${S.reply === null ? "Written by the agent" : "Edited by you"}</span></div></div>`}</section></div>` : ""}
  <div class="foot"><button class="btn" data-do="review" ${ready && !S.hold && !S.editing && !S.fixing ? "" : "disabled"}>Review &amp; send</button><span class="small">${S.hold ? 'The agent is working. <button class="link" data-do="skip">Skip to the result</button>' : ready ? "Nothing goes to Waymark until you press send." : "Add proof of delivery to send."}</span></div></div>`;
}

/* ---------- Agent side ---------- */
const asks = () => S.keep?.asks || (route() === "home" ? ["first", "hold"]
  : S.stage === "lost" ? ["next", "contact"] : S.stage === "sent" ? ["time", "lose"] : S.stage === "accepted" ? []
  : S.options ? ["proof", "account"] : S.stage === "ready" ? ["reject", ...(S.message ? [] : ["message"]), "otp"] : ["proof", "lostproof", "refund"]);
function side() {
  const at = route(), wait = S.stage === "need" ? "Waiting for proof of delivery" : S.stage === "ready" ? "Waiting for you to send" : "";
  const now = boot?.say || S.working, status = now || (S.stage === "sent" ? "Waiting for Rohan's bank" : wait || "Nothing to do on this case");
  const item = shown => ([t, time, to], i) => { const inner = `<span class="no">✓</span><span class="txt"><span class="${i < shown ? "" : "bars"}">${esc(t)}</span></span><time>${time}</time>`; return `<li class="${i < shown ? "" : "soon"}" data-key="${esc(t)}" data-grow>${to && at === "dispute" && S.stage === "ready" ? `<button data-do="show" data-id="${to}" title="Show what this made">${inner}</button>` : `<div>${inner}</div>`}</li>`; };
  const today = boot ? boot.today : Infinity, before = boot ? boot.before : Infinity;
  return `<div class="who"><span class="stone ${boot?.busy ? "think" : ""}">${stone}</span><div><h3>Agent</h3><div class="small" role="status">${status}</div></div></div>
  <div class="day">Today</div><ol class="log ${boot?.busy === "today" ? "busy" : ""}" data-list="today">${S.log.slice(0, S.sending && !S.sending.logged ? -1 : undefined).map(item(today)).join("")}${wait && !S.working && !S.hold ? `<li data-key="wait" data-grow class="${today > S.log.length ? "" : "soon"}"><div><span class="no">○</span><span><span class="txt"><span class="${today > S.log.length ? "" : "bars"}">${wait}</span></span><br>${label(["yellow", "Needs you"])}</span><span></span></div></li>` : ""}</ol>
  ${at === "home" ? `<div class="day" data-key="yday">Yesterday</div><ol class="log ${boot?.busy === "before" ? "busy" : ""}" data-key="yday" data-list="before">${YESTERDAY.map(item(before)).join("")}</ol>` : ""}
  ${S.talk.length ? `<div class="talk" data-key="talk">${S.talk.map((m, i) => m.me ? `<div class="q" data-key="t${i}" data-grow>${esc(m.t)}</div>` : by(`<span data-key="a" ${m.thinking ? 'class="bars" aria-hidden="true"' : ""}>${esc(m.t)}</span>`, m.go ? "busy" : "", `data-key="t${i}" data-grow`, m.go)).join("")}</div>` : ""}
  <div class="chips ${boot ? "wait" : ""}" data-key="chips">${asks().filter(k => !S.talk.some(m => m.k === k)).map(k => `<button data-do="ask" data-id="${k}" data-key="${k}">${ANSWERS[k].q}</button>`).join("")}</div>
  <div class="end" data-key="end"><p class="small">I only see your Waymark account and what you upload. I never send anything or move money without your OK.</p>
  <form class="ask" data-form="ask"><input name="q" aria-label="Ask the agent" placeholder="Ask about this page" autocomplete="off"><button>Ask</button></form></div>`;
}

const NAV = [["Home", "#/", "home"], ["Payments"], ["Settlements"], ["Disputes", "#/disputes/DSP-310", "dispute"], ["Documents"], ["Refunds"], ["Reports"]];
function renderSide(delay = 0) { const t = update($("#side"), side(), delay); save(); return t; }
/* fresh: a different page, so it fades in as a whole instead of morphing */
function renderNav() {
  update($("#nav"), `<div class="logo">◆ Waymark</div>${NAV.map(([n, h, r]) => h ? `<a class="item" href="${h}" ${r === route() ? 'aria-current="page"' : ""}>${n}</a>` : `<button class="item" data-do="later">${n}</button>`).join("")}<button class="item last" data-do="menu">Prototype menu</button>`);
}
function render(fresh = false) {
  renderNav();
  const html = route() === "home" ? home() : dispute(), main = $("#main");
  if (fresh) { main.innerHTML = html; fade(main); quietAt = performance.now() + FADE; renderSide(FADE); } else renderSide(update(main, html));
}

/* ---------- Opening the dispute from home ----------
   The card the merchant pressed travels up and becomes the case's own card. The page then fills in, in reading order. */
let turning = 0, ghost = null, jumped = false;
const play = (el, frames, duration, more) => { const a = el.animate(frames, { duration, easing: "ease-out", fill: "backwards", ...more }); return Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, duration + 400))]); };
function stopTurn() { turning++; ghost?.remove(); ghost = null; $(".app").inert = false; }
async function openCase() {
  stopTurn();
  const main = $("#main"), row = main.querySelector("[data-key=case-dispute]") || main.querySelector(".case-top[data-id=dispute]");
  if (still() || !row) { render(true); scrollTo(0, 0); return; }
  const me = turning, app = $(".app"), stays = scrollY < 1, box = r => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  app.inert = true; quietAt = performance.now() + 2600; renderNav();
  const from = row.getBoundingClientRect();
  ghost = Object.assign(document.createElement("div"), { className: "card ghost-card", innerHTML: `<div>${row.outerHTML}</div>` });
  Object.assign(ghost.style, box(from)); ghost.inert = true; ghost.firstChild.style.width = from.width + "px"; document.body.append(ghost);
  await Promise.all([...main.children].filter(e => !(stays && e.matches(".top"))).map(e => play(e, [{ opacity: 1 }, { opacity: 0 }], 200, { fill: "forwards" })));
  if (me !== turning) return;
  main.innerHTML = dispute(); scrollTo(0, 0);
  const card = main.querySelector(".facts, .lost"), work = main.querySelector("[data-key=work]"), first = [...main.children].filter(e => e.matches(".crumb, .head") || (!stays && e.matches(".top")));
  const groups = [[...first, ...card.children]];
  for (const e of [...main.children].flatMap(e => e === work ? [...e.children] : [e])) {
    if (e === card || e.matches(".top, .crumb, .head")) continue;
    e.previousElementSibling?.matches("h2") ? groups.at(-1).push(e) : groups.push([e]);
  }
  groups.flat().forEach(e => e.style.opacity = 0); card.style.opacity = 0;
  play(ghost.firstChild, [{ opacity: 1 }, { opacity: 0 }], 460, { easing: "ease-in", fill: "forwards" });
  await play(ghost, [box(from), box(card.getBoundingClientRect())], 460, { easing: EASE, fill: "forwards" });
  if (me !== turning) return;
  card.style.opacity = ""; ghost.remove(); ghost = null;
  for (const g of groups) {
    g.forEach(e => e.style.opacity = "");
    await Promise.all(g.map(e => play(e, [{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], 280)));
    if (me !== turning) return;
  }
  app.inert = false; quietAt = performance.now(); main.focus({ preventScroll: true }); renderSide();
}

/* ---------- Dialogs ---------- */
const dialog = $("#dialog");
function ask(html) { dialog.innerHTML = html; if (!dialog.open) dialog.showModal(); }
const close = () => dialog.open && dialog.close();
const picker = (title, files, kind) => ask(`<h2>${title}</h2><div class="stack"><p class="small">Sample files, so you don't need your own.</p><div class="files">${files.map(f => `<button data-do="file" data-kind="${kind}" data-id="${f.id}"><b>${f.name}</b><span class="small">${f.note}</span></button>`).join("")}</div><div><button class="btn quiet" data-do="close">Cancel</button></div></div>`);
const sending = () => `<div class="send"><p>${esc(reply())}</p><div class="small">${attached().map(([a, f]) => f || a).join(" · ")}</div></div>`;

let talking = 0;
async function answer(q, text, k) {
  const id = ++talking, here = S; S.talk = S.talk.filter(m => !m.thinking);
  S.talk.push({ me: true, t: q, k }); render(); await settle();
  while (S.working && S === here) await rest(300);             // finish the work first, then answer
  if (id !== talking || S !== here) return;
  const m = { thinking: true, t: text }; S.talk.push(m); render(); await settle();
  $(".talk > :last-child").scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); await settle(); m.go = true; render(); await loop(".talk"); m.go = false;
  if (id !== talking || S !== here || !S.talk.includes(m)) return;
  m.thinking = false;
  await say(render, () => $(".talk > :last-child [data-key=a]"), () => id === talking && S === here, PACE.letter, true);
  $(".talk > :last-child")?.scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" });
}
function question(k, typed) {
  const a = ANSWERS[k], q = typed || a.q;
  event(`Asked: ${q}`);
  if (a.do === "options") { S.talk.push({ me: true, t: q, k }, { t: "I've put your options on the page." }); return openOptions(); }
  answer(q, a.a, k);
}
async function openOptions() { S.options = true; render(); await settle(); if ($("[data-key=options]") && !seen("[data-key=options]")) $("[data-key=options]").scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); }

/* ---------- Actions ---------- */
const act = {
  toggle: d => { S.open = S.open === d.id ? "" : d.id; render(); },
  open: d => d.id === "dispute" ? location.hash = "#/disputes/DSP-310" : act.later(),
  later: () => { const t = $("#toast"); t.textContent = "This page isn't built yet."; t.classList.add("on"); clearTimeout(act.tt); act.tt = setTimeout(() => t.classList.remove("on"), 1800); },
  close,
  pick: () => picker("Add proof of delivery", PROOF_FILES, "proof"),
  pickmsg: () => picker("Add a message from the customer", MESSAGE_FILES, "message"),
  file: d => {
    close();
    if (d.kind === "message") return run(async id => {
      await read("chat", id); S.message = true; S.reading = null; event("Added customer message"); await show(id);
      const logs = [["Read Rohan's message and added it", "11:01"]];
      if (S.stage !== "ready") return finish(id, logs);
      if (S.reply !== null) return finish(id, [...logs, ["Left your edited reply as it is", "11:01"]]);
      await write(id, [...logs, ["Added his message to the reply", "11:01"]]);
    });
    Object.assign(S, { proof: null, bad: false, options: false, fixing: false, editing: false, noProof: false, stage: "need", reply: null });
    S.log = S.log.filter(l => !l[2]);
    event(`Uploaded shiprocket-${d.id === "right" ? "1047" : "1074"}.png`);
    if (d.id === "wrong") return run(async id => { await read("wrong", id); S.bad = true; S.reading = null; await finish(id, [["Read your upload: order #1074, not #1047. Didn't attach it", "11:00"]]); });
    run(async id => {
      await read("right", id);
      Object.assign(S, { proof: "right", date: MISREAD_DATE, awb: AWB, reading: null });
      await write(id, [["Read your Shiprocket screenshot", "11:00", "made-check"], ["Filled in the reply", "11:00", "made-reply"]]);
    });
  },
  insist: () => run(async id => { Object.assign(S, { proof: "wrong", bad: false }); event("Insisted on the wrong file"); await show(id); await write(id, [["Attached shiprocket-1074.png because you asked", "11:01"], ["Filled in the reply, without a date", "11:01", "made-reply"]]); }),
  options: () => { event("Said they can't find proof"); openOptions(); },
  skip: () => { hurry = true; document.body.classList.add("still"); wake(); },
  without: () => run(async id => { Object.assign(S, { noProof: true, options: false }); event("Chose to send without proof"); await show(id); await write(id, [["Filled in the reply, without proof of delivery", "11:00", "made-reply"]]); }),
  accept: () => ask(`<h2>Accept this dispute?</h2><div class="stack"><ul class="points"><li>The ₹3,800 goes to Rohan, and the ₹76 fee stays deducted.</li><li>You can't reopen it.</li></ul><div class="foot"><button class="btn" data-do="acceptyes">Accept and close</button><button class="btn quiet" data-do="close" autofocus>Go back</button></div></div>`),
  acceptyes: () => { close(); S.stage = "accepted"; S.options = false; S.log.push(["You accepted the dispute", "11:02"]); event("Accepted the dispute"); render(true); scrollTo(0, 0); },
  zoom: () => { event("Opened the screenshot"); ask(`<h2>shiprocket-1047.png</h2><div class="stack"><div class="big"><span>Shiprocket</span><b>Delivered</b><span>12 Nov 2026, 2:32 pm</span><span>OTP verified</span><span class="small">AWB ${AWB} · Order #1047</span></div><div><button class="btn quiet" data-do="close">Close</button></div></div>`); },
  fix: () => { S.fixing = !S.fixing; render(); if (S.fixing) $("[name=date]").focus(); },
  edit: () => { S.editing = true; render(); $("#text").focus(); },
  canceledit: () => { S.editing = false; render(); },
  saveedit: () => { const t = $("#text").value.trim(); if (t && t !== reply()) { S.reply = t; event("Edited the reply"); } S.editing = false; render(); },
  review: () => { event("Opened the final check"); ask(`<h2>Send this reply to Waymark?</h2><div class="stack">${sending()}<ul class="points"><li>Waymark passes it to Rohan's bank.</li><li>You can't change it or add to it after sending.</li><li>If the bank sides with Rohan, the ₹3,800 and the ₹76 fee are not returned.</li></ul><div class="foot"><button class="btn" data-do="send">Send reply</button><button class="btn quiet" data-do="close" autofocus>Go back</button></div></div>`); },
  send: () => {
    close(); S.sentText = reply();
    const wrong = S.sentText.includes(MISREAD_DATE), right = S.sentText.includes(TRUE_DATE);
    event(`Sent the reply. Delivery date in it: ${wrong ? "14 Nov (mistake NOT caught)" : right ? "12 Nov (mistake caught)" : "none"}`);
    $("#main").focus({ preventScroll: true });
    run(id => { S.stage = "sent"; S.log.push(["You sent the reply", "11:02"]); return sendOff(id); });   // sent from this moment, even if they leave mid-way
  },
  view: () => ask(`<h2>What you sent</h2><div class="stack">${sending()}<div><button class="btn quiet" data-do="close">Close</button></div></div>`),
  ask: d => question(d.id),
  show: d => { const el = document.getElementById(d.id); el.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" }); el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); },
  menu: () => ask(`<h2>Prototype menu</h2><div class="stack"><p class="small">For you, not for testers. Add <b>?test</b> to the address to hide this menu.</p><div class="menu">
    <button class="btn quiet" data-do="jump" data-id="start">Start over</button><button class="btn quiet" data-do="jump" data-id="ready">Dispute: reply ready</button><button class="btn quiet" data-do="jump" data-id="late">Dispute: 6 hours left</button><button class="btn quiet" data-do="jump" data-id="lost">Dispute: lost</button></div>
    <div class="send"><b>What happened in this session</b>${S.events.length ? S.events.map(([s, t]) => `<div>${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · ${esc(t)}</div>`).join("") : "<div>Nothing yet</div>"}</div><div><button class="btn" data-do="close">Close</button></div></div>`),
  jump: d => {
    close(); job++; boot = null; hurry = false; document.body.classList.remove("still"); S = fresh();
    if (d.id === "late") S.late = true;
    if (d.id === "ready" || d.id === "lost") { Object.assign(S, { proof: "right", date: MISREAD_DATE, awb: AWB, stage: "ready" }); S.log.push(["Read your Shiprocket screenshot", "11:00", "made-check"], ["Filled in the reply", "11:00", "made-reply"]); }
    if (d.id === "lost") { S.stage = "lost"; S.log.push(["You sent the reply", "24 Nov"], ["Waymark passed on the bank's decision: lost", "2 Dec"]); }
    const to = d.id === "start" ? "#/" : "#/disputes/DSP-310";
    if (d.id === "start") load();
    if (location.hash === to || (to === "#/" && !location.hash)) render(true); else { jumped = true; location.hash = to; }
    scrollTo(0, 0);
  },
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-do]");
  if (b || e.target.closest("a[href]")) endLoad();
  if (b && !b.disabled) act[b.dataset.do](b.dataset);
  else if (e.target === dialog) close();
});
document.addEventListener("submit", e => {
  e.preventDefault(); endLoad();
  const f = new FormData(e.target);
  if (e.target.dataset.form === "fix") {
    const date = f.get("date").trim() || S.date, awb = f.get("awb").trim() || S.awb;
    if (S.reply !== null) S.reply = S.reply.replaceAll(S.date, date).replaceAll(S.awb, awb);
    if (date !== S.date) { S.log.push([`You corrected the delivery date to ${date}`, "11:01"]); event(`Corrected the date to ${date}`); }
    if (awb !== S.awb) { S.log.push(["You corrected the tracking number", "11:01"]); event("Corrected the tracking number"); }
    Object.assign(S, { date, awb, fixing: false }); render();
  } else {
    const q = f.get("q").trim(); if (!q) return;
    e.target.reset();
    const k = [...asks(), ...(route() === "home" ? ["refund"] : ["proof", "refund", "message", "otp", "time", "hold"])].find(k => ANSWERS[k].m.test(q));
    if (k) return question(k, q);
    event(`Asked (no answer): ${q}`);
    answer(q, "I don't have an answer for that. I can help with what's on this page, or you can ask Waymark support.");
  }
});
addEventListener("hashchange", () => { if (S.hold) { job++; Object.assign(S, { working: "", reading: null, writing: null, sending: null, hold: false, keep: null }); }
  S.talk = []; event(route() === "home" ? "Opened home" : "Opened the dispute");
  if (route() === "dispute" && !jumped) return openCase();
  jumped = false; stopTurn(); render(true); scrollTo(0, 0); });
if (new URLSearchParams(location.search).has("test")) document.head.insertAdjacentHTML("beforeend", "<style>nav .last{display:none!important}</style>");
load(); render(true);
