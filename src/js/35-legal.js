/* 35-legal.js: Pricing, terms, privacy, refunds and contact (#/legal/<page>). The text is content/legal/*.md, turned into
   HTML by build.py (load_legal) and empty until the owner publishes it (content/legal/owner.toml): until then these
   addresses lead home and nothing links to them. */
import { $ } from './00-core.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { lrAccessState, lrPrice } from './07b-access.js';
import { Auth } from './10-auth.js';
import { toast } from './00e-ui.js';
import { routeSync } from './16-router.js';
import { LEGAL } from './gen/legal.js';
export const lg = {id:'pricing'};
/* what the pricing page offers, by what this learner can really do now */
function lgBuy(){
  const box = $('#lg-buy'); if(!box) return;
  const A = lrAccessState();
  box.innerHTML = A.full ? '<p class="lg-state">You have Full Access. Every lesson is open to you.</p>'
    : !A.onSale ? '<p class="lg-state">Full Access is not on sale yet. Until it is, every lesson is open to everyone.</p>'
    : Auth.canBuy ? `<button type="button" class="btn-ink" id="lg-go">Get Full Access for ${lrPrice()}</button>`
    : '<p class="lg-state">Full Access is bought with a Google account.</p><a class="btn-ink" href="#/login">Sign in with Google</a>';
  const go = $('#lg-go'); if(go) go.onclick = ()=> Auth.buy().catch(err=> toast(err.friendly || 'The checkout did not open. Please try again.'));
}
export function renderLegal(){
  const box = $('#legal'); if(!box) return;
  if(!LEGAL[lg.id]){ setTimeout(()=> setMode('home')); return; }
  box.innerHTML = `<article class="dr-in oc-page lg-page">${LEGAL[lg.id]}</article>`;
  lgBuy();
}
document.addEventListener('lr-access', ()=>{ if(mode==='legal') lgBuy(); });
PAGES.legal = {
  el:'#legal', tab:'home',
  render: renderLegal,
  route: ()=> '/' + lg.id,
  open(rest){ if(LEGAL[rest]) lg.id = rest; renderLegal(); routeSync(); scrollTo(0, 0); },
};
