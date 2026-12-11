/* 00e-ui.js: small helpers every page uses: the toast and the Python highlighter. */
import { $, esc } from './00-core.js';
export let tt; export function toast(msg, ms=3600){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(tt); tt=setTimeout(()=>t.hidden=true, ms); }
/* Syntax colours in one pass, so a colour added for one token can never be matched again by the next rule. */
export const HL_RE = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(import|from|public|class|static|void|new|print|return|def|for|while|in|if|elif|else|and|or|not|True|False|None|try|except|finally|with|as|lambda|yield|pass|break|continue|raise|global|nonlocal|is)\b|\b(\d+(?:\.\d+)?)\b/g;
export function hl(src){
  let out = '', last = 0, m;
  HL_RE.lastIndex = 0;
  while((m = HL_RE.exec(src))){
    out += esc(src.slice(last, m.index));
    const cls = m[1] ? 'tok-com' : m[2] ? 'tok-str' : m[3] ? 'tok-kw' : 'tok-num';
    out += `<span class="${cls}">${esc(m[0])}</span>`;
    last = HL_RE.lastIndex;
  }
  return out + esc(src.slice(last));
}
/* `code` and **bold** in a short line of lesson text (SQL and NoSQL lessons) */
export function sqInline(s){ return esc(s || '').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
/* dates as local YYYY-MM-DD strings (My Plan, the daily fix, Home's plan line) */
export const pd = {
  key: d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
  parse: s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
  add(s, n){ const d = pd.parse(s); d.setDate(d.getDate() + n); return pd.key(d); },
  dow: s => pd.parse(s).getDay(),
  today: ()=> pd.key(new Date()),
  diff: (a, b)=> Math.round((pd.parse(b) - pd.parse(a)) / 864e5),
  monday(s){ const w = (pd.dow(s) + 6) % 7; return pd.add(s, -w); },
  fmt(s, o={weekday:'short', day:'numeric', month:'short'}){ return pd.parse(s).toLocaleDateString(undefined, o); },
};
/* code highlighting for Python (hl), Java and pseudocode: DSA lessons, Tony's and the interviewer's code blocks */
export const DS_JKW = /\b(public|private|static|class|void|int|long|boolean|char|new|return|for|while|if|else|import|true|false|null|break|continue|String|final|var)\b/;
export function dsHl(t, lang){
  if(lang==='py') return hl(t);
  if(lang==='pseudo') return esc(t).replace(/\b(function|for|each|to|down|from|while|if|else|return|and|or|not|print|of|in)\b/g, '<span class="tok-kw">$1</span>').replace(/(\(nums is sorted\))/, '<span class="tok-com">$1</span>');
  const re = new RegExp('(//.*$)|("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)\')|' + DS_JKW.source + '|\\b(\\d+)\\b', 'g');
  let out = '', last = 0, m;
  while((m = re.exec(t))){ out += esc(t.slice(last, m.index)); out += `<span class="${m[1] ? 'tok-com' : m[2] ? 'tok-str' : m[3] ? 'tok-kw' : 'tok-num'}">${esc(m[0])}</span>`; last = re.lastIndex; }
  return out + esc(t.slice(last));
}
