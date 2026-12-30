/* Held settlement, KYC documents and Kavya's refund. The dispute lives in app.js, together with everything shared:
   the motion, the agent's stone, the grey lines, the route after sending. */
import { S, act, answer, ask, attach, by, close, compose, esc, event, findings, finish, label, line, noteBox, read, reading, render, routeCard, run, show, suggest, thinking, toast, top, travel, words } from "./app.js";

const of = k => S.cases[k];
const hold = () => (S.hold ? "hold" : "");
const off = () => (S.hold ? "disabled" : "");
const head = (crumb, title, pill) => `${top()}<div class="small crumb"><a href="#/">Home</a> / ${crumb}</div><div class="head"><h1>${title}</h1>${label(pill)}</div>`;
const facts = rows => `<dl class="card facts">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;
const work = html => `<div class="group" data-key="work">${noteBox()}${html}</div>`;
const card = (title, html, extra = "") => `<div class="group" data-key="${title.replace(/\W/g, "")}" data-grow><h2>${title}</h2><section class="card ${extra}">${html}</section></div>`;
const btn = (what, text, cls = "", id = "") => `<button class="btn ${cls}" data-do="${what}" data-id="${id}">${text}</button>`;
const foot = (buttons, small) => `<div class="foot">${buttons}<span class="small">${S.hold ? 'The agent is working. <button class="link" data-do="skip">Skip to the result</button>' : small}</span></div>`;
const option = (title, small, button) => `<div class="option"><div><b>${title}</b><div class="small">${small}</div></div>${button}</div>`;
const sent = (steps, after, buttons = "") => `${routeCard(steps)}
  ${!S.sending || S.sending.note ? `<div data-key="after" data-grow>${by(`<span>${after}</span>`)}</div>${suggest()}` : ""}
  ${S.sending ? '<div class="foot" data-key="skip"><button class="link" data-do="skip">Skip to the result</button></div>' : buttons ? `<div class="foot" data-key="buttons">${buttons}</div>` : ""}`;
const view = (title, html) => ask(`<h2>${title}</h2><div class="stack">${html}<div><button class="btn quiet" data-do="close">Close</button></div></div>`);
const choose = (title, small, what, list) => ask(`<h2>${title}</h2><div class="stack"><p class="small">${small}</p><div class="files">${list.map(([id, name, note]) => `<button data-do="${what}" data-id="${id}"><b>${name}</b><span class="small">${note}</span></button>`).join("")}</div><div><button class="btn quiet" data-do="close">Cancel</button></div></div>`);
const SAMPLE = "Sample files, so you don't need your own.", PRETEND = "This prototype can't run a real website check, so pick what's true for this try.";

/* A text the agent drafted and the merchant can change. */
const letter = (k, to, text) => { const c = of(k); return `<div class="reply" id="draft">${to ? `<div class="small to">${to}</div>` : ""}${c.editing
  ? `<div data-key="edit"><textarea id="text" aria-label="Your text">${esc(text)}</textarea><div class="tools"><button class="btn sm" data-do="letter:save">Save</button><button class="btn quiet sm" data-do="letter:cancel">Cancel</button></div></div>`
  : `<div data-key="read">${c.text ? `<p>${esc(text)}</p>` : words(text)}<div class="tools ${hold()}"><button class="link" data-do="letter:edit">Edit</button><button class="link" data-do="letter:copy">Copy text</button><span class="small">${c.text ? "Edited by you" : "Written by the agent"}</span></div></div>`}</div>`; };
const mine = () => of(Object.keys(CASES).find(k => location.hash.startsWith(CASES[k].hash)));
const sendTo = (k, change, entry, name) => { event(name); run(id => { Object.assign(of(k), change); of(k).log.push(entry); return travel(id, CASES[k].steps(of(k)), entry[0]); }); };

/* ---------- Held settlement ---------- */
const ORDERS = { 1051: ["Handloom saree", "₹6,499", "United Kingdom", "dhl-1051.png", "Delivered 23 Nov, London", "DHL"], 1053: ["Chanderi dress", "₹3,799", "United Kingdom", "dhl-1053.png", "Delivered 23 Nov, Manchester", "DHL"], 1056: ["Cotton co-ord set", "₹3,499", "United States", "fedex-1056.png", "Delivered 24 Nov, Austin", "FedEx"] };
const IDS = Object.keys(ORDERS), SLOTS = IDS.flatMap(o => [o + "i", o + "d"]);
const slotName = s => `#${s.slice(0, 4)}'s ${s[4] === "i" ? "invoice" : "delivery proof"}`;
const fileName = s => s[4] === "i" ? (of("held").got[s] === "new" ? `invoice-${s.slice(0, 4)}-new.pdf` : `invoice-${s.slice(0, 4)}.pdf`) : ORDERS[s.slice(0, 4)][3];
const isBad = h => h.got["1053i"] === "bad", missing = h => SLOTS.filter(s => !h.got[s] || h.got[s] === "bad"), count = h => 6 - missing(h).length;
const has = h => Object.keys(h.got).length > 0;
const orderLines = o => () => ["i", "d"].map(t => { const g = of("held").got[o + t];
  return g === "bad" ? ["✕", "This invoice shows #1056 and ₹3,499"] : !g ? ["○", t === "i" ? "Invoice is missing" : "Delivery proof is missing"] : ["✓", t === "i" ? `Invoice for #${o}, ${ORDERS[o][1]}` : ORDERS[o][4]]; });

const held = {
  hash: "#/settlements/SET-2212", nav: "Settlements", crumb: "Settlements / SET-2212",
  fresh: () => ({ stage: "need", got: {}, log: [], via: "files", reason: "", text: "", editing: false }),
  before: YESTERDAY.slice(0, 2),
  steps: h => h.via === "note" ? [
      { when: "24 Nov", what: `You sent ${count(h)} files` }, { when: "26 Nov", what: "Waymark asked why sales from abroad went up" },
      { when: "26 Nov, 3:10 pm", doing: "Sending your note to Waymark", what: `You sent your note. <button class="link" data-do="held:view">View it</button>` },
      { when: "By Tue 1 Dec", what: "<b>Waymark reviews it again</b>", now: true },
      { when: "If it's accepted", what: "₹13,521 is released and paid out.", end: true }, { when: "If it asks for more", what: "This page opens again with what Waymark needs.", end: true }]
    : h.via === "support" ? [
      { when: "24 Nov", what: `You sent ${count(h)} files` }, { when: "27 Nov", what: "Waymark's review time ended" },
      { when: "30 Nov, 9:05 am", doing: "Sending your message to Waymark support", what: `You asked support for the status. <button class="link" data-do="held:view">View it</button>` },
      { when: "Next · no time given", what: "<b>Waymark support replies</b>", now: true },
      { when: "Meanwhile", what: "The ₹13,521 stays on hold.", end: true }]
    : [{ when: "22 Nov", what: "Settlement put on hold" },
      { when: "24 Nov, 11:24 am", doing: `Sending your ${count(h)} files to Waymark`, what: `You sent ${count(h)} files. <button class="link" data-do="held:view">View them</button>` },
      { when: "By Fri 27 Nov", what: "<b>Waymark reviews them</b>", now: true },
      { when: "If they're accepted", what: "₹13,521 is released and paid out.", end: true }, { when: "If it asks for more", what: "This page opens again with what Waymark needs.", end: true }],
  after: h => h.via === "note" ? "There's nothing for you to do now. The review started again, and Waymark says up to 3 working days, so it should end by Tue 1 Dec."
    : h.via === "support" ? "There's nothing for you to do now. Support hasn't given a reply time, so I won't guess one. I'll put any change on your home page."
    : `There's nothing for you to do now. Waymark says up to 3 working days, so the review should end by Fri 27 Nov.${count(h) < 6 ? ` It may still ask for ${slotName(missing(h)[0])}.` : ""} I'll put any change on your home page.`,
  note: h => {
    if (h.stage === "more") return "Waymark accepted your files but asked one more thing: why card sales from abroad went up. Only you know that, so I won't guess. Write a line below and send it.";
    if (h.stage === "late") return "Waymark said up to 3 working days, which ended on Fri 27 Nov. There's no update yet. I can't see inside the review or speed it up, so I drafted a message to Waymark support.";
    if (!has(h)) return "Waymark paused this to review 3 card payments from abroad. It needs an invoice and proof of delivery for each. Those are on your side: your shop's orders and your courier. If you send them today, the review can end by Fri 27 Nov.";
    if (isBad(h)) return "invoice-1053.pdf shows order #1056 and ₹3,499, not #1053's ₹3,799. It looks like #1056's invoice, so I haven't attached it to either order.";
    const m = missing(h);
    if (!m.length) return "All 6 files match their orders. What I read from each one is next to it. Compare them before you send, because a mismatch could slow the review down.";
    return m.length === 1 ? `Only ${slotName(m[0])} is missing. You can add it, or send the 5 you have now. Waymark may then ask for the last one before it releases the money.` : `${m.length} files are still missing. You can add them, or send what you have now. Waymark may then ask for the rest before it releases the money.`;
  },
  asks: h => h.stage === "paid" ? ["h_why", "h_again", "h_avoid"] : h.stage === "sent" ? ["h_longer", "h_speed", ...(h.via === "files" ? ["h_next"] : [])] : h.stage === "more" ? ["h_say", "h_call"] : h.stage === "late" ? ["h_normal"]
    : isBad(h) ? ["h_move", "h_find"] : has(h) ? ["h_proof", ...(count(h) < 6 ? ["h_five"] : ["h_wrong"])] : ["h_why", "h_some", "h_next"],
  wait: h => h.stage === "need" ? !has(h) ? "Waiting for your 6 files" : isBad(h) ? "One file doesn't match its order" : count(h) < 6 ? "Waiting for the rest, or for you to send" : "Waiting for you to send" : h.stage === "more" ? "Waiting for your note" : h.stage === "late" ? "Draft waiting for you" : "",
  idle: h => h.stage === "sent" ? h.via === "support" ? "Waiting for Waymark support" : "Waiting for Waymark's review" : "Nothing to do on this case",
  home: h => {
    const n = count(h), base = { id: "held", name: "Held settlement", amount: "₹13,521" };
    if (h.stage === "sent") return { ...base, other: "Waiting on others", when: h.via === "support" ? "You asked support on 30 Nov" : h.via === "note" ? "You sent a note on 26 Nov" : "You sent the files on 24 Nov", label: ["blue", "Under review"] };
    if (h.stage === "paid") return { ...base, other: "Closed", when: "Paid out on 27 Nov", label: ["green", "Paid out"] };
    if (h.stage === "more") return { ...base, when: "asked 26 Nov", label: ["yellow", "Needs a note"], open: "Open settlement", say: "Waymark accepted your files but wants to know why card sales from abroad went up. Its review starts again when you answer.", parts: [[1, "Invoices"], [1, "Delivery proof"], [0, "Your note"]] };
    if (h.stage === "late") return { ...base, when: "3 days past the date", label: ["yellow", "Message drafted"], open: "Open settlement", say: "Waymark's review time ended on Fri 27 Nov with no update. I drafted a message to its support team for you to check.", parts: [[1, "Files sent"], [1, "Message drafted"], [0, "Your review"]] };
    if (!has(h)) return OTHER_CASES[0];
    const inv = IDS.filter(o => h.got[o + "i"] && h.got[o + "i"] !== "bad").length, del = IDS.filter(o => h.got[o + "d"]).length;
    return { ...OTHER_CASES[0], label: ["yellow", n === 6 ? "Ready to send" : `${n} of 6 documents`], parts: [[1, "Hold reason"], [inv === 3 ? 1 : 0, `Invoices ${inv} of 3`], [del === 3 ? 1 : 0, `Delivery proof ${del} of 3`]],
      say: n === 6 ? "All 6 files are checked and ready. If you send them today, Waymark's review can end on Fri 27 Nov." : isBad(h) ? "One invoice doesn't match its order, so I haven't attached it." : `${n} of 6 files are checked. Waymark's review starts when you send them.` };
  },
  page: h => {
    const pill = { sent: ["blue", S.sending?.n < 2 ? "Sending" : h.via === "support" ? "Waiting for support" : "Under review"], paid: ["green", "Paid out"], more: ["yellow", "Waymark asked for more"], late: ["yellow", "Past Waymark's date"] }[h.stage] || ["yellow", `On hold · ${count(h)} of 6 files`];
    const top = head(held.crumb, "Settlement for 20 Nov sales", pill);
    if (h.stage === "paid") return `${top}<section class="card lost"><div class="sum">₹13,521</div><div class="small">Sent to your bank account ••4410 on Fri 27 Nov</div><p>UTR ${UTR}</p><p class="small">Held for 5 days · files accepted as sent</p><div class="tools"><button class="link" data-do="held:view">View what you sent</button></div></section>${by("I can see that Waymark sent the money, but I can't see your bank. If it hasn't arrived, give your bank the UTR.")}${suggest()}`;
    const info = facts([["Amount", "₹13,521"], ["Was due", "24 Nov"], ["Waymark's reason", "Review of card payments from abroad"], ["Orders", "#1051, #1053, #1056"], ["Review time", "Up to 3 working days"]]);
    if (h.stage === "sent") return `${top}${info}${sent(held.steps(h), held.after(h))}`;
    if (h.stage === "more") return `${top}${info}${work(`${card("Waymark's message · Thu 26 Nov", `<p class="quote">"Please share the reason for the increase in international transactions on your account."</p>`)}
      <div class="group"><h2>Your note</h2><section class="card reply"><textarea id="reason" data-keep="reason" aria-label="Your note" placeholder="For example: we ran an Instagram campaign for customers in the UK on 18 Nov.">${esc(h.reason)}</textarea></section></div>${foot(btn("held:note", "Send note"), "The review starts again when you send it.")}`)}`;
    if (h.stage === "late") return `${top}${info}${work(`${card("Message to Waymark support", letter("held", "About SET-2212", h.text || SUPPORT))}${foot(btn("held:support", "Send to support"), "Sends a message, not new files.")}`)}`;
    const rows = IDS.map(o => { const k = "o" + o, got = ["i", "d"].filter(t => h.got[o + t]), good = got.filter(t => h.got[o + t] !== "bad").length, gone = ["i", "d"].filter(t => !h.got[o + t]);
      const busy = S.queue?.includes(k);
      return line(k, good === 2 && !busy, `#${o} · ${ORDERS[o][0]}`, `${ORDERS[o][1]} · card from ${ORDERS[o][2]}`, has(h) ? busy ? "" : `${good} of 2` : "Invoice, delivery proof",
        has(h) ? `<div class="pair"><div class="papers">${got.map(t => `<button class="paper" data-do="held:open" data-id="${o + t}" ${off()}>${fileName(o + t)}</button>`).join("")}${gone.map(t => `<span class="paper none">No ${t === "i" ? "invoice" : "delivery proof"} yet</span>`).join("")}</div>${by(findings(k), "", "", thinking() && reading(k))}</div>
          ${busy || S.hold ? "" : h.got[o + "i"] === "bad" ? `<div class="tools">${btn("held:move", "Move to #1056", "sm")}${btn("held:remove", "Remove it", "quiet sm")}</div>` : gone.length && !isBad(h) ? `<div class="tools">${gone.map(t => btn("held:miss", `Add ${t === "i" ? "the invoice" : "the delivery proof"}`, "quiet sm", o + t)).join("")}</div>` : ""}` : ""); });
    const drop = has(h) ? "" : `<div class="row" data-key="drop" data-grow><div class="under all"><button class="drop" data-do="held:add" ${off()}><b>Add all 6 files together</b><span class="small">Invoices and courier pages. I'll match each one to its order.</span></button></div></div>`;
    const n = count(h), ok = n > 0 && !isBad(h);
    return `${top}${info}${work(`<h2>What Waymark asked for</h2><section class="card">${rows.join("")}${drop}</section>${foot(`<button class="btn" data-do="held:send" ${ok && !S.hold ? "" : "disabled"}>${n === 6 || !ok ? n === 6 ? "Send 6 files to Waymark" : "Send to Waymark" : `Send ${n} of 6 files`}</button>`, isBad(h) ? "Sort out #1053's invoice to send." : n === 6 ? "Not final. If Waymark asks for more, this page opens again." : n ? "Or add the rest first." : "Add your files to send.")}`)}`;
  },
  jumps: {
    ready: ["Files checked", h => { SLOTS.forEach(s => h.got[s] = "ok"); h.log.push(["Read your 6 files", "11:20"], ["Matched each one to its order", "11:20"]); }],
    more: ["Waymark asks for more", h => { held.jumps.ready[1](h); h.stage = "more"; h.log.push(["You sent 6 files", "11:24"], ["Read Waymark's reply: it wants a reason", "26 Nov"]); }],
    late: ["Past the review date", h => { held.jumps.ready[1](h); h.stage = "late"; h.log.push(["You sent 6 files", "11:24"], ["Checked again: Waymark's date has passed", "30 Nov"], ["Drafted a message to support", "30 Nov"]); }],
    paid: ["Paid out", h => { held.jumps.ready[1](h); h.stage = "paid"; h.log.push(["You sent 6 files", "11:24"], ["Saw Waymark release the settlement", "27 Nov"], ["Saw it sent to ••4410, with a UTR", "27 Nov"]); }],
  },
};
const UTR = "WMKN331260048127";
const SUPPORT = "Hi, settlement SET-2212 (₹13,521) has been on hold since 22 Nov. We sent invoices and delivery proof for #1051, #1053 and #1056 on 24 Nov, and the stated review time ended on 27 Nov. Could you share the status?";
const readOrders = (orders, logs) => run(async id => {
  S.queue = orders.map(o => "o" + o);
  for (const o of orders) { await read("o" + o, id, true); S.reading = null; S.queue = S.queue.filter(k => k !== "o" + o); }
  S.queue = null; await finish(id, logs());
});

/* ---------- KYC documents ---------- */
const GST = { ok: "gst-certificate.pdf", full: "gst-certificate-full.pdf", bad: "gst-ochre-lane.pdf", cut: "gst-certificate.pdf" };
const kycCount = k => 1 + (["ok", "full"].includes(k.gst)) + (k.policy === "live") + (k.addr === "live");
const policy = k => `You can ask for a return within ${k.days || "[ __ ]"} days of delivery. Once we approve it, we refund the original payment method within ${k.back || "[ __ ]"} working days. To cancel an order before it ships, write to us with your order number.`;
/* The two numbers in the policy are the shop's own rules, so the agent asks for them in the chat, one at a time. */
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
const isQuestion = q => /\?|^\s*(how|what|why|is|are|can|could|do|does|should|where|when)\b/i.test(q);
const blank = k => k.stage !== "need" || !k.draft || ["live", "locked"].includes(k.policy) || k.text || k.editing ? "" : !k.days ? "days" : !k.back ? "back" : "";
const ASK = { days: "How many days after delivery can a customer ask for a return?", back: "And how many working days do you need to send the refund?" };
const kyc = {
  expects: k => ({ days: "Days to ask for a return", back: "Working days to refund" })[blank(k)],
  missing: (k, q) => !isQuestion(q) && ASK[blank(k)],
  told: (k, q) => {
    const key = blank(k); if (!key || isQuestion(q)) return "";
    const found = q.toLowerCase().replace(/[a-z]+/g, w => WORDS.includes(w) ? WORDS.indexOf(w) : w).replace(/(\d+)\s*(?:-|–|to)\s*(\d+)/g, "$1–$2").match(/\d+(–\d+)?/g);
    if (!found) return "";
    if (found.some(n => parseInt(n.split("–").at(-1)) > 365)) return `That's more than a year, so I didn't add it. ${ASK[key]}`;
    if (found.some(n => parseInt(n) === 0)) return key === "days" ? "Zero would mean no returns. If that's your rule, press Edit and write it in your own words. If not, tell me the number of days." : "A bank refund can't arrive in zero days, so I didn't add it. How many working days do you need?";
    k[key] = found[0]; if (key === "days" && found[1]) k.back = found[1];
    event(`KYC: gave the days in the chat (${found.slice(0, 2).join(", ")})`);
    return ASK[blank(k)] || "Both are in the text now. Copy it and add it to your website. Then press \"Check my website again\", and Waymark will look for the page.";
  },
  hash: "#/documents/DOC-88", nav: "Documents", crumb: "Documents / DOC-88",
  fresh: () => ({ stage: "need", gst: null, policy: null, addr: null, draft: false, days: "", back: "", log: [], via: "all", text: "", editing: false }),
  before: YESTERDAY.slice(2, 4),
  steps: k => k.via === "ask" ? [
      { when: "24 Nov", what: "You sent 4 items" }, { when: "26 Nov", what: "Waymark sent the GST certificate back" },
      { when: "26 Nov, 12:15 pm", doing: "Sending your question to Waymark support", what: `You asked what was wrong. <button class="link" data-do="kyc:view">View it</button>` },
      { when: "Next · no time given", what: "<b>Waymark support replies</b>", now: true }, { when: "Still due", what: "Fri 4 Dec. You can send a new certificate before then.", end: true }]
    : [{ when: "20 Nov", what: "Waymark asked for your documents" }, ...(k.via === "again" ? [{ when: "26 Nov", what: "Waymark sent the GST certificate back" }] : []),
      { when: k.via === "again" ? "26 Nov, 12:20 pm" : "24 Nov, 3:14 pm", doing: k.via === "again" ? "Sending the new certificate to Waymark" : "Sending 1 file and 3 page links to Waymark", what: `${k.via === "again" ? "You sent the full certificate." : "You sent 4 items."} <button class="link" data-do="kyc:view">View</button>` },
      { when: "Next · no date given", what: "<b>Waymark reviews them</b>", now: true },
      { when: "If they're accepted", what: "This case closes and leaves your home page.", end: true }, { when: "If it asks for more", what: "This page opens again with what Waymark needs.", end: true }],
  after: k => k.via === "ask" ? "I'll put the reply on your home page. The due date hasn't moved, so if you have the full certificate, you can still send it."
    : `There's nothing for you to do now. You sent everything ${k.via === "again" ? "8" : "10"} days before the due date. Waymark hasn't given a review time, so I can't give you a date.`,
  note: k => {
    if (k.stage === "back") return k.gst === "full" ? "This file has both pages, and the name still matches your bank account. Check it, then send it again." : "Waymark didn't accept the GST certificate and gave no reason. My guess is that it's because page 2 is cut off in your file. I can't confirm that.";
    if (k.gst === "bad") return "The certificate says \"Ochre Lane Apparel\", and your bank account says \"Ochre Lane Apparel LLP\". Waymark needs the two to match, so I haven't added the file.";
    if (k.policy === "locked") return "Your policy page is published, but Waymark's website check was asked for a password. You may not notice it, because you're signed in to your shop.";
    const n = kycCount(k);
    if (n === 4) return "All four items are in place. What was found is next to each one. Compare them before you send.";
    if (k.draft && k.policy !== "live") return !blank(k) ? "The wording is ready. I can't publish it for you, so add it to your website. Then Waymark can look for the page." : "I suggested the wording and left two blanks. Those are your shop's rules, so I'll ask you for them in the chat.";
    if (n > 1) return `${n} of 4 items are ready. ${4 - n === 1 ? "One is" : `${{ 2: "Two", 3: "Three" }[4 - n]} are`} left before you can send.`;
    return "Waymark asked for a current GST certificate and \"website compliance\". I went through your file on record and Waymark's website check. Your terms page is fine, and three things are left.";
  },
  asks: k => k.stage === "sent" ? ["k_payout", "k_know"] : k.stage === "back" ? ["k_all", "k_twice"] : k.gst === "bad" ? ["k_name", "k_anyway"] : k.policy === "locked" ? ["k_open", "k_public"] : kycCount(k) === 4 ? ["k_what", "k_later"] : k.draft ? ["k_usual", "k_where", "k_publish"] : ["k_web", "k_site", "k_miss", "k_cert"],
  wait: k => k.stage === "need" ? k.gst === "bad" ? "The names don't match" : k.policy === "locked" ? "Policy page needs to be public" : kycCount(k) === 4 ? "Waiting for you to send" : `Waiting for ${4 - kycCount(k)} item${kycCount(k) === 3 ? "" : "s"}` : k.stage === "back" ? k.gst === "full" ? "Waiting for you to send" : "Waiting for a new certificate" : "",
  idle: k => k.via === "ask" ? "Waiting for Waymark support" : "Waiting for Waymark's review",
  home: k => {
    const base = { id: "kyc", name: "KYC documents", amount: "" }, n = kycCount(k);
    if (k.stage === "sent") return { ...base, other: "Waiting on others", when: k.via === "all" ? "You sent 4 items on 24 Nov" : k.via === "ask" ? "You asked support on 26 Nov" : "You sent it again on 26 Nov", label: ["blue", "Under review"] };
    if (k.stage === "back") return { ...base, when: "8 days left", label: ["yellow", "Certificate sent back"], open: "Open documents", say: "Waymark sent the GST certificate back without a reason. The other three items are fine. It's still due on Fri 4 Dec.", parts: [[1, "Terms page"], [1, "Refund policy"], [1, "Business address"], [0, "GST certificate"]] };
    if (n === 1 && !k.draft && !k.gst) return OTHER_CASES[1];
    const ok = ["ok", "full"].includes(k.gst);
    return { ...OTHER_CASES[1], label: ["yellow", n === 4 ? "Ready to send" : `${n} of 4 ready`], parts: [[1, "Terms page"], [ok, "GST certificate"], [k.policy === "live", "Refund policy"], [k.addr === "live", "Business address"]],
      say: n === 4 ? "All four items are checked and ready to send. They're due by Fri 4 Dec." : `Due by Fri 4 Dec. ${n} of the 4 items Waymark wants are ready.` };
  },
  page: k => {
    const n = kycCount(k), good = ["ok", "full"].includes(k.gst) && !reading("gst"), back = k.stage === "back";
    const pill = k.stage === "sent" ? ["blue", S.sending && S.sending.n < kyc.steps(k).findIndex(s => s.doing) + 1 ? "Sending" : k.via === "ask" ? "Waiting for support" : "Under review"] : back ? ["yellow", "Sent back · due Fri 4 Dec"] : ["yellow", "Due in 10 days · Fri 4 Dec"];
    const top = head(kyc.crumb, "Business documents", pill) + facts([["Asked by", "Waymark, 20 Nov"], ["Due", "Fri 4 Dec"], ["Reason given", "Periodic review"], ["After the due date", "Waymark hasn't said"]]);
    if (k.stage === "sent") return top + sent(kyc.steps(k), kyc.after(k));
    const shot = `<button class="shot" data-do="kyc:open" ${off()}>GST registration certificate<b>${k.gst === "bad" ? "Ochre Lane Apparel" : "Ochre Lane Apparel LLP"}</b>${k.gst === "full" ? "2 pages" : "Jaipur, Rajasthan"}<em class="${hold()}">Open file</em></button>`;
    const gst = line("gst", good && k.gst !== "cut", "GST certificate", k.gst ? k.gst === "bad" && !reading("gst") ? `${GST.bad} · not added` : GST[k.gst] : "The one on file shows your old address", k.gst && k.gst !== "bad" ? `<button class="link ${hold()}" data-do="kyc:pick">Replace</button>` : k.gst ? "" : btn("kyc:pick", "Upload", "quiet sm").replace("<button", `<button ${off()}`),
      k.gst && k.gst !== "cut" ? `<div class="pair">${shot}${by(findings("gst"), "", "", thinking() && reading("gst"))}</div>` : "");
    if (back) return top + work(`${card("Waymark's message · Thu 26 Nov", `<p class="quote">"Document not acceptable."</p><p class="small quote">That's the whole message. The other three items are still fine.</p>`)}
      <h2>GST certificate</h2><section class="card options">${k.gst === "full" ? gst : option("Upload the full certificate", "Page 2 is cut off in the file you sent.", btn("kyc:pick", "Upload", "quiet sm"))}${k.gst === "full" ? "" : option("Ask Waymark what was wrong", "I drafted the question. You send it.", btn("kyc:ask", "Read draft", "quiet sm"))}</section>
      ${foot(`<button class="btn" data-do="kyc:again" ${k.gst === "full" && !S.hold ? "" : "disabled"}>Send again</button>`, k.gst === "full" ? "Sends the new certificate only." : "Add a new file to send again.")}`);
    const site = (key, state, name, todo, found, controls) => line(key, state === "live" && !reading(key), name, state === "live" && !reading(key) ? found : todo, "", (state ? `<div data-key="site"><div class="small">Waymark's website check</div>${findings(key)}</div>` : "") + controls);
    const mismatch = k.gst === "bad" && !S.hold ? `<div class="group" data-key="which" data-grow><h2>Which name is right?</h2><section class="card options">${option("The bank account is right", "Upload a certificate that says Ochre Lane Apparel LLP.", btn("kyc:pick", "Upload another", "quiet sm"))}${option("The certificate is right", "Change the account name yourself in Settings. I can't change bank details.", btn("kyc:settings", "Open Settings", "quiet sm"))}${option("The agent misread it", "Open the file next to what I read.", btn("kyc:open", "Compare", "quiet sm"))}</section></div>` : "";
    const canDraft = !k.draft && !["live", "locked"].includes(k.policy) && !S.hold, blanks = k.draft && k.policy !== "live";
    const pol = site("policy", k.policy, "Refund and cancellation policy page", k.policy === "locked" ? "Published, but not open to everyone" : blanks && blank(k) ? "Suggested wording below" : blanks ? "Add this text to your website. Then Waymark can look for the page" : "Waymark's website check didn't find one", "Found on your website",
      `${blanks ? `<div class="draft">${letter("kyc", "", k.text || policy(k))}${S.writing || !blank(k) ? "" : `<div class="blanks ${hold()}"><span class="small">${k.days ? "1 blank" : "2 blanks"} left</span><button class="link" data-do="kyc:days">Answer in the chat</button></div>`}</div>` : ""}
      ${k.policy === "live" ? "" : `<div class="tools ${S.hold ? "hold" : ""}">${canDraft ? btn("kyc:draft", "Suggest the wording", "sm") : ""}</div>`}`);
    const adr = site("addr", k.addr, "Business address on the contact page", "Waymark's website check found the page, but no address on it", "Found on your website", "");
    /* Waymark checks the whole website at once, so there is one button for both pages. */
    const again = k.policy === "live" && k.addr === "live" ? "" : `<div class="row" data-key="recheck" data-grow><div class="under all recheck"><span class="small">Changed something on your website? Waymark can look at it again.</span><div class="tools ${hold()}">${btn("kyc:check", "Check my website again", "quiet sm")}</div></div></div>`;
    return top + work(`<h2>What that means for you</h2><section class="card">${gst}${pol}${adr}${line("terms", true, "Terms and conditions page", "Found on your website", "Waymark's check")}${again}</section>${mismatch}
      ${foot(`<button class="btn" data-do="kyc:send" ${n === 4 && !S.hold ? "" : "disabled"}>Send to Waymark</button>`, n === 4 ? "Sends 1 file and 3 page links. Waymark can still ask for more." : `${4 - n} item${n === 3 ? "" : "s"} left before you can send.`)}`);
  },
  jumps: {
    ready: ["Ready to send", k => { Object.assign(k, { gst: "ok", policy: "live", addr: "live", draft: true, days: "7", back: "5" }); k.log.push(["Read your new GST certificate", "11:32"], ["Suggested policy wording with 2 blanks", "11:34"], ["Read Waymark's website check: policy page and address found", "3:10"]); }],
    back: ["Certificate sent back", k => { kyc.jumps.ready[1](k); Object.assign(k, { stage: "back", gst: "cut" }); k.log.push(["You sent 4 items to Waymark", "3:14"], ["Saw the certificate come back, with no reason", "26 Nov"], ["Checked your file again: page 2 is cut off", "26 Nov"]); }],
  },
};
/* Asks once. If the question is already the last thing said, it stays as it is. */
const askDays = () => { const k = of("kyc"), q = ASK[blank(k)]; if (q && location.hash === kyc.hash && !S.talk.at(-1)?.t.endsWith(q)) answer("", q); };
const ASKING = "Hi, our GST certificate for DOC-88 was sent back on 26 Nov with the message \"Document not acceptable\". Could you tell us what was wrong, so we can send the right file before 4 Dec?";

/* ---------- Kavya's refund ---------- */
const FIRST = "631410482277", SECOND = "632815903364";
const noteText = r => r.second ? `Hi Kavya, we sent a new refund of ₹1,299 for order #1032 to your UPI account on 24 Nov. It usually arrives in 5–7 working days, so by Thu 3 Dec. Your bank can trace it with this reference number: ${SECOND}. Sorry for the wait. Ochre Lane`
  : `Hi Kavya, we refunded ₹1,299 for order #1032 to your UPI account on 10 Nov. If you can't see it yet, please give your bank this reference number: ${FIRST}. They can use it to trace the payment. Sorry for the wait. Ochre Lane`;
const TRACE = `Hi, refund of ₹1,299 for order #1032 left Waymark on 10 Nov (reference ${FIRST}). The customer's bank can't find it, and it hasn't come back to our balance. Could you trace it?`;
const left = r => { const s = Math.max(0, Math.ceil((r.until - Date.now()) / 1000)); return `Leaves in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
const refund = {
  hash: "#/refunds/1032", nav: "Refunds", crumb: "Refunds / Order #1032",
  fresh: () => ({ stage: "note", second: false, again: false, until: 0, log: [], text: "", editing: false }),
  before: YESTERDAY.slice(4),
  steps: r => r.stage === "closed" ? [{ when: r.second ? "24 Nov" : "10 Nov", what: "Refund left Waymark" }, { when: "24 Nov", what: `Waymark emailed your note to Kavya. <button class="link" data-do="refund:view">View it</button>` }, { when: "26 Nov", doing: "Closing this case", what: "You marked it as received" }]
    : r.stage === "hold" ? [
      { when: "24 Nov, 9:56 am", doing: "Setting up the refund", what: "You confirmed the refund" }, { when: "Until 10:06 am", what: "<b>On hold. You can cancel, and nothing leaves your balance</b>", now: true },
      { when: "At 10:06 am", what: "It leaves Waymark and can't be called back.", end: true }, { when: "After that", what: "Kavya usually gets it in 5–7 working days.", end: true }]
    : r.stage === "traced" ? [
      { when: "10 Nov", what: "Refund left Waymark" }, { when: "24 Nov", what: "Kavya's bank couldn't find it" }, { when: "24 Nov, 10:20 am", doing: "Sending the request to Waymark support", what: `You asked support to trace it. <button class="link" data-do="refund:view">View it</button>` },
      { when: "Next · no time given", what: "<b>Waymark support replies</b>", now: true }, { when: "If it comes back", what: "The ₹1,299 returns to your balance, and I'll prepare a new refund.", end: true }]
    : [{ when: r.second ? "24 Nov" : "10 Nov", what: r.second ? "New refund left Waymark" : "Refund left Waymark" },
      { when: "24 Nov, 10:12 am", doing: "Waymark is emailing your note to Kavya", what: `Waymark emailed your note to Kavya. <button class="link" data-do="refund:view">View it</button>` },
      { when: "Next", what: r.second ? "<b>The money reaches Kavya's bank</b>" : "<b>Kavya asks her bank</b>", now: true },
      { when: "If it's there", what: "Tell me, and this case closes.", end: true }, { when: "If it isn't", what: "Tell me, and I'll draft a request to Waymark support.", end: true }],
  after: r => r.stage === "closed" ? "You told me the money arrived, so nothing is left to do here. If Kavya writes again, reopen this and it picks up from here." : r.stage === "hold" ? "Nothing has moved yet. The refund leaves at 10:06 am unless you cancel it. I'll have a note for Kavya ready once it has gone."
    : r.stage === "traced" ? "There's nothing for you to do now. Support hasn't given a reply time. Until this is traced, a second refund could mean paying Kavya twice."
    : "The next step is with Kavya and her bank. I can't see her account, so I won't know if the money arrives. Tell me when she replies.",
  note: r => r.stage === "failed" ? "Kavya doesn't have the money. Her bank returned the refund, and the ₹1,299 is back in your balance. I prepared a new one to the same UPI account. Nothing moves until you confirm."
    : r.stage === "again" ? "The first ₹1,299 hasn't come back, so it may still reach Kavya. If you refund again and both arrive, she gets ₹2,598, and I can't call either one back."
    : r.stage === "trace" ? "Kavya's bank can't find the refund, and it hasn't come back to your balance. Waymark support can trace it from its side, so I drafted a request."
    : r.second ? "The new refund left Waymark at 10:06 am. I drafted a note so Kavya knows it's on the way." : "Waymark sent the refund on 10 Nov, and the usual time ended on Thu 19 Nov. I can't see inside Kavya's bank, but her bank can trace the payment with the reference number.",
  asks: r => ({ note: r.second ? ["r_new", "r_ref"] : ["r_long", "r_again", "r_mail", "r_ref"], sent: ["r_never", r.second ? "r_new" : "r_wait"], closed: ["r_many"], failed: ["r_why", "r_other"], hold: ["r_now", "r_page"], again: ["r_extra", "r_trace"], trace: ["r_trace"], traced: ["r_trace", "r_never"] })[r.stage],
  wait: r => ({ note: "Note waiting for you to send", failed: "New refund waiting for you", again: "Waiting for your choice", trace: "Request waiting for you to send" })[r.stage] || "",
  idle: r => ({ sent: "Waiting for Kavya's reply", hold: "Holding the refund until 10:06", traced: "Waiting for Waymark support" })[r.stage] || "Nothing to do on this case",
  home: r => {
    const base = { id: "refund", name: "Kavya's refund", amount: "₹1,299" };
    if (r.stage === "sent") return { ...base, other: "Waiting on others", when: "You sent the note on 24 Nov", label: ["blue", "Waiting for Kavya"] };
    if (r.stage === "traced") return { ...base, other: "Waiting on others", when: "You asked support on 24 Nov", label: ["blue", "Being traced"] };
    if (r.stage === "hold") return { ...base, other: "Waiting on others", when: "Leaves at 10:06 am", label: ["blue", "On hold, can cancel"] };
    if (r.stage === "closed") return { ...base, other: "Closed", when: "You marked it as received on 26 Nov", label: ["green", "Received"] };
    if (r.stage === "failed") return { ...base, when: "returned today", label: ["red", "Refund failed"], open: "Open refund", say: "Kavya's bank returned the refund, so she doesn't have the money. It's back in your balance, and I prepared a new one for you to check.", parts: [[1, "Money back with you"], [1, "New refund prepared"], [0, "Your confirmation"]] };
    return r.second ? { ...OTHER_CASES[2], when: "sent again today", say: "The new refund left Waymark at 10:06 am. I drafted a note for Kavya." } : r.stage === "trace" ? { ...OTHER_CASES[2], label: ["yellow", "Request drafted"], say: "Kavya's bank can't find the refund. I drafted a request for Waymark support to trace it." } : OTHER_CASES[2];
  },
  page: r => {
    const pill = { note: r.second ? ["blue", "On its way"] : ["yellow", "Past the usual time"], sent: ["blue", S.sending?.n < 2 ? "Sending" : "Waiting for Kavya"], closed: ["green", "Received"], failed: ["red", "Refund failed"], again: ["yellow", "Already refunded once"], trace: ["yellow", "Bank can't find it"], traced: ["blue", S.sending?.n < 3 ? "Sending" : "Being traced"], hold: ["blue", S.sending ? "On hold" : left(r)] }[r.stage];
    const back = r.stage === "failed" || (r.stage === "hold" && !r.again), top = head(refund.crumb, "Kavya's refund", pill) + facts(back || r.stage === "hold"
      ? [["Amount", "₹1,299 · UPI"], ["First refund", back ? "Sent 10 Nov, returned" : "Sent 10 Nov, not returned"], ["To", "Kavya Nair, same UPI account"], ["Balance now", "₹2,14,380"], ["Balance after", "₹2,13,081"]]
      : [["Amount", "₹1,299 · UPI"], ["Order", "#1032"], ["Sent", r.second ? "24 Nov" : "10 Nov"], ["Expected by", r.second ? "Thu 3 Dec" : "Thu 19 Nov"], ["Bank reference", r.second ? SECOND : FIRST]]);
    if (r.stage === "sent") return top + sent(refund.steps(r), refund.after(r), btn("refund:got", "She received it") + btn("refund:lost", "Her bank can't find it", "quiet"));
    if (r.stage === "traced") return top + sent(refund.steps(r), refund.after(r));
    if (r.stage === "hold") return top + sent(refund.steps(r), refund.after(r), btn("refund:cancel", "Cancel refund") + '<span class="small"><span class="for-me">In this prototype, use the Prototype menu to skip the 10 minutes.</span></span>');
    if (r.stage === "closed") return top + sent(refund.steps(r), refund.after(r), btn("refund:reopen", "Reopen", "quiet"));
    if (r.stage === "failed") return top + work(`<h2>New refund · prepared, not sent</h2><section class="card">${line("who", false, "₹1,299 to Kavya Nair", "The UPI account she paid from for order #1032", "From Waymark")}${line("bal", false, "From your available balance", "₹2,14,380 now, ₹2,13,081 after", "")}${line("risk", false, "It could fail again", "If her bank still can't accept it, the money comes back to you.", "")}</section>${foot(btn("refund:review", "Review refund"), "Nothing moves until you confirm.")}`);
    if (r.stage === "again") return top + work(`<h2>Two ways to go on</h2><section class="card options">${option("Trace the first refund", "I'll draft a request to Waymark support with the reference number. You send it.", btn("refund:trace", "Draft request", "sm"))}${option("Refund again anyway", "₹1,299 more from your balance. It still needs your confirmation.", btn("refund:review", "Review refund", "quiet sm"))}</section><div class="foot"><button class="link" data-do="refund:back">Back to the note</button></div>`);
    if (r.stage === "trace") return top + work(`${card("Request to Waymark support", letter("refund", "About order #1032", r.text || TRACE))}${foot(`<button class="btn" data-do="refund:tracesend" ${S.hold || r.editing ? "disabled" : ""}>Send to support</button>`, "Nothing goes to Waymark until you press send.")}`);
    return top + work(`${card("Note for Kavya", letter("refund", "Waymark emails this to the address Kavya gave when she paid", r.text || noteText(r)))}${foot(`<button class="btn" data-do="refund:send" ${S.hold || r.editing ? "disabled" : ""}>Send note</button>`, "Nothing goes to Kavya until you press send.")}`);
  },
  jumps: {
    failed: ["Bank returned it", r => { r.stage = "failed"; r.log.push(["Saw Kavya's bank return the refund", "9:50"], ["Checked your balance: ₹1,299 is back", "9:50"], ["Prepared a new refund", "9:51"]); }],
    gone: ["10 minutes passed", r => { r.log.push(["You confirmed ₹1,299 to Kavya", "9:56"]); gone(r); }],
    closed: ["Closed", r => { r.stage = "closed"; r.log.push(["You sent the note to Kavya", "10:12"], ["You marked the refund as received", "26 Nov"]); }],
  },
};
const gone = r => { Object.assign(r, { stage: "note", second: true, text: "", until: 0 }); r.log.push(["Saw the new refund leave Waymark", "10:06"], ["Drafted a new note for Kavya", "10:06"]); };

/* Runs once app.js is ready: what the agent finds, and what each button does. */
export function setup() {
  for (const o of IDS) attach("o" + o, orderLines(o), [`Reading #${o}'s files`, `Reading #${o}'s files`]);
  Object.assign(act, {
    "held:add": () => choose("Add your files", SAMPLE, "held:files", [["all", "nov-20-orders", "Folder · 6 files"], ["five", "orders-from-abroad", "Folder · 5 files"], ["mixed", "downloads", "Folder · 6 files"]]),
    "held:files": d => {
      close(); const h = of("held"); h.got = Object.fromEntries(SLOTS.map(s => [s, "ok"]));
      if (d.id === "five") delete h.got["1056d"];
      if (d.id === "mixed") { h.got["1053i"] = "bad"; delete h.got["1056i"]; }
      event(`Held settlement: added files (${d.id})`);
      readOrders(IDS, () => [[`Read your ${d.id === "five" ? 5 : 6} files`, "11:20"], d.id === "mixed" ? ["Matched 5 files. One invoice shows another order", "11:20"] : ["Matched each one to its order", "11:20"]]);
    },
    "held:miss": d => choose(`Add ${slotName(d.id)}`, SAMPLE, "held:missing", [[d.id, d.id[4] === "i" ? `invoice-${d.id.slice(0, 4)}${d.id === "1053i" ? "-new" : ""}.pdf` : ORDERS[d.id.slice(0, 4)][3], d.id[4] === "i" ? "Invoice" : "Courier screenshot"]]),
    "held:missing": d => { close(); of("held").got[d.id] = d.id === "1053i" ? "new" : "ok"; event(`Held settlement: added ${slotName(d.id)}`); readOrders([d.id.slice(0, 4)], () => [[`Read ${slotName(d.id)} and matched it`, "11:22"]]); },
    "held:move": () => { event("Held settlement: moved the invoice"); run(async id => { const h = of("held"); delete h.got["1053i"]; h.got["1056i"] = "ok"; h.moved = true; await finish(id, [["You moved the invoice to #1056", "11:21"]]); }); },
    "held:remove": () => { event("Held settlement: removed the invoice"); run(async id => { delete of("held").got["1053i"]; await finish(id, [["You removed the invoice that didn't match", "11:21"]]); }); },
    "held:open": d => { const o = d.id.slice(0, 4), as = of("held").got[d.id] === "bad" ? "1056" : o, [item, sum, , , got, courier] = ORDERS[as]; event(`Opened ${fileName(d.id)}`);
      view(of("held").moved && d.id === "1056i" ? "invoice-1053.pdf" : fileName(d.id), `<div class="big">${d.id[4] === "i" ? `<span>Ochre Lane · Invoice</span><b>Order #${as}</b><span>${item}</span><span>${sum}</span>` : `<span>${courier}</span><b>Delivered</b><span>${got.replace("Delivered ", "")}</span><span class="small">Order #${as}</span>`}</div>`); },
    "held:send": () => sendTo("held", { stage: "sent", via: "files" }, [`You sent ${count(of("held"))} files to Waymark`, "11:24"], `Held settlement: sent ${count(of("held"))} of 6 files`),
    "held:note": () => { if (!of("held").reason.trim()) { document.querySelector("#reason").focus(); return toast("Write your note first."); } sendTo("held", { stage: "sent", via: "note" }, ["You sent your note to Waymark", "26 Nov"], "Held settlement: sent the note"); },
    "held:support": () => { const h = of("held"); sendTo("held", { stage: "sent", via: "support", text: h.text || SUPPORT }, ["You sent a message to Waymark support", "30 Nov"], "Held settlement: wrote to support"); },
    "held:view": () => { const h = of("held"); view("What you sent", `<div class="send">${h.via === "note" ? `<p>${esc(h.reason)}</p>` : h.via === "support" ? `<p>${esc(h.text)}</p>` : ""}<div class="small">${SLOTS.filter(s => h.got[s]).map(fileName).join(" · ")}</div></div>`); },
  });
  attach("gst", () => of("kyc").gst === "bad" ? [["✓", "It's a GST certificate, and I can read it"], ["✕", "Name: Ochre Lane Apparel. Your bank account says Ochre Lane Apparel LLP"]] : of("kyc").gst === "full" ? [["✓", "Both pages are there"], ["✓", "Name: Ochre Lane Apparel LLP, same as your bank account"]]
    : [["✓", "Name: Ochre Lane Apparel LLP, same as your bank account"], ["✓", "Address: different from the old one on file"]], ["Reading the certificate", "Comparing it with your account"]);
  attach("policy", () => ({ live: [["✓", "The page opens for everyone"], ["✓", `Returns within ${of("kyc").days || 7} days, refunds in ${of("kyc").back || 5} working days`]], locked: [["✕", "The page asks for a password, so it can't be opened"]] })[of("kyc").policy] || [["✕", "There's no policy page on your website yet"]], ["Waiting for Waymark's website check", "Reading the result"]);
  attach("addr", () => of("kyc").addr === "live" ? [["✓", ["ok", "full"].includes(of("kyc").gst) ? "The address is there, and it matches your certificate" : "The address is there"]] : [["✕", "The page opens, but there's no address on it yet"]], ["Waiting for Waymark's website check"]);
  Object.assign(act, {
    "kyc:pick": () => choose("Add your GST certificate", SAMPLE, "kyc:file", of("kyc").stage === "back" ? [["full", GST.full, "PDF · 2 pages"]] : [["ok", GST.ok, "PDF"], ["bad", GST.bad, "PDF"]]),
    "kyc:file": d => { close(); event(`KYC: uploaded ${GST[d.id]}`); run(async id => { of("kyc").gst = d.id; await read("gst", id); S.reading = null; await finish(id, [["Read your new GST certificate", of("kyc").stage === "back" ? "26 Nov" : "11:32"], [d.id === "bad" ? "Didn't add it: the name isn't the same as your bank account's" : "Compared its name with your bank account: same", d.id === "full" ? "26 Nov" : "11:32"]].filter(l => !of("kyc").log.some(x => x[0] === l[0]))); }); },
    "kyc:open": () => { const g = of("kyc").gst; event("Opened the certificate"); view(GST[g], `<div class="big"><span>GST registration certificate</span><b>${g === "bad" ? "Ochre Lane Apparel" : "Ochre Lane Apparel LLP"}</b><span>Jaipur, Rajasthan</span></div><p class="small">Your bank account at Waymark: Ochre Lane Apparel LLP</p>`); },
    "kyc:settings": () => toast("Settings isn't part of this prototype."),
    "kyc:draft": () => { event("KYC: asked for a policy draft"); run(async id => { of("kyc").draft = true; await compose(id, "#draft", "Writing the wording"); await finish(id, [["Suggested policy wording with 2 blanks", "11:34"]]); }).then(() => askDays()); },
    "kyc:days": () => { askDays(); document.querySelector(".ask input").focus({ preventScroll: true }); },
    "kyc:check": () => { const k = of("kyc"), p = k.policy !== "live", a = k.addr !== "live";
      choose("What's on your website now?", PRETEND, "kyc:look", p && a ? [["policy:live,addr:live", "Both the refund policy and the address", ""], ["policy:live,addr:no", "Only the refund policy", ""], ["policy:no,addr:live", "Only the address", ""], ["policy:locked", "The refund policy, but my shop has a password", ""], ["policy:no,addr:no", "Neither yet", ""]]
        : p ? [["policy:live", "The refund policy is published", ""], ["policy:locked", "It's published, but my shop has a password", ""], ["policy:no", "Not yet", ""]] : [["addr:live", "The address is on the contact page", ""], ["addr:no", "Not yet", ""]]); },
    "kyc:look": d => { close(); event(`KYC: ran Waymark's website check (${d.id})`); run(async id => {
      const logs = [];
      for (const [key, is] of d.id.split(",").map(x => x.split(":"))) {
        of("kyc")[key] = is; await read(key, id); S.reading = null;
        logs.push("Read Waymark's website check: " + (key === "policy" ? { live: "policy page found", locked: "policy page asks for a password", no: "still no policy page" }[is] : is === "live" ? "address found" : "still no address"));
      }
      await finish(id, logs.filter(l => !of("kyc").log.some(x => x[0] === l)).map(l => [l, "3:10"])); }); },
    "kyc:send": () => sendTo("kyc", { stage: "sent", via: "all" }, ["You sent 4 items to Waymark", "3:14"], "KYC: sent 4 items"),
    "kyc:again": () => sendTo("kyc", { stage: "sent", via: "again" }, ["You sent the full certificate", "26 Nov"], "KYC: sent the certificate again"),
    "kyc:ask": () => ask(`<h2>Ask Waymark what was wrong</h2><div class="stack"><div class="send"><p>${esc(ASKING)}</p></div><div class="foot">${btn("kyc:asked", "Send to support")}<button class="btn quiet" data-do="close">Not now</button></div></div>`),
    "kyc:asked": () => { close(); sendTo("kyc", { stage: "sent", via: "ask" }, ["You asked support what was wrong", "26 Nov"], "KYC: asked support"); },
    "kyc:view": () => view("What you sent", `<div class="send">${of("kyc").via === "ask" ? `<p>${esc(ASKING)}</p>` : `<div class="small">${of("kyc").via === "again" ? GST.full : `${GST.ok} · refund policy page · contact page · terms page`}</div>`}</div>`),
  });
  /* The ten minutes run for real. */
  setInterval(() => { const r = S.cases.refund; if (r.stage !== "hold" || S.sending) return; if (Date.now() >= r.until) { gone(r); return render(); }
    if (location.hash.startsWith(refund.hash)) { const el = document.querySelector(".head .label > span"); if (el && el.textContent !== left(r)) el.textContent = left(r); } }, 1000);
  Object.assign(act, {
    "refund:send": () => sendTo("refund", { stage: "sent", sentText: of("refund").text || noteText(of("refund")) }, ["You sent the note to Kavya", "10:12"], "Refund: sent the note"),
    "refund:got": () => { sendTo("refund", { stage: "closed" }, ["You marked the refund as received", "26 Nov"], "Refund: marked as received"); },
    "refund:reopen": () => { const r = of("refund"); r.stage = "sent"; r.log = r.log.filter(l => !l[0].startsWith("You marked")); event("Refund: reopened"); render(); },
    "refund:lost": () => { event("Refund: her bank can't find it"); act["refund:trace"](); },
    "refund:trace": () => run(async id => { Object.assign(of("refund"), { stage: "trace", text: "" }); S.keep.note = refund.note(of("refund")); await compose(id, "#draft", "Drafting the request"); await finish(id, [["Checked the first refund: not returned", "10:15"], ["Drafted a trace request", "10:16"]].filter(l => !of("refund").log.some(x => x[0] === l[0]))); }),
    "refund:tracesend": () => sendTo("refund", { stage: "traced", sentText: of("refund").text || TRACE }, ["You asked support to trace the refund", "10:20"], "Refund: asked support to trace it"),
    "refund:again": () => { event("Refund: wants to refund again"); run(async id => { Object.assign(of("refund"), { stage: "again", again: true }); await finish(id, of("refund").log.some(l => l[0].startsWith("Checked the first")) ? [] : [["Checked the first refund: not returned", "10:15"]]); }); },
    "refund:back": () => { Object.assign(of("refund"), { stage: "note", again: false }); render(); },
    "refund:review": () => { const r = of("refund"); event("Refund: opened the final check"); ask(`<h2>Refund ₹1,299 to Kavya Nair?</h2><div class="stack"><ul class="points"><li>For order #1032, to the UPI account she paid from.</li><li>Your balance goes from ₹2,14,380 to ₹2,13,081.</li>${r.again ? "<li>The first ₹1,299 may still arrive. If both do, she gets ₹2,598.</li>" : ""}<li>Waymark holds it for 10 minutes, and you can cancel until then. After that it can't be called back.</li></ul><div class="foot">${btn("refund:confirm", "Refund ₹1,299")}<button class="btn quiet" data-do="close" autofocus>Go back</button></div></div>`); },
    "refund:confirm": () => { close(); sendTo("refund", { stage: "hold", until: Date.now() + 6e5 }, ["You confirmed ₹1,299 to Kavya", "9:56"], "Refund: confirmed a new refund"); },
    "refund:cancel": () => { const r = of("refund"); Object.assign(r, { stage: r.again ? "again" : "failed", until: 0 }); r.log = r.log.filter(l => !l[0].startsWith("You cancelled")); r.log.push(["You cancelled the refund. Nothing left your balance", "9:58"]); event("Refund: cancelled in time"); render(); scrollTo(0, 0); },
    "refund:view": () => view("What you sent", `<div class="send"><p>${esc(of("refund").sentText || noteText(of("refund")))}</p></div>`),
    "letter:edit": () => { mine().editing = true; render(); document.querySelector("#text").focus(); },
    "letter:cancel": () => { mine().editing = false; render(); },
    "letter:save": () => { const t = document.querySelector("#text").value.trim(), c = mine(); c.editing = false; if (t) c.text = t; event("Edited the text"); render(); },
    "letter:copy": () => { navigator.clipboard?.writeText(document.querySelector("#draft p").textContent).then(() => toast("Copied."), () => toast("Couldn't copy. Select the text instead.")); event("Copied the text"); },
  });
  document.addEventListener("input", e => { if (e.target.dataset?.keep) mine()[e.target.dataset.keep] = e.target.value; });
}

export const FORMS = {};
/* What the attach button adds in each case: [action, its data], or nothing when no file is needed. */
held.needs = h => h.stage !== "need" || isBad(h) || !missing(h).length ? null : has(h) ? ["held:miss", { id: missing(h)[0] }] : ["held:add", {}];
kyc.needs = k => (k.stage === "need" && k.gst !== "ok") || (k.stage === "back" && k.gst !== "full") ? ["kyc:pick", {}] : null;
refund.needs = () => null;
export const CASES = { held, kyc, refund };
