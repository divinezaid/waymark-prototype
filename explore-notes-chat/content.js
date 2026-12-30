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
    say: "Waymark wants your business documents updated by Fri 4 Dec. The GST certificate on file shows your old address, and Waymark's website check didn't find a refund policy or a business address.",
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
  ["Read Waymark's website check: no refund policy page", "6:13"],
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

  /* Held settlement */
  h_why: { q: "Why was it held?", a: "Waymark paused it to review 3 card payments from abroad. The only reason it gave is an unusual increase in international card payments. It hasn't said more than that.", m: /why|reason|picked/i },
  h_some: { q: "Can I send some now?", a: "Yes. Waymark can still ask for the rest before it releases the money, so sending all 6 together is usually simpler.", m: /some|part/i },
  h_next: { q: "Will my next settlement be held too?", a: "I can't tell. SET-2213 (₹31,975) is still planned for 25 Nov, and Waymark hasn't put a hold on it.", m: /next|2213|future/i },
  h_proof: { q: "Why does Waymark want delivery proof?", a: "It asked for proof that these orders reached the customers. It hasn't explained more than that.", m: /delivery|proof/i },
  h_wrong: { q: "What if one of them is wrong?", a: "Use the file names to open each one and compare it with what I read. If you find a mistake after sending, Waymark can still ask for a new file.", m: /wrong|mistake/i },
  h_five: { q: "What happens if I send what I have?", a: "Waymark gets those files today. It may ask for the missing ones before it releases the money, and I don't know if the review waits for them.", m: /send.*(have|five|5)|missing/i },
  h_move: { q: "Why didn't you just move it?", a: "The file name says #1053 and the invoice says #1056. Only you know which is right, so I left it for you to decide.", m: /move/i },
  h_find: { q: "Where do I find #1053's invoice?", a: "In your shop's order page for #1053. I can't open your shop, so you'll need to download it and add it here.", m: /find|where/i },
  h_longer: { q: "What if it takes longer?", a: "If there's no update after Fri 27 Nov, I'll draft a message to Waymark support for you to check.", m: /longer|late/i },
  h_speed: { q: "Can I speed this up?", a: "I don't know of a way. Waymark's notice only gives the review time.", m: /speed|fast|quick/i },
  h_say: { q: "What should the note say?", a: "What changed and when. For example a campaign, a new market or a mention by someone abroad. Keep it to what you can show if Waymark asks.", m: /say|write|note/i },
  h_call: { q: "Can I call Waymark instead?", a: "You can contact support, but its message asks for the reason on this case. A note here stays with your files.", m: /call|phone|contact/i },
  h_normal: { q: "Is this normal?", a: "I don't know how often Waymark's reviews run late. I can only see that this one is past the time it gave.", m: /normal|usual/i },
  h_again: { q: "Will this happen again?", a: "It could. Waymark hasn't said what would trigger another review.", m: /happen again|again/i },
  h_avoid: { q: "How do I avoid holds?", a: "I can't promise that you will. What helps is having an invoice and a delivery page ready for each card order from abroad, because that's what Waymark asked for this time.", m: /avoid|prevent/i },
  /* KYC documents */
  k_web: { q: "What is \"website compliance\"?", a: "Waymark didn't explain it. Going by its published requirements, your website needs a refund policy, terms, and a contact page with your business address. You already have the terms.", m: /compliance|what.*website/i },
  k_site: { q: "Can you open my website?", a: "No. Waymark runs its own check on the public pages of the website you gave it. I only read the result in your account.", m: /website|my site/i },
  k_miss: { q: "What happens if I miss the date?", a: "Waymark hasn't said. I'd treat Fri 4 Dec as a real deadline, because I can't rule out that payouts are affected.", m: /miss|late|deadline/i },
  k_cert: { q: "Where do I download my certificate?", a: "From the GST portal, after you sign in. If the address there is still the old one, update it first.", m: /download|certificate/i },
  k_name: { q: "Why does the name matter?", a: "Waymark pays into the bank account, so it checks that the business on the certificate is the same one.", m: /name|matter/i },
  k_anyway: { q: "Can I send it anyway?", a: "Not from here. The names are different, so it would very likely come back.", m: /anyway/i },
  k_usual: { q: "How many days do shops usually give?", a: "I don't have figures for shops like yours, so I won't guess. Choose what you can keep to every time.", m: /how many|usual|normal|enough|too (long|short)/i },
  k_where: { q: "Where do I add this in Shopify?", a: "In Shopify, look under Settings, then Policies. Paste the text, save it, and link it in your footer.", m: /where|shopify/i },
  k_publish: { q: "Can you publish it for me?", a: "No. I can't open or change your website. You add the text there yourself.", m: /publish/i },
  k_open: { q: "It opens for me. Why did the check fail?", a: "You're probably signed in to your shop. Waymark's check opens it the way a stranger would, and it was asked for a password.", m: /open|why not|fail/i },
  k_public: { q: "How do I make it public in Shopify?", a: "Look for password protection under Online Store, then Preferences, and turn it off. That makes your whole shop public, so check that it's ready.", m: /public|password/i },
  k_what: { q: "What exactly will Waymark get?", a: "One file, your GST certificate, and links to three pages: refund policy, contact and terms.", m: /what.*get|exactly/i },
  k_later: { q: "Can I change the policy later?", a: "Yes, it's your website. If you remove the page, Waymark could ask for it again.", m: /change|later/i },
  k_payout: { q: "Will my payouts stop meanwhile?", a: "Waymark hasn't said they will, and your next settlement is still planned. I'll tell you if that changes.", m: /payout|settle|money/i },
  k_know: { q: "How will I know the result?", a: "It'll show on your home page as soon as Waymark updates the request.", m: /know|result/i },
  k_all: { q: "Do I have to resend everything?", a: "No. Only the GST certificate came back. The other three items are still fine.", m: /everything|resend/i },
  k_twice: { q: "What if it happens again?", a: "Then it probably isn't the cut-off page, and asking support is the better step. I have the question drafted.", m: /again|twice/i },
  /* Refund */
  r_long: { q: "Why does it take this long?", a: "Waymark's part ended on 10 Nov, when the money left. The rest is with the banks, and I can't see that part.", if: r => !r.second && r.stage !== "hold" && r.stage !== "failed", m: /long|slow|why/i },
  r_new: { q: "When will it arrive?", a: "Usually in 5–7 working days, so by Thu 3 Dec. That part is with the banks, so I can't promise the date.", if: r => r.second, m: /long|when|slow|wait|arrive/i },
  r_again: { q: "Can I just refund her again?", do: "refund:again", if: r => r.stage === "note" && !r.second, m: /again|second refund/i },
  r_mail: { q: "How do you have Kavya's email?", a: "She gave it when she paid, so it's in Waymark's payment record. I only write the note. Waymark emails it after you press send, the way it emails refund updates.", m: /mail|contact|address/i },
  r_ref: { q: "What is a reference number?", a: "A 12-digit number the banks give every UPI payment. Kavya's bank can use it to find this one.", m: /reference|rrn|number/i },
  r_never: { q: "What if she never replies?", a: "The case stays here under Waiting on others. Nothing happens to the money because of that.", m: /never|reply|silent/i },
  r_wait: { q: "How long should I wait?", a: "I don't have a rule for that. Her bank should be able to look up the number when she asks.", if: r => !r.second, m: /wait|how long/i },
  r_many: { q: "How many refunds run late?", a: "I can only see this one on your account right now.", m: /many|others/i },
  r_why: { q: "Why did the bank return it?", a: "It only said that it couldn't accept the payment. The account may be closed or blocked, but that's a guess. Kavya can ask her bank.", m: /why|return/i },
  r_other: { q: "Can I pay her another way?", a: "Not from here. Waymark refunds only to the account she paid from. If you pay her outside Waymark, cancel this one so she isn't paid twice.", m: /another|other way|cash/i },
  r_now: { q: "Can I send it right away?", a: "No. The 10 minutes are there for every refund, because it can't be called back afterwards.", m: /right away|now|faster/i },
  r_page: { q: "What if I close this page?", a: "The refund still leaves at 10:06 am. To stop it, come back here before then.", m: /close|leave/i },
  r_extra: { q: "How would I get the extra money back?", a: "You'd have to ask Kavya to send it back. Waymark can't reverse a refund that has arrived.", m: /extra|back/i },
  r_trace: { q: "How long does a trace take?", a: "Waymark hasn't given a time, so I won't guess one.", m: /trace|how long/i },
};
