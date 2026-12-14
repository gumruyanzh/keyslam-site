// First-party forms: notify me, contact, lost-key recovery, creator join, creator payout setup and creator sales.
// Posts JSON to the license Worker.
(() => {
  const api = (window.KS_FORMS || {}).api;
  // Back from Stripe's payout form (/creators/?payouts=return or refresh).
  const back = new URLSearchParams(location.search).get("payouts");
  const payoutStatus = document.querySelector('form[data-ks-form="creator/payouts"] .ks-status');
  if (back && payoutStatus) {
    payoutStatus.textContent = back === "return"
      ? "Thanks. Stripe has your details. Use Check your sales below to see where your payouts stand."
      : "That Stripe link expired. Press Set up payouts again to continue where you stopped.";
    payoutStatus.dataset.tone = back === "return" ? "ok" : "error";
  }
  for (const form of document.querySelectorAll("form[data-ks-form]")) {
    const kind = form.dataset.ksForm;
    const status = form.querySelector(".ks-status");
    const say = (text, tone) => { if (status) { status.textContent = text; status.dataset.tone = tone || ""; } };
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(form));
      if (!data.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return say("Please enter a valid email address.", "error");
      if (kind === "notify") { data.source = form.dataset.source || location.pathname; data.kind = data.mac ? "send-to-mac" : "launch"; }
      const button = form.querySelector("button[type=submit]");
      if (button) button.disabled = true;
      say("Sending…");
      try {
        const r = await fetch(api + "/" + kind, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
        const out = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(out.error || "Something went wrong. Please try again.");
        if (kind === "creator/join" && out.link) {
          const area = form.querySelector(".ks-key");
          area.value = out.link; area.hidden = false; area.select();
          say("You're in. This is your link (code " + out.code + "). Save it; your email and this code set up your payouts and show your sales below.", "ok");
        } else if (kind === "creator/payouts") {
          if (out.url) { say("Taking you to Stripe…", "ok"); location.href = out.url; return; }
          say(out.by_hand ? "Stripe can't pay out to that country from us yet. Keep sharing your link: when you have $25 or more to be paid, write to us through the contact form and we'll arrange it."
            : out.state === "ready" ? "Your payouts are set up. Nothing more to do."
            : out.state === "rejected" ? "Stripe did not accept this payout account. Write to us through the contact form."
            : "Stripe has your details and is checking them. Nothing more to do for now.", "ok");
        } else if (kind === "creator/stats") {
          const usd = (c) => "$" + (c / 100).toFixed(2);
          say(out.sales + (out.sales === 1 ? " sale" : " sales") + " · earned " + usd(out.earned_cents) + " · paid " + usd(out.paid_cents) +
              " · ready to pay " + usd(out.payable_cents) + " · still in the 30-day wait " + usd(out.on_hold_cents) +
              ". Payouts go out monthly from " + usd(out.min_payout_cents) + ". " + ({
                none: "You have not set up payouts yet: use the form above.",
                by_hand: "Your country is paid by hand: write to us through the contact form when you have " + usd(out.min_payout_cents) + " ready.",
                details_needed: "Stripe still needs details from you: press Set up payouts above to finish.",
                checking: "Stripe is checking your payout details.",
                ready: "Your payouts are set up.",
                rejected: "Stripe did not accept your payout account: write to us through the contact form.",
              }[out.payout] || ""), "ok");
        } else if (kind === "recover" && out.key) {
          const area = form.querySelector(".ks-key");
          area.value = out.key; area.hidden = false; area.select();
          say("Found it. Copy the key into Keyslam › I have a license key.", "ok");
        } else {
          say(kind === "notify" ? "Thanks! We'll email you once, when the download is ready." : "Thanks, your message is in. We'll reply by email.", "ok");
          form.reset();
        }
      } catch (err) { say(err.message, "error"); }
      finally { if (button) button.disabled = false; }
    });
  }
})();
