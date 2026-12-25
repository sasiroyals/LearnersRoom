// src/js/gen/legal.js
var LEGAL = {};

// src/js/35-legal.js
import { $ } from "lr-shell";
import { PAGES, mode, setMode } from "lr-shell";
import { lrAccessState, lrPrice } from "lr-shell";
import { Auth } from "lr-shell";
import { toast } from "lr-shell";
import { routeSync } from "lr-shell";
var lg = { id: "pricing" };
function lgBuy() {
  const box = $("#lg-buy");
  if (!box) return;
  const A = lrAccessState();
  box.innerHTML = A.full ? '<p class="lg-state">You have Full Access. Every lesson is open to you.</p>' : !A.onSale ? '<p class="lg-state">Full Access is not on sale yet. Until it is, every lesson is open to everyone.</p>' : Auth.canBuy ? `<button type="button" class="btn-ink" id="lg-go">Get Full Access for ${lrPrice()}</button>` : '<p class="lg-state">Full Access is bought with a Google account.</p><a class="btn-ink" href="#/login">Sign in with Google</a>';
  const go = $("#lg-go");
  if (go) go.onclick = () => Auth.buy().catch((err) => toast(err.friendly || "The checkout did not open. Please try again."));
}
function renderLegal() {
  const box = $("#legal");
  if (!box) return;
  if (!LEGAL[lg.id]) {
    setTimeout(() => setMode("home"));
    return;
  }
  box.innerHTML = `<article class="dr-in oc-page lg-page">${LEGAL[lg.id]}</article>`;
  lgBuy();
}
document.addEventListener("lr-access", () => {
  if (mode === "legal") lgBuy();
});
PAGES.legal = {
  el: "#legal",
  tab: "home",
  render: renderLegal,
  route: () => "/" + lg.id,
  open(rest) {
    if (LEGAL[rest]) lg.id = rest;
    renderLegal();
    routeSync();
    scrollTo(0, 0);
  }
};
export {
  LEGAL,
  lg,
  renderLegal
};
