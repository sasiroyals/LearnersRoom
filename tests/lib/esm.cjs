/* tests/lib/esm.cjs: load src/js ES modules into Node for the unit tests that run engines and simulations without a
   browser. esbuild bundles the entry files and what they import; modules outside `keep` (default: the entries) come from the context's
   globals instead (stubs the test supplies), so only the code under test runs. Generated data modules (src/js/gen/)
   are real: run `python build.py` first.
     const { load } = require('../lib/esm.cjs');
     const M = load(['52-ml-0-engine.js', ...], { keep: /^52-ml-/, ctx: { console, esc } });   // M: their exports */
const vm = require('vm'), path = require('path'), { execFileSync } = require('child_process');
function load(entries, { keep = null, ctx = null } = {}) {
  keep = keep || new RegExp('^(' + entries.map(f => f.replace(/[.+-]/g, '\\$&')).join('|') + ')$');   /* default: only the entries are real */
  const code = execFileSync(process.execPath, [path.join(__dirname, 'esm_bundle.mjs')],
    { input: JSON.stringify({ entries, keep: keep.source }), maxBuffer: 1 << 28 }).toString();
  if (!ctx) {   /* this process's own globals (values compare with assert.deepStrictEqual: same Array, same Object) */
    vm.runInThisContext(code, { filename: 'test-bundle.js' });
    const out = globalThis.__LR; delete globalThis.__LR; return out;
  }
  if (!vm.isContext(ctx)) vm.createContext(ctx);
  vm.runInContext(code, ctx, { filename: 'test-bundle.js' });
  return ctx.__LR;
}
module.exports = { load };
