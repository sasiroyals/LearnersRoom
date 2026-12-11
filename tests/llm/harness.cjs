/* Loads the LLM module's engine, kit and simulations into a plain Node context, without a browser, so tests can run
   every simulation and compare the engine's numbers with the Python trainer's. Usage:
     const H = require('./harness.cjs'); H.LM_SIMS['bpe'].run({...}) */
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ctx = { console, TextEncoder, TextDecoder, Math, JSON, Map, Set, esc,
  nqFmt: n => typeof n === 'number' ? (Math.abs(n) >= 1000 ? n.toLocaleString('en-US', { maximumFractionDigits: 0 }) : String(Math.round(n * 100) / 100)) : String(n),
  nqBars: items => items.map(x => `${x.label}:${x.v}`).join(' '),
  nqTry: (f, fb) => { try { return f(); } catch (e) { return fb; } } };
const files = fs.readdirSync(path.join(ROOT, 'src', 'js')).filter(f => /^60-llm-/.test(f)).sort();
const M = require('../lib/esm.cjs').load(files, { keep: /^60-llm-/, ctx });
const has = n => M[n] !== undefined;
module.exports = { LM: M.LM, LMM: M.LMM, LM_V: M.LM_V, LM_IX: M.LM_IX, LM_SIMS: M.LM_SIMS, lmForward: M.lmForward, lmNext: M.lmNext, lmBpe: M.lmBpe,
  lmBpeEncode: M.lmBpeEncode, lmBpeDecode: M.lmBpeDecode, lmMap: M.lmMap, lmNearest: M.lmNearest, lmPrompt: M.lmPrompt, lmFilter: M.lmFilter, lmRng: M.lmRng,
  lmDraw: M.lmDraw, lmPositions: M.LM_POS, lmPairs: M.lmPairs, lmTrainHead: M.lmTrainHead, lmHeadOdds: M.lmHeadOdds, lmLoss: M.lmLoss,
  lmBigramPairs: M.lmBigramPairs, lmBigramTrain: M.lmBigramTrain, lmQuantWeights: M.lmQuantWeights, lmWithWeights: M.lmWithWeights, lmSoftmax: M.lmSoftmax,
  LM_W: M.LM_W, LM_TOPIC_TEST: has('LM_TOPIC_TEST') ? M.LM_TOPIC_TEST : null, LM_TOPICS: has('LM_TOPICS') ? M.LM_TOPICS : null, RAG: has('RAG') ? M.RAG : null,
  rag: has('ragIndex') ? { ragIndex: M.ragIndex, ragSearch: M.ragSearch, ragEval: M.ragEval, ragDocs: M.ragDocs, ragRerank: M.ragRerank, ragExpand: M.ragExpand,
    ragAnswer: M.ragAnswer, ragIvfSearch: M.ragIvfSearch, ragTerms: M.ragTerms, ragQ: M.ragQ, ragCos: M.ragCos, ragTokens: M.ragTokens, ragBm25: M.ragBm25 } : null,
  judge: has('lmpJudge') ? { lmpJudge: M.lmpJudge, LMP_CALC: M.LMP_CALC, problems: M.LM.problems } : null,
  app: has('appAgent') ? { appCheck: M.appCheck, appParse: M.appParse, appTool: M.appTool, appShop: M.appShop, appMcp: M.appMcp, appReq: M.appReq, appPii: M.appPii,
    appRedact: M.appRedact, appInjection: M.appInjection, appAgent: M.appAgent, appTranscript: M.appTranscript, appQuote: M.appQuote, APP_TOOLS: M.APP_TOOLS, APP_TASKS: M.APP_TASKS } : null };
