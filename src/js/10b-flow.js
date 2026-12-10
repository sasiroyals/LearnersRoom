/* 10b-flow.js: draws a lesson's flowchart (built by tools/flow.py from the code's shape).
   Boxes are statements, diamonds are questions (if, loops), and the box for the line that
   just ran lights up yellow, the next one is outlined in blue, like the code view. */
import { esc } from './00-core.js';

export const FL = { W: 196, H: 40, DH: 58, GAP: 26, SIDE: 34 };

export function flWrap(t, max){
  const words = String(t).split(/\s+/), out = []; let cur = '';
  words.forEach(w=>{ if((cur + ' ' + w).trim().length > max && cur){ out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  if(cur) out.push(cur);
  if(out.length > 3){ out.length = 3; out[2] = out[2].replace(/.{0,2}$/, '…'); }
  return out;
}
export function flText(lines, cx, cy, cls){
  const lh = 14, y0 = cy - (lines.length-1)*lh/2 + 4;
  return lines.map((l,i)=>`<text class="${cls}" x="${cx}" y="${y0 + i*lh}" text-anchor="middle">${esc(l)}</text>`).join('');
}
export const flArrow = (d, cls='') => `<path class="fl-edge ${cls}" d="${d}" marker-end="url(#fl-ah)"/>`;
export const flLine = (d, cls='') => `<path class="fl-edge ${cls}" d="${d}"/>`;

/* Each layout returns {w, h, cx, draw(x, y, st)}: cx is where the flow enters at the top and leaves at the bottom. */
export function flSeq(nodes, words){
  const parts = nodes.map(n=>flNode(n, words));
  if(!parts.length) return {w: FL.W*0.6, h: 0, cx: FL.W*0.3, draw: ()=>''};
  const left = Math.max(...parts.map(p=>p.cx)), right = Math.max(...parts.map(p=>p.w - p.cx));
  const h = parts.reduce((s,p)=>s+p.h, 0) + FL.GAP*(parts.length-1);
  return {w: left+right, h, cx: left, draw(x, y, st){
    let out = '', yy = y;
    parts.forEach((p,i)=>{ out += p.draw(x + left - p.cx, yy, st); yy += p.h;
      if(i < parts.length-1){ out += flArrow(`M${x+left} ${yy}V${yy+FL.GAP}`); yy += FL.GAP; } });
    return out; }};
}
export function flCls(n, st){ return (st.ran===n.line ? ' ran' : '') + (st.next===n.line ? ' next' : ''); }
export function flNode(n, words){
  if(n.t==='if') return flIf(n, words);
  if(n.t==='loop') return flLoop(n, words);
  const lines = flWrap(n.text, 26), h = Math.max(FL.H, 16 + lines.length*14);
  return {w: FL.W, h, cx: FL.W/2, draw(x, y, st){
    return `<g class="fl-box${n.def?' def':''}${flCls(n, st)}" data-line="${n.line}"><rect x="${x}" y="${y}" width="${FL.W}" height="${h}" rx="8"/>${flText(lines, x+FL.W/2, y+h/2, 'fl-t')}</g>`; }};
}
export function flDiamond(n, x, y, st){
  const w = FL.W, h = FL.DH, cx = x + w/2, lines = flWrap(n.text, 22);
  return `<g class="fl-q${flCls(n, st)}" data-line="${n.line}"><path d="M${cx} ${y}L${x+w} ${y+h/2}L${cx} ${y+h}L${x} ${y+h/2}Z"/>${flText(lines.slice(0,2), cx, y+h/2, 'fl-t')}</g>`;
}
export function flIf(n, words){
  const T = flSeq(n.then, words), E = flSeq(n['else']||[], words);
  const hasE = (n['else']||[]).length > 0;
  const left = Math.max(FL.W/2, T.cx), tRight = Math.max(FL.W/2, T.w - T.cx);
  const eX = left + tRight + FL.SIDE;            /* where the else block starts */
  const w = hasE ? eX + E.w : left + tRight + FL.SIDE + 8;
  const body = Math.max(T.h, hasE ? E.h : 0);
  const h = FL.DH + FL.GAP + body + FL.GAP;
  return {w, h, cx: left, draw(x, y, st){
    const cx = x + left, dy = y + FL.DH, by = dy + FL.GAP, end = y + h;
    let out = flDiamond(n, cx - FL.W/2, y, st);
    out += `<text class="fl-yes" x="${cx+6}" y="${dy+16}">${words[0]}</text>`;
    if(T.h){ out += flArrow(`M${cx} ${dy}V${by}`) + T.draw(cx - T.cx, by, st) + flLine(`M${cx} ${by+T.h}V${end}`); }
    else out += flLine(`M${cx} ${dy}V${end}`);
    const rx = cx + FL.W/2;
    out += `<text class="fl-no" x="${rx+6}" y="${y+FL.DH/2-6}">${words[1]}</text>`;
    if(hasE){ const ecx = x + eX + E.cx;
      out += flArrow(`M${rx} ${y+FL.DH/2}H${ecx}V${by}`) + E.draw(x + eX, by, st) + flArrow(`M${ecx} ${by+E.h}V${end}H${cx+6}`); }
    else { const gx = x + left + tRight + FL.SIDE/2 + 4; out += flArrow(`M${rx} ${y+FL.DH/2}H${gx}V${end}H${cx+6}`); }
    return out; }};
}
export function flLoop(n, words){
  const B = flSeq(n.body, words);
  const left = Math.max(FL.W/2, B.cx) + FL.SIDE, right = Math.max(FL.W/2, B.w - B.cx) + FL.SIDE;
  const h = FL.DH + FL.GAP + B.h + FL.GAP + 14;
  return {w: left + right, h, cx: left, draw(x, y, st){
    const cx = x + left, dy = y + FL.DH, by = dy + FL.GAP, bEnd = by + B.h, end = y + h;
    let out = flDiamond(n, cx - FL.W/2, y, st);
    out += `<text class="fl-yes" x="${cx+6}" y="${dy+16}">${words[0]}</text>`;
    if(B.h) out += flArrow(`M${cx} ${dy}V${by}`) + B.draw(cx - B.cx, by, st);
    const lx = x + 6, back = B.h ? bEnd : dy;
    out += flArrow(`M${cx} ${back}V${back+12}H${lx}V${y+FL.DH/2}H${cx-FL.W/2}`, 'back');
    const rx = cx + FL.W/2, ox = x + left + right - 8;
    out += `<text class="fl-no" x="${rx+6}" y="${y+FL.DH/2-6}">${words[1]}</text>`;
    out += flArrow(`M${rx} ${y+FL.DH/2}H${ox}V${end}H${cx+6}`);
    return out; }};
}
/* The whole chart: Start, the main program, End; then one small chart per function or method. */
export function flChart(flow, lg, st){
  const words = lg==='java' ? ['true','false'] : ['True','False'];
  const charts = [{name: lg==='java' ? 'main' : 'The program', body: flow.main}].concat(flow.funcs.map(f=>({name: f.name, body: f.body, line: f.line})));
  return charts.map((c, i)=>{
    const S = flSeq(c.body, words), pad = 16, term = 30;
    const w = Math.max(S.w, FL.W) + pad*2, cx = pad + Math.max(S.cx, FL.W/2);
    const h = term + FL.GAP + S.h + (S.h ? FL.GAP : 0) + term + pad*2;
    let y = pad, out = '';
    const startLabel = i===0 ? 'Start' : (lg==='py' ? 'call ' : '') + c.name + (lg==='py' ? '()' : '');
    out += `<g class="fl-term"><rect x="${cx-70}" y="${y}" width="140" height="${term}" rx="15"/><text x="${cx}" y="${y+19}" text-anchor="middle">${esc(startLabel.length > 20 ? startLabel.slice(0,19)+'…' : startLabel)}</text></g>`;
    y += term; out += flArrow(`M${cx} ${y}V${y+FL.GAP}`); y += FL.GAP;
    if(S.h){ out += S.draw(cx - S.cx, y, st); y += S.h; out += flArrow(`M${cx} ${y}V${y+FL.GAP}`); y += FL.GAP; }
    out += `<g class="fl-term"><rect x="${cx-70}" y="${y}" width="140" height="${term}" rx="15"/><text x="${cx}" y="${y+19}" text-anchor="middle">${i===0 ? 'End' : 'return'}</text></g>`;
    return `<figure class="fl-fig"><figcaption>${esc(i===0 ? (lg==='java' ? 'The program (main)' : 'The program') : (c.name.startsWith('new ') ? 'Constructor ' + c.name.slice(4) : (lg==='java' ? 'Method ' : 'Function ') + c.name))}</figcaption>
      <svg class="fl-svg" viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="Flowchart"><defs><marker id="fl-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fl-ah"/></marker></defs>${out}</svg></figure>`;
  }).join('');
}
