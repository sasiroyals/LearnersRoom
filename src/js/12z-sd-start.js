/* 12z-sd-start.js: System Design and AI System Design as a page of the site (00d-modes.js PAGES) and their addresses
   (16-router.js lrRoute). Both decks share the page: it shows System Design unless a caller asked for the AI deck
   (sdDeckNext, set just before setMode('design')). Runs when the System Design bundle arrives. */
import { $ } from './00-core.js';
import { PAGES, lrRoute, mode, setMode } from './00d-modes.js';
import { renderDesign, sd, sdId, sdKeys, sdOpen, sdStop } from './12-design.js';
import { evOpen } from './12d-evolution.js';
import { SD_PROBLEMS } from './gen/design.SD_PROBLEMS.js';
import { SD_CONCEPTS } from './gen/design.SD_CONCEPTS.js';
export let sdDeckNext = null;   /* the deck the next draw shows: set just before setMode('design') (12-design.js sdOpen, 70-aisd-0-model.js aiOpenDeck) */
export function sdNextDeck(d){ sdDeckNext = d; }
PAGES.design = {
  el:'#sd',
  keys: e=> sdKeys(e),
  render(){
    const d = sdDeckNext || 'sd'; if(d!==sd.deck && sd.view!=='list') sd.view = 'list'; sd.deck = d; sdDeckNext = null;
    renderDesign();
  },
  stop(){ sdStop(); },
  home(){ sd.deck = 'sd'; sd.view = 'list'; renderDesign(); },
  area(){ return sd.deck==='ai' ? 'ai-sd' : ''; },
  hash(){
    if(sd.deck==='ai') return '#/ai-system-design' + (sd.view==='prob' && sd.id ? '/' + sd.id : sd.cat==='problems' ? '/problems' : '');
    if(sd.view==='evo') return '#/system-design/evolution';
    return sd.view==='prob' && sd.id ? '#/system-design/' + sd.id : '#/system-design/' + (sd.cat==='problems' ? 'problems' : 'concepts');
  },
};
lrRoute(/^#\/(ai-)?system-design(?:\/(.+))?$/, m=>{
  const x = sdId(m[2] || ''), deck = m[1] ? 'ai' : 'sd';
  sdDeckNext = deck;
  if(mode!=='design') setMode('design');
  sd.deck = deck; sdDeckNext = null;
  if(x==='evolution' && deck==='sd'){ if(sd.view!=='evo' || !$('#evo')) evOpen(); }
  else if(SD_CONCEPTS[x] || SD_PROBLEMS[x]){ if(!(sd.view==='prob' && sd.id===x)) sdOpen(x); }
  else { sd.cat = x==='problems' ? 'problems' : 'concepts'; sd.view = 'list'; renderDesign(); }
});
