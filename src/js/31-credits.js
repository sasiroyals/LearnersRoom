/* 31-credits.js: the Open-source credits page (#/credits) and the footer's copyright line.
   CREDITS is written by build.py from third_party/inventory.toml (the same list tools/licenses.py checks in CI and
   turns into THIRD_PARTY_NOTICES.md and the SBOM), so this page can't drift from what the site really uses. */
import { $, esc } from './00-core.js';
import { PAGES, setMode } from './00d-modes.js';
import { lrGo } from './16-router.js';
import { CREDITS } from './gen/credits.js';
import { LR_META } from './gen/meta.js';
export const CR_GROUPS = [
  ['shipped', 'Served from this site', 'Copies we host and send to your browser. The licence text sits next to each one.'],
  ['loaded', 'Loaded from Google Fonts', 'Your browser downloads these from Google Fonts when a page needs them. We do not host or change them.'],
  ['guidance', 'Used as guidance', 'Material that informed our own work. None of its text or code is part of the site.'],
];
export function crRow(d){
  const lic = d.licence_file ? `<a href="${esc(d.licence_file)}" target="_blank" rel="noopener">${esc(d.licence)}</a>` : esc(d.licence);
  return `<li class="oc-item">
    <div class="oc-name"><b>${esc(d.name)}</b><span>${esc(d.version)}</span></div>
    <p class="oc-what">${esc(d.what)}${d.parent ? ` <span class="oc-part">Part of ${esc(d.parent)}.</span>` : ''}</p>
    <dl class="oc-meta"><dt>Licence</dt><dd>${lic}</dd><dt>Copyright</dt><dd>${esc(d.copyright)}</dd>
      <dt>Source</dt><dd><a href="${esc(d.source)}" target="_blank" rel="noopener">${esc(d.source.replace(/^https:\/\//, ''))}</a></dd></dl>
  </li>`;
}
export function renderCredits(){
  const box = $('#credits'); if(!box) return;
  box.innerHTML = `<div class="dr-in oc-page"><header class="dr-top"><p class="al-eye">About</p><h1>Open-source credits</h1>
    <p class="al-lede">Learners Room is built on work that other people share. These projects keep their own licences; nothing in our terms changes or limits them.</p></header>
    ${CR_GROUPS.map(([k, h, sub])=>{ const rows = CREDITS.filter(d=> d.use===k); return rows.length ? `<section class="oc-sec" aria-labelledby="oc-${k}"><h2 id="oc-${k}">${h}</h2><p class="oc-sub">${sub}</p><ul class="oc-list">${rows.map(crRow).join('')}</ul></section>` : ''; }).join('')}
    <p class="oc-foot">The full list, including the tools we build and test with, is in THIRD_PARTY_NOTICES.md and a CycloneDX software bill of materials in the project repository. Learners Room's own lessons, simulations and code are © ${new Date().getFullYear()} Learners Room. All rights reserved.</p>
  </div>`;
}
PAGES.credits = {
  el:'#credits', tab:'home',
  render: renderCredits,
  search(add){ add('Open-source credits', 'Software and fonts Learners Room uses, with their licences', ()=> setMode('credits'));
    LR_META.legal.forEach(([id, title])=> add(title, 'About Learners Room', ()=> lrGo('#/legal/' + id))); },
};
/* the copyright year follows the calendar; the markup holds 2026 for anyone reading the page without scripts */
document.querySelectorAll('[data-year]').forEach(el=>{ const y = new Date().getFullYear(); if(y > 2026) el.textContent = '2026–' + y; });
/* links to the pricing, terms, privacy, refund and contact pages, once the owner has published them (35-legal.js) */
if(LR_META.legal.length) document.querySelectorAll('.foot-pages').forEach(el=>{
  el.innerHTML = LR_META.legal.map(([id, title])=> `<a class="foot-credit" href="#/legal/${esc(id)}">${esc(title)}</a>`).join(''); el.hidden = false; });
document.querySelectorAll('[data-go="credits"]').forEach(b=> b.onclick = ()=>{ setMode('credits'); window.scrollTo(0, 0); });
