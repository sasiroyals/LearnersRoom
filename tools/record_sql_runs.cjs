#!/usr/bin/env node
/* Records every SQL lesson's run from the real engine (PGlite in Chromium) into content/sql/runs/<lesson>.json, so a
   lesson opens on that recorded run and the engine is fetched only when the learner changes the SQL (44-sql-learn.js).
   Each file holds the run the lesson's player built (its steps, counters and side panel) and the key of the content it
   was built from (build.py --sql-run-keys); build.py leaves out a run whose key no longer matches.

   node tools/record_sql_runs.cjs            build the site, record every lesson, build again (the runs go into b/)
   node tools/record_sql_runs.cjs <id>...    only these lessons
   Runs from tests/e2e/lib/site.cjs serve(): the split site from the repository, with window.LR_SQL_LIVE so every
   lesson runs on the engine. Transaction ids and timings come from that run, as they would in the learner's browser. */
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..');
const { serve, context } = require(path.join(ROOT, 'tests/e2e/lib/site.cjs'));
const OUT = path.join(ROOT, 'content/sql/runs');

/* one lesson's run from the engine: open it with the live engine forced, wait for the player's first build */
async function liveRun(page, id) {
  await page.evaluate(id => { location.hash = '#/sql/learn/' + id; }, id);
  await page.waitForFunction(id => typeof sqx !== 'undefined' && sqx.player && sqx.player.C.id === id && sqx.player.run && !sqx.player.busy, id, { timeout: 120000 });
  return page.evaluate(() => {
    if (sqx.player.sql !== sqx.player.C.sql) throw new Error('the lesson ran saved SQL, not its own');
    return JSON.parse(JSON.stringify(sqx.player.run));
  });
}
async function openLive(browser, base) {
  const ctx = await context(browser);
  await ctx.addInitScript(() => { window.LR_SQL_LIVE = true; });
  const page = await ctx.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto(base + '/#/sql/learn/what-is-a-database');
  await page.waitForFunction(() => typeof sqx !== 'undefined' && sqx.player && sqx.player.run, null, { timeout: 120000 });
  return { ctx, page, errs };
}

async function main() {
  const build = () => execFileSync('python3', [path.join(ROOT, 'build.py')], { stdio: 'inherit' });
  build();
  const keys = JSON.parse(execFileSync('python3', [path.join(ROOT, 'build.py'), '--sql-run-keys'], { encoding: 'utf8' }));
  const srv = await serve(), browser = await chromium.launch();
  try {
    const { page, errs } = await openLive(browser, srv.base);
    const all = await page.evaluate(() => SQL_ORDER);
    const ids = process.argv.slice(2).length ? process.argv.slice(2) : all;
    fs.mkdirSync(OUT, { recursive: true });
    for (const id of ids) {
      if (!keys[id]) throw new Error(`no SQL lesson ${id}`);
      const run = await liveRun(page, id);
      fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify({ key: keys[id], run }, null, 1) + '\n');
    }
    if (errs.length) throw new Error('page errors while recording: ' + errs.join(' | '));
    if (!process.argv.slice(2).length)
      for (const f of fs.readdirSync(OUT)) if (!all.includes(f.replace(/\.json$/, ''))) fs.unlinkSync(path.join(OUT, f));   // lessons that are gone
    console.log(`recorded ${ids.length} SQL lesson runs in content/sql/runs`);
  } finally { await browser.close(); srv.close(); }
  build();
}
if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { liveRun, openLive };
