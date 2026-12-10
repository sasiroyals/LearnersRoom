/* tools/check_html_sinks.cjs: every value the site writes into HTML (innerHTML, outerHTML, insertAdjacentHTML) is
   either escaped, built by the site itself, or reviewed (Phase 2 B4, audit LR-SEC-003: 452 innerHTML writes).

   For each write it walks the HTML expression: string pieces are safe; esc(x) is safe; numbers are safe (.length,
   arithmetic, toFixed, Math.*); a.map(x=> `...`).join('') is checked inside; a ? b : c and a || b check both sides.
   Anything else (a variable, a field, another function's result) is an "unreviewed value". tools/html-sinks.json
   holds the reviewed ones per file, with how many times each appears. The check fails when a file gains an
   unreviewed value that is not in that list (a new place where text could reach the page unescaped), and
   prints the list's entries that are no longer used so it shrinks with the code.

     node tools/check_html_sinks.cjs            check
     node tools/check_html_sinks.cjs --write    record the current values as reviewed (after reviewing them)

   Text that learners type or import reaching these writes is attacked for real by tests/e2e/check_xss.cjs. */
'use strict';
const acorn = require('acorn');
const fs = require('fs'), path = require('path');
const DIR = path.join(__dirname, '..', 'src', 'js');
const LIST = path.join(__dirname, 'html-sinks.json');
const SAFE_CALLS = new Set(['esc', 'escAttr']);
const NUM_CALLS = new Set(['toFixed', 'toLocaleString', 'toPrecision', 'round', 'floor', 'ceil', 'min', 'max', 'abs', 'pct']);

function values(src, node, out) {
  if (!node) return out;
  const t = node.type;
  if (t === 'Literal') return out;
  if (t === 'TemplateLiteral') { node.expressions.forEach(e => values(src, e, out)); return out; }
  if (t === 'TaggedTemplateExpression') { out.push(src.slice(node.start, node.end)); return out; }
  if (t === 'ConditionalExpression') { values(src, node.consequent, out); values(src, node.alternate, out); return out; }
  if (t === 'LogicalExpression') { values(src, node.left, out); values(src, node.right, out); return out; }
  if (t === 'BinaryExpression') { if (node.operator === '+') { values(src, node.left, out); values(src, node.right, out); } return out; }   // - * / % give numbers
  if (t === 'UnaryExpression' || t === 'UpdateExpression') return out;
  if (t === 'SequenceExpression') return values(src, node.expressions[node.expressions.length - 1], out);
  if (t === 'MemberExpression' && !node.computed && node.property.name === 'length') return out;
  if (t === 'CallExpression') {
    const c = node.callee;
    if (c.type === 'Identifier' && SAFE_CALLS.has(c.name)) return out;
    if (c.type === 'MemberExpression' && !c.computed) {
      const m = c.property.name;
      if (NUM_CALLS.has(m) || (c.object.type === 'Identifier' && c.object.name === 'Math')) return out;
      if (m === 'join') { const o = c.object; if (o.type === 'CallExpression' && o.callee.type === 'MemberExpression' && ['map', 'flatMap'].includes(o.callee.property.name)) return values(src, o, out); return values(src, o, out); }
      if ((m === 'map' || m === 'flatMap') && node.arguments[0] && /Function/.test(node.arguments[0].type)) {
        const f = node.arguments[0];
        if (f.body.type !== 'BlockStatement') return values(src, f.body, out);
        (function rets(n) { if (!n || typeof n.type !== 'string') return; if (/Function/.test(n.type)) return; if (n.type === 'ReturnStatement') values(src, n.argument, out); for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(rets); else if (v && typeof v.type === 'string') rets(v); } })(f.body);
        return out;
      }
    }
  }
  out.push(src.slice(node.start, node.end).replace(/\s+/g, ' ').slice(0, 160));
  return out;
}

function scan() {
  const found = {};
  let writes = 0;
  for (const f of fs.readdirSync(DIR).filter(x => x.endsWith('.js')).sort()) {
    const src = fs.readFileSync(path.join(DIR, f), 'utf8');
    const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
    const hits = [];
    (function walk(n) {
      if (!n || typeof n.type !== 'string') return;
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && !n.left.computed && ['innerHTML', 'outerHTML'].includes(n.left.property.name)) { writes++; values(src, n.right, hits); }
      if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && !n.callee.computed && n.callee.property.name === 'insertAdjacentHTML') { writes++; values(src, n.arguments[1], hits); }
      for (const k in n) { const v = n[k]; if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v.type === 'string') walk(v); }
    })(ast);
    if (hits.length) { found[f] = {}; hits.forEach(h => { found[f][h] = (found[f][h] || 0) + 1; }); }
  }
  return { found, writes };
}

const { found, writes } = scan();
const total = Object.values(found).reduce((s, o) => s + Object.values(o).reduce((a, b) => a + b, 0), 0);
if (process.argv[2] === '--write') {
  const sorted = Object.fromEntries(Object.keys(found).sort().map(f => [f, Object.fromEntries(Object.keys(found[f]).sort().map(k => [k, found[f][k]]))]));
  fs.writeFileSync(LIST, JSON.stringify({ _about: 'Values written into HTML without esc(), per file, with counts (tools/check_html_sinks.cjs). Recorded in Phase 2 as the baseline: nearly all are markup from another render function, icons, class names, ids or numbers; text learners type or import is attacked through every route, stored key and progress file by tests/e2e/check_xss.cjs. A value added here must be reviewed first.', files: sorted }, null, 1) + '\n');
  console.log(`check_html_sinks: recorded ${total} reviewed values in ${writes} HTML writes`);
  process.exit(0);
}
const listed = fs.existsSync(LIST) ? JSON.parse(fs.readFileSync(LIST, 'utf8')).files : {};
const fresh = [], stale = [];
for (const [f, o] of Object.entries(found)) for (const [k, n] of Object.entries(o)) { const was = (listed[f] || {})[k] || 0; if (n > was) fresh.push(`${f}: ${k}${n - was > 1 ? ` (${n - was} more)` : ''}`); }
for (const [f, o] of Object.entries(listed)) for (const k of Object.keys(o)) if (!(found[f] || {})[k]) stale.push(`${f}: ${k}`);
if (fresh.length) {
  console.log(`check_html_sinks: ${fresh.length} new value(s) written into HTML without esc(): escape them, or review and run --write\n  ` + fresh.join('\n  '));
  process.exit(1);
}
console.log(`check_html_sinks: ok (${writes} HTML writes, ${total} reviewed values${stale.length ? `; ${stale.length} listed value(s) no longer used: run --write to drop them` : ''})`);
