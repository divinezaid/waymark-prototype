import { CASES, FORMS, setup } from "./cases.js";

const $ = s => document.querySelector(s);
export const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
/* Testers get an intro and "End session" instead of the menu. On by default anywhere but this computer; ?menu brings the menu back. */
const params = new URLSearchParams(location.search), TEST = params.has("test") || (!["localhost", "127.0.0.1"].includes(location.hostname) && !params.has("menu"));
/* ?panel=folded: a variant to compare. Finished steps of one case fold into one line, with its latest result. */
const FOLD = params.get("panel") === "folded";
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* ---------- The agent: a kilometre stone ----------
   In the panel it is drawn again in one line while it thinks. Beside its work, the small mark changes shape.
   Both start and end as the resting stone. ".beat" marks the part whose loop we wait for. */
const OUT = "M5.5 36V18.5a14.5 14.5 0 0 1 29 0V36a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 36Z";
const EYES = '<g class="eyes" fill="#14233A" stroke="none"><ellipse cx="14.8" cy="26.5" rx="2.3" ry="3.3"/><ellipse cx="25.2" cy="26.5" rx="2.3" ry="3.3"/></g>';   // open at rest, gone while it thinks
const mark = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="' + OUT + '" fill="#fff" stroke="#FF6B00" stroke-width="3"/><path d="M5.5 18.5a14.5 14.5 0 0 1 29 0Z" fill="#FF6B00"/>' + EYES + '</svg><i class="shape beat"><b></b></i>';
const stone = '<svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="#FF6B00" stroke-width="3"><clipPath id="inside"><path d="' + OUT + '"/></clipPath><path class="ghost" d="' + OUT + '"/><path d="' + OUT + '" fill="#fff" stroke="none"/><g clip-path="url(#inside)" stroke="none" fill="#FF6B00"><rect class="lid" x="4" y="2" width="32" height="16.5"/></g><path class="ink beat" d="' + OUT + '" pathLength="100" stroke-linecap="round"/>' + EYES + '</svg>';
export const by = (html, cls = "note", extra = "", think = false) => `<div class="by" ${extra}><span class="mark ${think ? "think" : ""}" title="From the agent">${mark}</span><div class="${cls}">${html}</div></div>`;
/* Status labels: pale, with a small icon that says what kind of status it is. */
const icon = d => `<svg viewBox="0 0 20 20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const SIGN = {
  clock: icon('<circle cx="10" cy="10" r="7.5"/><path d="M10 5.8V10l2.8 1.7"/>'),
  alert: icon('<path d="M8.7 3.6 2.4 14.4a1.5 1.5 0 0 0 1.3 2.2h12.6a1.5 1.5 0 0 0 1.3-2.2L11.3 3.6a1.5 1.5 0 0 0-2.6 0ZM10 8v3.4M10 13.9v.1"/>'),
  fail: icon('<circle cx="10" cy="10" r="7.5"/><path d="m7.6 7.6 4.8 4.8m0-4.8-4.8 4.8"/>'),
  done: icon('<circle cx="10" cy="10" r="7.5"/><path d="m6.9 10.2 2.2 2.2 4.1-4.5"/>'),
  busy: icon('<circle cx="10" cy="10" r="7.5" stroke-dasharray="3.4 2.49"/>'),
  send: icon('<path d="M17 3 8.6 11.4M17 3l-5.2 14-3.2-5.6L3 8.2Z"/>'),
};
const signOf = (c, t) => /left|Closes|Due|due|Past|Leaves|On hold/.test(t) ? "clock" : /^Sending|Ready to send|drafted|refund ready/.test(t) ? "send" : c === "red" ? "fail" : c === "green" || /^Closed/.test(t) ? "done" : c === "blue" || /\d of \d/.test(t) ? "busy" : "alert";
export const label = ([c, t]) => `<span class="label ${c}">${SIGN[signOf(c, t)]}<span>${t}</span></span>`;

/* ---------- State ---------- */
const fresh = () => ({
  stage: "need",            // need → ready → sent | accepted | lost
  proof: null,              // right | wrong
  bad: false,               // wrong file waiting for a decision
  date: null, awb: null, message: false, noProof: false,
  reply: null,              // the merchant's own text once edited
  editing: false, fixing: false, options: false, late: false,
  open: "", talk: [], feed: [], working: "", events: [], t0: Date.now(),
  cases: Object.fromEntries(Object.entries(CASES).map(([k, c]) => [k, c.fresh()])),
  log: [["Saw the dispute open on order #1047", "9:41"], ["Read the bank's reason: product not received", "9:41"], ["Attached your order record and payment", "9:42"]],
});
export let S = fresh();
let job = 0;
try { const saved = JSON.parse(sessionStorage.waymark); if (saved?.log) S = { ...S, ...saved, queue: null, working: "", reading: null, writing: null, sending: null, hold: false, keep: null, talk: saved.talk.map(m => ({ ...m, thinking: false, go: false, done: true })) }; } catch {}
const save = () => { try { sessionStorage.waymark = JSON.stringify(S); } catch {} };
export const event = name => S.events.push([Math.round((Date.now() - S.t0) / 1000), name]);
const route = () => location.hash.startsWith("#/disputes") ? "dispute" : Object.keys(CASES).find(k => location.hash.startsWith(CASES[k].hash)) || "home";
/* The case on screen, when it isn't the dispute. */
const now = () => CASES[route()], its = () => S.cases[route()], logOf = () => now() ? its().log : S.log;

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
  setTimeout(() => n.remove(), closeAfter + TIME + 400);      // a covered window can freeze the animation; the element still has to go
}

/* ---------- Work, shown where the merchant is looking ---------- */
/* Pace, in milliseconds. Writing runs at reading speed, so nothing has to wait to be read. */
const PACE = { letter: 30, listLetter: 20 };
/* One full loop of the thinking animation, so it always lands on the resting stone before the writing starts. */
const loop = where => hurry ? Promise.resolve() : new Promise(done => {
  const el = still() ? null : $("#side .live .think .beat") || $(where + " .think .beat, " + where + ".think .beat");
  const end = () => { resting.delete(end); el?.removeEventListener("animationiteration", end); done(); };
  resting.add(end); el?.addEventListener("animationiteration", end); setTimeout(end, el ? 3600 : 900);
});
const resting = new Set(), wake = () => resting.forEach(r => r());
const rest = ms => hurry ? Promise.resolve() : new Promise(r => { const go = () => { resting.delete(go); r(); }; resting.add(go); setTimeout(go, ms); });
/* Still means still: the planned time has passed and no opening, closing or fading is left running. */
const busyNow = () => performance.now() < quietAt || document.getAnimations().some(a => a.playState === "running" && a.effect.getTiming().iterations !== Infinity && !a.effect.target?.closest("dialog"));
/* A covered window can freeze animations, so it never waits more than 0.8 s past the plan. */
const settle = async () => { const from = performance.now(); while (!hurry && busyNow() && performance.now() < Math.max(from, quietAt) + 800) await rest(Math.max(16, quietAt - performance.now())); };
const pause = async (ms, id) => { await settle(); await rest(ms); if (id !== job) throw "stopped"; };
/* While the agent works, everything around it stays as it was: note, questions, controls. */
export const run = async f => {
  answerNow();                                              // an answer still being written is simply there
  const id = ++job; boot = null; S.keep = S.keep || { note: note(), asks: asks() }; S.hold = true;
  try { await f(id); } catch (e) { if (e !== "stopped") throw e; }
  if (id === job && hurry) { hurry = false; document.body.classList.remove("still"); fade($("#main")); }
};
const seen = sel => { const r = $(sel).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight - 80; };
const scrolled = () => new Promise(r => { addEventListener("scrollend", r, { once: true }); setTimeout(r, still() ? 0 : 900); });
const view = async (sel, id) => { if (seen(sel)) return; const end = scrolled(); $(sel).scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); await end; await pause(0, id); };
/* Writes an element's text left to right. The full text keeps its space, so lines never jump. */
const inView = el => { const r = el.getBoundingClientRect(), f = el.closest(".flow")?.getBoundingClientRect(); return (!f || (r.bottom > f.top && r.top < f.bottom)) && r.bottom > 0 && r.top < innerHeight; };
/* bars: the text had grey lines in its place while the agent was thinking. The writing replaces them, left to right. */
async function pen(el, alive, ms = PACE.letter, bars = false) {
  if (!el) return;
  const text = el.textContent;
  if (still() || !inView(el)) return;
  const done = new Text(), rest = Object.assign(document.createElement("span"), { className: bars ? "bars left" : "unwritten", textContent: text });
  const edge = bars ? Object.assign(document.createElement("span"), { className: "edge" }) : null, SOFT = 7;      // the grey fades in over a few letters, so its end glides instead of jumping
  el._writing = true; el.replaceChildren(done, ...(edge ? [edge] : []), rest);
  await settle();
  const t0 = performance.now(); let n = 0;
  while (n < text.length && alive() && !hurry) {
    await new Promise(next => { const t = setTimeout(next, 120); requestAnimationFrame(() => { clearTimeout(t); next(); }); });   // the timer keeps it going in a covered window
    const k = Math.min(text.length, Math.floor((performance.now() - t0) / ms) + 1);
    if (k !== n) { n = k; done.data = text.slice(0, n); if (edge) edge.textContent = text.slice(n, n + SOFT); rest.textContent = text.slice(edge ? n + SOFT : n); }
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
export const attach = (k, found, looking) => { FOUND[k] = found; LOOKING[k] = looking; };
const FOUND = {
  right: () => [["✓", "Delivered, OTP verified"], ["✓", `Delivered on ${S.date || MISREAD_DATE}, after the 8 Nov order`], ["✓", `Tracking number ${S.awb || AWB}`]],
  wrong: () => [["✓", "Marked as delivered"], ["✕", "Order number is #1074. This dispute is #1047."], ["?", "I can't read the delivery date."]],
  chat: () => [["✓", "He says it arrived"]],
};
const LOOKING = { right: ["Checking the delivery status", "Checking the date", "Checking the tracking number"], wrong: ["Checking the delivery status", "Checking the order number", "Checking the date"], chat: ["Reading the message"] };
/* Each finding has its place from the start: first a grey line, then the result in the same spot. The panel says what is being checked. */
export const findings = k => {
  const { done, doing } = reading(k) ? S.reading : S.queue?.includes(k) ? { done: 0, doing: -1 } : { done: Infinity };
  return `<ul class="checks" data-read="${k}">${FOUND[k]().map(([m, t], i) => `<li class="${i < done ? "" : i === doing || doing === "all" ? "doing" : "wait"}" ${i < done ? "" : 'aria-hidden="true"'}><span class="m ${m === "✕" ? "bad" : "no"}">${m}</span><span class="t"><span class="${i < done ? "" : "bars"}">${esc(t)}</span></span></li>`).join("")}</ul>`;
};
export const reading = k => S.reading?.k === k;
export const thinking = () => S.reading?.doing >= 0 || S.reading?.doing === "all";

export const show = async (id, ms = 0) => { render(); await pause(ms, id); };
const write1 = async (id, find, ms, bars) => { await say(render, find, () => id === job, ms, bars); if (id !== job) throw "stopped"; };
/* together: one look at everything, then the results one by one. Otherwise it looks again before each result. */
export async function read(k, id, together = false) {
  S.reading = { k, done: 0, doing: -1 }; S.working = { chat: "Reading the message", right: "Reading your screenshot", wrong: "Reading your screenshot" }[k] || LOOKING[k][0];
  await show(id); await view({ chat: "[data-key=msg]", right: "[data-key=proof]", wrong: "[data-key=proof]" }[k] || `[data-key="${k}"]`, id);
  for (let i = 0; i < FOUND[k]().length; i++) {
    if (!together || !i) { S.reading.doing = together ? "all" : i; S.working = LOOKING[k][i]; render(); await loop("#main"); await pause(0, id); }
    S.reading.doing = -1; S.reading.done = i + 1; await write1(id, () => document.querySelectorAll(`[data-read="${k}"] .t > span`)[i], PACE.letter, true);
  }
}
export const words = text => by(`<p class="words"><span class="${S.writing && !S.writing.text ? "bars" : ""}">${esc(text)}</span></p>`, S.writing?.think ? "busy" : "", "", !!S.writing?.think);
export async function compose(id, where, doing) {
  S.writing = {}; S.working = doing;
  await show(id); await view(where, id);
  S.writing.think = true; render(); await loop(where); await pause(0, id);
  S.writing = { text: true }; await write1(id, () => $(where + " .words span"), PACE.letter, true);
  S.writing = null;
}
async function write(id, logs) { S.stage = "ready"; await compose(id, "#made-reply", "Writing your reply"); await finish(id, logs); }
const lastLine = () => [...document.querySelectorAll("#side .it:not(.needs) .txt > span")].at(-1);
/* Around the work, one after another: controls, note, log, questions. */
export async function finish(id, logs) {
  S.hold = false; await show(id);
  if (S.keep.note !== note()) { S.keep.note = null; await write1(id, () => $("[data-key=note] .note span")); }
  for (const l of logs) { logOf().push(l); await write1(id, lastLine, PACE.listLetter); }
  S.working = ""; await write1(id, () => $("#side .needs .txt > span"), PACE.listLetter);
  S.keep = null; render();
}

/* Sending: the work closes, then the route fills in one stop at a time, then the agent says what is left to do. */
export async function travel(id, steps, entry) {
  const go = async change => { Object.assign(S.sending, change); await show(id); };
  const work = $("[data-key=work]"), first = steps.findIndex(s => s.doing), at = steps.some(s => s.now) ? steps.findIndex(s => s.now) : steps.length - 1;
  if (work) { work.inert = true; work.dataset.grow = ""; }
  await settle();
  if (scrollY > 1) { const end = scrolled(); scrollTo({ top: 0, behavior: still() ? "auto" : "smooth" }); await end; await pause(0, id); }
  S.sending = { entry, n: first, doing: -1, road: Math.max(0, first - 1) }; S.keep.asks = []; S.working = steps[first].out || "It's on its way"; await show(id);
  for (let i = first; steps[i]?.doing; i++) {
    if (i) await go({ road: i });
    S.sending.doing = i; render(); await settle(); await loop("#path"); await pause(0, id);
    await go({ doing: -1, n: i + 1 });
  }
  await go({ road: at });
  for (let n = at + 1; n <= steps.length; n++) await go({ n });
  S.sending.note = true; await write1(id, () => $("[data-key=after] .note span"));
  S.sending.logged = true; await write1(id, lastLine, PACE.listLetter);
  Object.assign(S, { sending: null, working: "", hold: false, keep: null }); render();
}

/* ---------- First load: the agent goes over today, then "Needs you" fills in row by row, then yesterday ---------- */
let boot = null;
async function load() {
  const b = boot = { today: 0, before: 0, open: 1, rows: 0, past: false, say: "Checking what's new today" }, alive = () => boot === b;
  const draw = () => route() === "home" ? render() : renderSide();
  const step = async change => { await settle(); if (!alive()) return false; change(); draw(); return true; };
  const line = async (change, find) => { change(); b.busy = false; await say(draw, find, alive, PACE.listLetter, true); return alive(); };
  await rest(0);                                            // let the page itself appear first
  if (!await step(() => b.busy = "today") || !(await loop(".who"), alive())) return;
  for (let n = 1, all = feed().length; n <= all; n++) if (!await line(() => { b.today = n; b.open = n; }, () => document.querySelectorAll("#side [data-list=today] .txt > span")[n - 1])) return;
  if (route() === "home" && $("#main [aria-busy] .case")) {
    if (!await step(() => b.say = "Sorting what needs you")) return;
    for (let n = 1, all = document.querySelectorAll("#main [aria-busy] .case").length; n <= all; n++) if (!await line(() => b.rows = n, () => document.querySelectorAll("#main [aria-busy] .name > span")[n - 1])) return;
  }
  if (!await step(() => { b.rows = Infinity; b.say = "Going over yesterday"; b.past = true; }) || !await step(() => b.busy = "before") || !(await loop(".who"), alive())) return;
  for (let n = 1, all = YESTERDAY.length; n <= all; n++) if (!await line(() => b.before = n, () => document.querySelectorAll("#side [data-list=before] .txt > span")[all - n])) return;
  await step(() => boot = null);
}

/* As soon as the merchant does something, the list is simply there. */
function endLoad() {
  if (!boot) return;
  boot = null; document.body.classList.add("still"); hurry = true; route() === "home" && $("#main .money") ? render() : renderSide(); hurry = false; void document.body.offsetHeight;
  requestAnimationFrame(() => hurry || document.body.classList.remove("still"));
}

/* ---------- Home ---------- */
function disputeCase() {
  const when = S.late ? "6 hours left" : "2 days left", due = S.late ? "Closes today at 6 pm." : "Closes Thu 6 pm.";
  const base = { id: "dispute", name: "Dispute", amount: "₹3,800", red: when, open: "Open dispute" };
  const over = { sent: ["Waiting on others", "You sent the reply on 24 Nov", ["blue", "Bank deciding"]], accepted: ["Closed", "You accepted it on 24 Nov", ["blue", "Closed"]], lost: ["Closed", "Decided on 2 Dec", ["red", "Lost"]] }[S.stage];
  if (over) return { ...base, other: over[0], when: over[1], label: over[2] };
  if (S.stage === "ready") return { ...base, label: ["yellow", "Ready to send"], open: "Review reply",
    say: `${due} Your reply is ready${S.proof ? " with your proof of delivery" : ", without proof of delivery"}. Nothing is sent until you review it.`,
    parts: [[1, "Order record"], [1, "Payment"], [S.proof ? 1 : 0, "Proof of delivery"], [0, "Your review"]] };
  return { ...base, label: ["yellow", "Needs proof"],
    say: `${due} With no reply, the ₹3,800 is lost and the ₹76 fee stays deducted. Rohan's bank filed it as "product not received". These are usually won with proof of delivery.`,
    parts: [[1, "Order record"], [1, "Payment"], [0, "Proof of delivery"]] };
}
/* A closed row says as little as it can: the name, a quiet amount, and a label only when it is urgent (red). The rest is inside. */
const rowName = (c, soon) => `<span class="name"><span class="${soon ? "bars" : ""}">${c.name}</span></span>${c.amount ? `<span class="small">${c.amount}</span>` : ""}<span class="push"></span>`;
const urgent = c => c.red ? label(["red", c.red]) : c.label[0] === "red" ? label(c.label) : "";
const caseRow = (c, i) => {
  const soon = boot && i >= boot.rows, on = !soon && S.open === c.id;      // soon: the agent is still thinking, so only a grey line
  return `<div class="case ${soon ? "soon" : ""}" ${soon ? "inert" : ""} data-key="case-${c.id}"><button class="case-top" data-do="toggle" data-id="${c.id}" aria-expanded="${on}">${rowName(c, soon)}${urgent(c)}<span class="chev"></span></button>
  ${on ? `<div class="case-body" data-key="body" data-grow>${by(c.say)}<div class="parts">${c.parts.map(([ok, t]) => ok ? `<span><span class="yes">✓</span> ${t}</span>` : `<span class="no">○ ${t}</span>`).join("")}</div><button class="btn sm" data-do="open" data-id="${c.id}">${c.open}</button></div>` : ""}</div>`;
};
function home() {
  const all = [disputeCase(), ...Object.entries(CASES).map(([k, c]) => c.home(S.cases[k]))], mine = all.filter(c => !c.other), r = S.cases.refund;
  const paid = r.second, free = paid ? ["₹2,13,081", 213081] : ["₹2,14,380", 214380];
  const money = MONEY.filter(m => !(m.c === "c" && S.cases.held.stage === "paid") && !(m.c === "d" && ["lost", "accepted"].includes(S.stage))).map(m => m.c === "a" ? { ...m, v: free[0], w: free[1] } : m), total = money.reduce((a, m) => a + m.w, 0);
  const rest = name => { const list = all.filter(c => c.other === name); return list.length ? `<h2>${name}</h2><section class="card">${list.map(c => `<div class="case" data-key="${c.id}"><button class="case-top" data-do="open" data-id="${c.id}">${rowName(c)}${label(c.label)}</button></div>`).join("")}</section>` : ""; };
  return `${top()}<h1 hidden>Home</h1>
  <section class="card money" aria-label="Your money"><div class="small">Available balance</div><b class="total">${free[0]}</b><div class="bar">${money.map(m => `<i class="${m.c}" style="flex:${m.w / total}"></i>`).join("")}</div>
  <div class="keys">${money.map(m => `<span><i class="${m.c}"></i>${m.k}<b>${m.v}</b></span>`).join("")}</div></section>
  <h2>Needs you</h2><section class="card ${boot?.busy === "today" ? "busy" : ""}" ${boot && boot.rows < Infinity ? 'aria-busy="true"' : ""}>${mine.length ? mine.map(caseRow).join("") : '<p class="quote">Nothing needs you right now.</p>'}</section>${suggest("flat")}${rest("Waiting on others")}${rest("Closed")}`;
}
export const top = () => `<div class="top"><div class="search">Search payments, orders, disputes…</div><span class="shop">Ochre Lane</span></div>`;

/* ---------- Dispute ---------- */
const PILL = () => ({ sent: ["blue", S.sending?.n < 3 ? "Sending" : "Sent · bank deciding"], accepted: ["blue", S.sending?.n < 3 ? "Closing" : "Closed"], lost: ["red", "Lost"] }[S.stage] || ["red", S.late ? "Closes in 6 hours · today 6 pm" : "Closes in 2 days · Thu 6 pm"]);
const note = () => now() ? now().note(its()) : disputeNote();
function disputeNote() {
  if (S.stage === "ready") return S.proof === "right"
    ? "Your screenshot shows a delivery with OTP verification, the strongest proof for this reason. I've filled in the reply below. Check it before you send; you can't change it afterwards."
    : S.proof === "wrong" ? "I attached the file because you said it's the right one. I left the delivery date out of the reply, because I can't read it."
    : "This reply has no proof of delivery, so it's weaker. But the case isn't lost by default. Check it before you send; you can't change it afterwards.";
  if (S.late) return "6 hours left, and only proof of delivery is missing. At 6 pm today the ₹3,800 is lost.";
  return "Rohan's bank filed this as \"product not received\". Disputes like this are usually won with proof of delivery: the courier's delivery page, or a screenshot of it. I've attached what Waymark already has.";
}
export const noteBox = () => { const said = S.keep?.note || note(); return `<div data-key="note" data-grow>${by(`<span data-key="${said.slice(0, 30).replace(/"/g, "")}">${said}</span>`)}</div>${suggest()}`; };
/* Questions about this page sit on the page, under what the agent said about it. The answer comes in the chat. */
export const suggest = (cls = "") => { const list = boot && route() === "home" ? [] : asks().filter(k => !S.talk.some(m => m.k === k)).slice(0, 2); return list.length ? `<div class="chips ${cls}" data-key="chips" data-grow role="group" aria-label="Questions you can ask the agent">${list.map(k => `<button data-do="ask" data-id="${k}" data-key="${k}">${ANSWERS[k].q}</button>`).join("")}</div>` : ""; };
export const line = (key, ok, name, sub, right, under = "") => `<div class="row" data-key="${key}" data-grow><span class="${ok ? "yes" : "no"}">${ok ? "✓" : "○"}</span><div><b>${name}</b><div class="small">${sub}</div></div><span class="small side-note">${right}</span>${under ? `<div class="under" data-key="under">${under}</div>` : ""}</div>`;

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
  { when: "24 Nov, 11:02 am", doing: "Sending your reply to Waymark", out: "Your reply is going out", what: 'You sent your reply. <button class="link" data-do="view">View it</button>' },
  { when: "24 Nov, 11:02 am", doing: "Passing it to Rohan's bank", what: "Waymark passed it to Rohan's bank" },
  { when: "Next · no date given", what: "<b>Rohan's bank decides</b>", now: true },
  { when: "If you win", what: "₹3,800 comes back to your balance.", end: true },
  { when: "If you lose", what: "₹3,800 and the ₹76 fee stay deducted.", end: true },
];
const ACCEPTED = [
  { when: "21 Nov", what: "Dispute opened" },
  { when: "24 Nov, 11:02 am", doing: "Telling Waymark you accept", out: "Closing this dispute", what: "You accepted the dispute" },
  { when: "24 Nov, 11:02 am", what: "<b>Dispute closed</b>" },
];
export function routeCard(steps, title = "What happens next") {
  const at = steps.findIndex(s => s.now), stops = at < 0 ? steps.length - 1 : at;
  const { n, doing, road } = S.sending || { n: steps.length, doing: -1, road: stops };
  return `<div class="group" data-key="path" data-grow><h2>${title}</h2><section class="card" id="path"><ol class="route">${steps.map((s, i) => {
    const busy = i === doing, on = i < n || busy;
    return `<li class="${s.end ? "end-of" : i < n ? s.now ? "now" : "done" : ""}" ${on ? "" : 'aria-hidden="true"'}>${s.end ? "" : `<i class="stop ${busy ? "think" : ""}"><b class="beat"></b></i>`}${i < stops ? `<i class="road ${i < road ? "on" : ""}"></i>` : ""}<span class="small ${on ? "" : "wait"}">${s.when}</span><span class="what ${on ? "" : "wait"}"><span data-key="${busy ? "doing" : "done"}">${busy || (!on && s.doing) ? s.doing : s.what}</span></span></li>`;
  }).join("")}</ol></section></div>`;
}
function dispute() {
  const head = `${top()}<div class="small crumb"><a href="#/">Home</a> / Disputes / DSP-310</div><div class="head"><h1>Dispute on order #1047</h1>${label(PILL())}</div>`;
  if (S.stage === "lost") return `${head}<section class="card lost"><div class="sum">−₹3,876</div><div class="small">₹3,800 + ₹76 fee · stays deducted</div><p>Rohan's bank sided with him. The reason Waymark passed on: the proof didn't show the delivery address.</p><p class="small">Decided 2 Dec · No appeal offered</p><div class="tools"><button class="link" data-do="view">View what you sent</button></div></section>${suggest("flat")}`;
  const facts = `<dl class="card facts">${[["Amount", "₹3,800"], ["Fee", "₹76"], ["Bank's reason", "Product not received"], ["Customer", "Rohan Mehta"], ["Paid", "8 Nov · card"]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;
  if (S.stage === "accepted") return `${head}${facts}${routeCard(ACCEPTED, "What happened")}
    ${!S.sending || S.sending.note ? `<div data-key="after" data-grow>${by("<span>The ₹3,800 goes to Rohan, and the ₹76 fee stays deducted. Nothing is left to do.</span>")}</div>${suggest()}` : ""}
    ${S.sending ? '<div class="foot" data-key="skip"><button class="link" data-do="skip">Skip to the result</button></div>' : ""}`;
  if (S.stage === "sent") return `${head}${facts}${routeCard(ROUTE)}
    ${!S.sending || S.sending.note ? `<div data-key="after" data-grow>${by("<span>There's nothing for you to do now. The bank decides, and Waymark hasn't given a date. I'll tell you as soon as something changes.</span>")}</div>${suggest()}` : ""}
    ${S.sending ? '<div class="foot" data-key="skip"><button class="link" data-do="skip">Skip to the result</button></div>' : ""}`;

  const ready = S.stage === "ready";
  const rows = [line("order", true, "Order record", "Chanderi dress · placed 8 Nov", "From Waymark"), line("pay", true, "Payment record", "Card · ₹3,800", "From Waymark")];
  const msg = line("msg", S.message, "Message from the customer", S.message ? "instagram-rohan.png · says it arrived" : reading("chat") ? "instagram-rohan.png" : "Optional. A chat where he says it arrived", S.message ? "Your upload" : reading("chat") ? "" : `<button class="btn quiet sm" data-do="pickmsg" ${S.hold ? "disabled" : ""}>Add</button>`,
    reading("chat") ? `<div class="pair" data-key="chat"><div class="shot">${SHOT.chat}</div>${by(findings("chat"), "", "", thinking())}</div>` : "");
  const all = S.late && !S.proof ? [proofRow(), ...rows, msg] : [...rows, proofRow(), msg];
  return `${head}${facts}<div class="group" data-key="work">${noteBox()}
  <h2>Your evidence</h2><section class="card">${all.join("")}</section>
  ${S.options ? options() : ""}
  ${ready ? `<div class="group" data-key="reply" data-grow><h2>Your reply</h2><section class="card reply" id="made-reply">${S.editing
      ? `<div data-key="edit"><textarea id="text" aria-label="Your reply">${esc(reply())}</textarea><div class="tools"><button class="btn sm" data-do="saveedit">Save</button><button class="btn quiet sm" data-do="canceledit">Cancel</button></div></div>`
      : `<div data-key="read">${S.reply === null ? words(reply()) : `<p>${esc(reply())}</p>`}<div class="tools ${S.hold ? "hold" : ""}"><button class="link" data-do="edit">Edit reply</button><span class="small">${S.reply === null ? "Written by the agent" : "Edited by you"}</span></div></div>`}</section></div>` : ""}
  <div class="foot"><button class="btn" data-do="review" ${ready && !S.hold && !S.editing && !S.fixing ? "" : "disabled"}>Review &amp; send</button><span class="small">${S.hold ? 'The agent is working. <button class="link" data-do="skip">Skip to the result</button>' : ready ? "Nothing goes to Waymark until you press send." : "Add proof of delivery to send."}</span></div></div>`;
}

/* ---------- Agent side ---------- */
/* Home asks about the cases that are still open, in the order of the list. A closed case takes its question with it. */
function homeAsks() {
  const { held: h, kyc: k, refund: r } = S.cases, due = ["need", "ready"].includes(S.stage);
  return [due && (needing() > 1 ? "first" : S.stage === "need" ? "proof" : "reject"),
    { need: "hold", more: "home_note", late: "home_late" }[h.stage], { need: "home_kyc", back: "home_back" }[k.stage],
    { note: r.second ? "home_new" : "home_refund", failed: "home_failed", again: "home_extra", trace: "home_trace" }[r.stage]].filter(Boolean);
}
const asks = () => S.keep?.asks || (now() ? now().asks(its()) : route() === "home" ? homeAsks()
  : S.stage === "lost" ? ["next", "contact"] : S.stage === "sent" ? ["time", "lose"] : S.stage === "accepted" ? []
  : S.options ? ["proof", "account"] : S.stage === "ready" ? ["reject", ...(S.message ? [] : ["message"]), "otp"] : ["proof", "lostproof", "refund"]);
/* ---------- One conversation, the same on every page ----------
   Everything the agent did and everything that was said, in the order it happened. The newest is at the bottom. S.feed keeps that order. */
const CASE = { dispute: "Dispute", held: "Settlement", kyc: "Documents", refund: "Refund" };
const waitOf = k => k !== "dispute" ? CASES[k].wait(S.cases[k]) : S.stage === "need" ? "Waiting for proof of delivery" : S.stage === "ready" ? "Waiting for you to send" : "";
const needing = () => [disputeCase(), ...Object.entries(CASES).map(([k, c]) => c.home(S.cases[k]))].filter(c => !c.other).length;
function feed() {
  const all = new Map(), seen = {};
  for (const k of Object.keys(CASE)) for (const [t, time, to] of k === "dispute" ? S.log : S.cases[k].log) {
    if (S.sending && !S.sending.logged && k === route() && t === S.sending.entry) continue;      // told once the sending is done
    const id = k + ":" + t; seen[id] = (seen[id] || 0) + 1; all.set(id + ":" + seen[id], { k, t, time, to });
  }
  const done = [...all.keys()]; S.talk.forEach(m => all.set("talk:" + (m.id ??= (S.said = (S.said || 0) + 1)), { m }));
  const inOrder = keep => { S.feed = [...S.feed.filter(k => all.has(k) || (keep && k.startsWith("wait:"))), ...[...all.keys()].filter(k => !S.feed.includes(k))]; };
  inOrder(true);
  /* What it needs from the merchant next: in the case on screen. On home, in the case it last worked on. */
  const last = route() !== "home" ? route() : all.get(S.feed.filter(k => done.includes(k)).at(-1))?.k || "dispute", wait = !S.working && !S.hold && waitOf(last);
  if (wait) { all.set("wait:" + last + wait, { t: CASE[last] + ": " + (/^Waymark/.test(wait) ? wait : wait[0].toLowerCase() + wait.slice(1)), needs: true }); }
  inOrder();
  return S.feed.map(key => ({ key, ...all.get(key) }));
}
const ICON = {
  clip: icon('<path d="m16.5 9.4-6.6 6.6a4 4 0 0 1-5.7-5.7l6.9-6.9a2.7 2.7 0 0 1 3.8 3.8l-6.8 6.8a1.3 1.3 0 0 1-1.9-1.9l6.1-6.1"/>'),
  mic: icon('<rect x="7.4" y="2.2" width="5.2" height="9.6" rx="2.6"/><path d="M4.4 9.6a5.6 5.6 0 0 0 11.2 0M10 15.2v2.6"/>'),
  send: icon('<path d="M10 16V4.4M5 9.2l5-5 5 5"/>'),
};
/* Steps in a row, for one case, on one day. The order never changes, and what was said in between stays where it was. */
const foldRuns = list => list.reduce((out, e) => {
  const last = out.at(-1), same = last && !last.m && !last.needs && !e.m && !e.needs && last.k === e.k && dayOf(last.time) === dayOf(e.time);
  if (same) out[out.length - 1] = { ...e, key: last.key, run: [...(last.run || [last]), e] }; else out.push(e);
  return out;
}, []);
const fold = (e, item) => { if (!e.run) return `<li class="it fold" data-key="fold:${esc(e.key)}" data-grow><div><span class="no">✓</span><span><b>${CASE[e.k]}</b><span class="txt"><span>${esc(e.t)}</span></span></span><time>${/:/.test(e.time) ? e.time : ""}</time></div></li>`;
  const id = "fold:" + e.key, on = S.unfolded?.includes(id); return `<li class="it fold" data-key="${esc(id)}" data-grow><button data-do="fold" data-id="${esc(id)}" aria-expanded="${on ? "true" : "false"}"><span class="no">✓</span><span><b>${CASE[e.k]}</b><span class="txt"><span>${esc(e.t)}</span></span></span><span class="count">${e.run.length} steps<i class="chev"></i></span></button>${on ? `<ol class="steps" data-key="steps" data-grow>${e.run.map(r => item({ ...r, time: /:/.test(r.time) ? r.time : "" }, true)).join("")}</ol>` : ""}</li>`; };
const YEAR = ["Nov", "Dec"], dayOf = t => /:/.test(t) ? 0 : YEAR.indexOf(t.split(" ")[1]) * 30 + +t.split(" ")[0], minutes = t => (h => (h < 7 ? h + 12 : h) * 60)(+t.split(":")[0]) + +t.split(":")[1];
function side() {
  const n = needing(), live = S.working && (S.reading || S.writing), status = boot?.say || (live ? "Working" : S.working) || (n ? `${n} case${n > 1 ? "s need" : " needs"} you` : "Nothing needs you right now");
  const item = ({ key, t, time = "", to, needs }, on) => { const inner = `<span class="no">${needs ? "○" : "✓"}</span><span><span class="txt"><span class="${on ? "" : "bars"}">${esc(t)}</span></span>${needs ? `<br>${label(["yellow", "Needs you"])}` : ""}</span><time>${time}</time>`; return `<li class="it ${needs ? "needs" : ""} ${on ? "" : "soon"}" data-key="${esc(key)}" data-grow>${to && S.stage === "ready" ? `<button data-do="show" data-id="${to}" title="Show what this made">${inner}</button>` : `<div>${inner}</div>`}</li>`; };
  const next = m => { const go = m.done && ANSWERS[m.from]?.go; return go && !S.hold && onItsPage(m.from) && go[2](S) ? `<button class="btn quiet sm next" data-key="next" data-do="${go[1]}">${go[0]}</button>` : ""; };
  const said = ({ key, m }) => `<li class="said" data-key="${key}" data-grow>${m.me ? `<div class="q">${esc(m.t)}</div>` : by(`<span data-key="a" ${m.thinking ? 'class="bars" aria-hidden="true"' : ""}>${esc(m.t)}</span>${next(m)}`, m.go ? "busy" : "", "", m.go)}</li>`;
  const folds = FOLD && !boot && !S.working && !S.hold && !S.keep;
  let day = 0, clock = 0;
  const today = (folds ? foldRuns(feed()) : feed()).slice(0, boot ? boot.open : undefined).map((e, i) => {
    if (folds && !e.m && !e.needs && dayOf(e.time) <= day) return fold(e, item);
    if (e.m) return said(e);
    if (e.needs) return item(e, !boot || i < boot.today);
    const d = dayOf(e.time), head = d > day ? `<li class="day" data-key="day-${d}">${e.time}</li>` : "";
    if (d > day) { day = d; clock = 0; }
    const at = d ? 0 : minutes(e.time), show = !d && !day && at >= clock; if (show) clock = at;                 // a time shows only while it runs forward
    return head + (folds ? fold(e, item) : item({ ...e, time: show ? e.time : "" }, !boot || i < boot.today));
  }).join("");
  const past = boot && !boot.past ? "" : `<li class="old" data-key="old" data-grow><div class="day">Yesterday</div><ol data-list="before">${folds ? foldRuns(YESTERDAY.map(([t, time], i) => ({ key: "y:" + t, k: i < 2 ? "held" : i < 4 ? "kyc" : "refund", t, time }))).map(e => fold(e, item)).join("") : YESTERDAY.map(([t, time], i) => item({ key: t, t, time }, !boot || i >= YESTERDAY.length - boot.before)).join("")}</ol></li>`;
  return `<div class="who"><span class="stone ${boot?.busy ? "think" : ""}">${stone}</span><div><h3>Agent</h3><div class="small" role="status">${status}</div></div></div>
  <div class="flow" tabindex="0" role="log" aria-label="Conversation with the agent"><ol class="feed ${boot?.busy ? "busy" : ""}" data-list="today-and-before">${past}<li class="now" data-key="now"><div class="day">Today</div><ol data-list="today">${today}${live ? `<li class="said live" data-key="live" data-grow>${by(`<span>${esc(S.working)}</span>`, "", "", thinking() || !!S.writing?.think)}</li>` : ""}</ol></li></ol></div>
  <div class="end" data-key="end">
  <form class="ask" data-form="ask"><button type="button" class="tool" data-do="attach" aria-label="Attach a file" title="Attach a file" ${S.hold ? "disabled" : ""}>${ICON.clip}</button><input name="q" aria-label="Ask the agent" placeholder="${ear ? "Listening…" : (!S.hold && now()?.expects?.(its())) || "Ask about this page"}" autocomplete="off"><button type="button" class="tool ${ear ? "on" : ""}" data-do="speak" aria-pressed="${!!ear}" aria-label="Speak your question" title="${ear ? "Stop listening" : "Speak your question"}">${ICON.mic}</button><button class="tool send" aria-label="Send" title="Send">${ICON.send}</button></form>
  <p class="small">I only see your Waymark account and what you upload. I never send anything or move money without your OK.</p></div>`;
}
/* The conversation rests at its newest line. Asking something brings it back there. */
const toEnd = async () => {
  const f = $(".flow"), from = f.scrollTop, t0 = performance.now(), ms = 420;
  if (Math.abs(from) < 2) return;
  if (!still()) await new Promise(done => {
    const late = setTimeout(done, ms + 300);                  // a hidden tab draws no frames
    const move = now => { const p = Math.min(1, Math.max(0, (now - t0) / ms)); f.scrollTop = from * (1 - p) ** 3; p < 1 ? requestAnimationFrame(move) : (clearTimeout(late), done()); };
    requestAnimationFrame(move);
  });
  f.scrollTop = 0;
};

const NAV = [["Home", "#/", "home"], ["Payments"], ["Settlements", CASES.held.hash, "held"], ["Disputes", "#/disputes/DSP-310", "dispute"], ["Documents", CASES.kyc.hash, "kyc"], ["Refunds", CASES.refund.hash, "refund"], ["Reports"]];
function renderSide(delay = 0) { const t = update($("#side"), side(), delay); save(); return t; }
/* fresh: a different page, so it fades in as a whole instead of morphing */
function renderNav() {
  update($("#nav"), `<div class="logo">◆ Waymark</div>${NAV.map(([n, h, r]) => h ? `<a class="item" href="${h}" ${r === route() ? 'aria-current="page"' : ""}>${n}</a>` : `<button class="item" data-do="later">${n}</button>`).join("")}<button class="item last" data-do="${TEST ? "finish" : "menu"}">${TEST ? "End session" : "Prototype menu"}</button>`);
}
const page = () => route() === "home" ? home() : now() ? now().page(its()) : dispute();
export function render(fresh = false) {
  renderNav();
  const html = page(), main = $("#main");
  if (fresh) { main.innerHTML = html; fade(main); quietAt = performance.now() + FADE; renderSide(FADE); } else renderSide(update(main, html));
}

/* ---------- Opening a case from home ----------
   The card the merchant pressed travels up and becomes the case's own card. The page then fills in, in reading order. */
let turning = 0, ghost = null, jumped = false;
const play = (el, frames, duration, more) => { const a = el.animate(frames, { duration, easing: "ease-out", fill: "backwards", ...more }); return Promise.race([a.finished.catch(() => {}), new Promise(r => setTimeout(r, duration + 400))]); };
function stopTurn() { turning++; ghost?.remove(); ghost = null; $(".app").inert = false; }
async function openCase() {
  stopTurn();
  const main = $("#main"), row = main.querySelector(`[data-key=case-${route()}]`) || main.querySelector(`.case-top[data-id=${route()}]`);
  if (still() || !row) { render(true); scrollTo(0, 0); return; }
  const me = turning, app = $(".app"), stays = scrollY < 1, box = r => ({ left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
  app.inert = true; quietAt = performance.now() + 2600; renderNav();
  const from = row.getBoundingClientRect();
  ghost = Object.assign(document.createElement("div"), { className: "card ghost-card", innerHTML: `<div>${row.outerHTML}</div>` });
  Object.assign(ghost.style, box(from)); ghost.inert = true; ghost.firstChild.style.width = from.width + "px"; document.body.append(ghost);
  await Promise.all([...main.children].filter(e => !(stays && e.matches(".top"))).map(e => play(e, [{ opacity: 1 }, { opacity: 0 }], 200, { fill: "forwards" })));
  if (me !== turning) return;
  main.innerHTML = page(); scrollTo(0, 0);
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
export function ask(html) { dialog.innerHTML = html; if (!dialog.open) dialog.showModal(); }
export const close = () => dialog.open && dialog.close();
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, notes = () => S.events.map(([s, t]) => `${clock(s)}  ${t}`).join("\n");
const intro = () => ask(`<h2>Before you start</h2><div class="stack"><p>You're <b>Arjun</b>. You handle payments at <b>Ochre Lane</b>, a 6-person clothing brand in Jaipur that sells online. Customers pay through a payment gateway called <b>Waymark</b>. Today is Tuesday, 24 November 2026.</p><p class="small">Both companies are made up, and so is all the money. Nothing you do here is real. We're testing the design, not you, so say what you're thinking as you go.</p><div><button class="btn" data-do="close" autofocus>Start</button></div></div>`);
dialog.addEventListener("close", () => { if (!TEST || S.met) return; S = fresh(); S.met = true; event("Started"); load(); render(true); });
const picker = (title, files, kind) => ask(`<h2>${title}</h2><div class="stack"><p class="small">Sample files, so you don't need your own.</p><div class="files">${files.map(f => `<button data-do="file" data-kind="${kind}" data-id="${f.id}"><b>${f.name}</b><span class="small">${f.note}</span></button>`).join("")}</div><div><button class="btn quiet" data-do="close">Cancel</button></div></div>`);
const sending = () => `<div class="send"><p>${esc(reply())}</p><div class="small">${attached().map(([a, f]) => f || a).join(" · ")}</div></div>`;

/* Attach: opens the file picker of the case on screen. On home it asks which case the file is for. */
const needs = k => k !== "dispute" ? CASES[k].needs(S.cases[k]) : S.stage === "need" ? ["pick", {}] : S.stage === "ready" && !S.message ? ["pickmsg", {}] : null;
const FOR = { dispute: ["Dispute on order #1047", "Proof of delivery"], held: ["Held settlement", "Invoices and delivery proof"], kyc: ["KYC documents", "GST certificate"] };
function attachFile() {
  if (route() !== "home") { const n = needs(route()); return n ? act[n[0]](n[1]) : toast("This case doesn't need a file right now."); }
  const open = Object.keys(FOR).filter(needs);
  if (!open.length) return toast("No case needs a file right now.");
  ask(`<h2>Which case is it for?</h2><div class="stack"><div class="files">${open.map(k => `<button data-do="attachto" data-id="${k}"><b>${FOR[k][0]}</b><span class="small">${FOR[k][1]}</span></button>`).join("")}</div><div><button class="btn quiet" data-do="close">Cancel</button></div></div>`);
}
async function attachTo(k) {
  close(); act.open({ id: k });
  for (let i = 0; i < 60 && (route() !== k || turning === 0 || $(".app").inert || i < 2); i++) await new Promise(r => setTimeout(r, 100));
  if (route() === k) attachFile();
}
/* Voice: the browser's own speech recognition. The words land in the box, and nothing is sent until they press send. */
let ear = null;
function speak() {
  if (ear) return ear.stop();
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition, no = () => toast("Voice doesn't work in this browser. Type instead.");
  if (!Speech) return no();
  const box = $(".ask input"), had = box.value.trim(), me = ear = new Speech();
  Object.assign(me, { lang: "en-IN", interimResults: true });
  me.onresult = e => { if (ear === me) box.value = [had, [...e.results].map(r => r[0].transcript).join("")].filter(Boolean).join(" "); };
  me.onerror = e => e.error === "not-allowed" ? toast("Allow the microphone to speak your question.") : e.error === "no-speech" ? toast("I didn't hear anything.") : e.error !== "aborted" && no();
  me.onend = () => { if (ear !== me) return; ear = null; renderSide(); box.focus(); };
  try { me.start(); } catch { ear = null; return no(); }
  event("Used voice"); renderSide();
}

let talking = 0, owed = null;
/* A next step in the chat works only on the page of its own case. */
const onItsPage = k => route() === (k.startsWith("r_") ? "refund" : "dispute");
/* Leaving the page or asking something else: the answer being written is simply there. */
function answerNow() {
  talking++; S.talk.forEach(m => { m.thinking = m.go = false; m.done = true; });
  if (owed) S.talk.push({ ...owed, done: true });
  owed = null;
}
/* q is empty when the agent speaks first. */
export async function answer(q, text, k) {
  answerNow();
  const id = talking, here = S, gone = () => id !== talking || S !== here;
  owed = { t: text, from: k }; await toEnd(); if (gone()) return;
  if (q) { S.talk.push({ me: true, t: q, k }); render(); await settle(); }
  while (S.working && !gone()) await rest(300);               // finish the work first, then answer
  if (gone()) return;
  const m = { thinking: true, t: text, from: k }; owed = null; S.talk.push(m); render(); await settle();
  if (gone()) return;
  m.go = true; render(); await loop(".feed");
  if (gone()) return;
  m.thinking = m.go = false;
  await say(render, () => $(`#side [data-key="talk:${m.id}"] [data-key=a]`), () => !gone(), PACE.letter, true);
  if (!gone()) { m.done = true; if (ANSWERS[k]?.go) render(); }
}
function question(k, typed) {
  const a = ANSWERS[k], q = typed || a.q;
  event(`Asked: ${q}`);
  answer(q, typeof a.a === "function" ? a.a(S) : a.a, k);           // always in the chat; the page changes only when they press something on it
  if (!typed && innerWidth <= 760) $("#side").scrollIntoView({ block: "end", behavior: still() ? "auto" : "smooth" });      // narrow: the chat is below the page
}
async function openOptions() { S.options = true; render(); await settle(); if ($("[data-key=options]") && !seen("[data-key=options]")) $("[data-key=options]").scrollIntoView({ block: "nearest", behavior: still() ? "auto" : "smooth" }); }

/* ---------- Actions ---------- */
export const toast = text => { const t = $("#toast"); t.textContent = text; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 1800); };
export const act = {
  toggle: d => { S.open = S.open === d.id ? "" : d.id; render(); },
  fold: d => { S.unfolded = S.unfolded?.includes(d.id) ? S.unfolded.filter(x => x !== d.id) : [...(S.unfolded || []), d.id]; renderSide(); },
  open: d => location.hash = d.id === "dispute" ? "#/disputes/DSP-310" : CASES[d.id].hash,
  later: () => toast("This page isn't part of the prototype."),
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
  insist: () => run(async id => { Object.assign(S, { proof: "wrong", bad: false }); event("Kept the file from another order"); await show(id); await write(id, [["Attached shiprocket-1074.png because you asked", "11:01"], ["Filled in the reply, without a date", "11:01", "made-reply"]]); }),
  options: () => { event("Said they can't find proof"); openOptions(); },
  skip: () => { event("Skipped ahead"); hurry = true; document.body.classList.add("still"); wake(); },
  without: () => run(async id => { Object.assign(S, { noProof: true, options: false }); event("Chose to send without proof"); await show(id); await write(id, [["Filled in the reply, without proof of delivery", "11:00", "made-reply"]]); }),
  accept: () => ask(`<h2>Accept this dispute?</h2><div class="stack"><ul class="points"><li>The ₹3,800 goes to Rohan, and the ₹76 fee stays deducted.</li><li>You can't reopen it.</li></ul><div class="foot"><button class="btn" data-do="acceptyes">Accept and close</button><button class="btn quiet" data-do="close" autofocus>Go back</button></div></div>`),
  acceptyes: () => { close(); event("Accepted the dispute"); $("#main").focus({ preventScroll: true }); run(id => { S.stage = "accepted"; S.options = false; S.log.push(["You accepted the dispute", "11:02"]); return travel(id, ACCEPTED, "You accepted the dispute"); }); },
  finish: () => { event("Ended the session"); ask(`<h2>Thank you</h2><div class="stack"><p>These are the steps you took, with times, and anything you typed to the agent. Nothing has been sent. Copy it and send it to the person running the session.</p><textarea class="notes" id="notes" readonly aria-label="Session notes">${esc(notes())}</textarea><div class="foot"><button class="btn" data-do="copynotes">Copy notes</button><button class="btn quiet" data-do="close">Back to the prototype</button></div></div>`); },
  copynotes: async () => { try { await navigator.clipboard.writeText(notes()); toast("Copied"); } catch { $("#notes").select(); toast("Press Ctrl+C to copy"); } },
  zoom: () => { event("Opened the screenshot"); ask(`<h2>shiprocket-1047.png</h2><div class="stack"><div class="big"><span>Shiprocket</span><b>Delivered</b><span>12 Nov 2026, 2:32 pm</span><span>OTP verified</span><span class="small">AWB ${AWB} · Order #1047</span></div><div><button class="btn quiet" data-do="close">Close</button></div></div>`); },
  fix: () => { S.fixing = !S.fixing; render(); if (S.fixing) $("[name=date]").focus(); },
  edit: () => { S.editing = true; render(); $("#text").focus(); },
  canceledit: () => { S.editing = false; render(); },
  saveedit: () => { const t = $("#text").value.trim(); if (t && t !== reply()) { S.reply = t; event("Edited the reply"); } S.editing = false; render(); },
  review: () => { event("Opened the final check"); ask(`<h2>Send this reply to Waymark?</h2><div class="stack">${sending()}<ul class="points"><li>Waymark passes it to Rohan's bank.</li><li>You can't change it or add to it after sending.</li><li>If the bank sides with Rohan, the ₹3,800 and the ₹76 fee are not returned.</li></ul><div class="foot"><button class="btn" data-do="send">Send reply</button><button class="btn quiet" data-do="close" autofocus>Go back</button></div></div>`); },
  send: () => {
    close(); S.sentText = reply();
    const wrong = S.sentText.includes(MISREAD_DATE), right = S.sentText.includes(TRUE_DATE);
    event(`Sent the reply. Delivery date in it: ${wrong ? "14 Nov" : right ? "12 Nov" : "none"}`);
    $("#main").focus({ preventScroll: true });
    run(id => { S.stage = "sent"; S.log.push(["You sent the reply", "11:02"]); return travel(id, ROUTE, "You sent the reply"); });   // sent from this moment, even if they leave mid-way
  },
  view: () => ask(`<h2>What you sent</h2><div class="stack">${sending()}<div><button class="btn quiet" data-do="close">Close</button></div></div>`),
  ask: d => question(d.id),
  attach: () => { event("Pressed attach"); attachFile(); },
  attachto: d => attachTo(d.id),
  speak,
  show: d => { if (route() !== "dispute") return location.hash = "#/disputes/DSP-310"; const el = document.getElementById(d.id); el.scrollIntoView({ block: "center", behavior: calm.matches ? "auto" : "smooth" }); el.classList.remove("show"); void el.offsetWidth; el.classList.add("show"); },
  menu: () => ask(`<h2>Prototype menu</h2><div class="stack"><p class="small">For you, not for testers. Add <b>?test</b> to the address to hide this menu.</p><div class="menu">
    <button class="btn quiet" data-do="jump" data-id="start">Start over</button><button class="btn quiet" data-do="jump" data-id="ready">Dispute: reply ready</button><button class="btn quiet" data-do="jump" data-id="late">Dispute: 6 hours left</button><button class="btn quiet" data-do="jump" data-id="lost">Dispute: lost</button>${Object.entries(CASES).flatMap(([k, c]) => Object.entries(c.jumps).map(([j, [t]]) => `<button class="btn quiet" data-do="jump" data-id="${k}:${j}">${{ held: "Settlement", kyc: "KYC", refund: "Refund" }[k]}: ${t.toLowerCase().replace("waymark", "Waymark")}</button>`)).join("")}</div>
    <div class="send"><b>What happened in this session</b>${S.events.length ? S.events.map(([s, t]) => `<div>${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} · ${esc(t)}</div>`).join("") : "<div>Nothing yet</div>"}</div><div><button class="btn" data-do="close">Close</button></div></div>`),
  jump: d => {
    close(); job++; talking++; owed = null; boot = null; hurry = false; document.body.classList.remove("still"); S = fresh();
    if (d.id === "late") S.late = true;
    if (d.id === "ready" || d.id === "lost") { Object.assign(S, { proof: "right", date: MISREAD_DATE, awb: AWB, stage: "ready" }); S.log.push(["Read your Shiprocket screenshot", "11:00", "made-check"], ["Filled in the reply", "11:00", "made-reply"]); }
    if (d.id === "lost") { S.stage = "lost"; S.log.push(["You sent the reply", "24 Nov"], ["Waymark passed on the bank's decision: lost", "2 Dec"]); }
    const [k, j] = d.id.split(":"); if (j) CASES[k].jumps[j][1](S.cases[k]);
    const to = d.id === "start" ? "#/" : j ? CASES[k].hash : "#/disputes/DSP-310";
    if (d.id === "start") load();
    if (location.hash === to || (to === "#/" && !location.hash)) render(true); else { jumped = true; location.hash = to; }
    scrollTo(0, 0);
  },
};
document.addEventListener("click", e => {
  const b = e.target.closest("[data-do]");
  if (b || e.target.closest("a[href], [aria-busy]")) endLoad();
  if (b && !b.disabled) act[b.dataset.do](b.dataset);
  else if (e.target === dialog) close();
});
document.addEventListener("submit", e => {
  e.preventDefault(); endLoad();
  const f = new FormData(e.target);
  if (FORMS[e.target.dataset.form]) FORMS[e.target.dataset.form](f);
  else if (e.target.dataset.form === "fix") {
    const date = f.get("date").trim() || S.date, awb = f.get("awb").trim() || S.awb;
    if (S.reply !== null) S.reply = S.reply.replaceAll(S.date, date).replaceAll(S.awb, awb);
    if (date !== S.date) { S.log.push([`You corrected the delivery date to ${date}`, "11:01"]); event(`Corrected the date to ${date}`); }
    if (awb !== S.awb) { S.log.push(["You corrected the tracking number", "11:01"]); event("Corrected the tracking number"); }
    Object.assign(S, { date, awb, fixing: false }); render();
  } else {
    const q = f.get("q").trim(); if (!q) return $(".ask input").focus();
    if (ear) { const m = ear; ear = null; m.abort(); }
    e.target.reset();
    const told = now()?.told?.(its(), q);                    // an answer to something the agent asked
    if (told) return answer(q, told);
    const k = [...(route() === "home" ? ["home_refund", "home_kyc", "hold", "first"].filter(k => !ANSWERS[k].if || ANSWERS[k].if(S.cases.refund)) : []), ...asks(), ...(now() ? Object.keys(ANSWERS).filter(k => k.startsWith(route()[0] + "_") && (!ANSWERS[k].if || ANSWERS[k].if(S.cases.refund))) : route() === "home" ? [] : ["proof", "refund", "message", "otp", "time", "hold"])].find(k => ANSWERS[k].m.test(q));
    if (k) return question(k, q);
    event(`Asked (no answer): ${q}`);
    answer(q, now()?.missing?.(its(), q) ? `I need a number for this. ${now().missing(its(), q)}` : "I don't have an answer for that. I can help with what's on this page, or you can ask Waymark support.");
  }
});
addEventListener("hashchange", () => { if (!jumped) endLoad(); if (S.hold) { job++; Object.assign(S, { queue: null, working: "", reading: null, writing: null, sending: null, hold: false, keep: null }); }
  answerNow(); event(route() === "home" ? "Opened home" : `Opened the ${{ dispute: "dispute", held: "held settlement", kyc: "KYC documents", refund: "refund" }[route()]}`);
  if (route() !== "home" && !jumped) return openCase();
  jumped = false; stopTurn(); render(true); scrollTo(0, 0); });
document.documentElement.classList.toggle("testing", TEST);
setup();
if (TEST && !S.met) { render(true); intro(); } else { load(); render(true); }
