// Computed-style equivalence (Phase 2B): open each address on two served builds (A, B) and compare every element's
// computed style (PROPS) after the page settles, motion reduced and animations paused. Used to prove that moving a
// track's stylesheet out of the page (build.py TRACK_CSS) changes no element on any page.
//   node tools/css_equivalence.cjs http://127.0.0.1:<port A> http://127.0.0.1:<port B>
//   ROUTES='#/,#/sql' THEMES=light,dark WIDTHS=1280,390 (defaults: 31 addresses, both themes, both widths)
// Some pages draw live content (LLMs' home animates tokens): compare A with A first to see what is noise.
const { chromium } = require('playwright');
const [A, B] = process.argv.slice(2, 4);
const ROUTES = (process.env.ROUTES || '#/,#/learn/py/py-print,#/learn/java,#/practice,#/dsa,#/dsa/learn/binary-search,#/dsa/150,#/dsa/150/pair-for-target/solve,#/dsa/play,#/system-design/concepts,#/system-design/url-shortener,#/system-design/caching,#/ai-system-design,#/build,#/interview,#/interview/sql,#/interview/py/mock,#/drills,#/plan,#/tony,#/databases,#/sql,#/sql/learn/where,#/sql/practice,#/nosql,#/nosql/why-nosql,#/learnml,#/learnml/linear-algebra,#/llms,#/llms/what-is-nlp,#/credits').split(',');
const PROPS = ['color', 'background-color', 'background-image', 'font-family', 'font-size', 'font-weight', 'line-height', 'display', 'position', 'width', 'height', 'margin-top', 'margin-left', 'padding-top', 'padding-left', 'border-top-color', 'border-top-width', 'border-radius', 'box-shadow', 'grid-template-columns', 'gap', 'opacity', 'visibility', 'z-index', 'flex-direction', 'text-align', 'max-width', 'overflow-x', 'fill', 'stroke'];
async function grab(browser, base, hash, theme, w) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, reducedMotion: 'reduce' });
  await ctx.addInitScript(t => { try { localStorage.setItem('lr.theme', t); } catch (e) {} }, theme);
  const page = await ctx.newPage();
  await page.goto(base + '/' + hash);
  await page.waitForFunction(() => document.body && !document.body.classList.contains('lr-fetching') && document.querySelector('.modes'), null, { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(2500);
  const r = await page.evaluate(P => { document.getAnimations().forEach(a => { try { a.pause(); a.currentTime = 0; } catch (e) {} });
    const out = []; let n = 0;
    for (const el of document.querySelectorAll('body *')) { if (n++ > 6000) break;
      const cs = getComputedStyle(el); const key = el.tagName + '.' + (typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '') + '#' + el.id;
      out.push(key + '|' + P.map(p => cs.getPropertyValue(p)).join(';')); }
    return out; }, PROPS);
  await ctx.close(); return r;
}
(async () => {
  const browser = await chromium.launch(); let bad = 0;
  for (const theme of (process.env.THEMES || 'light,dark').split(',')) for (const w of (process.env.WIDTHS || '1280,390').split(',').map(Number)) for (const h of ROUTES) {
    const [a, b] = [await grab(browser, A, h, theme, w), await grab(browser, B, h, theme, w)];
    let d = 0, first = '';
    if (a.length !== b.length) { d = -1; first = `element count ${a.length} vs ${b.length}`; }
    else for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { if (!d) { const x = a[i].split('|'), y = b[i].split('|'); first = x[0] + ' :: ' + x[1].split(';').map((v, k) => v !== y[1].split(';')[k] ? PROPS[k] + ' ' + v + ' -> ' + y[1].split(';')[k] : '').filter(Boolean).join(', '); } d++; }
    console.log(`${d ? 'DIFF' : 'same'} ${theme} ${w} ${h} (${a.length} elements)${d ? ': ' + d + ' differ; first ' + first.slice(0, 300) : ''}`);
    if (d) bad++;
  }
  await browser.close(); console.log(bad ? bad + ' differ' : 'all identical'); process.exit(bad ? 1 : 0);
})();
