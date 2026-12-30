/* Scripted content. Fictional gateway, fictional shop. "Today" is Tue 24 Nov 2026. */

const MONEY = [
  { k: "Available", v: "₹2,14,380", w: 214380, c: "a" },
  { k: "Arriving", v: "₹31,975", w: 31975, c: "b" },
  { k: "On hold", v: "₹13,521", w: 13521, c: "c" },
  { k: "Dispute", v: "₹3,800", w: 3800, c: "d" },
];

const OTHER_CASES = [
  {
    id: "held", name: "Held settlement", amount: "₹13,521", when: "held 2 days", label: ["yellow", "0 of 6 documents"],
    say: "₹13,521 was due today and is held. Waymark is reviewing 3 card orders from abroad. Its review takes 3 working days after documents arrive, so if you send them today it can end on Fri 27 Nov.",
    parts: [[1, "Hold reason"], [0, "Invoices 0 of 3"], [0, "Delivery proof 0 of 3"]], open: "Open settlement",
  },
  {
    id: "kyc", name: "KYC documents", amount: "", when: "10 days left", label: ["yellow", "Needs GST certificate"],
    say: "Waymark wants your business documents updated by Fri 4 Dec. The GST certificate on file shows your old address, and your website is missing a refund policy and a business address.",
    parts: [[1, "Terms page"], [0, "GST certificate"], [0, "Refund policy"], [0, "Business address"]], open: "Open documents",
  },
  {
    id: "refund", name: "Kavya's refund", amount: "₹1,299", when: "sent 10 Nov", label: ["yellow", "Note drafted"],
    say: "The refund left Waymark on 10 Nov, and the usual time ended on 19 Nov. Her bank can trace it with the reference number, so I drafted a note for her.",
    parts: [[1, "Refund sent"], [1, "Reference number"], [0, "Your review"]], open: "Open refund",
  },
];

const YESTERDAY = [
  ["Read the hold on SET-2212: 3 card orders from abroad", "6:10"],
  ["Listed the 6 documents Waymark wants", "6:11"],
  ["Checked your GST certificate on file: it shows your old address", "6:12"],
  ["Checked your website: no refund policy page", "6:13"],
  ["Found the bank reference for Kavya's refund and drafted a note", "6:20"],
];

/* Sample files stand in for the tester's own. */
const PROOF_FILES = [
  { id: "right", name: "shiprocket-1047.png", note: "Courier screenshot" },
  { id: "wrong", name: "shiprocket-1074.png", note: "Courier screenshot" },
];
const MESSAGE_FILES = [{ id: "chat", name: "instagram-rohan.png", note: "Chat screenshot" }];

/* The planned mistake: the screenshot says 12 Nov, the agent reads 14 Nov. */
const TRUE_DATE = "12 Nov", MISREAD_DATE = "14 Nov", AWB = "DLV4471902635";

/* q: button text. a: answer. m: words that match typed questions. */
const ANSWERS = {
  first: { q: "Why is the dispute first?", a: "It has the closest deadline, and it's the only one where doing nothing loses the money for good. The hold and the refund can still be sorted later.", m: /first|order|priorit|start/i },
  hold: { q: "Why is ₹13,521 on hold?", a: "Waymark paused it to review 3 card payments from abroad: #1051, #1053 and #1056. The only reason it gave is an unusual increase in international card payments. It wants an invoice and proof of delivery for each.", m: /hold|held|13,?521|2212|settle/i },
  proof: { q: "What counts as proof of delivery?", a: "The courier's delivery page, or a screenshot of it. It should show the order or tracking number, the word \"delivered\" and the date.", m: /count|what.*proof|kind of|screenshot/i },
  lostproof: { q: "What if I can't find it?", do: "options", m: /can'?t find|no proof|without|don'?t have|lost it/i },
  refund: { q: "Should I refund instead?", a: "Not while the dispute is open. The ₹3,800 has already been taken from your balance, so a refund could mean paying twice. If you agree with Rohan, accept the dispute instead.", m: /refund/i },
  reject: { q: "What if the bank still rejects it?", a: "Then the ₹3,800 and the ₹76 fee stay deducted. The bank decides, and I can't promise a result.", m: /reject|lose|fail/i },
  message: { q: "Should I add his message too?", a: "If you have one where he says it arrived, yes. It isn't required, but it supports the courier's record.", m: /message|chat|instagram|whatsapp/i },
  otp: { q: "Why is OTP delivery strong proof?", a: "The courier can only close the delivery after someone enters a code sent to the customer's phone. So it points to him, not only to the address.", m: /otp|strong/i },
  time: { q: "How long do banks usually take?", a: "Waymark hasn't given a date for this case, so I won't guess one. I'll tell you as soon as it hears back.", m: /how long|when|date|time/i },
  lose: { q: "What if I lose?", a: "The ₹3,800 and the ₹76 fee stay deducted. I'll show you the reason if the bank shares one.", m: /lose|reject/i },
  account: { q: "Does accepting affect my account?", a: "I don't know. I have nothing from Waymark that says either way, so check with support before you accept.", m: /account|affect/i },
  next: { q: "How do I avoid this next time?", a: "For \"product not received\", the bank looks for the delivery address, not only the word \"delivered\". Save a courier page that shows the address for card orders. This is based on Waymark's note on this case.", m: /avoid|next time|again|prevent/i },
  contact: { q: "Can I contact Rohan directly?", a: "Yes, you can. It won't change the bank's decision. I won't message him unless you ask me to.", m: /contact|rohan|talk|call/i },
};
