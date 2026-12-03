// Checks the coding workspace in a real browser:
//   1. code autosaves as you type and comes back when the problem is reopened,
//   2. notes are kept per problem and come back,
//   3. Alt+F focus mode hides the header and the problem, and Esc leaves it,
//   4. "?" opens the shortcut list and Esc closes it,
//   5. the blank editor keeps its code too.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

(async () => {
  const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8')
    .replace('window.LR_WS = {', 'window.LR_WS = {store, ');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  await page.route(/cdn\.jsdelivr\.net/, r => r.abort());
  await page.setContent(html);
  const bad = [];
  const open = id => page.evaluate(i => window.LR_WS.open(i), id);
  const [a, b] = await page.evaluate(() => window.LR_WS.problems().slice(0, 2));
  await open(a); await page.waitForSelector('.practice.view-solve #pr-code');
  await page.click('#pr-code'); await page.keyboard.press('End'); await page.keyboard.type('\n# my draft line');
  await page.waitForFunction(() => document.querySelector('#pr-saved').textContent === 'Saved', null, { timeout: 3000 }).catch(() => bad.push('the editor never said Saved'));
  /* notes */
  await page.keyboard.press('Alt+KeyN');
  if (await page.isHidden('#pr-notes')) bad.push('Alt+N did not open notes');
  await page.fill('#pr-notes-t', 'use a dictionary'); await page.dispatchEvent('#pr-notes-t', 'input');
  await open(b); await page.waitForTimeout(150);
  if ((await page.inputValue('#pr-notes-t')) !== '') bad.push('notes leaked into another problem');
  await open(a); await page.waitForTimeout(150);
  if ((await page.inputValue('#pr-notes-t')) !== 'use a dictionary') bad.push('notes did not come back');
  if (!(await page.inputValue('#pr-code')).includes('# my draft line')) bad.push('the draft did not come back');
  /* focus */
  await page.focus('#pr-code'); await page.keyboard.press('Alt+KeyF');
  if (await page.isVisible('header.top')) bad.push('focus mode left the header showing');
  if (await page.isVisible('#pr-desc')) bad.push('focus mode left the problem showing');
  await page.keyboard.press('Escape');
  if (!(await page.isVisible('header.top'))) bad.push('Esc did not leave focus mode');
  /* shortcuts */
  await page.click('#pr-title').catch(() => {}); await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press('?');
  if (!(await page.$('#ws-keysbox'))) bad.push('? did not open the shortcut list');
  await page.keyboard.press('Escape');
  if (await page.$('#ws-keysbox')) bad.push('Esc did not close the shortcut list');
  /* blank editor */
  await page.evaluate(() => window.LR_WS.blank());
  await page.fill('#pr-code', 'print("kept")'); await page.dispatchEvent('#pr-code', 'input');
  await page.evaluate(() => { window.LR_WS.go('home'); window.LR_WS.blank(); });
  if ((await page.inputValue('#pr-code')) !== 'print("kept")') bad.push('the blank editor lost its code');
  if (errors.length) bad.push(...errors.map(e => 'page error: ' + e));
  await browser.close();
  console.log('Workspace: autosave, per-problem notes, focus mode, shortcut list and the blank editor checked');
  if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
})();
