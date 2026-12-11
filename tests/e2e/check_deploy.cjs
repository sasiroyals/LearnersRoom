// Phase 2 B12: a deploy while learners have the site open, in a real browser, against a stand-in bucket.
// Release A is the site as built; release B is A with one change in the NoSQL track (built by build.py with that one
// part edited). The bucket follows the deploy workflow's order: B's bundles are uploaded first, next to A's
// (deploy-aws.yml keeps old bundles 30 days and for the last 3 deploys), and index.html last.
//   1. only the changed track's bundle (and index.html, which names it) differ between A and B: every other bundle
//      keeps its address, so a returning learner's cached copies stay valid,
//   2. a tab opened on A before the deploy keeps working after it: it fetches A's bundles, never B's,
//   3. an interrupted upload (B's bundles half there, index.html still A) changes nothing for anyone,
//   4. a page whose bundle is missing (B's index.html served before its bundle) shows "Try again", never a blank page
//      or another release's code, and works once the bundle arrives,
//   5. rollback: index.html back to A, with B's bundles still there: new tabs get A, tabs on B keep working.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { ROOT } = require('./lib/site.cjs');

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.txt': 'text/plain' };
const bad = [], ok = m => console.log('ok   ' + m), fail = m => { bad.push(m); console.log('FAIL ' + m); };

/* release A: index.html and b/ as built; release B: the same sources with one NoSQL lesson file changed, built by
   build.py in a copy of the repository (esbuild reads the source files, so the change has to be on disk) */
const A = { 'index.html': fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') };
for (const f of fs.readdirSync(path.join(ROOT, 'b'))) A['b/' + f] = fs.readFileSync(path.join(ROOT, 'b', f), 'utf8');
const EDIT = 'src/js/41-nosql-2-mongo.js', MARK = 'export const lrReleaseB = "release B";';
function buildB() {
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'lr-deploy-'));
  for (const d of ['src', 'content', 'tools', 'third_party']) fs.cpSync(path.join(ROOT, d), path.join(tmp, d), { recursive: true });
  for (const f of ['build.py', 'package.json']) fs.copyFileSync(path.join(ROOT, f), path.join(tmp, f));
  for (const l of ['node_modules', 'assets']) fs.symlinkSync(path.join(ROOT, l), path.join(tmp, l));
  fs.appendFileSync(path.join(tmp, EDIT), '\n' + MARK + '\n');
  try {
    return JSON.parse(execFileSync('python3', ['-c', 'import json, build; print(json.dumps(build.build()))'], { cwd: tmp, encoding: 'utf8', maxBuffer: 256 << 20 }));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}
const B = buildB();
const names = s => Object.keys(s).filter(k => k.startsWith('b/'));
const data = s => JSON.parse(s['index.html'].match(/<script type="application\/json" id="lr-data">(.*?)<\/script>/s)[1]);
const DA = data(A), DB = data(B);

// 1. what changes between A and B: the file that holds the edit, the files that import it (their text names it), and
//    index.html; every other file keeps its address and bytes. The change stays inside the NoSQL bundle's own files.
const onlyA = names(A).filter(k => !(k in B)), onlyB = names(B).filter(k => !(k in A));
const holder = onlyB.filter(k => B[k].includes('release B'));
const reach = new Set(holder);
for (let grew = true; grew;) { grew = false; for (const k of onlyB) if (!reach.has(k) && DB.chunks[k].imports.some(i => reach.has(i))) { reach.add(k); grew = true; } }
const users = () => Object.keys(DB.bundles).filter(x => DB.bundles[x].files.some(f => onlyB.includes(f)));
if (holder.length === 1 && onlyB.every(k => reach.has(k)) && onlyA.length === onlyB.length && users().join() === 'nosql')
  ok(`A to B changes ${onlyB.length} NoSQL file(s) (${onlyB.map(k => k.replace(/^b\//, '')).join(', ')}) and index.html; ${names(B).length - onlyB.length} files keep their address`);
else fail('A to B changed more than the NoSQL files: B has ' + onlyB.join(',') + ' (bundles using them: ' + users().join(',') + '), A had ' + onlyA.join(','));
if (A['index.html'] === B['index.html']) fail('index.html did not change, so it cannot name the new files');
for (const k of names(B)) if (k in A && A[k] !== B[k]) fail(k + ' kept its name but changed its bytes');

(async () => {
  /* the bucket: a file map, served on https://lr.test; assets/ comes from the repository */
  const bucket = { ...A };
  const fetched = [];
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ reducedMotion: 'reduce' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  await ctx.route('https://lr.test/**', r => {
    const p = decodeURIComponent(new URL(r.request().url()).pathname).replace(/^\//, '');
    if (p.startsWith('b/')) {
      fetched.push(p);
      if (!(p in bucket)) return r.fulfill({ status: 404, body: 'not found' });
      return r.fulfill({ body: bucket[p], contentType: 'text/javascript' });
    }
    if (p.startsWith('assets/')) {
      const f = path.join(ROOT, p);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ path: f, contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
    }
    return r.fulfill({ body: bucket['index.html'], contentType: 'text/html' });
  });
  const errors = [];
  const open = async hash => {
    const page = await ctx.newPage();
    page.on('pageerror', e => { if (!/integrity/i.test(e.message)) errors.push(e.message); });
    await page.goto('https://lr.test/' + hash);
    await page.waitForFunction(() => typeof LR_BUNDLES !== 'undefined' && LR_BUNDLES && typeof mode !== 'undefined' && document.querySelector('.modes'));
    return page;
  };
  const release = page => page.evaluate(() => JSON.stringify(LR_BUNDLES));
  /* move the tab to a track; true when the page opened with its bundle, false when "Try again" showed */
  const go = async (page, hash, m) => {
    await page.evaluate(h => { location.hash = h; }, hash);
    await page.waitForFunction(m => (mode === m && lrLoaded.has(m)) || document.getElementById('lr-retry'), m, { timeout: 30000 });
    return page.evaluate(() => !document.getElementById('lr-retry'));
  };
  const nosqlA = DA.bundles.nosql.src, nosqlB = DB.bundles.nosql.src;   // the NoSQL entry file of each release
  if (nosqlA === nosqlB) fail('the NoSQL entry file kept its name');
  const NOSQL = 'nosql';

  // 2. a tab on A, then the deploy (bundles first, index.html last), then the tab moves on
  const tabA = await open('#/');
  const relA = await release(tabA);
  Object.assign(bucket, Object.fromEntries(names(B).map(k => [k, B[k]])));   // B's bundles uploaded next to A's
  // 3. interrupted here: index.html is still A, so a new visitor gets A
  const midTab = await open('#/');
  if (await release(midTab) === relA) ok('mid-upload (bundles there, index.html not yet): a new visitor still gets release A');
  else fail('a new visitor got a release other than A before index.html was uploaded');
  await midTab.close();
  bucket['index.html'] = B['index.html'];
  fetched.length = 0;
  if (await go(tabA, '#/nosql', NOSQL)) ok('a tab opened on A before the deploy opens NoSQL afterwards');
  else fail('a tab opened on A could not open NoSQL after the deploy');
  if (fetched.includes(nosqlA) && !fetched.includes(nosqlB)) ok('that tab fetched A\'s NoSQL bundle, not B\'s');
  else fail('the A tab fetched ' + fetched.join(','));
  const tabB = await open('#/');
  fetched.length = 0;
  if (await release(tabB) !== relA && await go(tabB, '#/nosql', NOSQL) && fetched.includes(nosqlB) && !fetched.includes(nosqlA)) ok('a new tab gets release B and B\'s NoSQL bundle');
  else fail('a new tab after the deploy did not get B\'s NoSQL bundle: ' + fetched.join(','));

  // 4. index.html of B served while B's bundle is missing (a half-finished upload in the wrong order, or a pruned file)
  delete bucket[nosqlB];
  const tabGap = await open('#/');
  const okGap = await go(tabGap, '#/nosql', NOSQL);
  const gap = await tabGap.evaluate(() => ({ retry: !!document.getElementById('lr-retry'), text: document.body.innerText.length }));
  if (!okGap && gap.retry && gap.text > 200) ok('B\'s page with its bundle missing shows "Try again" over a page that is not blank');
  else fail('a missing bundle did not show "Try again": ' + JSON.stringify(gap));
  bucket[nosqlB] = B[nosqlB];
  await tabGap.click('#lr-retry button');
  await tabGap.waitForFunction(() => mode === 'nosql' && lrLoaded.has('nosql') && !document.getElementById('lr-retry'), null, { timeout: 30000 }).then(() => ok('"Try again" opens NoSQL once the bundle is there'), () => fail('"Try again" did not open NoSQL after the bundle arrived'));
  /* B's page never runs A's NoSQL code under B's name: the integrity check refuses swapped bytes */
  bucket[nosqlB] = A[nosqlA];
  const tabSwap = await open('#/');
  if (!await go(tabSwap, '#/nosql', NOSQL)) ok('A\'s bytes under B\'s bundle name are refused (integrity), with "Try again"');
  else fail('B\'s page ran a bundle whose bytes are A\'s');
  bucket[nosqlB] = B[nosqlB];

  // 5. rollback: index.html back to A; B's bundles are still in the bucket (kept for the last 3 deploys)
  bucket['index.html'] = A['index.html'];
  const tabR = await open('#/');
  fetched.length = 0;
  if (await release(tabR) === relA && await go(tabR, '#/nosql', NOSQL) && fetched.includes(nosqlA)) ok('after a rollback a new tab gets release A and A\'s bundle');
  else fail('rollback did not give release A: ' + fetched.join(','));
  fetched.length = 0;
  if (await go(tabB, '#/sql', 'sql')) ok('a tab still on B keeps working after the rollback (opens SQL)');
  else fail('a tab on B broke after the rollback');

  if (errors.length) fail('page errors: ' + [...new Set(errors)].slice(0, 5).join(' | '));
  await browser.close();
  console.log(bad.length ? `\n${bad.length} deploy check(s) failed` : '\nall deploy checks passed');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
