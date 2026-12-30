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

/* q: button text. a: answer, or a function of the state when it depends on it. m: words that match typed questions.
   go: [button text, action, when it still makes sense]: a next step offered under the answer in the chat. */
const ANSWERS = {
  first: { q: "Why is the dispute first?", a: S => `It closes ${S.late ? "today" : "on Thu 26 Nov"} at 6 pm, the nearest deadline you have. It's also the only one where doing nothing costs you for good: ₹3,800 and the ₹76 fee.`, m: /first|order|priorit|start/i },
  hold: { q: "Why is ₹13,521 on hold?", a: "Three orders in it were paid with cards from abroad: #1051 and #1053 from the UK, and #1056 from the US. Waymark calls that an unusual increase and wants an invoice and proof of delivery for each. It doesn't say anything is wrong with the orders.", m: /hold|held|13,?521|2212|settle/i },
  proof: { q: "What counts as proof of delivery?", a: "The courier's delivery page, or a screenshot of it. It should show the order or tracking number, the word \"delivered\" and the date.", m: /count|what.*proof|kind of|screenshot/i },
  lostproof: { q: "What if I can't find it?", a: "Your courier keeps the record, so search its panel for order #1047 first. If it's really gone, you can still reply with your order and payment records. That's weaker, but doing nothing is a certain loss.", go: ["See your options", "options", S => S.stage === "need" && !S.options], m: /can'?t find|no proof|without|don'?t have|lost it/i },
  refund: { q: "Should I refund instead?", a: "Not while the dispute is open. The ₹3,800 has already been taken from your balance, so a refund could mean paying twice. If you agree with Rohan, accept the dispute instead.", m: /refund/i },
  reject: { q: "What if the bank still rejects it?", a: "You lose the ₹3,800 and the ₹76 fee, ₹3,876 in total. It's already out of your balance, so nothing more is taken. I can't promise a result.", m: /reject|lose|fail/i },
  message: { q: "Should I add his message too?", a: "If you have one where he says it arrived, yes. It isn't required, but it supports the courier's record.", m: /message|chat|instagram|whatsapp/i },
  otp: { q: "Why is OTP delivery strong proof?", a: "The courier can only close the delivery after someone enters a code sent to the customer's phone. So it points to him, not only to the address.", m: /otp|strong/i },
  time: { q: "How long do banks usually take?", a: "Waymark's record for DSP-310 has no decision date, so I won't guess one. The reply can't be changed now, so waiting costs you nothing. The result will show on your home page.", m: /how long|when|date|time/i },
  lose: { q: "What if I lose?", a: "The ₹3,800 and the ₹76 fee stay deducted. They're already out of your balance, so nothing more is taken. If the bank gives a reason, I'll show it here.", m: /lose|reject/i },
  account: { q: "Does accepting affect my account?", a: "I don't know. Nothing on this case says either way. Accepting can't be undone, so ask Waymark support before you do it.", m: /account|affect/i },
  next: { q: "How do I avoid this next time?", a: "For \"product not received\", the bank looks for the delivery address, not only the word \"delivered\". Save a courier page that shows the address for card orders. This is based on Waymark's note on this case.", m: /avoid|next time|again|prevent/i },
  contact: { q: "Can I contact Rohan directly?", a: "Yes, you can. It won't change the bank's decision. I won't message him unless you ask me to.", m: /contact|rohan|talk|call/i },

  /* Home only */
  home_refund: { q: "Where is Kavya's money?", a: "Between the banks, as far as I can tell. The ₹1,299 left Waymark on 10 Nov and hasn't come back. It's 5 days past the usual time, so I drafted a note with the number her bank needs to find it.", if: r => r.stage === "note" && !r.second, m: /refund|kavya|1032|1,?299/i },
  home_kyc: { q: "What does Waymark want from me?", a: "A GST certificate with your new address, a refund policy on your website, and your address on the contact page. They're due by Fri 4 Dec. The certificate is the only file. The other two are changes to your website.", m: /kyc|document|gst|certificate|policy|website/i },

  /* Held settlement */
  h_why: { q: "Why was it held?", a: "Three orders were paid with cards from abroad: #1051 and #1053 from the UK, and #1056 from the US. Waymark calls that an unusual increase in international card payments. It doesn't say anything is wrong with the orders.", m: /why|reason|picked/i },
  h_some: { q: "Can I send some now?", a: "Yes. Waymark can still ask for the rest before it releases the money, so sending all 6 together is usually simpler.", m: /some|part/i },
  h_next: { q: "Will my next settlement be held too?", a: "I can't rule it out. SET-2213 (₹31,975) is still planned for 25 Nov and has no hold on it. If it did get one, you'd need the same two things for each order: an invoice and proof of delivery.", m: /next|2213|future/i },
  h_proof: { q: "Why does Waymark want delivery proof?", a: "To see that the orders were real and reached someone. That's my reading, because the notice only lists what it wants. A courier page with the order number, \"delivered\" and a date covers it.", m: /delivery|proof/i },
  h_wrong: { q: "What if one of them is wrong?", a: "Use the file names to open each one and compare it with what I read. If you find a mistake after sending, Waymark can still ask for a new file.", m: /wrong|mistake/i },
  h_five: { q: "What happens if I send what I have?", a: "Waymark gets those files today. It may ask for the missing ones before it releases the money, and I don't know if the review waits for them.", m: /send.*(have|five|5)|missing/i },
  h_move: { q: "Why didn't you just move it?", a: "The file name says #1053 and the invoice says #1056. Only you know which is right, so I left it for you to decide.", m: /move/i },
  h_find: { q: "Where do I find #1053's invoice?", a: "In your shop's order page for #1053. I can't open your shop, so you'll need to download it and add it here.", m: /find|where/i },
  h_longer: { q: "What if it takes longer?", a: S => S.cases.held.via === "files" ? "If SET-2212 is still on hold after Fri 27 Nov, I'll draft a message to Waymark support. It'll list the orders and the date you sent the files, so you only have to check it and press send." : S.cases.held.via === "note" ? "The review should end by Tue 1 Dec. If it doesn't, I'll draft a message to Waymark support with both dates you replied on, for you to check." : "Support gave no reply time. The ₹13,521 stays on hold until then, and this page changes as soon as something does.", m: /longer|late/i },
  h_speed: { q: "Can I speed this up?", a: S => S.cases.held.via === "files" ? "Not the review itself, but you can avoid a second round. Waymark held this over a rise in sales from abroad, so my guess is it may ask why. If you know the reason, like a campaign or a mention abroad, have a line ready." : "Not that I can see. Waymark has your files and your message, so there's nothing left for you to add.", m: /speed|fast|quick/i },
  h_say: { q: "What should the note say?", a: "What changed and when. For example a campaign, a new market or a mention by someone abroad. Keep it to what you can show if Waymark asks.", m: /say|write|note/i },
  h_call: { q: "Can I call Waymark instead?", a: "You can contact support, but its message asks for the reason on this case. A note here stays with your files.", m: /call|phone|contact/i },
  h_normal: { q: "Is this normal?", a: "It's late by Waymark's own limit: 3 working days ended on Fri 27 Nov. I can't see other shops' reviews, so I can't say how common that is. The message I drafted asks for the status.", m: /normal|usual/i },
  h_again: { q: "Will this happen again?", a: "It could. This one started with three card orders from abroad in one settlement, and Waymark hasn't said how many is too many. Keeping invoices and delivery pages for orders like these makes the next one quicker.", m: /happen again|again/i },
  h_avoid: { q: "How do I avoid holds?", a: "I can't promise that you will. What helps is having an invoice and a delivery page ready for each card order from abroad, because that's what Waymark asked for this time.", m: /avoid|prevent/i },
  /* KYC documents */
  k_web: { q: "What is \"website compliance\"?", a: S => { const k = S.cases.kyc, left = [k.policy !== "live" && "there's no refund policy", k.addr !== "live" && "your contact page has no address"].filter(Boolean); return `Waymark didn't explain the words. Its published rules ask for three things on your website: terms, a refund policy, and a contact page with your address. Your terms passed. What's left: ${left.join(", and ")}.`; }, m: /compliance|what.*website/i },
  k_site: { q: "Can you open my website?", a: "No. Waymark runs its own check on the public pages of the website you gave it. I only read the result in your account.", m: /website|my site/i },
  k_miss: { q: "What happens if I miss the date?", a: "Waymark's notice doesn't say. My worry would be your payouts, though that's a guess. You have 10 days, and the slowest part is usually the certificate, so I'd start with that one.", m: /miss|late|deadline/i },
  k_cert: { q: "Where do I download my certificate?", a: "Sign in to the GST portal and open Services, User Services, then View/Download Certificates. Check the address before you upload it. If it still shows the old one, change it on the portal first.", m: /download|certificate/i },
  k_name: { q: "Why does the name matter?", a: "Waymark pays into the bank account, so it checks that the business on the certificate is the same one.", m: /name|matter/i },
  k_anyway: { q: "Can I send it anyway?", a: "Not from here. The names are different, so it would very likely come back.", m: /anyway/i },
  k_usual: { q: "How many days do shops usually give?", a: "I can't see other shops' policies, so I won't quote a number. Count it from your side: how long a parcel takes to come back, plus the time you need to check it. Pick what you can keep every time.", m: /how many|usual|normal|enough|too (long|short)/i },
  k_where: { q: "Where do I add this in Shopify?", a: "In Shopify, look under Settings, then Policies. Paste the text, save it, and link it in your footer.", m: /where|shopify/i },
  k_publish: { q: "Can you publish it for me?", a: "No. I can't open or change your website. You add the text there yourself.", m: /publish/i },
  k_open: { q: "It opens for me. Why did the check fail?", a: "You're probably signed in to your shop. Waymark's check opens it the way a stranger would, and it was asked for a password.", m: /open|why not|fail/i },
  k_public: { q: "How do I make it public in Shopify?", a: "Look for password protection under Online Store, then Preferences, and turn it off. That makes your whole shop public, so check that it's ready.", m: /public|password/i },
  k_what: { q: "What exactly will Waymark get?", a: "One file, your GST certificate, and links to three pages: refund policy, contact and terms.", m: /what.*get|exactly/i },
  k_later: { q: "Can I change the policy later?", a: "Yes, it's your website. If you remove the page, Waymark could ask for it again.", m: /change|later/i },
  k_payout: { q: "Will my payouts stop meanwhile?", a: "I can't see any sign of it. Your next settlement has no hold, and Waymark's notice doesn't mention payouts. If that changes, it'll be on your home page.", m: /payout|settle|money/i },
  k_know: { q: "How will I know the result?", a: "It'll show on your home page as soon as Waymark updates the request.", m: /know|result/i },
  k_all: { q: "Do I have to resend everything?", a: "No. Only the GST certificate came back. The other three items are still fine.", m: /everything|resend/i },
  k_twice: { q: "What if it happens again?", a: "Then it probably isn't the cut-off page, and asking support is the better step. I have the question drafted.", m: /again|twice/i },
  /* Refund */
  r_long: { q: "Why does it take this long?", a: "It's 5 days past the usual time. The ₹1,299 left Waymark on 10 Nov and hasn't come back, so it's somewhere between the banks, where I can't see. Kavya's bank can look it up with the reference number in the note.", if: r => !r.second && r.stage !== "hold" && r.stage !== "failed", m: /long|slow|why/i },
  r_new: { q: "When will it arrive?", a: "Usually in 5–7 working days, so by Thu 3 Dec. That part is with the banks, so I can't promise the date.", if: r => r.second, m: /long|when|slow|wait|arrive/i },
  r_again: { q: "Can I just refund her again?", a: "You can, but I'd trace the first one before that. It hasn't come back, so it may still reach her. If both arrive, Kavya gets ₹2,598, and neither can be called back.", go: ["See both options", "refund:again", S => S.cases.refund.stage === "note" && !S.cases.refund.second], if: r => r.stage === "note" && !r.second, m: /again|second refund/i },
  r_mail: { q: "How do you have Kavya's email?", a: "She gave it when she paid, so it's in Waymark's payment record. I only write the note. Waymark emails it after you press send, the way it emails refund updates.", m: /mail|contact|address/i },
  r_ref: { q: "What is a reference number?", a: "A 12-digit number the banks give every UPI payment. Kavya's bank can use it to find this one.", m: /reference|rrn|number/i },
  r_never: { q: "What if she never replies?", a: "The case stays here under Waiting on others. Nothing happens to the money because of that.", m: /never|reply|silent/i },
  r_wait: { q: "How long should I wait?", a: "There's no set time. The bank can look up the number as soon as she asks, so I'd check with her by Fri 27 Nov.", if: r => !r.second, m: /wait|how long/i },
  r_many: { q: "How many refunds run late?", a: "Kavya's was the only one past its usual time on your account.", m: /many|others/i },
  r_why: { q: "Why did the bank return it?", a: "It only said that it couldn't accept the payment. The account may be closed or blocked, but that's a guess. Kavya can ask her bank.", m: /why|return/i },
  r_other: { q: "Can I pay her another way?", a: "Not from here. Waymark refunds only to the account she paid from. If you pay her outside Waymark, cancel this one so she isn't paid twice.", m: /another|other way|cash/i },
  r_now: { q: "Can I send it right away?", a: "No. The 10 minutes are there for every refund, because it can't be called back afterwards.", m: /right away|now|faster/i },
  r_page: { q: "What if I close this page?", a: "The refund still leaves at 10:06 am. To stop it, come back here before then.", m: /close|leave/i },
  r_extra: { q: "How would I get the extra money back?", a: "Only by asking Kavya. Once a refund reaches her, Waymark can't pull it back, so she'd have to send you the ₹1,299 herself. That's why I'd trace the first one before sending another.", m: /extra|back/i },
  r_trace: { q: "How long does a trace take?", a: "Waymark hasn't given a time. The request carries the amount, the date and the reference number 631410482277, so support shouldn't have to ask you for them.", m: /trace|how long/i },
};
/* On home a question has to name its case, so these reuse the answer with a fuller question. */
for (const [k, from, q] of [["home_note", "h_say", "What do I tell Waymark about ₹13,521?"], ["home_late", "h_normal", "Is it normal for ₹13,521 to be this late?"], ["home_back", "k_all", "Do I have to resend every document?"], ["home_new", "r_new", "When will Kavya get her refund?"], ["home_failed", "r_why", "Why did Kavya's refund fail?"], ["home_extra", "r_extra", "What if Kavya gets both refunds?"], ["home_trace", "r_trace", "How long does tracing Kavya's refund take?"]]) ANSWERS[k] = { ...ANSWERS[from], q, if: undefined };
