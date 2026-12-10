/* 00f-late.js: track functions other parts of the site call to go somewhere (open a lesson, a problem, a page).
   lrLate(bundle, names) puts a stand-in under each name until that bundle arrives: calling it fetches the bundle
   (00c-loader.js lrWith: page dimmed, "Try again" if it fails, a newer navigation wins) and then calls the real
   function, which the bundle's own declaration has put in the stand-in's place. Only for calls whose result nobody
   uses: a stand-in returns nothing. In the single-file build the real functions are already here and nothing changes.
   tools/check_modules.cjs --bundles accepts calls to these names from any bundle and checks each one is declared as
   a function in the bundle named here. */
function lrLate(b, names){
  names.forEach(n=>{
    if(typeof window[n]==='function') return;
    const stand = (...a)=> lrWith(b, ()=>{
      if(window[n]===stand) throw new Error(n + ' is not in the ' + b + ' bundle');
      return window[n](...a);
    });
    window[n] = stand;
  });
}
lrLate('course', ['coOpen', 'openProblem', 'courseMap', 'tryOpen']);
lrLate('sd', ['sdOpen', 'evOpen']);
lrLate('sdlabs', ['labStart']);
lrLate('dsa', ['dsOpen', 'alOpen', 'dsGo']);
lrLate('i150', ['ivOpen']);
lrLate('drills', ['drStart', 'interviewStart']);
lrLate('build', ['chOpen', 'chDailyOpen']);
lrLate('sql', ['sqOpen', 'sqGo', 'sqlTryCode']);
lrLate('nosql', ['nqOpen', 'nqOpenProblem', 'nqTryCode']);
lrLate('llm', ['lmOpen']);
lrLate('ml', ['mlOpen', 'mlChOpen']);
lrLate('interview', ['iqOpen', 'iqGoTopic']);
lrLate('tony', ['tnAskAbout']);
