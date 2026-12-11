// src/js/23-plan.js
import { LR_META } from "lr-shell";
import { $, esc, store } from "lr-shell";
import { lrHas, lrMaybe, lrMod, lrWith } from "lr-shell";
import { PAGES, lang, mode, setMode } from "lr-shell";
import { pd, toast } from "lr-shell";
import { alOpen, chDailyOpen, chOpen, coOpen, drStart, dsOpen, interviewStart, ivOpen, openProblem, sdOpen } from "lr-shell";
import { chDailyLog, chLevelName, chP, coDone, coLangName, dsDone, isSolved, ivSolved, metaLesson, opSaved } from "lr-shell";
import { cxRef } from "lr-shell";
import { Auth } from "lr-shell";
import { setLang } from "lr-shell";
import { routeSync } from "lr-shell";
var PL_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var PL_ROLES = [["student", "Student", "Learning for a course or degree"], ["job", "First job", "Getting ready for a first developer role"], ["switch", "Career switch", "Moving into software from another field"], ["pro", "Working engineer", "Levelling up, or preparing for senior interviews"]];
var PL_TOPICS = [["py", "Python", "The Python course, beginner to advanced, with its problems"], ["java", "Java", "The Java course, from first program to OOP"], ["dsa", "Algorithms", "Visualizers, drills and the harder problems"], ["sd", "System design", "Concepts with live labs, then interview problems"]];
var PL_LEVELS = [["new", "New to this", "Never programmed, or only a little"], ["some", "Some experience", "Written small programs, still building confidence"], ["solid", "Confident", "Comfortable coding; here for depth and interviews"]];
var PL_GOALS = [["interview", "Pass technical interviews"], ["projects", "Build my own projects"], ["exam", "Do well in a course or exam"], ["habit", "Practise a little every day"]];
var PL_KIND = {
  lesson: { name: "Lesson", c: "k-lesson" },
  problem: { name: "Problem", c: "k-problem" },
  algo: { name: "Visualizer", c: "k-algo" },
  sd: { name: "System design", c: "k-sd" },
  drills: { name: "Drills", c: "k-drill" },
  interview: { name: "Interview", c: "k-iv" },
  daily: { name: "Daily fix", c: "k-sd" },
  build: { name: "Build challenge", c: "k-sd" },
  revisit: { name: "Revisit", c: "k-rev" }
};
var plLoad = () => {
  try {
    return JSON.parse(store.get("lr.plan") || "null");
  } catch (e) {
    return null;
  }
};
var PL = plLoad();
function plSave() {
  store.set("lr.plan", JSON.stringify(PL));
  clearTimeout(plSave.t);
  plSave.t = setTimeout(() => {
    if (typeof Auth !== "undefined" && Auth.save) Auth.save();
  }, 1500);
}
var plS = { view: "day", day: pd.today(), week: null, month: null, sel: null, step: 0, draft: null, flash: null };
function plOpenTask(t) {
  if (t.kind === "lesson") {
    const f = metaLesson(t.ref);
    if (f) {
      if (lang !== f.lg) setLang(f.lg);
      coOpen(t.ref);
    }
  } else if (t.kind === "problem") openProblem(t.ref);
  else if (t.kind === "algo") alOpen(t.ref);
  else if (t.kind === "dsa") dsOpen(t.ref, "problem");
  else if (t.kind === "i150") lrWith("i150", () => ivOpen(lrMod("i150").I150_BY[t.ref] ? t.ref : lrMod("i150").I150_RETIRED[t.ref]));
  else if (t.kind === "sd") {
    setMode("design");
    sdOpen(t.ref);
  } else if (t.kind === "drills") drStart(t.ref || "sprint");
  else if (t.kind === "interview") interviewStart();
  else if (t.kind === "daily") chDailyOpen();
  else if (t.kind === "build") chOpen(t.ref);
  else if (t.kind === "revisit") {
    const o = PL.tasks.find((x) => x.id === t.of);
    if (o) plOpenTask(o);
  }
}
function plReallyDone(t) {
  if (t.kind === "lesson") return coDone(t.ref);
  if (t.kind === "problem") return isSolved(t.ref);
  if (t.kind === "algo") return LR_META.dssim[t.ref] ? dsDone(LR_META.dssim[t.ref]) : false;
  if (t.kind === "dsa") return dsDone(t.ref);
  if (t.kind === "i150") return ivSolved(t.ref);
  if (t.kind === "sd") return !!(LR_META.ops.includes(t.ref) && opSaved(t.ref).done);
  if (t.kind === "drills") {
    let log = [];
    try {
      log = JSON.parse(store.get("lr.drill.log") || "[]");
    } catch (e) {
    }
    return log.filter((x) => x[0] === t.date).length >= 3;
  }
  if (t.kind === "daily") return chPlanDailyDone(t);
  if (t.kind === "build") return !!chP(t.ref).solved;
  if (t.kind === "interview") {
    let log = [], cl = [];
    try {
      log = JSON.parse(store.get("lr.drill.interviews") || "[]");
      cl = JSON.parse(store.get("lr.coach.iv") || "[]").concat(JSON.parse(store.get("lr.build.ivlog") || "[]"));
    } catch (e) {
    }
    return log.concat(cl).some((x) => pd.key(new Date(x.at)) === t.date);
  }
  return false;
}
function plMarkDone(t, auto) {
  t.done = Date.now();
  t.auto = auto ? 1 : 0;
  const T = pd.today();
  if (t.date > T) {
    t.planned = t.date;
    t.date = T;
  }
}
function plUndo(t) {
  t.done = 0;
  t.auto = 0;
  if (t.planned) {
    t.date = t.planned;
    delete t.planned;
  }
}
function plSyncReal() {
  if (!PL) return;
  let ch = chPlanDaily(PL);
  PL.tasks.forEach((t) => {
    if (!t.done && plReallyDone(t)) {
      plMarkDone(t, true);
      ch = true;
    }
  });
  if (ch) plSave();
}
function plQueues(P) {
  const f = { new: 1.25, some: 1, solid: 0.8 }[P.level], m = (x) => Math.max(5, Math.round(x * f / 5) * 5), Q = {};
  const probMins = (p) => m(p.level === "Easy" ? 20 : p.level === "Medium" ? 30 : 45);
  const used = /* @__PURE__ */ new Set();
  if (P.topics.includes("py")) {
    const ls = lrMod("course").coAll("py").filter((x) => !coDone(x.l.id)), ps = lrMod("course").ALL_PROBLEMS.filter((p) => p.level !== "Hard" && !isSolved(p.id) && !(P.level === "solid" && p.level === "Easy"));
    const q = [];
    let k = 0;
    ls.forEach((x, i) => {
      q.push({ kind: "lesson", ref: x.l.id, title: x.l.name || x.l.title, sub: "Python · " + x.c.title, mins: m(15) });
      if (i % 2 === 1 && k < ps.length) {
        const p = ps[k++];
        used.add(p.id);
        q.push({ kind: "problem", ref: p.id, title: p.title, sub: "Problem · " + p.level, mins: probMins(p) });
      }
    });
    while (k < ps.length) {
      const p = ps[k++];
      used.add(p.id);
      q.push({ kind: "problem", ref: p.id, title: p.title, sub: "Problem · " + p.level, mins: probMins(p) });
    }
    Q.py = q;
  }
  if (P.topics.includes("java")) Q.java = lrMod("course").coAll("java").filter((x) => !coDone(x.l.id)).map((x) => ({ kind: "lesson", ref: x.l.id, title: x.l.name || x.l.title, sub: "Java · " + x.c.title, mins: m(15) }));
  if (P.topics.includes("dsa")) {
    const ps = lrMod("course").ALL_PROBLEMS.filter((p) => !used.has(p.id) && !isSolved(p.id) && (p.level !== "Easy" || lrMod("course").probAlgo(p)));
    const q = [];
    let k = 0;
    const ivTask = (p) => ({ kind: "i150", ref: p.id, title: p.title, sub: "Important 150 · " + p.level, mins: probMins(p) }), ivUsed = /* @__PURE__ */ new Set();
    lrMod("dsa").DS_ORDER.forEach((id) => {
      if (!dsDone(id)) q.push({ kind: "dsa", ref: id, title: lrMod("dsa").DS_LES[id].title, sub: "DSA lesson · " + lrMod("dsa").dsModOf(id).title, mins: m(20) });
      lrMod("i150").I150.filter((p) => p.lesson === id && !ivSolved(p.id)).slice(0, 2).forEach((p) => {
        ivUsed.add(p.id);
        q.push(ivTask(p));
      });
      if (k < ps.length) {
        const p = ps[k++];
        q.push({ kind: "problem", ref: p.id, title: p.title, sub: "Problem · " + p.level, mins: probMins(p) });
      }
    });
    lrMod("i150").I150.filter((p) => !ivUsed.has(p.id) && !ivSolved(p.id)).forEach((p) => q.push(ivTask(p)));
    while (k < ps.length) {
      const p = ps[k++];
      q.push({ kind: "problem", ref: p.id, title: p.title, sub: "Problem · " + p.level, mins: probMins(p) });
    }
    Q.dsa = q;
  }
  if (P.topics.includes("sd")) {
    const chT = (C) => ({ kind: "build", ref: C.id, title: C.title, sub: "Build challenge · " + chLevelName(C.level), mins: m(C.minutes) }), chUsed = /* @__PURE__ */ new Set();
    Q.sd = [
      ...Object.values(lrMod("sd").SD_CONCEPTS).map((c) => ({ kind: "sd", ref: c.id, title: c.title, sub: "System design concept" + (LR_META.ops.includes(c.id) ? " · lab" : ""), mins: m(LR_META.ops.includes(c.id) ? 35 : 25) })),
      ...Object.values(lrMod("sd").SD_PROBLEMS).flatMap((p) => [
        { kind: "sd", ref: p.id, title: p.title, sub: "System design problem", mins: m(45) },
        ...lrMod("build").CH_DATA.filter((C) => (C.lessons || [])[0] === "problem:" + p.id && !chP(C.id).solved).map((C) => {
          chUsed.add(C.id);
          return chT(C);
        })
      ]),
      ...lrMod("build").CH_DATA.filter((C) => !chUsed.has(C.id) && !chP(C.id).solved).map(chT)
    ].filter((t) => !(LR_META.ops.includes(t.ref) && opSaved(t.ref).done));
  }
  return Q;
}
var plSeq = 0;
var plId = () => "t" + Date.now().toString(36) + (plSeq++).toString(36);
function plIsStudy(P, s) {
  return P.days.includes(pd.dow(s)) && !P.rest.includes(s);
}
function plLayout(P, from) {
  const budget = P.mins, used = {};
  P.tasks.forEach((t) => {
    if (!t.done && t.pin && t.date >= from) used[t.date] = (used[t.date] || 0) + t.mins;
  });
  let d = from, guard = 0;
  while (!plIsStudy(P, d) && guard++ < 400) d = pd.add(d, 1);
  for (const t of P.tasks.filter((t2) => !t2.done && !(t2.pin && t2.date >= from)).sort((a, b) => a.ord - b.ord)) {
    guard = 0;
    while ((!plIsStudy(P, d) || (used[d] || 0) > 0 && (used[d] || 0) + t.mins > budget * 1.1) && guard++ < 2e3) d = pd.add(d, 1);
    t.date = d;
    t.pin = false;
    used[d] = (used[d] || 0) + t.mins;
  }
}
function plBuild(P) {
  const Q = plQueues(P), names = Object.keys(Q), tasks = [];
  let ord = 0, more = true, n = 0;
  while (more) {
    more = false;
    for (const k of names) {
      const it = Q[k].shift();
      if (it) {
        more = true;
        tasks.push(Object.assign(it, { id: plId(), ord: ord++, done: 0 }));
        n++;
        if (n % 9 === 0) tasks.push({ kind: "drills", ref: "revise", title: "Revision drills", sub: "Drills you missed, spaced out", mins: 15, id: plId(), ord: ord++, done: 0 });
        if (P.goals.includes("interview") && n % 20 === 0) tasks.push({ kind: "interview", title: "Mock interview", sub: "One problem, 30 minutes", mins: 30, id: plId(), ord: ord++, done: 0 });
      }
    }
  }
  const keep = (P.tasks || []).filter((t) => t.done);
  P.tasks = [...keep, ...tasks.filter((t) => !keep.some((k) => k.kind === t.kind && k.ref && k.ref === t.ref))];
  plLayout(P, pd.today());
}
function plNumbers(P) {
  const T = pd.today(), all = P.tasks, done = all.filter((t) => t.done), left = all.filter((t) => !t.done);
  const total = all.reduce((s, t) => s + t.mins, 0), doneM = done.reduce((s, t) => s + t.mins, 0);
  const missed = left.filter((t) => t.date < T);
  const end = left.length ? left.reduce((m, t) => t.date > m ? t.date : m, T) : T;
  const doneDays = new Set(done.map((t) => pd.key(new Date(t.done))));
  const span = [];
  for (let i = 13; i >= 0; i--) {
    const d = pd.add(T, -i);
    if (d >= P.start && d <= T) span.push(d);
  }
  const studyDays = span.filter((d) => plIsStudy(P, d) && d < T || d === T && doneDays.has(d));
  const hit = studyDays.filter((d) => doneDays.has(d)).length;
  let paceEnd = null, pace = null;
  const recent = done.filter((t) => pd.diff(pd.key(new Date(t.done)), T) <= 14);
  if (recent.length >= 3 && studyDays.length >= 3) {
    pace = recent.reduce((s, t) => s + t.mins, 0) / studyDays.length;
    if (pace > 0) {
      let need = left.reduce((s, t) => s + t.mins, 0), d = T, g = 0;
      while (need > 0 && g++ < 3e3) {
        if (plIsStudy(P, d)) need -= pace;
        if (need > 0) d = pd.add(d, 1);
      }
      paceEnd = d;
    }
  }
  const wk = pd.monday(T), wkTasks = all.filter((t) => t.date >= wk && t.date <= pd.add(wk, 6));
  return { total, doneM, pct: total ? doneM / total : 0, missed, end, span, studyDays, doneDays, hit, pace, paceEnd, wkPlan: wkTasks.reduce((s, t) => s + t.mins, 0), wkDone: wkTasks.filter((t) => t.done).reduce((s, t) => s + t.mins, 0), left: left.length, n: all.length };
}
var plMin = (m) => m >= 60 ? Math.floor(m / 60) + " h" + (m % 60 ? " " + m % 60 + " min" : "") : m + " min";
function plDraft() {
  return PL ? { role: PL.role, topics: [...PL.topics], level: PL.level, target: PL.target, mins: PL.mins, days: [...PL.days], rest: [...PL.rest], goals: [...PL.goals] } : { role: null, topics: [], level: null, target: pd.add(pd.today(), 90), mins: 45, days: [1, 2, 3, 4, 5], rest: [], goals: [] };
}
var PL_STEPS = ["You", "Topics", "Level", "Time", "Days"];
function plRenderSetup(box) {
  const D = plS.draft || (plS.draft = plDraft()), s = plS.step;
  const opt = (name, val, label, sub, on, multi) => `<button type="button" class="pl-opt" role="${multi ? "checkbox" : "radio"}" aria-checked="${on}" data-${name}="${val}"><b>${esc(label)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</button>`;
  let body = "";
  if (s === 0) body = `<h2>What brings you here?</h2><div class="pl-opts" role="radiogroup" aria-label="Role">${PL_ROLES.map(([k, l, d]) => opt("role", k, l, d, D.role === k)).join("")}</div>
    <h3>What are you aiming for? <span>Pick any</span></h3><div class="pl-opts two" role="group" aria-label="Goals">${PL_GOALS.map(([k, l]) => opt("goal", k, l, "", D.goals.includes(k), 1)).join("")}</div>`;
  if (s === 1) body = `<h2>What do you want to learn?</h2><p class="pl-sub">Pick one or more. ${D.topicsTouched ? "" : "We started from what usually fits your answer on the last step. "}The plan mixes them, so each day has some variety.</p><div class="pl-opts two" role="group" aria-label="Topics">${PL_TOPICS.map(([k, l, d]) => opt("topic", k, l, d, D.topics.includes(k), 1)).join("")}</div>`;
  if (s === 2) body = `<h2>How much do you know already?</h2><p class="pl-sub">This sets how long each task is planned to take. Lessons and problems you have already finished are left out either way.</p><div class="pl-opts" role="radiogroup" aria-label="Level">${PL_LEVELS.map(([k, l, d]) => opt("level", k, l, d, D.level === k)).join("")}</div>`;
  if (s === 3) body = `<h2>How much time do you have?</h2>
    <div class="pl-field"><label for="pl-target">Finish by</label><input type="date" id="pl-target" value="${esc(D.target)}" min="${pd.add(pd.today(), 7)}"></div>
    <div class="pl-field"><span id="pl-min-l">Time on a study day</span><div class="pl-seg" role="radiogroup" aria-labelledby="pl-min-l">${[20, 30, 45, 60, 90, 120].map((m) => `<button type="button" role="radio" aria-checked="${D.mins === m}" data-mins="${m}">${plMin(m)}</button>`).join("")}</div></div>`;
  if (s === 4) body = `<h2>Which days will you study?</h2><p class="pl-sub">Rest days matter. Nothing is planned on a day you leave out.</p>
    <div class="pl-week" role="group" aria-label="Study days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button type="button" role="checkbox" aria-checked="${D.days.includes(d)}" data-day="${d}">${PL_DAYS[d]}</button>`).join("")}</div>
    <div class="pl-field"><label for="pl-rest">Days off coming up <span>(holidays, exams)</span></label><div class="pl-rest"><input type="date" id="pl-rest" min="${pd.today()}"><button type="button" class="btn sm" id="pl-rest-add">Add</button></div>
    <ul class="pl-chips">${D.rest.filter((r) => r >= pd.today()).sort().map((r) => `<li>${esc(pd.fmt(r))}<button type="button" data-unrest="${esc(r)}" aria-label="Remove ${esc(pd.fmt(r))}">×</button></li>`).join("")}</ul></div>`;
  const okNext = [D.role, D.topics.length, D.level, D.target && D.target > pd.today(), D.days.length][s];
  box.innerHTML = `<div class="pl-in pl-setup"><p class="al-eye">My Plan${PL ? " · settings" : ""}</p>
    <ol class="pl-steps" aria-label="Steps">${PL_STEPS.map((n, k) => `<li class="${k < s ? "done" : k === s ? "now" : ""}"><span>${k + 1}</span>${esc(n)}</li>`).join("")}</ol>
    <section class="pl-card">${body}</section>
    <div class="pl-nav">${s ? '<button type="button" class="btn" id="pl-back">Back</button>' : PL ? '<button type="button" class="btn" id="pl-cancel">Cancel</button>' : "<span></span>"}
      <button type="button" class="btn-ink" id="pl-next" ${okNext ? "" : "disabled"}>${s === PL_STEPS.length - 1 ? PL ? "Rebuild my plan" : "Build my plan" : "Next"}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>
    ${PL ? '<p class="pl-note">Rebuilding keeps every task you have finished and plans the rest again from today.</p>' : ""}</div>`;
  const re = () => plRenderSetup(box);
  box.querySelectorAll("[data-role]").forEach((b) => b.onclick = () => {
    D.role = b.dataset.role;
    if (!D.topicsTouched) D.topics = D.role === "pro" ? ["dsa", "sd"] : D.role === "student" ? ["py"] : ["py", "dsa"];
    re();
  });
  box.querySelectorAll("[data-goal]").forEach((b) => b.onclick = () => {
    const k = b.dataset.goal;
    D.goals = D.goals.includes(k) ? D.goals.filter((x) => x !== k) : [...D.goals, k];
    re();
  });
  box.querySelectorAll("[data-topic]").forEach((b) => b.onclick = () => {
    D.topicsTouched = 1;
    const k = b.dataset.topic;
    D.topics = D.topics.includes(k) ? D.topics.filter((x) => x !== k) : [...D.topics, k];
    re();
  });
  box.querySelectorAll("[data-level]").forEach((b) => b.onclick = () => {
    D.level = b.dataset.level;
    re();
  });
  box.querySelectorAll("[data-mins]").forEach((b) => b.onclick = () => {
    D.mins = +b.dataset.mins;
    re();
  });
  box.querySelectorAll("[data-day]").forEach((b) => b.onclick = () => {
    const d = +b.dataset.day;
    D.days = D.days.includes(d) ? D.days.filter((x) => x !== d) : [...D.days, d];
    re();
  });
  box.querySelectorAll("[data-unrest]").forEach((b) => b.onclick = () => {
    D.rest = D.rest.filter((x) => x !== b.dataset.unrest);
    re();
  });
  const t = $("#pl-target");
  if (t) t.onchange = () => {
    D.target = t.value;
    re();
  };
  const ra = $("#pl-rest-add");
  if (ra) ra.onclick = () => {
    const v = $("#pl-rest").value;
    if (v && !D.rest.includes(v)) {
      D.rest.push(v);
      re();
    }
  };
  const bk = $("#pl-back");
  if (bk) bk.onclick = () => {
    plS.step--;
    re();
  };
  const cc = $("#pl-cancel");
  if (cc) cc.onclick = () => {
    plS.draft = null;
    plS.step = 0;
    plS.view = "day";
    renderPlan();
    routeSync();
  };
  $("#pl-next").onclick = () => {
    if (plS.step < PL_STEPS.length - 1) {
      plS.step++;
      re();
      box.querySelector(".pl-card").focus && box.querySelector("h2").scrollIntoView({ block: "nearest" });
      return;
    }
    lrWith(PL_BUILD_NEEDS, () => {
      const P = Object.assign(PL || { v: 1, start: pd.today(), tasks: [] }, D);
      plBuild(P);
      PL = P;
      plSave();
      plS.draft = null;
      plS.step = 0;
      plS.view = "road";
      renderPlan();
      routeSync();
      scrollTo(0, 0);
    });
  };
}
function plChip(t, o = {}) {
  const K = PL_KIND[t.kind] || PL_KIND.lesson, T = pd.today(), missed = !t.done && t.date < T;
  return `<button type="button" class="pl-chip ${K.c}${t.done ? " done" : ""}${missed ? " late" : ""}${plS.sel === t.id ? " sel" : ""}${plS.flash === t.id ? " flash" : ""}" draggable="true" data-t="${esc(t.id)}" aria-pressed="${plS.sel === t.id}" title="${esc(t.title)} · ${t.mins} min${t.done ? " · done" : missed ? " · not done yet" : ""}"><i aria-hidden="true"></i><span>${esc(t.title)}</span>${o.mins === false ? "" : `<em>${t.mins}</em>`}</button>`;
}
function plRenderMain(box) {
  plSyncReal();
  const P = PL, N = plNumbers(P), T = pd.today();
  const head = `<div class="pl-in"><header class="pl-head"><div><p class="al-eye">My Plan</p><h1>${esc(plHeadline(P, N))}</h1></div>
    <div class="pl-tabs seg-tabs" role="tablist" aria-label="View">${[["day", "Day"], ["week", "Week"], ["month", "Month"], ["road", "Roadmap"]].map(([k, l]) => `<button type="button" role="tab" data-v="${k}" aria-selected="${plS.view === k}">${l}</button>`).join("")}</div></header>
    ${N.missed.length ? `<div class="pl-recover" role="status"><div><b>${N.missed.length} task${N.missed.length > 1 ? "s" : ""} from earlier day${N.missed.length > 1 ? "s are" : " is"} still open.</b> That happens. Nothing is lost: pick how to catch up.</div>
      <div class="pl-rbtn"><button type="button" class="btn-ink sm" id="pl-spread">Spread them over the next days</button><button type="button" class="btn sm" id="pl-totoday">Move them to today</button><button type="button" class="btn sm" id="pl-skip">Skip them</button></div></div>` : ""}
    <div class="pl-grid"><div class="pl-main" id="pl-main"></div>
    <aside class="pl-side" aria-label="Progress">
      <section class="pl-stat"><h3>Progress</h3><div class="pl-big"><b>${Math.round(N.pct * 100)}%</b><span>${plMin(N.doneM)} of ${plMin(N.total)} planned</span></div><div class="pl-bar"><i style="--w:${(N.pct * 100).toFixed(1)}%"></i></div></section>
      <section class="pl-stat"><h3>Finish date</h3><p class="pl-end"><b>${esc(pd.fmt(N.end, { day: "numeric", month: "short", year: "numeric" }))}</b> on this plan</p>
        <p class="pl-mini ${N.end > P.target ? "warn" : ""}">${N.end > P.target ? `That is ${pd.diff(P.target, N.end)} days after your target of ${esc(pd.fmt(P.target, { day: "numeric", month: "short" }))}. ${plFixHint(P, N)}` : `Inside your target of ${esc(pd.fmt(P.target, { day: "numeric", month: "short" }))}, with ${pd.diff(N.end, P.target)} days to spare.`}</p>
        ${N.paceEnd ? `<p class="pl-mini">At your pace over the last two weeks (${Math.round(N.pace)} min a study day): <b>${esc(pd.fmt(N.paceEnd, { day: "numeric", month: "short", year: "numeric" }))}</b>.</p>` : '<p class="pl-mini">Finish a few tasks and this will also show a date based on your real pace.</p>'}</section>
      <section class="pl-stat"><h3>Consistency</h3><div class="pl-dots" aria-label="Last 14 days">${N.span.map((d) => `<i class="${N.doneDays.has(d) ? "on" : plIsStudy(P, d) && d < T ? "off" : "rest"}" title="${esc(pd.fmt(d))}${N.doneDays.has(d) ? ": studied" : plIsStudy(P, d) ? "" : ": rest day"}"></i>`).join("")}</div>
        <p class="pl-mini">${N.studyDays.length ? `You studied on ${N.hit} of your last ${N.studyDays.length} study day${N.studyDays.length > 1 ? "s" : ""}.` : "Your first study day starts the count."} Rest days never count against you.</p></section>
      <section class="pl-stat"><h3>This week</h3><p class="pl-end"><b>${plMin(N.wkDone)}</b> of ${plMin(N.wkPlan)}</p><div class="pl-bar"><i style="--w:${N.wkPlan ? (N.wkDone / N.wkPlan * 100).toFixed(1) : 0}%"></i></div></section>
      <button type="button" class="link-btn inline" id="pl-settings">Change plan settings</button>
    </aside></div></div>`;
  box.innerHTML = head;
  box.querySelectorAll("[data-v]").forEach((b) => b.onclick = () => {
    plS.view = b.dataset.v;
    plS.sel = null;
    renderPlan();
    routeSync();
  });
  $("#pl-settings").onclick = () => {
    plS.draft = plDraft();
    plS.step = 0;
    plS.view = "setup";
    renderPlan();
    routeSync();
  };
  const on = (id, f) => {
    const b = $(id);
    if (b) b.onclick = f;
  };
  on("#pl-spread", () => {
    plLayout(PL, T);
    plSave();
    toast("Spread over your next study days. Later tasks moved back to make room.");
    renderPlan();
  });
  on("#pl-totoday", () => {
    N.missed.forEach((t) => {
      t.date = T;
      t.pin = true;
    });
    plSave();
    plS.view = "day";
    plS.day = T;
    renderPlan();
  });
  on("#pl-skip", () => {
    const ids = new Set(N.missed.map((t) => t.id));
    PL.tasks = PL.tasks.filter((t) => !ids.has(t.id));
    PL.skipped = (PL.skipped || 0) + ids.size;
    plSave();
    toast(`Skipped ${ids.size}. The rest of the plan is unchanged.`);
    renderPlan();
  });
  ({ day: plDay, week: plWeek, month: plMonth, road: plRoad })[plS.view]($("#pl-main"));
}
function plHeadline(P, N) {
  const T = pd.today(), today = P.tasks.filter((t) => t.date === T);
  if (!N.left) return "Every task in your plan is done.";
  if (!plIsStudy(P, T)) return P.rest.includes(T) ? "Today is a rest day." : "No study planned today.";
  const open = today.filter((t) => !t.done);
  if (!today.length) return "Nothing planned for today.";
  if (!open.length) return "Today is done. Nice work.";
  return `${plMin(open.reduce((s, t) => s + t.mins, 0))} planned today.`;
}
function plFixHint(P, N) {
  const left = P.tasks.filter((t) => !t.done).reduce((s, t) => s + t.mins, 0);
  let days = 0;
  for (let d = pd.today(); d <= P.target; d = pd.add(d, 1)) if (plIsStudy(P, d)) days++;
  const need = days ? Math.ceil(left / days / 5) * 5 : null;
  return need ? `To make it, plan about ${plMin(need)} a study day, add a study day, or move the target.` : "Move the target or add study days.";
}
function plTaskRow(t) {
  const K = PL_KIND[t.kind] || PL_KIND.lesson, T = pd.today();
  return `<li class="pl-task ${K.c}${t.done ? " done" : ""}" data-row="${esc(t.id)}">
    <button type="button" class="pl-check" role="checkbox" aria-checked="${!!t.done}" data-done="${esc(t.id)}" aria-label="${t.done ? "Mark not done" : "Mark done"}: ${esc(t.title)}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg></button>
    <div class="pl-tt"><span class="pl-k">${esc(K.name)}${t.auto ? " · finished on the site" : ""}${!t.done && t.date < T ? " · from " + esc(pd.fmt(t.date)) : ""}</span><b>${esc(t.title)}</b><span>${esc(t.sub || "")}</span>
      ${t.done ? `<div class="pl-diff" role="radiogroup" aria-label="How hard was it?"><span>How was it?</span>${[["easy", "Easy"], ["ok", "About right"], ["hard", "Hard"]].map(([k, l]) => `<button type="button" role="radio" aria-checked="${t.diff === k}" data-diff="${k}" data-of="${esc(t.id)}">${l}</button>`).join("")}</div>` : ""}</div>
    <span class="pl-mins">${t.mins} min</span>
    ${t.kind !== "revisit" || PL.tasks.some((x) => x.id === t.of) ? `<button type="button" class="btn sm" data-open="${esc(t.id)}">${t.done ? "Open" : "Start"}</button>` : ""}</li>`;
}
function plBindRows(root) {
  root.querySelectorAll("[data-done]").forEach((b) => b.onclick = () => {
    const t = PL.tasks.find((x) => x.id === b.dataset.done);
    if (t.done) plUndo(t);
    else plMarkDone(t);
    plSave();
    renderPlan();
  });
  root.querySelectorAll("[data-open]").forEach((b) => b.onclick = () => plOpenTask(PL.tasks.find((x) => x.id === b.dataset.open)));
  root.querySelectorAll("[data-diff]").forEach((b) => b.onclick = () => {
    const t = PL.tasks.find((x) => x.id === b.dataset.of), was = t.diff;
    t.diff = b.dataset.diff;
    if (t.diff === "hard" && was !== "hard" && !PL.tasks.some((x) => x.kind === "revisit" && x.of === t.id)) {
      let d = pd.add(pd.today(), 1), n = 0;
      while (n < 3) {
        if (plIsStudy(PL, d)) n++;
        if (n < 3) d = pd.add(d, 1);
      }
      PL.tasks.push({ kind: "revisit", of: t.id, title: "Revisit: " + t.title, sub: "A short second look, three study days later", mins: 10, id: plId(), ord: -1, date: d, pin: true, done: 0 });
      toast(`Booked a 10-minute revisit on ${pd.fmt(d)}.`);
    }
    plSave();
    renderPlan();
  });
}
function plDay(m) {
  const d = plS.day, T = pd.today(), ts = PL.tasks.filter((t2) => t2.date === d), mins = ts.reduce((s, t2) => s + t2.mins, 0);
  const rest = PL.rest.includes(d), study = plIsStudy(PL, d);
  m.innerHTML = `<div class="pl-dayhead"><button type="button" class="al-b" id="pl-prev" aria-label="Previous day"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
      <h2>${d === T ? "Today, " : ""}${esc(pd.fmt(d, { weekday: "long", day: "numeric", month: "long" }))}</h2>
      <button type="button" class="al-b" id="pl-nextd" aria-label="Next day"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
      ${d !== T ? '<button type="button" class="link-btn inline" id="pl-today">Today</button>' : ""}<span class="spacer"></span><span class="pl-load">${plMin(mins)} of ${plMin(PL.mins)}</span></div>
    ${ts.length ? `<ol class="pl-tasks">${ts.sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || a.ord - b.ord).map(plTaskRow).join("")}</ol>` : `<p class="pl-empty">${rest ? "A rest day. Rest is part of the plan." : study ? "Nothing planned on this day." : "Not a study day."}</p>`}
    ${d >= T ? `<div class="pl-dayact">${rest ? '<button type="button" class="btn sm" id="pl-unrest">Make it a study day again</button>' : study ? '<button type="button" class="btn sm" id="pl-rest">Take this day off</button>' : ""}${study && ts.some((t2) => !t2.done) ? "" : ""}</div>` : ""}`;
  $("#pl-prev").onclick = () => {
    plS.day = pd.add(d, -1);
    plDay(m);
  };
  $("#pl-nextd").onclick = () => {
    plS.day = pd.add(d, 1);
    plDay(m);
  };
  const t = $("#pl-today");
  if (t) t.onclick = () => {
    plS.day = T;
    plDay(m);
  };
  const r = $("#pl-rest");
  if (r) r.onclick = () => {
    PL.rest.push(d);
    PL.tasks.forEach((x) => {
      if (x.date === d && !x.done) x.pin = false;
    });
    plLayout(PL, T);
    plSave();
    toast("Day off. Its tasks moved to the next study days.");
    renderPlan();
  };
  const u = $("#pl-unrest");
  if (u) u.onclick = () => {
    PL.rest = PL.rest.filter((x) => x !== d);
    plLayout(PL, T);
    plSave();
    renderPlan();
  };
  plBindRows(m);
}
function plMove(id, date) {
  const t = PL.tasks.find((x) => x.id === id);
  if (!t || t.date === date) return;
  if (t.kind === "daily") {
    toast("A daily fix belongs to its own day. Tomorrow brings a new one.");
    return;
  }
  t.date = date;
  t.pin = true;
  plS.flash = id;
  plSave();
  const left = PL.tasks.filter((x) => x.date === date).reduce((s, x) => s + x.mins, 0);
  if (left > PL.mins * 1.25) toast(`${pd.fmt(date)} now has ${plMin(left)}, more than your ${plMin(PL.mins)}.`);
  renderPlan();
  setTimeout(() => {
    plS.flash = null;
  }, 800);
}
function plBindChips(m, refresh) {
  m.querySelectorAll(".pl-chip").forEach((c) => {
    c.onclick = () => {
      plS.sel = plS.sel === c.dataset.t ? null : c.dataset.t;
      refresh();
      const n = m.querySelector(`.pl-chip[data-t="${esc(plS.sel)}"]`);
      if (n) n.focus();
    };
    c.ondragstart = (e) => {
      e.dataTransfer.effectAllowed = "move";
      try {
        e.dataTransfer.setData("text/plain", c.dataset.t);
      } catch (x) {
      }
      c.classList.add("drag");
    };
    c.ondragend = () => c.classList.remove("drag");
    c.onkeydown = (e) => {
      const t = PL.tasks.find((x) => x.id === c.dataset.t);
      if (!t) return;
      const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: plS.view === "month" ? -7 : 0, ArrowDown: plS.view === "month" ? 7 : 0 }[e.key];
      if (step) {
        e.preventDefault();
        plS.sel = t.id;
        plMove(t.id, pd.add(t.date, step));
        const n = document.querySelector(`.pl-chip[data-t="${esc(t.id)}"]`);
        if (n) n.focus();
      } else if (e.key === "Enter" && e.shiftKey) {
        e.preventDefault();
        plOpenTask(t);
      }
    };
  });
  m.querySelectorAll("[data-drop]").forEach((z) => {
    z.ondragover = (e) => {
      e.preventDefault();
      z.classList.add("over");
    };
    z.ondragleave = () => z.classList.remove("over");
    z.ondrop = (e) => {
      e.preventDefault();
      z.classList.remove("over");
      let id = "";
      try {
        id = e.dataTransfer.getData("text/plain");
      } catch (x) {
      }
      if (id) plMove(id, z.dataset.drop);
    };
  });
}
function plSelBar() {
  const t = plS.sel && PL.tasks.find((x) => x.id === plS.sel);
  if (!t) return '<p class="pl-help">Drag a task to another day. Or select it, then use the arrow keys or these buttons.</p>';
  return `<div class="pl-selbar" role="toolbar" aria-label="Selected task"><b>${esc(t.title)}</b><span>${esc(pd.fmt(t.date))} · ${t.mins} min</span><span class="spacer"></span>
    <button type="button" class="btn sm" data-mv="-1">Earlier day</button><button type="button" class="btn sm" data-mv="1">Later day</button><button type="button" class="btn sm" data-sopen="1">${t.done ? "Open" : "Start"}</button><button type="button" class="btn sm" data-sdone="1">${t.done ? "Not done" : "Done"}</button></div>`;
}
function plBindSel(m) {
  const t = plS.sel && PL.tasks.find((x) => x.id === plS.sel);
  if (!t) return;
  m.querySelectorAll("[data-mv]").forEach((b) => b.onclick = () => plMove(t.id, pd.add(t.date, +b.dataset.mv)));
  const o = m.querySelector("[data-sopen]");
  if (o) o.onclick = () => plOpenTask(t);
  const d = m.querySelector("[data-sdone]");
  if (d) d.onclick = () => {
    if (t.done) plUndo(t);
    else plMarkDone(t);
    plSave();
    renderPlan();
  };
}
function plWeek(m) {
  const T = pd.today(), w0 = plS.week || pd.monday(plS.day);
  const days = Array.from({ length: 7 }, (_, i) => pd.add(w0, i));
  m.innerHTML = `<div class="pl-dayhead"><button type="button" class="al-b" id="pl-pw" aria-label="Previous week"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
    <h2>${esc(pd.fmt(days[0], { day: "numeric", month: "short" }))} – ${esc(pd.fmt(days[6], { day: "numeric", month: "short", year: "numeric" }))}</h2>
    <button type="button" class="al-b" id="pl-nw" aria-label="Next week"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>${w0 !== pd.monday(T) ? '<button type="button" class="link-btn inline" id="pl-tw">This week</button>' : ""}</div>
    ${plSelBar()}
    <div class="pl-wk">${days.map((d) => {
    const ts = PL.tasks.filter((t) => t.date === d).sort((a, b) => a.ord - b.ord), mins = ts.reduce((s, t) => s + t.mins, 0), study = plIsStudy(PL, d);
    return `<section class="pl-col${d === T ? " today" : ""}${study ? "" : " off"}" data-drop="${d}" aria-label="${esc(pd.fmt(d, { weekday: "long", day: "numeric", month: "long" }))}">
        <button type="button" class="pl-colh" data-day="${d}"><span>${PL_DAYS[pd.dow(d)]}</span><b>${pd.parse(d).getDate()}</b></button>
        <div class="pl-load-bar ${mins > PL.mins * 1.25 ? "over" : ""}"><i style="--w:${Math.min(100, mins / PL.mins * 100).toFixed(1)}%"></i></div><span class="pl-colm">${mins ? plMin(mins) : study ? "" : PL.rest.includes(d) ? "rest" : "off"}</span>
        <div class="pl-chips-col">${ts.map((t) => plChip(t)).join("")}</div></section>`;
  }).join("")}</div>`;
  $("#pl-pw").onclick = () => {
    plS.week = pd.add(w0, -7);
    plWeek(m);
  };
  $("#pl-nw").onclick = () => {
    plS.week = pd.add(w0, 7);
    plWeek(m);
  };
  const tw = $("#pl-tw");
  if (tw) tw.onclick = () => {
    plS.week = pd.monday(T);
    plWeek(m);
  };
  m.querySelectorAll("[data-day]").forEach((b) => b.onclick = () => {
    plS.day = b.dataset.day;
    plS.view = "day";
    renderPlan();
    routeSync();
  });
  plBindChips(m, () => plWeek(m));
  plBindSel(m);
}
function plMonth(m) {
  const T = pd.today(), base = plS.month || T.slice(0, 7) + "-01", first = pd.monday(base);
  const mo = pd.parse(base).getMonth(), cells = Array.from({ length: 42 }, (_, i) => pd.add(first, i));
  const rows = cells[35] && pd.parse(cells[35]).getMonth() !== mo ? 5 : 6;
  m.innerHTML = `<div class="pl-dayhead"><button type="button" class="al-b" id="pl-pm" aria-label="Previous month"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>
    <h2>${esc(pd.fmt(base, { month: "long", year: "numeric" }))}</h2>
    <button type="button" class="al-b" id="pl-nm" aria-label="Next month"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></div>
    ${plSelBar()}
    <div class="pl-mo"><div class="pl-mo-h">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<span>${PL_DAYS[d]}</span>`).join("")}</div><div class="pl-mo-g">${cells.slice(0, rows * 7).map((d) => {
    const ts = PL.tasks.filter((t) => t.date === d).sort((a, b) => a.ord - b.ord), out = pd.parse(d).getMonth() !== mo, mins = ts.reduce((s, t) => s + t.mins, 0), dn = ts.filter((t) => t.done).length;
    return `<div class="pl-cell${out ? " out" : ""}${d === T ? " today" : ""}${plIsStudy(PL, d) ? "" : " off"}" data-drop="${d}">
        <button type="button" class="pl-celld" data-day="${d}" aria-label="${esc(pd.fmt(d, { weekday: "long", day: "numeric", month: "long" }))}: ${ts.length} task${ts.length === 1 ? "" : "s"}">${pd.parse(d).getDate()}${ts.length ? `<span>${dn === ts.length ? "✓" : plMin(mins)}</span>` : ""}</button>
        ${ts.slice(0, 3).map((t) => plChip(t, { mins: false })).join("")}${ts.length > 3 ? `<button type="button" class="pl-more" data-day="${d}">+${ts.length - 3} more</button>` : ""}</div>`;
  }).join("")}</div></div>`;
  $("#pl-pm").onclick = () => {
    const d = pd.parse(base);
    d.setMonth(d.getMonth() - 1);
    plS.month = pd.key(d);
    plMonth(m);
  };
  $("#pl-nm").onclick = () => {
    const d = pd.parse(base);
    d.setMonth(d.getMonth() + 1);
    plS.month = pd.key(d);
    plMonth(m);
  };
  m.querySelectorAll("[data-day]").forEach((b) => b.onclick = () => {
    plS.day = b.dataset.day;
    plS.view = "day";
    renderPlan();
    routeSync();
  });
  plBindChips(m, () => plMonth(m));
  plBindSel(m);
}
function plRoad(m) {
  const P = PL, groups = {};
  P.tasks.forEach((t) => {
    const g = t.kind === "lesson" ? (t.sub || "").split(" · ")[0] + " course" : t.kind === "sd" ? "System design" : t.kind === "algo" || t.kind === "dsa" || t.kind === "i150" || t.kind === "problem" ? "Problems and algorithms" : "Practice and review";
    (groups[g] = groups[g] || []).push(t);
  });
  const N = plNumbers(P);
  m.innerHTML = `<div class="pl-roadh"><h2>Your roadmap</h2><p>${P.tasks.length} tasks, ${plMin(N.total)} in all, from ${esc(pd.fmt(P.start, { day: "numeric", month: "short" }))} to ${esc(pd.fmt(N.end, { day: "numeric", month: "short", year: "numeric" }))}. Built from ${P.topics.map((k) => PL_TOPICS.find((x) => x[0] === k)[1]).join(", ")}, at ${plMin(P.mins)} on ${P.days.length} day${P.days.length > 1 ? "s" : ""} a week.</p></div>
    <ol class="pl-road">${Object.entries(groups).map(([g, ts]) => {
    const done = ts.filter((t) => t.done).length, from = ts.reduce((a, t) => t.date < a ? t.date : a, "9999"), to = ts.reduce((a, t) => t.date > a ? t.date : a, "0");
    return `<li><div class="pl-rh"><b>${esc(g)}</b><span>${done} of ${ts.length} done · ${esc(pd.fmt(from, { day: "numeric", month: "short" }))} to ${esc(pd.fmt(to, { day: "numeric", month: "short" }))}</span></div><div class="pl-bar"><i style="--w:${(done / ts.length * 100).toFixed(1)}%"></i></div>
        <details><summary>Show the ${ts.length} tasks</summary><ol class="pl-rl">${ts.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.ord - b.ord).map((t) => `<li class="${t.done ? "done" : ""}"><span>${esc(pd.fmt(t.date, { day: "numeric", month: "short" }))}</span>${esc(t.title)}<em>${t.mins} min</em></li>`).join("")}</ol></details></li>`;
  }).join("")}</ol>
    <div class="pl-roadgo"><button type="button" class="btn-ink" id="pl-go">Go to today<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
  $("#pl-go").onclick = () => {
    plS.view = "day";
    plS.day = pd.today();
    renderPlan();
    routeSync();
  };
}
function chPlanDaily(P) {
  if (!P || !P.tasks) return false;
  if (typeof lrMaybe("build").chDailyPick !== "function" || typeof lrMaybe("build").CH_BY === "undefined") return false;
  const T = pd.today(), L = chDailyLog();
  let ch = false;
  const before = P.tasks.length;
  P.tasks = P.tasks.filter((t) => t.kind !== "daily" || t.done || t.ref >= T);
  ch = P.tasks.length !== before;
  const has = (d) => P.tasks.some((t) => t.kind === "daily" && t.ref === d);
  const mk = (d, o) => Object.assign({ kind: "daily", ref: d, title: "Daily fix: " + ((lrMod("build").CH_BY[lrMod("build").chDailyPick(d).id] || {}).title || "a broken design"), sub: "System design · fix a broken architecture", mins: 15, id: plId(), ord: -1, date: d, pin: true, done: 0 }, o);
  if ((P.topics || []).includes("sd") && plIsStudy(P, T) && !has(T)) {
    P.tasks.push(mk(T));
    plLayout(P, T);
    ch = true;
  }
  Object.keys(L).forEach((d) => {
    if (L[d].solved && !has(d)) {
      P.tasks.push(mk(d, { done: L[d].solved, auto: 1 }));
      ch = true;
    }
  });
  return ch;
}
function chPlanDailyDone(t) {
  const r = chDailyLog()[t.ref];
  return !!(r && r.solved);
}
var CX_TMIN = { lesson: 15, dsa: 20, i150: 30, sd: 35, problem: 25 };
function cxTaskOf(x) {
  const r = cxRef(x.kind, x.ref);
  if (!r) return null;
  const M = LR_META, mins3 = (l) => ({ Easy: 20, Medium: 30, Hard: 45 })[l];
  if (x.kind === "build") return { kind: "build", ref: x.ref, title: r.t, sub: "Build challenge · " + chLevelName(M.ch[x.ref][0]), mins: M.ch[x.ref][1] };
  const pp = x.kind === "problem" && M.pyprob.find((p) => p[0] === x.ref), sdp = x.kind === "sd" && !!M.sd.problems[x.ref];
  const mins = x.kind === "i150" ? mins3(M.i150lv[x.ref]) : x.kind === "problem" ? mins3(pp[2]) || 25 : sdp ? 45 : CX_TMIN[x.kind];
  const sub = x.kind === "i150" ? "Important 150 · " + M.i150lv[x.ref] : x.kind === "dsa" ? "DSA lesson" : x.kind === "sd" ? sdp ? "System design problem" : "System design concept" : x.kind === "problem" ? "Problem · " + pp[2] : coLangName(metaLesson(x.ref).lg) + " · " + metaLesson(x.ref).c.title;
  return { kind: x.kind, ref: x.ref, title: r.t, sub, mins };
}
function cxAddToPlan(items, why) {
  if (!PL) return 0;
  let first = Math.min(0, ...PL.tasks.map((t) => t.ord)) - items.length - 1, added = 0;
  items.forEach((x) => {
    const t = cxTaskOf(x);
    if (!t) return;
    const have = PL.tasks.find((o) => !o.done && o.kind === t.kind && o.ref === t.ref);
    if (have) {
      have.ord = first++;
      have.pin = false;
      return;
    }
    if (PL.tasks.some((o) => o.done && o.kind === t.kind && o.ref === t.ref) && t.kind !== "i150") return;
    PL.tasks.push(Object.assign(t, { id: plId(), ord: first++, done: 0, coach: why || 1 }));
    added++;
  });
  plLayout(PL, pd.today());
  plSave();
  return added;
}
function plHomeItem() {
  if (!PL) return null;
  plSyncReal();
  const T = pd.today(), ts = PL.tasks.filter((t) => t.date === T), open = ts.filter((t) => !t.done), N = plNumbers(PL);
  return {
    k: "My Plan",
    t: ts.length ? open.length ? `${plMin(open.reduce((s, t) => s + t.mins, 0))} left today` : "Today is done" : "Nothing planned today",
    s: `${Math.round(N.pct * 100)}% of the plan done${N.missed.length ? ` · ${N.missed.length} to catch up` : ""}`,
    go: () => {
      plS.view = "day";
      plS.day = T;
      setMode("plan");
    },
    v: N.pct
  };
}
var plNeeds = () => PL && ((PL.topics || []).includes("sd") || PL.tasks.some((t) => t.kind === "daily") || Object.values(chDailyLog()).some((r) => r && r.solved)) ? ["build"] : [];
var PL_BUILD_NEEDS = ["course", "dsa", "i150", "sd", "build"];
function renderPlan() {
  const box = $("#plan");
  if (!box) return;
  if (!PL || plS.view === "setup") return plRenderSetup(box);
  const need = plNeeds().filter((b) => !lrHas(b));
  if (need.length) return lrWith(need, renderPlan);
  plRenderMain(box);
}
PAGES.plan = {
  el: "#plan",
  render: renderPlan,
  home() {
    plS.view = "day";
    plS.day = pd.today();
    plS.sel = null;
    renderPlan();
    routeSync();
  },
  route: () => !PL ? "" : plS.view === "day" ? "" : "/" + plS.view,
  open(rest) {
    const v = rest === "week" || rest === "month" || rest === "road" || rest === "setup" ? rest : "day";
    if (plS.view !== v) {
      plS.view = v;
      if (v === "setup") {
        plS.draft = plDraft();
        plS.step = 0;
      }
      renderPlan();
    }
  },
  search(add) {
    add("My Plan", "Your study calendar", () => setMode("plan"));
    add("Plan settings", "My Plan · topics, days and target", () => {
      plS.view = "setup";
      plS.draft = plDraft();
      plS.step = 0;
      setMode("plan");
    });
  }
};
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && mode === "plan") renderPlan();
});
window.LR_PLAN = { get plan() {
  return PL;
}, set plan(v) {
  PL = v;
}, build: plBuild, layout: plLayout, numbers: plNumbers, pd, state: plS, save: plSave };
export {
  CX_TMIN,
  PL,
  PL_BUILD_NEEDS,
  PL_DAYS,
  PL_GOALS,
  PL_KIND,
  PL_LEVELS,
  PL_ROLES,
  PL_STEPS,
  PL_TOPICS,
  chPlanDaily,
  chPlanDailyDone,
  cxAddToPlan,
  cxTaskOf,
  plBindChips,
  plBindRows,
  plBindSel,
  plBuild,
  plChip,
  plDay,
  plDraft,
  plFixHint,
  plHeadline,
  plHomeItem,
  plId,
  plIsStudy,
  plLayout,
  plLoad,
  plMarkDone,
  plMin,
  plMonth,
  plMove,
  plNeeds,
  plNumbers,
  plOpenTask,
  plQueues,
  plReallyDone,
  plRenderMain,
  plRenderSetup,
  plRoad,
  plS,
  plSave,
  plSelBar,
  plSeq,
  plSyncReal,
  plTaskRow,
  plUndo,
  plWeek,
  renderPlan
};
