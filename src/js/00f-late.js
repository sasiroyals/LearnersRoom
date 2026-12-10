/* 00f-late.js: track functions other parts of the site call to go somewhere (open a lesson, a problem, a page).
   Each export here stands in for the function of the same name in a track bundle: calling it fetches that bundle
   (00c-loader.js lrWith: page dimmed, "Try again" if it fails, a newer navigation wins) and then calls the real
   function. A file imports the stand-in when its own bundle does not have the real one (tools/esm/codemod.cjs; the
   bundle's own files and the bundles that need it import the real function). Only for calls whose result nobody
   uses: a stand-in returns nothing. tools/check_modules.cjs checks each name is a function the bundle exports. */
import { lrMod, lrWith } from './00c-loader.js';
export function lrLate(b, n){ return (...a)=> lrWith(b, ()=> lrMod(b)[n](...a)); }
export const coOpen = lrLate('course', 'coOpen');
export const openProblem = lrLate('course', 'openProblem');
export const courseMap = lrLate('course', 'courseMap');
export const tryOpen = lrLate('course', 'tryOpen');
export const sdOpen = lrLate('sd', 'sdOpen');
export const evOpen = lrLate('sd', 'evOpen');
export const labStart = lrLate('sdlabs', 'labStart');
export const opLabStart = lrLate('sdlabs', 'opLabStart');
export const dsOpen = lrLate('dsa', 'dsOpen');
export const alOpen = lrLate('dsa', 'alOpen');
export const dsGo = lrLate('dsa', 'dsGo');
export const ivOpen = lrLate('i150', 'ivOpen');
export const drStart = lrLate('drills', 'drStart');
export const interviewStart = lrLate('drills', 'interviewStart');
export const chOpen = lrLate('build', 'chOpen');
export const chDailyOpen = lrLate('build', 'chDailyOpen');
export const sqOpen = lrLate('sql', 'sqOpen');
export const sqGo = lrLate('sql', 'sqGo');
export const sqlTryCode = lrLate('sql', 'sqlTryCode');
export const nqOpen = lrLate('nosql', 'nqOpen');
export const nqOpenProblem = lrLate('nosql', 'nqOpenProblem');
export const nqTryCode = lrLate('nosql', 'nqTryCode');
export const lmOpen = lrLate('llm', 'lmOpen');
export const mlOpen = lrLate('ml', 'mlOpen');
export const mlChOpen = lrLate('ml', 'mlChOpen');
export const iqOpen = lrLate('interview', 'iqOpen');
export const iqGoTopic = lrLate('interview', 'iqGoTopic');
export const tnAskAbout = lrLate('tony', 'tnAskAbout');
