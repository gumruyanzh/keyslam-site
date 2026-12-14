// Creator links: https://keyslam.com/?ref=K7M2QX (any page). The code is kept in this
// browser for 30 days and added to the Stripe checkout link as client_reference_id
// "cr_<CODE>__<page>", so the sale can be credited to the creator. Nothing is sent
// anywhere until the visitor opens checkout. See /creators/ and server/license-worker.
(() => {
  try {
    const KEY = "ks-ref", DAYS = 30;
    const ok = (c) => /^[A-Z0-9]{4,12}$/.test(c || "");
    const asked = (new URLSearchParams(location.search).get("ref") || "").toUpperCase();
    if (ok(asked)) localStorage.setItem(KEY, JSON.stringify({ c: asked, t: Date.now() }));
    const saved = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!saved || !ok(saved.c)) return;
    if (Date.now() - saved.t > DAYS * 864e5) { localStorage.removeItem(KEY); return; }
    const tag = (a) => {
      try {
        const u = new URL(a.href);
        if (u.hostname !== "buy.stripe.com") return;
        const page = u.searchParams.get("client_reference_id") || "home";
        if (page.startsWith("cr_")) return;
        u.searchParams.set("client_reference_id", ("cr_" + saved.c + "__" + page).slice(0, 200));
        a.href = u.toString();
      } catch {}
    };
    const all = () => document.querySelectorAll('a[href*="buy.stripe.com"]').forEach(tag);
    all();
    document.addEventListener("DOMContentLoaded", all);
    // Buy links the page script fills in later are tagged as they are clicked.
    document.addEventListener("click", (e) => { const a = e.target.closest && e.target.closest('a[href*="buy.stripe.com"]'); if (a) tag(a); }, true);
  } catch {}
})();
