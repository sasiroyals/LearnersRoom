/* Loads the LLM module's engine, kit and simulations into a plain Node context, without a browser, so tests can run
   every simulation and compare the engine's numbers with the Python trainer's. Usage:
     const H = require('./harness.cjs'); H.LM_SIMS['bpe'].run({...}) */
const fs = require('fs'), path = require('path'), vm = require('vm'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const data = execFileSync('python3', ['-c', 'import build; print(build.llm_js())'], { cwd: ROOT, maxBuffer: 1 << 26 }).toString();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ctx = { console, TextEncoder, TextDecoder, Math, JSON, Map, Set, esc,
  nqFmt: n => typeof n === 'number' ? (Math.abs(n) >= 1000 ? n.toLocaleString('en-US', { maximumFractionDigits: 0 }) : String(Math.round(n * 100) / 100)) : String(n),
  nqBars: items => items.map(x => `${x.label}:${x.v}`).join(' '),
  nqTry: (f, fb) => { try { return f(); } catch (e) { return fb; } } };
vm.createContext(ctx);
const files = fs.readdirSync(path.join(ROOT, 'src', 'js')).filter(f => /^60-llm-/.test(f)).sort();
const src = data + files.map(f => fs.readFileSync(path.join(ROOT, 'src', 'js', f), 'utf8')).join('\n') +
  '\n;({LM, LMM, LM_V, LM_IX, LM_SIMS, lmForward, lmNext, lmBpe, lmBpeEncode, lmBpeDecode, lmMap, lmNearest, lmPrompt, lmFilter, lmRng, lmDraw, lmPositions:LM_POS, lmPairs, lmTrainHead, lmHeadOdds, lmLoss, lmBigramPairs, lmBigramTrain, lmQuantWeights, lmWithWeights, lmSoftmax, LM_W, LM_TOPIC_TEST:typeof LM_TOPIC_TEST==="undefined"?null:LM_TOPIC_TEST, LM_TOPICS:typeof LM_TOPICS==="undefined"?null:LM_TOPICS, RAG:typeof RAG==="undefined"?null:RAG, rag:typeof ragIndex==="undefined"?null:{ragIndex, ragSearch, ragEval, ragDocs, ragRerank, ragExpand, ragAnswer, ragIvfSearch, ragTerms, ragQ, ragCos, ragTokens, ragBm25}, judge:typeof lmpJudge==="undefined"?null:{lmpJudge, LMP_CALC, problems:LM.problems}, app:typeof appAgent==="undefined"?null:{appCheck, appParse, appTool, appShop, appMcp, appReq, appPii, appRedact, appInjection, appAgent, appTranscript, appQuote, APP_TOOLS, APP_TASKS}})';
module.exports = vm.runInContext(src, ctx, { filename: 'llm-bundle.js' });
