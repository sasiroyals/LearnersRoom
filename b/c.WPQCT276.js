import {
  COURSE,
  COURSE_WORDS
} from "./c.AX3NIKWO.js";
import {
  EXAMPLES,
  explainError,
  loadSkulpt,
  pr,
  pyIsReady,
  runPy,
  short,
  tracePy,
  unfinishedFns
} from "./c.SFLOBNXF.js";

// src/js/01-alias-content.js
var LESSON_ID = "two-names-one-list";
var L = {
  py: {
    name: "Python",
    names: "names",
    nameWord: "name",
    nameWords: "names",
    listWord: "list",
    listWords: "lists",
    listLabel: (n) => "list #" + n,
    objects: "objects",
    code: { alias: ["a = [1, 2]", "b = a", "b.append(3)", "print(a)"], copy: ["a = [1, 2]", "b = a.copy()", "b.append(3)", "print(a)"] },
    wrapBefore: [],
    wrapAfter: [],
    printCall: "print(a)",
    copyCall: "a.copy()",
    run2: "b = a.copy()",
    errorOpt: "An error",
    pseudo: {
      alias: ["Make a list holding 1 and 2. Call it a.", "Give that same list a second name, b.", "Go to the list b names. Add 3 at the end.", "Go to the list a names. Show what it holds."],
      copy: ["Make a list holding 1 and 2. Call it a.", "Make a new list. Copy each value from a’s list into the same index. Call it b.", "Go to the list b names. Add 3 at the end.", "Go to the list a names. Show what it holds."]
    },
    check: { code: "x = [5]\ny = x\nx.append(6)\nprint(y)", q: "What does print(y) display?" }
  },
  java: {
    name: "Java",
    names: "variables",
    nameWord: "variable",
    nameWords: "variables",
    listWord: "ArrayList",
    listWords: "lists",
    listLabel: (n) => "ArrayList #" + n,
    objects: "objects in memory",
    code: {
      alias: ["List<Integer> a = new ArrayList<>(List.of(1, 2));", "List<Integer> b = a;", "b.add(3);", "System.out.println(a);"],
      copy: ["List<Integer> a = new ArrayList<>(List.of(1, 2));", "List<Integer> b = new ArrayList<>(a);", "b.add(3);", "System.out.println(a);"]
    },
    wrapBefore: ["import java.util.*;", "", "public class Main {", "  public static void main(String[] args) {"],
    wrapAfter: ["  }", "}"],
    printCall: "System.out.println(a)",
    copyCall: "new ArrayList<>(a)",
    run2: "new ArrayList<>(a)",
    errorOpt: "A compile error",
    pseudo: {
      alias: ["Make an ArrayList holding 1 and 2. Store a reference to it in a.", "Copy the reference from a into b. Both point to one list.", "Follow b to its list. Add 3 at the end.", "Follow a to its list. Print what it holds."],
      copy: ["Make an ArrayList holding 1 and 2. Store a reference to it in a.", "Make a new ArrayList. Copy each element from a’s list into the same index. Store its reference in b.", "Follow b to its list. Add 3 at the end.", "Follow a to its list. Print what it holds."]
    },
    check: { code: "List<Integer> x = new ArrayList<>(List.of(5));\nList<Integer> y = x;\nx.add(6);\nSystem.out.println(y);", q: "What does System.out.println(y) display?" }
  }
};
var T = (py, java) => ({ py, java: java === void 0 ? py : java });
var NX = 120;
var AY = 175;
var BY = 345;
var LX = 330;
var L1Y = 145;
var L2Y = 315;
var CW = 70;
var CH = 58;
var CON = { x: 330, y: 452, w: 420, h: 62 };
function sceneFor(key, lang6) {
  const ll = L[lang6].listLabel;
  const s = { zones: true, names: [], lists: [], lit: [], console: null, anims: [], caps: [] };
  const A = (t = "L1") => ({ id: "a", x: NX, y: AY, target: t });
  const B = (t) => ({ id: "b", x: NX, y: BY, target: t });
  const list1 = (v) => ({ id: "L1", x: LX, y: L1Y, label: ll(1), values: v, cw: CW });
  const list2 = (v) => ({ id: "L2", x: LX, y: L2Y, label: ll(2), values: v, cw: CW });
  const con = (text, q) => Object.assign({}, CON, { text, q: !!q, label: "Output" });
  switch (key) {
    case "start":
      s.hint = "Nothing has run yet. Names will appear on the left, objects on the right.";
      s.console = con("", true);
      break;
    case "create":
      s.lists = [list1([1, 2])];
      s.names = [A()];
      s.console = con("", true);
      s.anims = [{ k: "fade", sel: "#list-L1", d: 0 }, { k: "tiles", list: "L1", d: 150 }, { k: "fade", sel: "#tag-a", d: 650 }, { k: "draw", id: "a", d: 800 }];
      break;
    case "assign":
      s.lists = [list1([1, 2])];
      s.names = [A(), B("L1")];
      s.lit = ["b"];
      s.console = con("", true);
      s.anims = [{ k: "fade", sel: "#tag-b", d: 0 }, { k: "draw", id: "b", d: 200 }];
      break;
    case "append":
      s.lists = [list1([1, 2, 3])];
      s.names = [A(), B("L1")];
      s.lit = ["b"];
      s.console = con("", true);
      s.newSlot = { list: "L1", i: 2 };
      s.anims = [{ k: "ghost", list: "L1", i: 2, d: 0 }, { k: "travel", list: "L1", i: 2, from: "tag-b", d: 350, dur: 900 }];
      break;
    case "predict":
      s.lists = [list1([1, 2, 3])];
      s.names = [A(), B("L1")];
      s.console = con("?", true);
      break;
    case "reveal":
      s.lists = [list1([1, 2, 3])];
      s.names = [A(), B("L1")];
      s.lit = ["a"];
      s.console = con("[1, 2, 3]");
      s.anims = [{ k: "chip", list: "L1", text: "[1, 2, 3]", d: 450, dur: 800 }, { k: "ctext", d: 1250 }];
      break;
    case "change":
      s.lists = [list1([1, 2])];
      s.names = [A()];
      s.console = con("", true);
      s.anims = [{ k: "fade", sel: "#list-L1", d: 0 }, { k: "tiles", list: "L1", d: 150 }, { k: "fade", sel: "#tag-a", d: 650 }, { k: "draw", id: "a", d: 800 }];
      break;
    case "copy":
      s.lists = [list1([1, 2]), list2([1, 2])];
      s.names = [A(), B("L2")];
      s.lit = ["b"];
      s.console = con("", true);
      s.anims = [
        { k: "fade", sel: "#list-L2 .frame", d: 0 },
        { k: "hideTiles", list: "L2" },
        { k: "travel", list: "L2", i: 0, fromList: "L1", d: 500, dur: 750 },
        { k: "travel", list: "L2", i: 1, fromList: "L1", d: 1400, dur: 750 },
        { k: "fade", sel: "#tag-b", d: 2250 },
        { k: "draw", id: "b", d: 2400 }
      ];
      break;
    case "append2":
      s.lists = [list1([1, 2]), list2([1, 2, 3])];
      s.names = [A(), B("L2")];
      s.lit = ["b"];
      s.console = con("", true);
      s.anims = [{ k: "ghost", list: "L2", i: 2, d: 0 }, { k: "travel", list: "L2", i: 2, from: "tag-b", d: 350, dur: 900 }];
      break;
    case "predict2":
      s.lists = [list1([1, 2]), list2([1, 2, 3])];
      s.names = [A(), B("L2")];
      s.console = con("?", true);
      break;
    case "reveal2":
      s.lists = [list1([1, 2]), list2([1, 2, 3])];
      s.names = [A(), B("L2")];
      s.lit = ["a"];
      s.console = con("[1, 2]");
      s.anims = [{ k: "chip", list: "L1", text: "[1, 2]", d: 450, dur: 800 }, { k: "ctext", d: 1250 }];
      break;
    case "recap": {
      s.zones = false;
      const c = 52;
      s.caps = [
        { x: 200, y: 100, t: L[lang6].code.alias[1].replace(/^List<Integer> /, ""), sub: "Run 1: 2 " + L[lang6].nameWords + ", 1 list" },
        { x: 600, y: 100, t: L[lang6].code.copy[1].replace(/^List<Integer> /, ""), sub: "Run 2: 2 " + L[lang6].nameWords + ", 2 lists" }
      ];
      s.divider = true;
      s.lists = [
        { id: "R1", x: 180, y: 200, label: ll(1), values: [1, 2, 3], cw: c },
        { id: "R2", x: 575, y: 150, label: ll(1), values: [1, 2], cw: c },
        { id: "R3", x: 575, y: 320, label: ll(2), values: [1, 2, 3], cw: c }
      ];
      s.names = [
        { id: "a", x: 70, y: 170, target: "R1", key: "ra1" },
        { id: "b", x: 70, y: 300, target: "R1", key: "rb1" },
        { id: "a", x: 470, y: 180, target: "R2", key: "ra2" },
        { id: "b", x: 470, y: 350, target: "R3", key: "rb2" }
      ];
      s.consoles = [
        { x: 40, y: 452, w: 320, h: 62, text: "[1, 2, 3]", label: "Output" },
        { x: 440, y: 452, w: 320, h: 62, text: "[1, 2]", label: "Output" }
      ];
      s.anims = [{ k: "fade", sel: ".half-l", d: 0 }, { k: "fade", sel: ".half-r", d: 350 }];
      break;
    }
  }
  return s;
}
var STEPS = [
  {
    key: "start",
    phase: 1,
    mode: "alias",
    line: -1,
    pseudo: -1,
    flow: ["start"],
    dec: 0,
    title: T("The program"),
    body: T(
      ["This program makes a list, gives it a second name, then changes it through that second name. The last line prints the first name.", "Run it one line at a time and watch what each line creates."],
      ["This program makes an ArrayList, copies the variable that refers to it, then changes the list through the copy. The last line prints the first variable.", "Run it one line at a time and watch what each line creates."]
    ),
    next: T("Create the list")
  },
  {
    key: "create",
    phase: 1,
    mode: "alias",
    line: 0,
    pseudo: 0,
    flow: ["n1"],
    dec: 0,
    title: T("Create the list"),
    body: T(
      ["Python created one list holding 1 and 2. The name <code>a</code> refers to it."],
      ["Java created one ArrayList holding 1 and 2. The variable <code>a</code> stores a reference to it."]
    ),
    term: T(
      "<b>Name:</b> a label that refers to an object. The arrow shows which object <code>a</code> refers to.",
      "<b>Reference:</b> the arrow from a variable to an object. <code>a</code> holds the arrow, not the list itself."
    ),
    next: T("Assign b = a")
  },
  {
    key: "assign",
    phase: 1,
    mode: "alias",
    line: 1,
    pseudo: 1,
    flow: ["n2"],
    dec: 1,
    title: T("Assign b"),
    body: T(
      ["<code>b = a</code> gives this list a second name. Nothing was copied.", "Count the names, then count the lists: 2 names, 1 list."],
      ["<code>b = a</code> copies the reference, not the list. Both variables now point to the same ArrayList.", "Count the variables, then count the lists: 2 variables, 1 list."]
    ),
    next: T("Append 3 through b", "Add 3 through b")
  },
  {
    key: "append",
    phase: 1,
    mode: "alias",
    line: 2,
    pseudo: 2,
    flow: ["n3"],
    dec: 2,
    title: T("Append through b", "Add through b"),
    body: T(
      ["Python follows <code>b</code> to the list and adds 3 at the end, at index 2. That list now holds 1, 2 and 3."],
      ["<code>b.add(3)</code> follows b’s reference to the ArrayList and adds 3 at index 2. That list now holds 1, 2 and 3."]
    ),
    next: T("Predict print(a)", "Predict the output")
  },
  {
    key: "predict",
    phase: 1,
    mode: "alias",
    line: 3,
    pseudo: 3,
    flow: ["n4"],
    dec: 2,
    title: T("Predict"),
    body: T(
      ["The last line prints <code>a</code>. Follow the arrow from <code>a</code> before you answer."],
      ["The last line prints <code>a</code>. Follow a’s reference before you answer."]
    ),
    predict: {
      q: T("What will print(a) display?", "What will System.out.println(a) display?"),
      right: 1,
      opts: (lang6) => ["[1, 2]", "[1, 2, 3]", "[3]", L[lang6].errorOpt],
      fb: T(
        [
          "Not quite. That would be true if a had its own list. Follow a’s arrow: it lands on the same list b just changed, which now holds [1, 2, 3].",
          "Right. a and b refer to the same list, so the 3 added through b is visible through a.",
          "Not quite. append adds 3 to the end and keeps 1 and 2. The list holds [1, 2, 3].",
          "No error here. a still names a list, and printing a list shows its current contents."
        ],
        [
          "Not quite. That would be true if a had its own list. Follow a’s reference: it lands on the same ArrayList b just changed, which now holds [1, 2, 3].",
          "Right. a and b hold references to the same ArrayList, so the 3 added through b is visible through a.",
          "Not quite. add puts 3 at the end and keeps 1 and 2. The list holds [1, 2, 3].",
          "This compiles and runs. a is a valid List variable, and printing it shows the list’s contents."
        ]
      )
    },
    next: T("Reveal print(a)", "Reveal the output")
  },
  {
    key: "reveal",
    phase: 1,
    mode: "alias",
    line: 3,
    pseudo: 3,
    flow: ["n4", "end"],
    dec: 3,
    title: T("Reveal"),
    body: T(
      ["Python follows <code>a</code> to the list and prints what it holds now: <code>[1, 2, 3]</code>.", "a sees the 3 because it refers to the same list you changed through b."],
      ["Java follows a’s reference to the ArrayList and prints <code>[1, 2, 3]</code>.", "The 3 added through b shows up through a because there is only one list."]
    ),
    next: T("Change b = a to a copy")
  },
  {
    key: "change",
    phase: 2,
    mode: "copy",
    line: 0,
    pseudo: 0,
    flow: ["n1"],
    dec: 0,
    edited: 1,
    title: T("Change one line"),
    body: T(
      ["Line 2 now reads <code>b = a.copy()</code>, and the program starts over.", "Line 1 runs again: a fresh list holding 1 and 2, named <code>a</code>."],
      ["The second line now reads <code>List&lt;Integer&gt; b = new ArrayList&lt;&gt;(a);</code>, and the program starts over.", "The first line runs again: a fresh ArrayList holding 1 and 2, referenced by <code>a</code>."]
    ),
    next: T("Run b = a.copy()", "Run new ArrayList<>(a)")
  },
  {
    key: "copy",
    phase: 2,
    mode: "copy",
    line: 1,
    pseudo: 1,
    flow: ["n2a", "n2q", "n2c", "n2b"],
    dec: 1,
    title: T("Copy the list"),
    body: T(
      ["<code>a.copy()</code> builds a second list and copies each value to the same index: 1 into index 0, then 2 into index 1. b refers to the new list.", "Count again: 2 names, 2 lists."],
      ["<code>new ArrayList&lt;&gt;(a)</code> builds a second ArrayList and copies each element to the same index: 1 into index 0, then 2 into index 1. b refers to the new list.", "Count again: 2 variables, 2 lists."]
    ),
    term: T(
      "<b>Shallow copy:</b> a new outer list that holds the same values as the original.",
      "<b>Copy constructor:</b> <code>new ArrayList&lt;&gt;(a)</code> makes a separate list with a’s elements. Like Python’s <code>copy()</code>, it is a shallow copy."
    ),
    next: T("Append 3 through b", "Add 3 through b")
  },
  {
    key: "append2",
    phase: 2,
    mode: "copy",
    line: 2,
    pseudo: 2,
    flow: ["n3"],
    dec: 2,
    title: T("Append through b again", "Add through b again"),
    body: T(
      ["Python follows <code>b</code> to list #2 and adds 3 at index 2. Look at which list grew."],
      ["<code>b.add(3)</code> follows b’s reference to ArrayList #2 and adds 3 at index 2. Look at which list grew."]
    ),
    next: T("Predict print(a)", "Predict the output")
  },
  {
    key: "predict2",
    phase: 2,
    mode: "copy",
    line: 3,
    pseudo: 3,
    flow: ["n4"],
    dec: 2,
    title: T("Predict again"),
    body: T(["Same last line, new situation. Follow the arrow from <code>a</code>."], ["Same last line, new situation. Follow a’s reference."]),
    predict: {
      q: T("What will print(a) display now?", "What will System.out.println(a) display now?"),
      right: 0,
      opts: () => ["[1, 2]", "[1, 2, 3]"],
      fb: T(
        [
          "Right. a still refers to list #1, which never received the 3.",
          "Not this time. The 3 went into list #2, the one b refers to. a’s arrow lands on list #1, which still holds [1, 2]."
        ],
        [
          "Right. a still refers to ArrayList #1, which never received the 3.",
          "Not this time. The 3 went into ArrayList #2, the one b refers to. a’s reference lands on ArrayList #1, which still holds [1, 2]."
        ]
      )
    },
    next: T("Reveal print(a)", "Reveal the output")
  },
  {
    key: "reveal2",
    phase: 2,
    mode: "copy",
    line: 3,
    pseudo: 3,
    flow: ["n4", "end"],
    dec: 3,
    title: T("Reveal"),
    body: T(
      ["Python follows <code>a</code> to list #1 and prints <code>[1, 2]</code>.", "The 3 went into b’s own list, so a’s list never changed."],
      ["Java follows a’s reference to ArrayList #1 and prints <code>[1, 2]</code>.", "The 3 went into b’s own list, so a’s list never changed."]
    ),
    next: T("Compare both runs")
  },
  {
    key: "recap",
    phase: 3,
    mode: "both",
    line: -1,
    pseudo: -1,
    flow: ["end"],
    dec: 4,
    title: T("What you learned"),
    body: T(
      ["In run 1, <code>b = a</code> gave one list two names, so the 3 appended through b showed up in <code>print(a)</code>: [1, 2, 3].", "In run 2, <code>a.copy()</code> made a separate outer list, so a stayed [1, 2]. Assignment adds a name. Copying adds a list."],
      ["In run 1, <code>b = a</code> copied a reference, so both variables pointed to one ArrayList and printing a showed [1, 2, 3].", "In run 2, <code>new ArrayList&lt;&gt;(a)</code> made a second list, so a stayed [1, 2]. Assigning a reference adds an arrow. Copying adds an object."]
    ),
    predict: {
      check: true,
      right: 1,
      opts: () => ["[5]", "[5, 6]"],
      fb: T(
        [
          "Not quite. Find the step that decides it: y = x makes no new list. x and y share one list, so the 6 appended through x shows through y: [5, 6].",
          "Right. The deciding step is y = x: no new list was made, so the 6 appended through x shows through y."
        ],
        [
          "Not quite. Find the step that decides it: y = x copies a reference, not the list. x and y share one ArrayList, so the 6 shows through y: [5, 6].",
          "Right. The deciding step is y = x: it copies a reference, so the 6 added through x shows through y."
        ]
      )
    },
    next: T("Next lesson", "Finish lesson")
  }
];
var GUIDE = {
  start: { look: T("The code panel, with line numbers. Nothing exists on the canvas yet."), sum: T("Read the program.") },
  create: { look: T("The new list on the right, and the arrow from a to it.", "The new ArrayList on the right, and the arrow from a to it."), sum: T("a = [1, 2] made one list named a.", "a got a reference to a new ArrayList [1, 2].") },
  assign: { look: T("Two arrows now end at the same list. Count the arrows, then the lists."), sum: T("b = a gave the same list a second name.", "b = a copied the reference, not the list.") },
  append: { look: T("The tile 3 travels along b’s arrow into a new slot, index 2."), sum: T("Through b, 3 was appended to the shared list.", "Through b, 3 was added to the shared list.") },
  predict: { look: T("Start at a and follow its arrow. Which list does it reach, and what is in it?"), sum: T("You predicted print(a).", "You predicted the output.") },
  reveal: { look: T("a’s arrow lights up and the list’s contents travel to the output."), sum: T("print(a) showed [1, 2, 3].", "println(a) showed [1, 2, 3].") },
  change: { look: T("Line 2 in the code panel is marked as edited. The scene restarts.", "The second line in the code panel is marked as edited. The scene restarts."), sum: T("You changed b = a to b = a.copy().", "You changed b = a to new ArrayList<>(a).") },
  copy: { look: T("Each value travels from list #1 to the same index in list #2, one at a time.", "Each value travels from ArrayList #1 to the same index in ArrayList #2, one at a time."), sum: T("The copy made list #2, and b points to it.", "The copy made ArrayList #2, and b points to it.") },
  append2: { look: T("Only the list at the end of b’s arrow grows."), sum: T("3 went into list #2 only.", "3 went into ArrayList #2 only.") },
  predict2: { look: T("Follow a’s arrow again. Did that list change?"), sum: T("You predicted print(a) again.", "You predicted the output again.") },
  reveal2: { look: T("The output shows a’s list, which still holds 1 and 2."), sum: T("print(a) showed [1, 2].", "println(a) showed [1, 2].") },
  recap: { look: T("Left: one list, two arrows. Right: two lists, one arrow each."), sum: T("Compared both runs.") }
};

// src/js/05-explain.js
import { esc } from "lr-shell";
function vtxt(v, heap) {
  if (!v) return "?";
  if (v.p !== void 0) return v.p;
  const o = heap[v.r];
  return o ? o.label : "?";
}
function objTxt(o, heap) {
  if (!o) return "?";
  const f = (x) => x ? x.p !== void 0 ? x.p : heap[x.r] ? heap[x.r].label : "?" : "?";
  if (o.items) return (o.kind === "tuple" ? "(" : o.kind === "set" ? "{" : "[") + o.items.map(f).join(", ") + (o.kind === "tuple" ? o.items.length === 1 ? ",)" : ")" : o.kind === "set" ? "}" : "]");
  if (o.kind === "class") return o.label + "(" + (o.entries || []).filter((e) => !e[1].fn).map(([k, x]) => k + "=" + f(x)).join(", ") + ")";
  if (o.entries) return (o.kind === "obj" ? o.label.split(" ")[0] + "(" : "{") + o.entries.map(([k, x]) => o.kind === "obj" ? k + "=" + f(x) : k + ": " + f(x)).join(", ") + (o.kind === "obj" ? ")" : "}");
  return o.label;
}
function code$(s) {
  return "<code>" + esc(s.trim()) + "</code>";
}
function explainStep(T2, i) {
  const src = T2.src, cur = T2.steps[i], prev = T2.steps[i - 1];
  const items = [];
  if (!prev) {
    return { items: [{ k: "flow", h: "Nothing has run yet. Python starts at the top of the file." }] };
  }
  const pl = prev.line, ptxt = (src[pl - 1] || "").trim();
  if (cur.out.length > prev.out.length) {
    const added = cur.out.slice(prev.out.length).replace(/\n$/, "");
    items.push({ k: "out", h: `Printed ${code$(added || " ")} to the output.` });
  }
  const pf = prev.frames, cf = cur.frames;
  if (/^(from\s+\S+\s+)?import\b/.test(ptxt)) items.push({ k: "flow", h: `Imported ${code$(ptxt.replace(/^from\s+(\S+)\s+import\s+/, "").trim())}${/^from/.test(ptxt) ? " from the " + code$(ptxt.split(/\s+/)[1]) + " module" : ""}. Imported names are ready to use, and stay hidden in the diagram.` });
  if (cf.length > pf.length) {
    const f = cf[cf.length - 1];
    const args = f.vars.map(([n, v]) => n + " = " + vtxt(v, cur.heap)).join(", ");
    let note = "";
    const selfv = f.vars.find(([n]) => n === "self");
    if (selfv && selfv[1].r && cur.heap[selfv[1].r] && f.fn && f.name.includes(".")) {
      const objCls = cur.heap[selfv[1].r].cname, defCls = f.name.split(".")[0];
      if (objCls && defCls !== objCls) note = ` ${code$(objCls)} does not define ${code$(f.name.split(".")[1].replace("()", ""))} itself, so Python used the one it inherits from ${code$(defCls)}.`;
      else if (objCls) note = ` Python found this method in ${code$(objCls)} itself.`;
    }
    items.push({ k: "flow", h: `Called ${code$(f.name.replace("()", ""))}. Python made a new frame for it${args ? " with " + code$(args) : ""}.${note}` });
  } else if (cf.length < pf.length) {
    const gone = pf.slice(cf.length).map((f) => f.name).reverse();
    items.push({ k: "flow", h: `${gone.map(code$).join(" and then ")} finished. ${gone.length > 1 ? "Their frames" : "Its frame"} and local names are gone.` });
  }
  const depth = Math.min(pf.length, cf.length);
  for (let d = 0; d < depth; d++) {
    const pv = new Map(pf[d].vars), where = d === 0 ? "" : ` in ${code$(cf[d].name)}`;
    cf[d].vars.forEach(([n, v]) => {
      const old = pv.get(n);
      if (v.fn && !old) {
        items.push({ k: "name", h: `Defined ${code$(v.p.replace(/^(function|class) /, ""))}. ${v.p.startsWith("class") ? "Its methods are ready to use." : "Its body runs only when it is called."}` });
        return;
      }
      if (!old && v.r && cur.heap[v.r] && cur.heap[v.r].kind === "class") {
        const co2 = cur.heap[v.r], meths = co2.entries.filter((e) => e[1].fn).map((e) => e[0]), attrs = co2.entries.filter((e) => !e[1].fn).map((e) => e[0] + " = " + vtxt(e[1], cur.heap));
        const base = co2.base && cur.heap[co2.base.r] ? cur.heap[co2.base.r].name : null;
        items.push({ k: "name", h: `Defined ${code$("class " + co2.name)}${base ? ", a subclass of " + code$(base) + ". It inherits every method it does not define itself" : ""}. ${meths.length ? "Methods: " + code$(meths.join(", ")) + ". " : ""}${attrs.length ? "Class attributes, shared by every object: " + code$(attrs.join(", ")) + ". " : ""}No object exists yet: a class is a blueprint.` });
        return;
      }
      if (!old) {
        if (v.r) {
          const other = [];
          cur.frames.forEach((fr) => fr.vars.forEach(([on, ov]) => {
            if (ov.r === v.r && on !== n) other.push(on);
          }));
          const existed = prev.heap[v.r] && other.length > 0;
          if (!existed && prev.heap[v.r]) {
            items.push({ k: "name", h: `${code$(n)}${where} now refers to ${cur.heap[v.r].label}, the ${cur.heap[v.r].kind === "obj" ? "object" : cur.heap[v.r].kind} that was just built: ${code$(objTxt(cur.heap[v.r], cur.heap))}.` });
            return;
          }
          if (existed) {
            items.push({ k: "name", h: `${code$(n)}${where} now refers to the same ${cur.heap[v.r].kind === "obj" ? "object" : cur.heap[v.r].kind} as ${code$(other.join(", "))} (${cur.heap[v.r].label}). No copy was made: count the arrows into it.` });
          } else items.push({ k: "name", h: `Created ${cur.heap[v.r].label} holding ${code$(objTxt(cur.heap[v.r], cur.heap))} and named it ${code$(n)}${where}.` });
        } else items.push({ k: "name", nm: n, h: `Created ${code$(n)}${where} with the value ${code$(v.p)}.` });
      } else if (old.r !== v.r || old.p !== v.p) {
        if (v.r && old.r) items.push({ k: "name", h: `${code$(n)}${where} now refers to ${cur.heap[v.r].label} instead of ${prev.heap[old.r] ? prev.heap[old.r].label : "its old object"}.` });
        else items.push({ k: "name", r: 2, nm: n, h: `${code$(n)}${where} changed from ${code$(vtxt(old, prev.heap))} to ${code$(vtxt(v, cur.heap))}.` });
      }
    });
  }
  Object.values(cur.heap).forEach((o) => {
    const po = prev.heap[o.id];
    if (!po) return;
    const a = objTxt(po, prev.heap), b = objTxt(o, cur.heap);
    if (a !== b && (o.kind === "obj" || o.kind === "class") && po.entries) {
      const pm = new Map(po.entries);
      o.entries.forEach(([k2, x]) => {
        const old2 = pm.get(k2);
        if (x.fn) return;
        if (!old2) items.push({ k: "name", r: 0, h: `${o.label} got a new attribute ${code$(k2 + " = " + vtxt(x, cur.heap))}.` });
        else if (old2.p !== x.p || old2.r !== x.r) items.push({ k: "name", r: 0, h: `${o.kind === "class" ? "The class attribute" : o.label + "’s attribute"} ${code$(k2)} changed from ${code$(vtxt(old2, prev.heap))} to ${code$(vtxt(x, cur.heap))}.${o.kind === "class" ? " Every object of the class sees the new value." : ""}` });
      });
      return;
    }
    if (a !== b) {
      const holders = [];
      cur.frames.forEach((fr) => fr.vars.forEach(([n, v]) => {
        if (v.r === o.id) holders.push(n);
      }));
      items.push({ k: "name", r: 0, h: `${o.label} changed from ${code$(a)} to ${code$(b)}.` + (holders.length > 1 ? ` Every name that refers to it sees the change: ${code$(holders.join(", "))}.` : "") });
    }
  });
  const m = ptxt.match(/^(if|elif|while)\s+(.+):$/);
  const sameFrame = cf.length === pf.length;
  if (m && sameFrame && cur.line != null) {
    const ind = (src[pl - 1] || "").search(/\S/);
    let body = pl;
    while (body < src.length && !(src[body] || "").trim()) body++;
    const bodyLine = body + 1;
    const entered = cur.line === bodyLine && (src[body] || "").search(/\S/) > ind;
    if (m[1] === "while") items.push({ k: "flow", h: entered ? `The loop condition ${code$(m[2])} is True, so the loop body runs again.` : `The loop condition ${code$(m[2])} is False, so the loop ends.` });
    else items.push({ k: "flow", h: entered ? `The condition ${code$(m[2])} is True, so Python runs the indented block.` : `The condition ${code$(m[2])} is False, so Python skips the indented block.` });
  }
  const fm = ptxt.match(/^for\s+(.+?)\s+in\s+(.+):$/);
  if (fm && sameFrame && cur.line != null) {
    const ind = (src[pl - 1] || "").search(/\S/);
    const inBody = cur.line > pl && (src[cur.line - 1] || "").search(/\S/) > ind;
    if (!inBody) items.push({ k: "flow", h: `No items are left in ${code$(fm[2])}, so the loop ends.` });
    else {
      const v = cf[cf.length - 1].vars.find(([n]) => n === fm[1]);
      items.push({ k: "flow", drop: fm[1], h: `The loop takes the next item from ${code$(fm[2])}: ${code$(fm[1] + " = " + (v ? vtxt(v[1], cur.heap) : "?"))}.` });
    }
  }
  if (sameFrame && cur.line != null && pl != null && !fm) {
    const indentOf = (l) => (src[l - 1] || "").search(/\S/);
    for (let h0 = pl - 1; h0 >= 1; h0--) {
      const hm = (src[h0 - 1] || "").match(/^\s*(for|while)\s+(.+):\s*$/);
      if (!hm) continue;
      const hi = indentOf(h0);
      let b1 = h0;
      for (let l = h0 + 1; l <= src.length; l++) {
        const t = src[l - 1] || "";
        if (!t.trim()) continue;
        if (t.search(/\S/) <= hi) break;
        b1 = l;
      }
      if (pl > b1) continue;
      const inBody = cur.line > h0 && cur.line <= b1;
      if (hm[1] === "for") {
        const fm2 = hm[2].match(/^(.+?)\s+in\s+(.+)$/);
        if (inBody && cur.line <= pl) {
          const v = fm2 && cf[cf.length - 1].vars.find(([n]) => n === fm2[1]);
          items.push({ k: "flow", r: 3, drop: v ? fm2[1] : null, h: `Back to the top of the loop. It takes the next item${fm2 ? " from " + code$(fm2[2]) : ""}${v ? ": " + code$(fm2[1] + " = " + vtxt(v[1], cur.heap)) : ""}.` });
        } else if (!inBody && cur.line !== h0) items.push({ k: "flow", h: `No items are left${fm2 ? " in " + code$(fm2[2]) : ""}, so the loop ends and Python continues after it.` });
      } else if (!inBody && cur.line !== h0) items.push({ k: "flow", h: `The loop is over, so Python continues after it.` });
      break;
    }
  }
  if (/^return\b/.test(ptxt) && cf.length < pf.length) {
    items.push({ k: "flow", h: `${code$(ptxt)} sends a value back to the line that made the call.` });
  }
  const dropNames = items.filter((x) => x.drop).map((x) => x.drop);
  const rank = (x) => x.r !== void 0 ? x.r : x.k === "out" ? 0 : x.k === "flow" ? 1 : 2;
  const kept = items.filter((x) => !(x.nm && dropNames.includes(x.nm)));
  kept.sort((a, b) => rank(a) - rank(b));
  items.length = 0;
  items.push(...kept);
  if (cur.error) items.push({ k: "err", h: `${esc(cur.error)}` });
  if (!items.length) items.push({ k: "flow", h: `Line ${pl} ran: ${code$(ptxt)}. No names or objects changed.` });
  return { items, ran: pl, ranTxt: ptxt };
}

// src/js/06-memory-view.js
import { $, RM, esc as esc2 } from "lr-shell";
function reach(snapS) {
  const level = {};
  let q = [];
  snapS.frames.forEach((f) => f.vars.forEach(([, v]) => {
    if (v && v.r && level[v.r] === void 0) {
      level[v.r] = 1;
      q.push(v.r);
    }
  }));
  while (q.length) {
    const nq = [];
    q.forEach((id) => {
      const o = snapS.heap[id];
      const kids = (o.items || []).concat((o.entries || []).map((e) => e[1]), o.cls ? [o.cls] : [], o.base ? [o.base] : []);
      kids.forEach((k) => {
        if (k && k.r && level[k.r] === void 0) {
          level[k.r] = level[id] + 1;
          nq.push(k.r);
        }
      });
    });
    q = nq;
  }
  return Object.keys(level).map(Number).sort((a, b) => a - b).map((id) => Object.assign({ lvl: level[id] }, snapS.heap[id]));
}
var _mctx = document.createElement("canvas").getContext("2d");
var _mono = null;
function textW(t, wt, px) {
  if (!_mono) _mono = getComputedStyle(document.documentElement).getPropertyValue("--f-mono").trim() || "monospace";
  _mctx.font = `${wt} ${px}px ${_mono}`;
  return Math.ceil(_mctx.measureText(String(t)).width);
}
function fitText(t, max, wt, px) {
  t = String(t);
  if (textW(t, wt, px) <= max) return t;
  let lo = 0, hi = t.length;
  while (lo < hi) {
    const m = lo + hi + 1 >> 1;
    if (textW(t.slice(0, m) + "…", wt, px) <= max) lo = m;
    else hi = m - 1;
  }
  return t.slice(0, lo) + "…";
}
function renderMem() {
  if (pr.trace) renderMemInto($("#pr-canvas"), pr.trace, pr.i);
}
function renderMemInto(cv, T2, idx) {
  const cur = T2.steps[idx], prev = T2.steps[idx - 1];
  const cellPos = {}, objBase = {}, varPos = {};
  const stacked = cv.clientWidth > 0 && cv.clientWidth < 560;
  const ROW = 36, CW2 = 50, CHH = 40, PER = 6, FX = 14;
  let nameW = 64, valW = 110;
  cur.frames.forEach((f) => {
    nameW = Math.max(nameW, textW(f.name, 700, 13) - 40);
    f.vars.forEach(([n, v]) => {
      nameW = Math.max(nameW, textW(n, 600, 14));
      if (v.r === void 0) valW = Math.max(valW, textW(short(v.p, 40), v.fn ? 500 : 600, v.fn ? 12 : 13) + 20);
    });
  });
  nameW = Math.min(nameW, stacked ? 120 : 170);
  valW = Math.min(valW, stacked ? 170 : 230);
  const NX2 = 14, VX = NX2 + nameW + 14;
  const FW = Math.max(stacked ? 300 : 240, VX + valW + 14);
  let OX = FX + FW + 66;
  let h = "", y = 14, frameEnds = [];
  const anchors = {};
  const links = [];
  const pvMap = {};
  if (prev) prev.frames.forEach((f, d) => f.vars.forEach(([n, v]) => pvMap[d + ":" + n] = v.r !== void 0 ? "r" + v.r : "p" + v.p));
  cur.frames.forEach((f, d) => {
    const top = d === cur.frames.length - 1 && cur.frames.length > 1;
    const H2 = 34 + Math.max(1, f.vars.length) * ROW + 8;
    const isNew = prev && d >= prev.frames.length;
    h += `<g class="${isNew ? "pnew" : ""}"><rect class="frame-box${top ? " top" : ""}" x="${FX}" y="${y}" width="${FW}" height="${H2}" rx="10"/><text class="frame-title" x="${FX + 12}" y="${y + 21}">${esc2(f.name)}</text>`;
    if (d > 0) h += `<text class="frame-sub" x="${FX + FW - 12}" y="${y + 21}" text-anchor="end">local names</text>`;
    if (!f.vars.length) h += `<text class="frame-sub" x="${FX + 12}" y="${y + 50}">no names yet</text>`;
    f.vars.forEach(([n, v], k) => {
      const ry = y + 34 + k * ROW;
      const key = d + ":" + n, now = v.r !== void 0 ? "r" + v.r : "p" + v.p;
      const chg = prev && pvMap[key] !== now;
      h += `<text class="vname" x="${FX + NX2}" y="${ry + 22}">${esc2(fitText(n, nameW, 600, 14))}<title>${esc2(n)}</title></text>`;
      const cw = FW - VX - 14;
      varPos[n] = { x: FX + VX, y: ry + 4, w: cw, h: ROW - 8 };
      h += `<rect class="vcell${chg ? " chg pchg" : ""}" x="${FX + VX}" y="${ry + 4}" width="${cw}" height="${ROW - 8}" rx="6"/>`;
      if (v.r !== void 0) {
        h += `<circle class="refdot" cx="${FX + FW - 26}" cy="${ry + ROW / 2}" r="5"/>`;
        links.push({ x: FX + FW - 26, y: ry + ROW / 2, to: v.r, chg });
      } else h += `<text class="vtext${v.fn ? " fn" : ""}" x="${FX + VX + 9}" y="${ry + 22}">${esc2(fitText(String(v.p), cw - 18, v.fn ? 500 : 600, v.fn ? 12 : 13))}<title>${esc2(v.p)}</title></text>`;
    });
    h += `</g>`;
    y += H2 + 14;
  });
  let leftH = y;
  if (stacked) OX = FX + 10;
  const objs = reach(cur);
  const colY = {}, colX = { 1: OX };
  const widthOf = (o) => o.items ? Math.max(2, Math.min(PER, o.items.length)) * (CW2 + 4) : 220;
  const maxLvl = objs.reduce((m, o) => Math.max(m, o.lvl), 1);
  for (let l = 2; l <= maxLvl; l++) {
    const prevW = objs.filter((o) => o.lvl === l - 1).reduce((m, o) => Math.max(m, widthOf(o)), 100);
    colX[l] = stacked ? OX : colX[l - 1] + prevW + 70;
  }
  let oy = 14, maxOy = 14;
  const nonCls = objs.filter((o) => o.kind !== "class");
  let classX = stacked ? OX : Math.max(OX, ...nonCls.map((o) => colX[o.lvl] + widthOf(o) + 100));
  const clsBelow = !stacked && classX + 240 > 960;
  if (clsBelow) classX = colX[2] || OX;
  objs.sort((a, b) => (a.kind === "class") - (b.kind === "class") || a.id - b.id);
  const objR = {};
  const fmtCell = (x) => x ? x.p !== void 0 ? short(x.p, 6) : "" : "";
  objs.forEach((o) => {
    const isCls = o.kind === "class";
    const OX2 = isCls ? classX : colX[o.lvl];
    oy = stacked ? colY.all || leftH + 24 : isCls ? colY.cls || (clsBelow ? maxOy + 16 : 14) : colY[o.lvl] || 14;
    const isNew = prev && !prev.heap[o.id];
    const pobj = prev && prev.heap[o.id];
    let g = "", H2;
    if (o.items) {
      const n = o.items.length, rows = Math.max(1, Math.ceil(n / PER)), T0 = 40;
      H2 = T0 + rows * (CHH + 20);
      objBase[o.id] = { OX: OX2, y0: oy + T0, n };
      g += `<text class="obj-label" x="${OX2}" y="${oy + 12}">${esc2(o.label)}</text>`;
      if (!n) g += `<rect class="obox" x="${OX2}" y="${oy + T0}" width="${CW2 * 2}" height="${CHH}" rx="8"/><text class="oidx" x="${OX2 + CW2}" y="${oy + T0 + CHH / 2 + 4}">empty</text>`;
      o.items.forEach((x, k) => {
        const cx = OX2 + k % PER * (CW2 + 4), cy = oy + T0 + Math.floor(k / PER) * (CHH + 20);
        const px = pobj && pobj.items ? pobj.items[k] : void 0;
        const chg = prev && (!px || px.p !== x.p || px.r !== x.r);
        (cellPos[o.id] = cellPos[o.id] || {})[k] = { x: cx, y: cy };
        g += `<rect class="ocell${chg && !isNew ? " chg pchg" : ""}${!px && pobj && !isNew ? " pnew" : ""}" x="${cx}" y="${cy}" width="${CW2}" height="${CHH}" rx="7"/>`;
        if (x && x.r !== void 0) {
          g += `<circle class="refdot" cx="${cx + CW2 / 2}" cy="${cy + CHH / 2}" r="5"/>`;
          links.push({ x: cx + CW2 / 2, y: cy + CHH / 2, to: x.r, inner: true });
        } else g += `<text class="otext" x="${cx + CW2 / 2}" y="${cy + CHH / 2}">${esc2(fmtCell(x))}</text>`;
        if (o.kind !== "set") g += `<text class="oidx" x="${cx + CW2 / 2}" y="${cy + CHH + 13}">[${k}]</text>`;
      });
      anchors[o.id] = stacked ? { x: OX2 + CW2 / 2, y: oy + T0 - 6, top: true } : { x: OX2 - 6, y: oy + T0 + CHH / 2 };
    } else {
      g += `<text class="obj-label${isCls ? " cls" : ""}" x="${OX2}" y="${oy + 12}">${esc2(o.label)}</text>`;
      const ents = o.entries || [];
      const RH = 32, W2 = 220;
      H2 = 20 + Math.max(1, ents.length) * RH + 6;
      g += `<rect class="obox${isCls ? " clsbox" : ""}" x="${OX2}" y="${oy + 20}" width="${W2}" height="${Math.max(1, ents.length) * RH}" rx="8"/>`;
      objR[o.id] = { x: OX2, y: oy + 20 + 14 };
      if (o.cls && !stacked) links.push({ x: OX2 + W2, y: oy + 30, to: o.cls.r, lab: "instance of" });
      if (o.base) links.push({ x: OX2, y: oy + 20 + Math.max(1, ents.length) * RH - 10, to: o.base.r, lab: "inherits from", same: true });
      if (!ents.length) g += `<text class="oidx" x="${OX2 + W2 / 2}" y="${oy + 40}">empty</text>`;
      ents.forEach(([k, x], r) => {
        const ry = oy + 20 + r * RH;
        const pe = pobj && pobj.entries ? pobj.entries.find((e) => e[0] === k) : null;
        const chg = prev && !isNew && (!pe || pe[1].p !== x.p || pe[1].r !== x.r);
        g += `<text class="okey" x="${OX2 + 12}" y="${ry + 21}">${esc2(fitText(String(k), 88, 600, 13))}<title>${esc2(k)}</title></text>`;
        g += `<rect class="ocell${chg ? " chg pchg" : ""}" x="${OX2 + 108}" y="${ry + 4}" width="${W2 - 116}" height="${RH - 8}" rx="6"/>`;
        if (x.r !== void 0) {
          g += `<circle class="refdot" cx="${OX2 + W2 - 22}" cy="${ry + RH / 2}" r="5"/>`;
          links.push({ x: OX2 + W2 - 22, y: ry + RH / 2, to: x.r, inner: true });
        } else g += `<text class="vtext${x.fn ? " fn" : ""}" x="${OX2 + 114}" y="${ry + 21}">${esc2(fitText(String(x.p), W2 - 132, x.fn ? 500 : 600, x.fn ? 12 : 13))}<title>${esc2(x.p)}</title></text>`;
      });
      anchors[o.id] = stacked ? { x: OX2 + 40, y: oy + 18, top: true } : { x: OX2 - 6, y: oy + 36 };
    }
    h += `<g class="${isNew ? "pnew" : ""}">${g}</g>`;
    if (isCls) colY.cls = oy + H2 + 30;
    else colY[o.lvl] = oy + H2 + 22;
    colY.all = oy + H2 + 22;
    maxOy = Math.max(maxOy, oy + H2 + 22);
  });
  oy = maxOy;
  const W = stacked ? Math.max(FX + FW + 20, ...objs.map((o) => colX[o.lvl] + widthOf(o) + 20)) : Math.max(720, ...objs.map((o) => (o.kind === "class" ? classX : colX[o.lvl]) + widthOf(o) + 20));
  let arrows = "";
  links.forEach((L2) => {
    const a = anchors[L2.to];
    if (!a) return;
    let d;
    if (L2.lab) {
      const R2 = L2.same ? objR[L2.to] : null;
      if (R2) {
        d = `M${L2.x},${L2.y} C${L2.x - 50},${L2.y} ${R2.x - 50},${R2.y} ${R2.x - 4},${R2.y}`;
        arrows += `<path class="pconn rel" d="${d}" marker-end="url(#pah)"/><text class="rel-t" x="${L2.x - 44}" y="${(L2.y + R2.y) / 2}" text-anchor="end">${L2.lab}</text>`;
        return;
      }
      const k = Math.max(40, (a.x - L2.x) * 0.5);
      d = `M${L2.x},${L2.y} C${L2.x + k},${L2.y} ${a.x - k},${a.y} ${a.x},${a.y}`;
      arrows += `<path class="pconn rel" d="${d}" marker-end="url(#pah)"/><text class="rel-t" x="${(L2.x + a.x) / 2}" y="${(L2.y + a.y) / 2 - 6}" text-anchor="middle">${L2.lab}</text>`;
      return;
    }
    if (a.top) {
      d = `M${L2.x},${L2.y} C${L2.x + 70},${L2.y} ${a.x},${a.y - 70} ${a.x},${a.y}`;
    } else if (L2.inner) {
      const lift = 34 + Math.min(60, Math.abs(a.x - L2.x) * 0.12);
      d = `M${L2.x},${L2.y} C${L2.x},${L2.y - lift} ${a.x - 50},${a.y - lift * 0.6} ${a.x},${a.y}`;
    } else {
      const k = Math.max(40, (a.x - L2.x) * 0.5);
      d = `M${L2.x},${L2.y} C${L2.x + k},${L2.y} ${a.x - k},${a.y} ${a.x},${a.y}`;
    }
    arrows += `<path class="pconn${L2.chg ? " new" : ""}" d="${d}" marker-end="url(#pah)"/>`;
  });
  const lineTxt = ((cur.error ? T2.src[(cur.line || 1) - 1] : prev && prev.line ? T2.src[prev.line - 1] : "") || "").replace(/#.*$/, "");
  const lookup = (name) => {
    for (let d = cur.frames.length - 1; d >= 0; d--) {
      const e = cur.frames[d].vars.find(([n]) => n === name);
      if (e) return e[1];
    }
    return null;
  };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let over = "", travel = null, mm;
  const travels = [];
  const sliceRe = /(\w+)\[(-?\d*):(-?\d*)\]/g;
  while (mm = sliceRe.exec(lineTxt)) {
    const v = lookup(mm[1]);
    if (!v || v.r === void 0 || !objBase[v.r] || !cellPos[v.r]) continue;
    const B = objBase[v.r], n = B.n;
    let a = mm[2] === "" ? 0 : +mm[2], b = mm[3] === "" ? n : +mm[3];
    if (a < 0) a += n;
    if (b < 0) b += n;
    a = clamp(a, 0, n);
    b = clamp(b, 0, n);
    for (let k = a; k < b && k < n; k++) {
      const c = cellPos[v.r][k];
      if (c) over += `<rect class="focus" x="${c.x - 3}" y="${c.y - 3}" width="${CW2 + 6}" height="${CHH + 6}" rx="9"/>`;
    }
    const barX = (k) => B.OX + k * (CW2 + 4) - 2;
    const sm = lineTxt.match(/^\s*(\w+)\s*=\s*\w+\[[^\]]*\]\s*$/);
    const tv = sm && lookup(sm[1]);
    if (tv && tv.r !== void 0 && tv.r !== v.r && cellPos[tv.r]) {
      let j = 0;
      for (let k = a; k < b && k < n; k++, j++) {
        const c = cellPos[v.r][k], t = cellPos[tv.r][j];
        if (c && t) travels.push({ from: { x: c.x + CW2 / 2, y: c.y + CHH / 2 }, to: { x: t.x + CW2 / 2, y: t.y + CHH / 2 }, text: (cur.heap[v.r].items[k] || {}).p || "", delay: j * 350 });
      }
    }
    if (n <= PER) {
      over += `<line class="bound" x1="${barX(a)}" y1="${B.y0 - 14}" x2="${barX(a)}" y2="${B.y0 + CHH + 18}"/><text class="bound-t" x="${barX(a) + 4}" y="${B.y0 - 6}">start ${a}</text>`;
      over += `<line class="bound end" x1="${barX(b)}" y1="${B.y0 - 14}" x2="${barX(b)}" y2="${B.y0 + CHH + 18}"/><text class="bound-t end" x="${barX(b)}" y="${B.y0 + CHH + 32}" text-anchor="middle">stop ${b} (left out)</text>`;
    }
  }
  const idxRe = /(\w+)\[(-?\d+)\]/g;
  while (mm = idxRe.exec(lineTxt)) {
    const v = lookup(mm[1]);
    if (!v || v.r === void 0 || !objBase[v.r]) continue;
    const B = objBase[v.r], n = B.n, k0 = +mm[2], k = k0 < 0 ? k0 + n : k0;
    if (k >= 0 && k < n && cellPos[v.r] && cellPos[v.r][k]) {
      const c = cellPos[v.r][k];
      over += `<rect class="focus" x="${c.x - 3}" y="${c.y - 3}" width="${CW2 + 6}" height="${CHH + 6}" rx="9"/><path class="pointer" d="M${c.x + CW2 / 2 - 7},${c.y - 22} L${c.x + CW2 / 2 + 7},${c.y - 22} L${c.x + CW2 / 2},${c.y - 10} Z"/><text class="bound-t" x="${c.x + CW2 / 2 + 11}" y="${c.y - 12}">${esc2(mm[1] + "[" + mm[2] + "]")}</text>`;
      const am = lineTxt.match(new RegExp("^\\s*(\\w+)\\s*=\\s*" + mm[1] + "\\[" + mm[2].replace("-", "\\-") + "\\]\\s*$"));
      if (am && varPos[am[1]]) travel = { from: { x: c.x + CW2 / 2, y: c.y + CHH / 2 }, to: { x: varPos[am[1]].x + 40, y: varPos[am[1]].y + varPos[am[1]].h / 2 }, text: (cur.heap[v.r].items[k] || {}).p || "" };
    } else if (n < PER * 2) {
      const gx = B.OX + (k >= n ? k : n) * (CW2 + 4), gy = B.y0;
      if (k >= n && k < PER) over += `<rect class="ghost" x="${gx}" y="${gy}" width="${CW2}" height="${CHH}" rx="7"/><text class="ghost-t" x="${gx + CW2 / 2}" y="${gy + CHH / 2 + 4}" text-anchor="middle">?</text><text class="bound-t end" x="${gx + CW2 / 2}" y="${gy + CHH + 14}" text-anchor="middle">no [${k}]</text>`;
    }
  }
  const H = Math.max(leftH, oy, 240);
  cv.innerHTML = `<svg style="min-width:${Math.round(W * 0.72)}px" viewBox="0 0 ${W} ${H}" role="img" aria-label="Names and objects at this step"><defs><marker id="pah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="arrowhead" d="M0,0 L10,5 L0,10 z"/></marker></defs>${arrows}${h}${over}</svg>`;
  if (travel) travels.push(travel);
  if (!RM) travels.forEach((tr) => {
    const svg = cv.querySelector("svg"), ns = "http://www.w3.org/2000/svg", g = document.createElementNS(ns, "g");
    const w = Math.max(34, 12 + tr.text.length * 9);
    g.setAttribute("class", "chip-fly");
    g.innerHTML = `<rect x="${tr.from.x - w / 2}" y="${tr.from.y - 15}" width="${w}" height="30" rx="7"/><text x="${tr.from.x}" y="${tr.from.y}">${esc2(tr.text)}</text>`;
    svg.appendChild(g);
    const dx = tr.to.x - tr.from.x, dy = tr.to.y - tr.from.y;
    const an = g.animate([{ transform: "translate(0,0)", opacity: 0 }, { transform: "translate(0,0)", opacity: 1, offset: 0.15 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 1, offset: 0.85 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: 1100, delay: tr.delay || 0, easing: "cubic-bezier(.3,.7,.2,1)", fill: "both" });
    an.onfinish = () => g.remove();
  });
}

// src/js/10c-tryit.js
import { $ as $8, esc as esc8, lrOn as lrOn2, store as store5 } from "lr-shell";
import { lang as lang5 } from "lr-shell";
import { toast as toast3 } from "lr-shell";

// src/js/07-practice.js
import { $ as $7, esc as esc7, lrEmit as lrEmit2, store as store4 } from "lr-shell";
import { lrMaybe, lrMod } from "lr-shell";
import { lang as lang4, mode as mode3, setMode as setMode4 } from "lr-shell";
import { hl as hl3, toast as toast2 } from "lr-shell";
import { alOpen } from "lr-shell";

// src/js/03-outline-nav.js
import { $ as $4, esc as esc5, store } from "lr-shell";
import { lang as lang2, paused as paused2, running as running2, setPaused, stopAnims as stopAnims2 } from "lr-shell";
import { toast } from "lr-shell";

// src/js/02-alias-lesson.js
import { $ as $2, RM as RM2, esc as esc3 } from "lr-shell";
import { lang, paused, running, stopAnims } from "lr-shell";
import { hl } from "lr-shell";
var step = 0;
function setStep(i) {
  step = i;
}
var answers = {};
var logOpen = false;
var viewIdx = 0;
function tileSVG(listId, i, v, x, y, cw) {
  const w = cw - 10, h = CH;
  return `<g class="tile at" id="tile-${listId}-${i}"><rect class="tdepth" x="${x + 3}" y="${y + 4}" width="${w}" height="${h}" rx="8"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/><text x="${x + w / 2}" y="${y + h / 2}">${v}</text></g>`;
}
function listSVG(l, s) {
  const n = l.values.length, W = n * l.cw + 14;
  let g = `<g class="list" id="list-${l.id}"><g class="frame at"><rect class="slab-depth" x="${l.x - 7 + 6}" y="${l.y - 7 + 7}" width="${W}" height="${CH + 14}" rx="11"/><rect class="slab" x="${l.x - 7}" y="${l.y - 7}" width="${W}" height="${CH + 14}" rx="11"/><text class="list-label" x="${l.x - 4}" y="${l.y - 16}">${esc3(l.label)}</text>`;
  for (let i = 0; i < n; i++) g += `<text class="idx" x="${l.x + i * l.cw + (l.cw - 10) / 2}" y="${l.y + CH + 28}">[${i}]</text>`;
  if (s.newSlot && s.newSlot.list === l.id) {
    const i = s.newSlot.i;
    g += `<rect class="cell-ghost" id="ghost-${l.id}-${i}" x="${l.x + i * l.cw}" y="${l.y}" width="${l.cw - 10}" height="${CH}" rx="8"/>`;
  }
  g += `</g>`;
  l.values.forEach((v, i) => {
    g += tileSVG(l.id, i, v, l.x + i * l.cw, l.y, l.cw);
  });
  return g + `</g>`;
}
function connPath(nm, l) {
  const sx2 = nm.x + 34, sy = nm.y, ex = l.x - 12, ey = l.y + CH / 2;
  const k = Math.max(50, (ex - sx2) * 0.5);
  return `M${sx2},${sy} C${sx2 + k},${sy} ${ex - k},${ey} ${ex},${ey}`;
}
function renderScene() {
  const s = sceneFor(STEPS[step].key, lang), svg = $2("#scene");
  const lists = {};
  s.lists.forEach((l) => lists[l.id] = l);
  let h = `<defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="arrowhead" d="M0,0 L10,5 L0,10 z"/></marker></defs>`;
  if (s.zones) {
    h += `<text class="zone" x="${NX - 34}" y="110">${esc3(L[lang].names)}</text><text class="zone" x="${LX - 7}" y="110">${esc3(L[lang].objects)}</text>`;
  }
  if (s.hint) h += `<text class="hint" x="400" y="290">${esc3(s.hint)}</text>`;
  if (s.divider) h += `<line class="divider" x1="400" y1="80" x2="400" y2="530"/>`;
  s.caps.forEach((c) => {
    h += `<text class="cap" x="${c.x}" y="${c.y}">${esc3(c.t)}</text><text class="capsub" x="${c.x}" y="${c.y + 20}">${esc3(c.sub)}</text>`;
  });
  const half = (x) => x < 400 ? "half-l" : "half-r";
  const groups = {};
  const put = (x, str) => {
    const k = s.divider ? half(x) : "main";
    (groups[k] = groups[k] || []).push(str);
  };
  s.names.forEach((nm) => {
    const l = lists[nm.target];
    if (!l) return;
    const lit = s.lit.includes(nm.id);
    const key = nm.key || nm.id;
    put(nm.x, `<path class="conn${lit ? " lit" : ""}" id="conn-${key}" d="${connPath(nm, l)}" marker-end="url(#ah)"/>` + (lit && !RM2 ? `<path class="flow" d="${connPath(nm, l)}"/>` : ""));
  });
  s.lists.forEach((l) => put(l.x, listSVG(l, s)));
  s.names.forEach((nm) => {
    const lit = s.lit.includes(nm.id), key = nm.key || nm.id;
    put(nm.x, `<g class="tag at${lit ? " lit" : ""}" id="tag-${key}"><rect x="${nm.x - 34}" y="${nm.y - 22}" width="68" height="44" rx="22"/><text x="${nm.x}" y="${nm.y + 1}">${nm.id}</text></g>`);
  });
  const cons = s.consoles || (s.console ? [s.console] : []);
  cons.forEach((c) => {
    put(c.x, `<g class="console"><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="10"/><text class="clabel" x="${c.x + 14}" y="${c.y + 20}">${esc3(c.label)}</text><text class="ctext${c.q ? " q" : ""}" id="ctext" x="${c.x + 14}" y="${c.y + 46}">${esc3(c.text || "")}</text></g>`);
  });
  Object.keys(groups).forEach((k) => {
    h += `<g class="${k} at">${groups[k].join("")}</g>`;
  });
  const narrow = matchMedia("(max-width:760px)").matches;
  svg.setAttribute("viewBox", narrow && !s.divider ? "55 85 700 445" : "0 70 800 470");
  svg.innerHTML = `<desc id="scene-desc">${esc3(describe(s))}</desc>` + h;
  renderOverlay(s);
  return s;
}
function describe(s) {
  if (s.hint) return s.hint;
  const parts = s.lists.map((l) => `${l.label} holds [${l.values.join(", ")}]`);
  const refs = s.names.map((n) => `${n.id} points to ${(s.lists.find((l) => l.id === n.target) || {}).label}`);
  return parts.concat(refs).join(". ") + ".";
}
function renderOverlay(s) {
  const st = STEPS[step], o = $2("#overlay");
  let h = "";
  if (st.line >= 0) {
    const ln = displayLine(st.line);
    h += `<span class="op"><b>Line ${ln}</b>${esc3(L[lang].code[st.mode][st.line].trim())}</span>`;
  }
  if (s.zones && s.names.length) {
    const nw = s.names.length === 1 ? L[lang].nameWord : L[lang].nameWords;
    const lw = s.lists.length === 1 ? "list" : "lists";
    h += `<span class="count"><strong>${s.names.length}</strong> ${nw} · <strong>${s.lists.length}</strong> ${lw}</span>`;
  }
  o.innerHTML = h;
}
function anim(el, frames, opt) {
  if (!el || !el.animate) return null;
  const o = Object.assign({ fill: "backwards", easing: "cubic-bezier(.3,.7,.2,1)" }, opt);
  if (RM2) {
    o.duration = 1;
    o.delay = 0;
  }
  const a = el.animate(frames, o);
  running.push(a);
  if (paused) a.pause();
  return a;
}
function bbox(el) {
  try {
    return el.getBBox();
  } catch (e) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }
}
function playScene(s) {
  stopAnims();
  const svg = $2("#scene");
  s.anims.forEach((a) => {
    if (a.k === "fade") {
      svg.querySelectorAll(a.sel).forEach((el) => anim(el, [{ opacity: 0, transform: "scale(.94)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: a.d }));
    } else if (a.k === "tiles") {
      svg.querySelectorAll(`[id^="tile-${a.list}-"]`).forEach((el, i) => anim(el, [{ opacity: 0, transform: "translateY(-18px)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: a.d + i * 140 }));
    } else if (a.k === "draw") {
      const p = svg.querySelector("#conn-" + a.id);
      if (!p) return;
      const len = p.getTotalLength ? p.getTotalLength() : 300;
      anim(p, [{ strokeDasharray: len + " " + len, strokeDashoffset: len, opacity: 1 }, { strokeDasharray: len + " " + len, strokeDashoffset: 0, opacity: 1 }], { duration: 520, delay: a.d, easing: "ease-out" });
    } else if (a.k === "ghost") {
      const g = svg.querySelector(`#ghost-${a.list}-${a.i}`);
      anim(g, [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: a.d });
    } else if (a.k === "hideTiles") {
    } else if (a.k === "travel") {
      const t = svg.querySelector(`#tile-${a.list}-${a.i}`);
      if (!t) return;
      const tb = bbox(t.querySelector("rect:not(.tdepth)"));
      let sx2, sy;
      if (a.from) {
        const f = bbox(svg.querySelector("#" + a.from));
        sx2 = f.x + f.width / 2;
        sy = f.y + f.height / 2;
      } else {
        const f = bbox(svg.querySelector(`#tile-${a.fromList}-${a.i} rect:not(.tdepth)`));
        sx2 = f.x + f.width / 2;
        sy = f.y + f.height / 2;
      }
      const dx = sx2 - (tb.x + tb.width / 2), dy = sy - (tb.y + tb.height / 2);
      anim(t, [{ transform: `translate(${dx}px,${dy}px) scale(.7)`, opacity: 0, offset: 0 }, { transform: `translate(${dx}px,${dy}px) scale(.8)`, opacity: 1, offset: 0.15 }, { transform: "none", opacity: 1 }], { duration: a.dur || 800, delay: a.d });
      if (a.fromList) {
        const src = svg.querySelector(`#tile-${a.fromList}-${a.i}`);
        anim(src, [{ transform: "none" }, { transform: "scale(1.12)" }, { transform: "none" }], { duration: 400, delay: a.d - 50, fill: "none" });
      }
    } else if (a.k === "chip") {
      const l = s.lists.find((x) => x.id === a.list), c = s.console;
      const ns = "http://www.w3.org/2000/svg", g = document.createElementNS(ns, "g");
      g.setAttribute("class", "chip-fly");
      const w = 18 + a.text.length * 10.5, x0 = l.x + 10, y0 = l.y + 10;
      g.innerHTML = `<rect x="${x0}" y="${y0}" width="${w}" height="34" rx="8"/><text x="${x0 + w / 2}" y="${y0 + 17}">${esc3(a.text)}</text>`;
      svg.appendChild(g);
      const dx = c.x + 10 - x0, dy = c.y + 24 - y0;
      const an = anim(g, [{ transform: "translate(0,0)", opacity: 0 }, { transform: "translate(0,0)", opacity: 1, offset: 0.1 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 1, offset: 0.9 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 0 }], { duration: a.dur, delay: a.d, fill: "both" });
      if (an) an.onfinish = () => g.remove();
      else g.remove();
    } else if (a.k === "ctext") {
      anim(svg.querySelector("#ctext"), [{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: a.d });
    }
  });
}
var ICON = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg>',
  replay: '<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M7 5l12 7-12 7z"/></svg>'
};
function pick(v) {
  return v && typeof v === "object" && "py" in v ? v[lang] : v;
}
function canAdvance() {
  const st = STEPS[step];
  return !st.predict || answers[step] !== void 0;
}
function renderExplain() {
  const st = STEPS[step], ex = $2("#explain");
  const phaseLabel = st.phase === 1 ? "Run 1 · b = a" : st.phase === 2 ? "Run 2 · " + (lang === "py" ? "b = a.copy()" : "new ArrayList<>(a)") : "Recap";
  let h = `<div class="meta"><span>Step ${step + 1} of ${STEPS.length}</span><span class="phase">${esc3(phaseLabel)}</span></div>`;
  h += `<h2 class="step-title">${esc3(pick(st.title))}</h2><div class="body">${pick(st.body).map((p) => `<p>${p}</p>`).join("")}</div>`;
  const G = GUIDE[st.key];
  if (G) h += `<div class="watch"><b>Watch</b><span>${esc3(pick(G.look))}</span></div>`;
  if (st.term) h += `<div class="term">${pick(st.term)}</div>`;
  if (st.predict) {
    const p = st.predict, opts = p.opts(lang), ans = answers[step];
    h += `<div class="pred">`;
    if (p.check) h += `<div class="pred-q">One more, with new code. Predict before you finish:</div><pre>${hl(L[lang].check.code)}</pre><div class="pred-q">${esc3(L[lang].check.q)}</div>`;
    else h += `<div class="pred-q">${esc3(pick(p.q))}</div>`;
    h += `<div class="opts" role="group">` + opts.map((o, i) => {
      const cls = ans === void 0 ? "" : i === p.right ? " right" : i === ans ? " wrong" : "";
      return `<button class="opt${cls}" data-opt="${i}" aria-pressed="${ans === i}">${esc3(o)}</button>`;
    }).join("") + `</div>`;
    if (ans !== void 0) h += `<div class="fb ${ans === p.right ? "right" : "wrong"}">${esc3(pick(p.fb)[ans])}</div>`;
    h += `</div>`;
  }
  const nextLabel = pick(st.next);
  h += `<div class="controls">
    <button class="icon-btn" id="b-back" aria-label="Back one step" title="Back (←)" ${step === 0 ? "disabled" : ""}>${ICON.back}</button>
    <button class="icon-btn" id="b-replay" aria-label="Replay this step" title="Replay (R)">${ICON.replay}</button>
    <button class="icon-btn" id="b-pause" aria-label="${paused ? "Resume" : "Pause"} animation" title="Pause (P)">${paused ? ICON.play : ICON.pause}</button>
    <button class="next" id="b-next" ${canAdvance() ? "" : "disabled"} title="${canAdvance() ? "" : "Pick an answer to continue"}">${esc3(nextLabel)} <span class="arrow">→</span></button>
  </div>`;
  if (!canAdvance()) h += `<div class="keys">Pick an answer to continue.</div>`;
  else h += `<div class="keys"><kbd>→</kbd> next · <kbd>←</kbd> back · <kbd>R</kbd> replay · <kbd>P</kbd> pause</div>`;
  if (step > 0) {
    h += `<details class="log"${logOpen ? " open" : ""}><summary>What has happened so far (${step} step${step > 1 ? "s" : ""})</summary><ol>` + STEPS.slice(0, step + 1).map((s2, i) => `<li class="${i === step ? "cur" : ""}">${esc3(pick(GUIDE[s2.key].sum))}</li>`).join("") + `</ol></details>`;
  }
  ex.innerHTML = h;
  const lg = ex.querySelector(".log");
  if (lg) lg.addEventListener("toggle", () => {
    logOpen = lg.open;
  });
  ex.querySelector("#b-back").onclick = back;
  ex.querySelector("#b-replay").onclick = replay;
  ex.querySelector("#b-pause").onclick = togglePause;
  ex.querySelector("#b-next").onclick = next;
  ex.querySelectorAll(".opt").forEach((b) => b.onclick = () => {
    answers[step] = +b.dataset.opt;
    renderExplain();
    const n = $2("#b-next");
    if (n && !n.disabled) n.focus();
  });
}
function displayLine(core) {
  return L[lang].wrapBefore.length + core + 1;
}
function renderCode() {
  const st = STEPS[step], C = L[lang];
  const mode4 = st.mode === "both" ? "copy" : st.mode;
  const core = C.code[mode4];
  const ind = lang === "java" ? "    " : "";
  const rows = [];
  C.wrapBefore.forEach((t) => rows.push({ t, dim: true }));
  core.forEach((t, i) => rows.push({ t: ind + t, active: i === st.line, edited: mode4 === "copy" && i === 1 }));
  C.wrapAfter.forEach((t) => rows.push({ t, dim: true }));
  let h = `<pre class="code" aria-label="${esc3(C.name)} code">` + rows.map((r, i) => `<div class="ln${r.dim ? " dim" : ""}${r.active ? " active" : ""}${r.edited && st.edited === 1 ? " flash" : ""}"${r.active ? ' aria-current="true"' : ""}><span class="n">${i + 1}</span><span>${hl(r.t) || " "}</span>${r.edited ? '<span class="edited">edited</span>' : "<span></span>"}</div>`).join("") + `</pre>`;
  if (st.mode === "both") h += `<p class="vnote">Run 1 used <code>${esc3(C.code.alias[1])}</code> on line ${displayLine(1)}. Run 2, shown above, used the copy.</p>`;
  h += `<div class="runlink"><span>Change a value and watch what happens.</span><button class="btn" id="to-practice">Try this code</button></div>`;
  $2("#v-code").innerHTML = h;
  $2("#to-practice").onclick = () => {
    const src = C.wrapBefore.concat(C.code[mode4].map((t) => ind + t), C.wrapAfter).join("\n") + "\n";
    tryOpen({ code: src, title: "Lesson: Why did both lists change?" });
  };
  const ps = C.pseudo[mode4];
  $2("#v-pseudo").innerHTML = `<ol class="pseudo">` + ps.map((t, i) => `<li class="${i === st.pseudo ? "active" : ""}">${esc3(t)}</li>`).join("") + `</ol>` + (st.mode === "both" ? `<p class="vnote">Run 2 shown. In run 1, step 2 was: ${esc3(C.pseudo.alias[1])}</p>` : "");
  $2("#v-flow").innerHTML = flowSVG(mode4, st.flow);
  $2("#v-dec").innerHTML = decSVG();
}
function fbox(id, x, y, w, h, text, active, cls = "") {
  const lines = text.split("\n");
  return `<g class="fnode ${cls}${active ? " active" : ""}"><rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${cls.includes("term-n") ? h / 2 : 7}"/>` + lines.map((t, i) => `<text x="${x}" y="${y + (i - (lines.length - 1) / 2) * 14}">${esc3(t)}</text>`).join("") + `</g>`;
}
function fdiamond(x, y, w, h, text, active) {
  return `<g class="fnode${active ? " active" : ""}"><path d="M${x},${y - h / 2} L${x + w / 2},${y} L${x},${y + h / 2} L${x - w / 2},${y} Z"/><text x="${x}" y="${y}">${esc3(text)}</text></g>`;
}
function arrow(x1, y1, x2, y2, taken) {
  return `<path class="fedge${taken ? " taken" : ""}" d="M${x1},${y1} L${x2},${y2}" marker-end="url(#fa)"/>`;
}
function flowSVG(mode4, act) {
  const A = (id) => act.includes(id);
  const C = L[lang];
  const isJ = lang === "java";
  const n1 = isJ ? "a → new ArrayList [1, 2]" : "a → new list [1, 2]";
  const n3 = isJ ? "b.add(3)" : "b.append(3)";
  const n4 = isJ ? "println(a)" : "print(a)";
  let h = `<svg class="diagram" viewBox="0 0 340 ${mode4 === "copy" ? 480 : 340}" role="img" aria-label="Flowchart of the program"><defs><marker id="fa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="fmark" d="M0,0 L10,5 L0,10 z"/></marker></defs>`;
  const cx = 170;
  h += fbox("start", cx, 22, 90, 28, "Start", A("start"), "term-n");
  h += arrow(cx, 36, cx, 56) + fbox("n1", cx, 76, 230, 36, n1, A("n1"));
  if (mode4 === "alias") {
    h += arrow(cx, 94, cx, 116) + fbox("n2", cx, 136, 230, 36, "b → same list as a", A("n2"));
    h += arrow(cx, 154, cx, 176) + fbox("n3", cx, 196, 230, 36, n3 + "  (via b)", A("n3"));
    h += arrow(cx, 214, cx, 236) + fbox("n4", cx, 256, 230, 36, n4 + "  (via a)", A("n4"));
    h += arrow(cx, 274, cx, 296) + fbox("end", cx, 314, 90, 28, "End", A("end"), "term-n");
  } else {
    h += arrow(cx, 94, cx, 114) + fbox("n2a", cx, 132, 230, 32, "make new empty list", A("n2a"));
    h += arrow(cx, 148, cx, 168) + fdiamond(cx, 198, 200, 56, "more values in a?", A("n2q"));
    h += `<text class="flabel${A("n2c") ? " taken" : ""}" x="${cx + 8}" y="242">yes</text>`;
    h += arrow(cx, 226, cx, 246, A("n2c")) + fbox("n2c", cx, 264, 190, 34, "copy value to same index", A("n2c"));
    h += `<path class="fedge${A("n2c") ? " taken" : ""}" d="M265,264 L305,264 L305,198 L272,198" marker-end="url(#fa)"/>`;
    h += `<text class="flabel" x="300" y="290">repeat</text>`;
    h += `<text class="flabel${A("n2b") ? " taken" : ""}" x="38" y="190">no</text>`;
    h += `<path class="fedge${A("n2b") ? " taken" : ""}" d="M70,198 L30,198 L30,318 L78,318" marker-end="url(#fa)"/>`;
    h += fbox("n2b", cx, 318, 180, 30, "b → new list", A("n2b"));
    h += arrow(cx, 333, cx, 356) + fbox("n3", cx, 374, 230, 32, n3 + "  (via b)", A("n3"));
    h += arrow(cx, 390, cx, 408) + fbox("n4", cx, 424, 230, 30, n4 + "  (via a)", A("n4"));
    h += arrow(cx, 439, cx, 452) + fbox("end", cx, 464, 70, 22, "End", A("end"), "term-n");
  }
  h += `</svg>`;
  const note = mode4 === "alias" ? "This program runs straight down with no branches. The copy in run 2 adds a loop that moves one value per pass." : "The copy repeats once per value: 1 goes to index 0, then 2 goes to index 1. When no values remain, the loop exits.";
  return h + `<p class="vnote">${note}</p>`;
}
function decSVG() {
  const st = STEPS[step];
  const aliasOn = st.mode === "alias" || st.mode === "both", copyOn = st.mode === "copy" || st.mode === "both";
  const depth = st.mode === "both" ? 3 : st.dec || 0;
  const aliasShown = step >= 5, copyShown = step >= 10;
  const tk = (side, d) => (side === "alias" ? aliasOn : copyOn) && depth >= d;
  const isJ = lang === "java";
  const q = isJ ? "Does line 6 create a new list?" : "Does line 2 create a new list?";
  let h = `<svg class="diagram" viewBox="0 0 340 330" role="img" aria-label="Decision tree"><defs><marker id="da" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="fmark" d="M0,0 L10,5 L0,10 z"/></marker></defs>`;
  h += fbox("root", 170, 28, 300, 38, q, depth === 0 && st.mode !== "both");
  const col = (x, side, label, l1, l2, leaf) => {
    let g = `<path class="fedge${tk(side, 1) ? " taken" : ""}" d="M170,47 L170,58 L${x},58 L${x},66"/>`;
    g += `<text class="flabel${tk(side, 1) ? " taken" : ""}" x="${x}" y="79" text-anchor="middle">${esc3(label)}</text>`;
    g += `<path class="fedge${tk(side, 1) ? " taken" : ""}" d="M${x},85 L${x},94" marker-end="url(#da)"/>`;
    g += fbox("", x, 116, 150, 40, l1, tk(side, 1) && depth === 1, tk(side, 1) ? "taken" : "");
    g += `<path class="fedge${tk(side, 2) ? " taken" : ""}" d="M${x},136 L${x},168" marker-end="url(#da)"/>`;
    g += fbox("", x, 192, 150, 40, l2, tk(side, 2) && depth === 2, tk(side, 2) ? "taken" : "");
    g += `<path class="fedge${tk(side, 3) ? " taken" : ""}" d="M${x},212 L${x},244" marker-end="url(#da)"/>`;
    g += fbox("", x, 268, 150, 40, leaf, tk(side, 3), tk(side, 3) ? "taken" : "");
    return g;
  };
  const pr2 = isJ ? "println(a)" : "print(a)";
  h += col(88, "alias", isJ ? "No: b = a" : "No: b = a", "one list,\ntwo " + L[lang].nameWords, "append via b\nchanges that list".replace("append", isJ ? "add" : "append"), pr2 + "\n→ " + (aliasShown ? "[1, 2, 3]" : "?"));
  h += col(252, "copy", isJ ? "Yes: new ArrayList<>(a)" : "Yes: a.copy()", "two separate\nlists", (isJ ? "add" : "append") + " via b\nchanges list #2", pr2 + "\n→ " + (copyShown ? "[1, 2]" : "?"));
  h += `</svg>`;
  let note;
  if (st.mode === "both") note = "Both paths, side by side. The only difference is the answer to the first question.";
  else if (depth === 0) note = "The second line of the program decides which path this run takes. It has not run yet.";
  else note = `This run takes the ${st.mode === "alias" ? "left" : "right"} path. ` + ((st.mode === "alias" ? aliasShown : copyShown) ? "The output is now known." : "The output stays hidden until you predict it.");
  return h + `<p class="vnote">${note}</p>`;
}
function setView(i, scroll = true) {
  viewIdx = i;
  document.querySelectorAll(".vtab").forEach((b, j) => {
    b.setAttribute("aria-selected", j === i);
    b.tabIndex = j === i ? 0 : -1;
  });
  if (scroll) {
    const v = $2("#views");
    v.scrollTo({ left: i * v.clientWidth, behavior: RM2 ? "auto" : "smooth" });
  }
}
document.querySelectorAll(".vtab").forEach((b) => b.onclick = () => setView(+b.dataset.v));
$2("#vtabs").addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
    e.preventDefault();
    e.stopPropagation();
    const i = (viewIdx + (e.key === "ArrowRight" ? 1 : 3)) % 4;
    setView(i);
    document.querySelectorAll(".vtab")[i].focus();
  }
});
var st_;
$2("#views").addEventListener("scroll", () => {
  clearTimeout(st_);
  st_ = setTimeout(() => {
    const v = $2("#views");
    const i = Math.round(v.scrollLeft / Math.max(1, v.clientWidth));
    if (i !== viewIdx) setView(i, false);
  }, 60);
});

// src/js/08-trace-lessons.js
import { $ as $3, esc as esc4 } from "lr-shell";
import { hl as hl2 } from "lr-shell";

// src/js/gen/data.js
var TL_LESSONS = { "start_print": { "topic": "Start here", "title": "What does a program do?", "recap": "A program is a list of instructions. Python reads them one line at a time, from the top. print(...) shows something in the output box. Text goes in quotes and is shown exactly as written. Without quotes, Python works the answer out first.", "dec": "There are no choices here. Every line runs once, top to bottom.", "code": 'print("Hello!")\nprint(2 + 3)\nprint("2 + 3")\n', "pseudo": ["Show the text Hello!", "Work out 2 + 3, then show the answer.", "Show the text 2 + 3, exactly as written."], "lines": { "1": { "t": "Your first instruction", "b": 'print means "show this". The text inside the quotes appears in the output box at the bottom. The quotes themselves are not shown: they only tell Python where the text starts and ends.', "look": "Hello! appears in the output box." }, "2": { "t": "Python can do sums", "b": "There are no quotes this time, so Python treats 2 + 3 as maths. It works out 5 first, then shows 5.", "look": "The output box gets a new line: 5." }, "3": { "t": "Quotes make text", "b": "Inside quotes, 2 + 3 is just text, like a sentence. Python shows it exactly as written and does no maths.", "look": "The output box." } }, "predict": { "line": 3, "q": 'What will print("2 + 3") show?', "target": { "out": true }, "opts": ["2 + 3", "5", "An error"], "fb": { "5": "Not quite. The quotes turn 2 + 3 into text, so Python shows it exactly as written.", "An error": "Not quite. Text in quotes can hold anything, even a sum. Python just shows it." } }, "variants": [{ "label": '"2 + 3"' }, { "label": '"10 - 4"', "from": 'print("2 + 3")', "to": 'print("10 - 4")', "q": 'What will print("10 - 4") show?', "opts": ["10 - 4", "6", "An error"] }], "check": { "code": 'print(4 * 2)\nprint("4 * 2")', "q": "What does the second line show?", "opts": ["4 * 2", "8"], "right": 0, "fb": ["Right. In quotes it is text, shown exactly as written.", "Not quite. That is what the first line shows. The second line has quotes, so it shows 4 * 2."] } }, "start_names": { "topic": "Start here", "title": "Can a program remember things?", "recap": 'name = "Sam" makes Python remember the text Sam under the name name. Later lines can use it. Without quotes, name means "the value I remembered". With quotes, "name" is just the four letters n, a, m, e.', "dec": "There are no choices here. Every line runs once, top to bottom.", "code": 'print("one")\nname = "Sam"\nprint("Hi", name)\nprint("name")\n', "pseudo": ["Show the text one.", "Remember the text Sam, and call it name.", "Show Hi, then the value that name refers to.", "Show the text name, exactly as written."], "lines": { "1": { "t": "Top to bottom", "b": "Python always starts at line 1 and goes down. This line shows one.", "look": "The output box." }, "2": { "t": "Remember a value", "b": "= tells Python to remember something. The text Sam is stored, and the label name now points at it. Nothing is shown yet: remembering is silent.", "look": "name appears on the canvas, pointing at Sam." }, "3": { "t": "Use what you remembered", "b": "name has no quotes, so Python looks it up and finds Sam. A comma inside print shows both things with a space between them.", "look": "Hi Sam appears in the output box." }, "4": { "t": "Quotes again", "b": "This time name is inside quotes, so it is just text. Python does not look anything up.", "look": "The output box." } }, "predict": { "line": 4, "q": 'What will print("name") show?', "target": { "out": true }, "opts": ["name", "Sam", "Hi Sam"], "fb": { "Sam": "Not quite. With quotes, name is only text. Python looks a name up only when it has no quotes.", "Hi Sam": "Not quite. That was line 3. Each print shows only what is inside its own brackets." } }, "variants": [{ "label": 'name = "Sam"' }, { "label": 'name = "Ava"', "from": 'name = "Sam"', "to": 'name = "Ava"' }], "check": { "code": 'city = "Rome"\nprint(city)\nprint("city")', "q": "What does the last line show?", "opts": ["city", "Rome"], "right": 0, "fb": ["Right. In quotes, city is just the four letters.", "Not quite. print(city) without quotes shows Rome. The last line has quotes, so it shows city."] } }, "start_errors": { "topic": "Start here", "title": "What happens when Python finds a mistake?", "recap": "When Python cannot do a line, it stops and shows an error with the line number. The lines after it never run. Errors are normal: read the message, fix the line, and run again. Capital letters matter, so Score and score are different names.", "dec": "There are no choices here, but the program stops early at the mistake.", "code": 'score = 5\nprint("start")\nprint(Score)\nprint("end")\n', "pseudo": ["Remember 5 and call it score.", "Show the text start.", "Show the value of Score (capital S).", "Show the text end."], "lines": { "1": { "t": "Remember a number", "b": "score, with a small s, now refers to 5.", "look": "score appears on the canvas." }, "2": { "t": "So far so good", "b": "This line shows start.", "look": "The output box." }, "3": { "t": "A small typo", "b": "Score with a capital S was never created. Python cannot guess that you meant score, so it stops here with a NameError. Line 4 never runs.", "look": "The red error message." } }, "predict": { "line": 3, "q": "What happens on print(Score)?", "target": { "out": true }, "opts": ["An error", "5", "Score"], "fb": { "5": "Not quite. Python treats Score and score as two different names, and Score was never made.", "Score": "Not quite. There are no quotes, so Python looks the name up. It cannot find Score, so it stops with an error." } }, "variants": [{ "label": "print(Score)" }], "check": { "code": 'x = 1\nprint(x)\nprint(y)\nprint("done")', "q": 'Does "done" get shown?', "opts": ["No", "Yes"], "right": 0, "fb": ["Right. print(y) fails because y was never made, so Python stops before the last line.", "Not quite. Python stops at the first error, on print(y). The last line never runs."] } }, "val_assign": { "topic": "Values and names", "title": "What does = do?", "recap": "= does two things in order: work out the value on the right, then tie the name on the left to it. score = score + 5 is not a contradiction; it reads the old value, makes a new one, and moves the name.", "dec": "There are no branches. At each = ask: what is the value on the right right now?", "code": "score = 10\nscore = score + 5\nprint(score)\n", "pseudo": ["Make the value 10 and tie the name score to it.", "Work out score + 5 first, then move the name score to the result.", "Show score."], "lines": { "1": { "t": "Make a value, then a name", "b": 'Python makes the value 10 first. Then = ties the name score to it. = is not "equals" from maths. It means "let this name refer to this value".', "look": "score appears in the Main program box." }, "2": { "t": "Right side first", "b": "Python always works out the right side first: score + 5 uses the old score, 10, and gives 15. Only then is the name score moved to 15.", "look": "The value next to score changes." }, "3": { "t": "Show it", "b": "print shows the value the name refers to now.", "look": "The output box." } }, "predict": { "line": 2, "q": "What will score hold after score = score + 5?", "target": { "v": "score" }, "opts": ["15", "10", "An error"], "fb": { "10": "Not quite. The right side gives 15, and = then moves score to that new value.", "An error": "Not quite. Using a name on both sides is fine. The right side is worked out first, with the old value." } }, "variants": [{ "label": "score + 5" }, { "label": "score * 2", "from": "score + 5", "to": "score * 2", "q": "What will score hold after score = score * 2?", "opts": ["20", "10", "An error"] }], "check": { "code": "n = 3\nn = n - 1\nn = n * 10", "q": "What is n at the end?", "opts": ["20", "30", "2"], "right": 0, "fb": ["Right. 3 becomes 2, then 2 becomes 20.", "Not quite. n was already 2 when the last line ran.", "Not quite. The last line ran too: 2 * 10 is 20."] } }, "val_keep": { "topic": "Values and names", "title": "Why did total keep its old value?", "recap": "total = price * qty worked the answer out once, on line 3. Changing price afterwards did not touch total. To get a new total you run the calculation again.", "code": "price = 4\nqty = 3\ntotal = price * qty\nprice = 10\nprint(total)\n", "pseudo": ["price is 4.", "qty is 3.", "Work out 4 * 3 now and call it total.", "Move price to 10.", "Show total."], "lines": { "3": { "t": "Work it out once", "b": "Python multiplies right now: 4 * 3 is 12. total refers to the value 12. It does not remember the formula.", "look": "total holds 12." }, "4": { "t": "Move one name", "b": "price now refers to 10. Nothing else changes, because total holds a finished number, not a link to price.", "look": "Only price changes." }, "5": { "t": "Show total", "b": "total still refers to 12.", "look": "The output box." } }, "predict": { "line": 5, "q": "What will print(total) show?", "target": { "out": true }, "opts": ["12", "30", "An error"], "fb": { "30": "Not quite. total was worked out on line 3, when price was 4. A spreadsheet would update; Python does not." } }, "variants": [{ "label": "price = 10" }], "check": { "code": "a = 1\nb = a + 1\na = 100", "q": "What is b?", "opts": ["2", "101"], "right": 0, "fb": ["Right. b was worked out when a was 1.", "Not quite. b holds the number 2. It does not follow a."] } }, "val_strnum": { "topic": "Values and names", "title": 'Why is "7" different from 7?', "recap": "The same symbol does different things depending on the type. * repeats a string and multiplies a number. + joins two strings or adds two numbers, but cannot mix a string with a number: that is a TypeError.", "code": 'a = "7"\nb = 7\nprint(a * 3)\nprint(b * 3)\n', "pseudo": ['a is the text "7".', "b is the number 7.", "Repeat the text three times.", "Multiply the number by three."], "lines": { "1": { "t": "A string", "b": 'Quotes make a string: text made of characters. "7" is one character that happens to look like a digit.', "look": "a shows '7' with quotes." }, "2": { "t": "A number", "b": "No quotes, so 7 is an int, a whole number you can do maths with.", "look": "b shows 7 with no quotes." }, "3": { "t": "* on a string", "b": 'For strings, * means repeat. "7" * 3 is "777".', "look": "The output box." }, "4": { "t": "* on a number", "b": "For numbers, * means multiply. 7 * 3 is 21.", "look": "The output box." } }, "predict": { "line": 3, "q": "What will print(a * 3) show?", "target": { "out": true }, "opts": ["777", "21", "An error"], "fb": { "21": 'Not quite. a is the string "7", so * repeats it.' } }, "variants": [{ "label": "a * 3" }, { "label": "a + 3", "from": "print(a * 3)", "to": "print(a + 3)", "q": "What will print(a + 3) show?", "opts": ["73", "10", "An error"] }], "check": { "code": 'x = "2" + "2"', "q": "What is x?", "opts": ["'22'", "4", "An error"], "right": 0, "fb": ["Right. + joins two strings.", "Not quite. Both are strings, so + joins them.", "Not quite. Two strings can be joined with +."] } }, "val_int": { "topic": "Values and names", "title": "How does int() turn text into a number?", "recap": 'int() builds a new number from text. It ignores spaces around the digits, but text like "4.5" is not a whole number, so it raises ValueError. Use float() for decimals.', "code": 'text = "42"\nn = int(text)\nprint(n + 1)\n', "pseudo": ['text is the string "42".', "Read it as a whole number and call it n.", "Show n + 1."], "lines": { "2": { "t": "Convert", "b": "int() reads the characters and builds a brand new int. text is unchanged: it is still a string.", "look": "n holds 42 with no quotes." }, "3": { "t": "Now maths works", "b": "n is a number, so n + 1 is 43.", "look": "The output box." } }, "predict": { "line": 2, "q": "What will n hold?", "target": { "v": "n" }, "opts": ["42", "'42'", "An error"], "fb": { "'42'": "Not quite. int() returns a number, so there are no quotes." } }, "variants": [{ "label": '"42"' }, { "label": '"4.5"', "from": '"42"', "to": '"4.5"', "opts": ["4", "4.5", "An error"] }, { "label": '"  7 "', "from": '"42"', "to": '"  7 "', "opts": ["7", "An error", "' 7 '"] }], "check": { "code": 'x = int("12") + int("3")', "q": "What is x?", "opts": ["15", "123"], "right": 0, "fb": ["Right. Both strings became numbers first.", "Not quite. That would be joining strings. Here both were converted to numbers."] } }, "num_floordiv": { "topic": "Numbers and operators", "title": "What does 7 // 2 give?", "recap": "/ gives the exact answer as a float. // gives the floor: the nearest whole number at or below the exact answer. For negative numbers that is further from zero.", "code": "a = 7 / 2\nb = 7 // 2\nc = -7 // 2\nprint(a, b, c)\n", "pseudo": ["Divide exactly.", "Divide, then round down to a whole number.", "Same with a negative number.", "Show all three."], "lines": { "1": { "t": "True division", "b": "/ always gives a float, even when the answer is whole.", "look": "a is 3.5." }, "2": { "t": "Floor division", "b": "// divides and then rounds down, toward minus infinity.", "look": "b is 3." }, "3": { "t": "Down, not toward zero", "b": "-3.5 rounded down is -4, not -3. // floors; it does not simply cut off the decimals.", "look": "The value of c." } }, "predict": { "line": 3, "q": "What will c = -7 // 2 hold?", "target": { "v": "c" }, "opts": ["-4", "-3", "-3.5"], "fb": { "-3": "Not quite. // rounds down. Below -3.5, the next whole number is -4.", "-3.5": "Not quite. // always gives a whole number." } }, "variants": [{ "label": "-7 // 2" }, { "label": "-8 // 3", "from": "-7 // 2", "to": "-8 // 3", "q": "What will c = -8 // 3 hold?", "opts": ["-3", "-2", "-2.67"] }], "check": { "code": "x = 9 // 4", "q": "What is x?", "opts": ["2", "2.25", "3"], "right": 0, "fb": ["Right. 2.25 rounded down is 2.", "Not quite. // drops to a whole number.", "Not quite. // rounds down, not to the nearest."] } }, "num_mod": { "topic": "Numbers and operators", "title": "What does % keep?", "recap": "// and % are a pair: // counts the full groups and % keeps the remainder. n % 2 is 0 for even numbers and 1 for odd ones, which is why % appears in so many checks.", "code": "minutes = 135\nhours = minutes // 60\nleft = minutes % 60\nprint(hours, left)\n", "pseudo": ["135 minutes.", "How many full hours fit?", "How many minutes are left over?", "Show both."], "lines": { "2": { "t": "Full groups", "b": "135 // 60 is 2: two full hours fit.", "look": "hours is 2." }, "3": { "t": "The remainder", "b": "% gives what is left after taking out the full groups: 135 - 120 is 15.", "look": "left is 15." } }, "predict": { "line": 3, "q": "What will left = minutes % 60 hold?", "target": { "v": "left" }, "opts": ["15", "2", "2.25"], "fb": { "2": "Not quite. That is the number of full hours, from //. % gives the leftover minutes.", "2.25": "Not quite. % gives a remainder, not a division." } }, "variants": [{ "label": "135" }, { "label": "59", "from": "= 135", "to": "= 59", "opts": ["59", "0", "1"] }, { "label": "120", "from": "= 135", "to": "= 120", "opts": ["0", "2", "60"] }], "check": { "code": "r = 17 % 5", "q": "What is r?", "opts": ["2", "3", "3.4"], "right": 0, "fb": ["Right. 5 fits 3 times (15), leaving 2.", "Not quite. 3 is how many times 5 fits; % gives what is left.", "Not quite. % gives a whole remainder."] } }, "num_float": { "topic": "Numbers and operators", "title": "Why is 0.1 + 0.2 not 0.3?", "recap": "0.1 + 0.2 is really 0.30000000000000004 (standard Python prints exactly that) because floats are binary approximations. Never compare floats with == directly; round them or check that the difference is very small. For money, count whole cents.", "code": "x = 0.1 + 0.2\nprint(x - 0.3)\nprint(x == 0.3)\nprint(round(x, 2) == 0.3)\n", "pseudo": ["Add two decimals.", "Show how far x is from 0.3.", "Compare it with 0.3.", "Compare after rounding to 2 places."], "lines": { "1": { "t": "Floats are approximate", "b": "Floats are stored in binary. 0.1 and 0.2 cannot be stored exactly, so their sum is very slightly off. Python may still display it rounded.", "look": "x looks like 0.3." }, "2": { "t": "Measure the error", "b": "Subtracting 0.3 shows the tiny leftover: about 0.00000000000000005. Not zero.", "look": 'The output box. e-17 means "times 10 to the power -17".' }, "3": { "t": "Exact comparison", "b": "== compares the stored values exactly. The tiny error is enough to make them different.", "look": "The output box." }, "4": { "t": "Compare safely", "b": "Rounding first (or checking that the difference is tiny) is how you compare floats.", "look": "The output box." } }, "predict": { "line": 3, "q": "What will print(x == 0.3) show?", "target": { "out": true }, "opts": ["False", "True", "An error"], "fb": { "True": "Not quite. Line 2 showed that x - 0.3 is not zero, so x is not exactly 0.3." } }, "variants": [{ "label": "0.1 + 0.2" }], "check": { "code": "ok = 0.5 + 0.25 == 0.75", "q": "What is ok?", "opts": ["True", "False"], "right": 0, "fb": ["Right. 0.5 and 0.25 are exact in binary (halves and quarters), so this one works.", "Not quite. Halves and quarters are stored exactly, so there is no error here."] } }, "num_order": { "topic": "Numbers and operators", "title": "Which operator goes first?", "recap": "Python follows a fixed order: brackets, then **, then * / // %, then + and -. Equal operators go left to right, except ** which goes right to left. When in doubt, add brackets.", "code": "a = 2 + 3 * 4\nb = (2 + 3) * 4\nc = 2 ** 3 ** 2\nprint(a, b, c)\n", "pseudo": ["* before +.", "Brackets first.", "** groups from the right.", "Show all three."], "lines": { "1": { "t": "* before +", "b": "Multiplication binds tighter than addition: 3 * 4 is 12, then 2 + 12 is 14.", "look": "a is 14." }, "2": { "t": "Brackets win", "b": "Brackets are worked out first: 5 * 4 is 20.", "look": "b is 20." }, "3": { "t": "** goes right to left", "b": "2 ** 3 ** 2 means 2 ** (3 ** 2), which is 2 ** 9, 512. Most operators group left to right; ** is the exception.", "look": "c is 512." } }, "predict": { "line": 1, "q": "What will a = 2 + 3 * 4 hold?", "target": { "v": "a" }, "opts": ["14", "20", "24"], "fb": { "20": "Not quite. That would need brackets: (2 + 3) * 4. * goes before +." } }, "variants": [{ "label": "2 + 3 * 4" }, { "label": "10 - 4 - 3", "from": "2 + 3 * 4", "to": "10 - 4 - 3", "q": "What will a = 10 - 4 - 3 hold?", "opts": ["3", "9", "An error"] }], "check": { "code": "x = 1 + 2 * 3 - 4", "q": "What is x?", "opts": ["3", "5", "-3"], "right": 0, "fb": ["Right. 2 * 3 is 6, then 1 + 6 - 4 is 3.", "Not quite. Do 2 * 3 first.", "Not quite. Only the * goes first; then work left to right."] } }, "str_index": { "topic": "Strings", "title": "Why is the first letter at index 0?", "recap": 'Strings are indexed like lists: slots 0 to len - 1 from the front, and -1, -2 ... from the back. "python" has 6 characters, so slot 6 does not exist and raises IndexError.', "code": 'word = "python"\nfirst = word[0]\nlast = word[-1]\nprint(first, last)\n', "pseudo": ['word is "python".', "Take the character in slot 0.", "Take the last character.", "Show both."], "lines": { "2": { "t": "Slot 0", "b": "An index counts how far from the start you move. The first character is 0 steps away.", "look": "first holds 'p'." }, "3": { "t": "Counting from the end", "b": "-1 means one step back from the end: the last character.", "look": "last holds 'n'." } }, "predict": { "line": 2, "q": "What will first = word[0] hold?", "target": { "v": "first" }, "opts": ["'p'", "'y'", "'python'"], "fb": { "'y'": "Not quite. That is slot 1. Counting starts at 0." } }, "variants": [{ "label": "word[0]" }, { "label": "word[1]", "from": "word[0]", "to": "word[1]", "q": "What will first = word[1] hold?", "opts": ["'y'", "'p'", "'t'"] }, { "label": "word[6]", "from": "word[0]", "to": "word[6]", "q": "What will first = word[6] hold?", "opts": ["'n'", "An error", "''"] }], "check": { "code": 's = "cat"\nc = s[-2]', "q": "What is c?", "opts": ["'a'", "'t'", "'c'"], "right": 0, "fb": ["Right. -1 is t, so -2 is a.", "Not quite. -1 is the last one, t.", "Not quite. -3 would be c."] } }, "str_slice": { "topic": "Strings", "title": "Which characters does a slice keep?", "recap": 'A slice [start:stop] keeps from start up to stop - 1. Leaving start out means "from the beginning"; leaving stop out means "to the end". The length of the slice is stop - start.', "code": 'word = "python"\npart = word[1:4]\nprint(part)\n', "pseudo": ['word is "python".', "Take slots 1 up to, but not including, 4.", "Show it."], "lines": { "2": { "t": "Start is in, stop is out", "b": "word[1:4] keeps slots 1, 2 and 3. The stop index marks where to stop, and is left out.", "look": "part is a new string." } }, "predict": { "line": 2, "q": "What will part = word[1:4] hold?", "target": { "v": "part" }, "opts": ["'yth'", "'ytho'", "'pyt'"], "fb": { "'ytho'": "Not quite. Slot 4 is the stop, and the stop is left out.", "'pyt'": "Not quite. Slot 1 is y, not p." } }, "variants": [{ "label": "[1:4]" }, { "label": "[:2]", "from": "[1:4]", "to": "[:2]", "q": "What will part = word[:2] hold?", "opts": ["'py'", "'pyt'", "'y'"] }, { "label": "[3:]", "from": "[1:4]", "to": "[3:]", "q": "What will part = word[3:] hold?", "opts": ["'hon'", "'thon'", "'h'"] }], "check": { "code": 's = "hello"\nt = s[1:3]', "q": "What is t?", "opts": ["'el'", "'ell'", "'he'"], "right": 0, "fb": ["Right. Slots 1 and 2.", "Not quite. Slot 3 is the stop, so it is left out.", "Not quite. Slot 0 is not included; the slice starts at 1."] } }, "str_immut": { "topic": "Strings", "title": "Why can’t I change a letter?", "recap": 'Strings are immutable: no operation changes a string in place. To "change" one, build a new string (with +, slicing, or replace()) and move the name to it.', "code": 'name = "cat"\nname[0] = "b"\nprint(name)\n', "pseudo": ['name is "cat".', "Try to replace the first letter.", "Show name."], "lines": { "2": { "t": "Strings are immutable", "b": "A string cannot be changed after it is made. Assigning to one slot is not allowed.", "look": "Watch for an error." } }, "predict": { "line": 2, "q": 'What happens on name[0] = "b"?', "target": { "out": true }, "ok": "name becomes 'bat'", "opts": ["name becomes 'bat'", "An error"], "fb": { "name becomes 'bat'": "Not quite. Lists allow that, but strings are immutable." } }, "variants": [{ "label": 'name[0] = "b"' }, { "label": "build a new string", "from": 'name[0] = "b"', "to": 'name = "b" + name[1:]', "q": 'What happens on name = "b" + name[1:]?', "opts": ["name becomes 'bat'", "An error"] }], "check": { "code": 's = "hi"\nt = s.upper()', "q": "What is s after this?", "opts": ["'hi'", "'HI'"], "right": 0, "fb": ["Right. upper() returns a new string. s is unchanged.", "Not quite. String methods never change the original; t holds the new one."] } }, "str_find": { "topic": "Strings", "title": "What does find give when the text is missing?", "recap": "find and index both search, but they differ when nothing matches: find returns -1, index raises ValueError. Careful: -1 is also a valid index (the last character), so always check for it before using the result.", "code": 's = "banana"\na = s.find("n")\nb = s.find("z")\nprint(a, b)\n', "pseudo": ['s is "banana".', "Where is the first n?", "Where is z?", "Show both."], "lines": { "2": { "t": "First match", "b": "find returns the index of the first match. The first n is in slot 2.", "look": "a is 2." }, "3": { "t": "No match", "b": "When there is no match, find returns -1 instead of raising an error.", "look": 'b holds the "not found" value.' } }, "predict": { "line": 3, "q": 'What will b = s.find("z") hold?', "target": { "v": "b" }, "opts": ["-1", "None", "An error"], "fb": { "None": 'Not quite. find always returns a number. -1 means "not found".', "An error": "Not quite. find does not raise an error. index() does." } }, "variants": [{ "label": "find" }, { "label": "index", "from": 's.find("z")', "to": 's.index("z")', "q": 'What will b = s.index("z") hold?', "opts": ["-1", "None", "An error"] }], "check": { "code": 'x = "abc".find("c")', "q": "What is x?", "opts": ["2", "3", "-1"], "right": 0, "fb": ["Right. c is in slot 2.", "Not quite. Counting starts at 0.", "Not quite. c is in the string."] } }, "str_fstring": { "topic": "Strings", "title": "How does an f-string fill in values?", "recap": "An f-string is built once, when its line runs: every {expression} is worked out and turned into text. Changing name later does not change msg.", "code": 'name = "Ana"\nage = 9\nmsg = f"{name} is {age + 1}"\nprint(msg)\n', "pseudo": ['name is "Ana".', "age is 9.", "Build a string, filling in each {...}.", "Show it."], "lines": { "3": { "t": "Fill in the braces", "b": "An f-string runs the code inside each pair of braces and puts the result into the text. It even works with expressions like age + 1.", "look": "msg is one finished string." } }, "predict": { "line": 3, "q": "What will msg hold?", "target": { "v": "msg" }, "opts": ["'Ana is 10'", "'Ana is age + 1'", "'{name} is 10'"], "fb": { "'Ana is age + 1'": "Not quite. The code inside braces is run, so age + 1 becomes 10.", "'{name} is 10'": "Not quite. Every pair of braces is filled in." } }, "variants": [{ "label": "f-string" }], "check": { "code": 'x = 3\ns = f"{x * 2}!"', "q": "What is s?", "opts": ["'6!'", "'x * 2!'", "'3!'"], "right": 0, "fb": ["Right. x * 2 is worked out.", "Not quite. The braces are filled in with the result.", "Not quite. The braces contain x * 2, not x."] } }, "cond_branch": { "topic": "Conditions and logic", "title": "Which branch runs?", "recap": "if checks its condition once. True runs the if block, False runs the else block, never both. 25 > 25 is False, so 25 went to the else branch.", "dec": 'One question decides the path: is temp > 25? Yes leads to "hot", no leads to "mild". Both paths then meet at print.', "code": 'temp = 30\nif temp > 25:\n    label = "hot"\nelse:\n    label = "mild"\nprint(label)\n', "pseudo": ["temp is 30.", "Is temp above 25?", 'Yes: label is "hot".', "Otherwise:", 'label is "mild".', "Show label."], "lines": { "2": { "t": "Ask the question", "b": "The condition temp > 25 is worked out to True or False. Exactly one branch will run.", "look": "The next highlighted line tells you which branch was chosen." }, "3": { "t": "The if branch", "b": "The condition was True, so the indented block under if runs. The else block is skipped.", "look": "label appears." }, "5": { "t": "The else branch", "b": "The condition was False, so Python skipped the if block and ran the else block.", "look": "label appears." }, "6": { "t": "Back to the main path", "b": "Both branches lead here. The program continues after the if statement.", "look": "The output box." } }, "predict": { "line": 6, "q": "What will print(label) show?", "target": { "out": true }, "opts": ["hot", "mild", "hot mild"], "fb": { "hot mild": "Not quite. Only one branch of an if / else runs." } }, "variants": [{ "label": "temp = 30" }, { "label": "temp = 25", "from": "temp = 30", "to": "temp = 25" }, { "label": "temp = 12", "from": "temp = 30", "to": "temp = 12" }], "check": { "code": "x = 0\nif x:\n    r = 'yes'\nelse:\n    r = 'no'", "q": "What is r?", "opts": ["'no'", "'yes'"], "right": 0, "fb": ["Right. 0 counts as False.", "Not quite. The number 0 is treated as False in a condition."] } }, "cond_boundary": { "topic": "Conditions and logic", "title": "Does >= include the boundary?", "recap": "The boundary value is where bugs hide. >= and <= include the boundary; > and < leave it out. Always test the exact boundary value, like 18 here.", "dec": 'Is age >= 18? The boundary case, 18, goes down the "yes" path. Change it to > and 18 goes down the "no" path.', "code": 'age = 18\nif age >= 18:\n    status = "adult"\nelse:\n    status = "minor"\nprint(status)\n', "pseudo": ["age is 18.", "Is age 18 or more?", "Yes: adult.", "Otherwise:", "minor.", "Show status."], "lines": { "2": { "t": "Check the boundary", "b": '>= means "greater than or equal to", so 18 itself passes.', "look": "Which line runs next." } }, "predict": { "line": 6, "q": "What will print(status) show?", "target": { "out": true }, "opts": ["adult", "minor"], "fb": { "minor": "Not quite. >= includes 18 itself." } }, "variants": [{ "label": ">=" }, { "label": ">", "from": "age >= 18", "to": "age > 18", "q": "With age > 18, what will print(status) show?" }], "check": { "code": "n = 10\nok = n < 10", "q": "What is ok?", "opts": ["False", "True"], "right": 0, "fb": ["Right. 10 is not less than 10.", "Not quite. < leaves out the boundary."] } }, "cond_and": { "topic": "Conditions and logic", "title": "When does and stop early?", "recap": "and stops at the first False; or stops at the first True. Putting the safe check first (is the list non-empty?) protects the risky one (items[0]). Swap them and the risky part runs first and crashes.", "dec": 'First question: is the list non-empty? If no, stop: the answer is False. Only if yes, ask the second question: is the first item "x"?', "code": 'items = []\nok = len(items) > 0 and items[0] == "x"\nprint(ok)\n', "pseudo": ["items is an empty list.", 'Is the list non-empty AND is its first item "x"?', "Show the answer."], "lines": { "2": { "t": "Short-circuit", "b": "and checks the left side first. If it is False, the whole answer is False, so Python never looks at the right side. That is why items[0] is never read here.", "look": "No error, even though items is empty." } }, "predict": { "line": 2, "q": "What will ok hold?", "target": { "v": "ok" }, "opts": ["False", "An error", "True"], "fb": { "An error": "Not quite. and stops as soon as the left side is False, so items[0] never runs." } }, "variants": [{ "label": "length check first" }, { "label": "items[0] first", "from": 'len(items) > 0 and items[0] == "x"', "to": 'items[0] == "x" and len(items) > 0' }], "check": { "code": "d = None\nok = d is not None and d > 3", "q": "What is ok?", "opts": ["False", "An error"], "right": 0, "fb": ["Right. The first part is False, so d > 3 never runs.", "Not quite. and stops early here."] } }, "cond_elif": { "topic": "Conditions and logic", "title": "Which elif wins?", "recap": "An if / elif / else chain runs at most one block: the first one whose condition is True. That is why the order matters: put the strictest test first.", "dec": "90 or more? No. 70 or more? Yes: grade B, and the chain stops. The remaining questions are never asked.", "code": 'score = 72\nif score >= 90:\n    grade = "A"\nelif score >= 70:\n    grade = "B"\nelif score >= 50:\n    grade = "C"\nelse:\n    grade = "F"\nprint(grade)\n', "pseudo": ["score is 72.", "90 or more?", "A.", "Otherwise, 70 or more?", "B.", "Otherwise, 50 or more?", "C.", "None of those:", "F.", "Show grade."], "lines": { "2": { "t": "First test", "b": "Python checks the conditions top to bottom.", "look": "Which line runs next." }, "4": { "t": "Next test", "b": "The first test failed, so Python tries the elif.", "look": "Which line runs next." }, "5": { "t": "First match wins", "b": "This condition is True. Its block runs and every later elif and else is skipped, even though 72 >= 50 is also True.", "look": "grade appears." } }, "predict": { "line": 10, "q": "What will print(grade) show?", "target": { "out": true }, "opts": ["B", "C", "B C"], "fb": { "C": "Not quite. 72 >= 50 is True, but Python stops at the first True condition, which is 70.", "B C": "Not quite. Only one block of an if / elif chain runs." } }, "variants": [{ "label": "72" }, { "label": "95", "from": "score = 72", "to": "score = 95", "opts": ["A", "B", "A B"] }, { "label": "40", "from": "score = 72", "to": "score = 40", "opts": ["F", "C", "An error"] }], "check": { "code": "x = 5\nif x > 1:\n    r = 'a'\nelif x > 3:\n    r = 'b'", "q": "What is r?", "opts": ["'a'", "'b'"], "right": 0, "fb": ["Right. x > 1 is checked first and is True.", "Not quite. x > 3 is True too, but the chain stopped at the first match."] } }, "index": { "title": "Which item does index -1 pick?", "recap": 'pets[0] took the first item, and pets[-1] took the last one. For a list of 3, index -1 and index 2 reach the same slot, because -1 means "length minus 1".', "code": "pets = ['cat', 'dog', 'eel']\nfirst = pets[0]\nlast = pets[-1]\nprint(first, last)\n", "pseudo": ["Make a list of three pets. Call it pets.", "Take the item in slot 0. Call it first.", "Take the item one slot from the end. Call it last.", "Show first and last."], "lines": { "1": { "t": "Make the list", "b": "Each item gets a numbered slot. Counting starts at 0, so three items use slots 0, 1 and 2.", "look": "The small numbers under each cell are the indexes." }, "2": { "t": "Read index 0", "b": "pets[0] means: go to the list named pets and take the item in slot 0, the first item.", "look": "The pointer lands on slot 0, and its value travels to first." }, "3": { "t": "Read a negative index", "b": "A negative index counts from the end. -1 is the last slot, -2 the one before it.", "look": "Watch which slot the pointer lands on." }, "4": { "t": "Print both", "b": "print shows both values on one line, with a space between them.", "look": "The output box under the canvas." } }, "predict": { "line": 3, "q": "What will last hold?", "target": { "v": "last" }, "opts": ["'cat'", "'dog'", "'eel'", "An error"], "fb": { "'cat'": "Not quite. That is index 0. A negative index counts from the end, so -1 is the last slot.", "'dog'": "Not quite. That is index 1, the middle. -1 counts back one slot from the end of the list.", "An error": "No error. Python allows negative indexes: -1 means the last item." } }, "variants": [{ "label": "pets[-1]" }, { "label": "pets[-2]", "from": "pets[-1]", "to": "pets[-2]" }, { "label": "pets[2]", "from": "pets[-1]", "to": "pets[2]" }], "check": { "code": "nums = [5, 6, 7, 8]\nx = nums[-2]", "q": "What is x?", "opts": ["6", "7", "8"], "right": 1, "fb": ["Not quite. -2 counts two slots back from the end: 8 is -1, 7 is -2.", "Right. -1 is 8, so -2 is the slot before it: 7.", "Not quite. 8 is nums[-1]. -2 is one slot further back: 7."] } }, "slice": { "title": "Why does a slice stop before its end index?", "recap": "nums[1:3] took slots 1 and 2, and stopped before slot 3. The length of a slice is stop minus start: 3 - 1 = 2 items. The original list did not change.", "code": "nums = [10, 20, 30, 40]\npart = nums[1:3]\nprint(part)\n", "pseudo": ["Make a list of four numbers. Call it nums.", "Copy the items from slot 1 up to, but not including, slot 3. Call the new list part.", "Show part."], "lines": { "1": { "t": "Make the list", "b": "Four items sit in slots 0 to 3.", "look": "The indexes under each cell." }, "2": { "t": "Take a slice", "b": "nums[start:stop] copies items from start up to stop, and stop itself is left out. The result is a new list.", "look": "The blue line marks the start, and the red dashed line marks the stop. Only the outlined cells go into part." }, "3": { "t": "Print the slice", "b": "part is its own list, so printing it shows only the copied items.", "look": "Two lists now: nums is unchanged." } }, "predict": { "line": 2, "q": "What will part hold?", "target": { "v": "part" }, "opts": ["[20, 30]", "[20, 30, 40]", "[10, 20, 30]", "[30]"], "fb": { "[20, 30, 40]": "Not quite. The stop index 3 is left out, so 40 (slot 3) is not included.", "[10, 20, 30]": "Not quite. The slice starts at slot 1, which holds 20, not slot 0.", "[30]": "Not quite. A slice takes every item from start up to stop. Here that is slots 1 and 2." } }, "variants": [{ "label": "nums[1:3]" }, { "label": "nums[:2]", "from": "nums[1:3]", "to": "nums[:2]", "opts": ["[10, 20]", "[10, 20, 30]", "[20]"] }, { "label": "nums[2:]", "from": "nums[1:3]", "to": "nums[2:]", "opts": ["[30, 40]", "[20, 30, 40]", "[40]"] }, { "label": "nums[-3:-1]", "from": "nums[1:3]", "to": "nums[-3:-1]", "opts": ["[20, 30]", "[20, 30, 40]", "[10, 20]"] }], "check": { "code": "word = ['p', 'y', 't', 'h', 'o', 'n']\nmid = word[2:4]", "q": "What is mid?", "opts": ["['t', 'h']", "['y', 't', 'h']", "['t', 'h', 'o']"], "right": 0, "fb": ["Right. Slots 2 and 3, then stop before 4.", "Not quite. Slot 1 is y, but the slice starts at 2.", "Not quite. Slot 4 is the stop, so o is left out."] } }, "append": { "title": "Where do append and insert put a new item?", "recap": "append added Cy at the end without moving anything. insert(0, 'Dee') put Dee at the front and moved Ana, Ben and Cy one slot right. One list was changed in place; no new list was made.", "code": "queue = ['Ana', 'Ben']\nqueue.append('Cy')\nqueue.insert(0, 'Dee')\nprint(queue)\n", "pseudo": ["Make a list of two names. Call it queue.", "Add Cy at the end.", "Put Dee at slot 0 and shift everyone else one slot right.", "Show queue."], "lines": { "1": { "t": "Make the list", "b": "Two names in slots 0 and 1.", "look": "The two cells and their indexes." }, "2": { "t": "Append at the end", "b": "append always adds one item after the last slot. Nothing else moves.", "look": "A new cell appears at the right end." }, "3": { "t": "Insert at a position", "b": "insert(i, item) puts the item at slot i. Every item from slot i onward moves one slot to the right.", "look": "Compare each name with its index before and after this step." }, "4": { "t": "Print the list", "b": "The list now holds four names in their new order.", "look": "The output box." } }, "predict": { "line": 3, "q": "What will queue hold after insert(0, 'Dee')?", "target": { "v": "queue" }, "opts": ["['Dee', 'Ana', 'Ben', 'Cy']", "['Ana', 'Ben', 'Cy', 'Dee']", "['Dee', 'Ben', 'Cy']"], "fb": { "['Ana', 'Ben', 'Cy', 'Dee']": "Not quite. That is what append would do. insert(0, ...) puts the item in slot 0, the front.", "['Dee', 'Ben', 'Cy']": "Not quite. insert never replaces an item. Ana moves to slot 1 instead." } }, "variants": [{ "label": "insert(0, ...)" }, { "label": "insert(1, ...)", "from": "insert(0,", "to": "insert(1,", "opts": ["['Ana', 'Dee', 'Ben', 'Cy']", "['Dee', 'Ana', 'Ben', 'Cy']", "['Ana', 'Dee', 'Cy']"] }, { "label": "insert(10, ...)", "from": "insert(0,", "to": "insert(10,", "opts": ["['Ana', 'Ben', 'Cy', 'Dee']", "An error", "['Dee', 'Ana', 'Ben', 'Cy']"] }], "check": { "code": "xs = [1, 2, 3]\nxs.insert(2, 9)", "q": "What is xs now?", "opts": ["[1, 2, 9, 3]", "[1, 9, 2, 3]", "[1, 2, 3, 9]"], "right": 0, "fb": ["Right. 9 goes into slot 2, and 3 moves to slot 3.", "Not quite. Slot 2 is the third position, after 1 and 2.", "Not quite. That is append. insert(2, 9) puts 9 at slot 2."] } }, "member": { "title": "Does in look at the items or the indexes?", "recap": "in compared pear with each item and found it, so has_pear is True. It compared 1 with apple and pear, found no match, so has_one is False. in checks items, and the comparison is exact: 'Pear' and 'pear' are different.", "code": "basket = ['apple', 'pear']\nhas_pear = 'pear' in basket\nhas_one = 1 in basket\nprint(has_pear, has_one)\n", "pseudo": ["Make a list of two fruits. Call it basket.", "Ask: is pear one of the items? Store the answer.", "Ask: is 1 one of the items? Store the answer.", "Show both answers."], "lines": { "1": { "t": "Make the list", "b": "Two strings, in slots 0 and 1.", "look": "The two cells." }, "2": { "t": "Check for pear", "b": "x in a_list compares x with each item, one by one, and answers True as soon as one matches.", "look": "has_pear holds the answer, a bool." }, "3": { "t": "Check for 1", "b": "in compares with the items, never with the indexes. Slot 1 exists, but no item equals 1.", "look": "has_one holds the answer." }, "4": { "t": "Print the answers", "b": "Both answers are printed on one line.", "look": "The output box." } }, "predict": { "line": 3, "q": "What will has_one hold?", "target": { "v": "has_one" }, "opts": ["True", "False", "An error"], "fb": { "True": "Not quite. Slot 1 exists, but in checks the items. The items are apple and pear, and neither equals 1.", "An error": "No error. Comparing a number with strings is allowed. They are just never equal." } }, "variants": [{ "label": "1 in basket" }, { "label": "'Pear' in basket", "from": "1 in basket", "to": "'Pear' in basket" }, { "label": "'apple' in basket", "from": "1 in basket", "to": "'apple' in basket" }], "check": { "code": "codes = [10, 20]\nok = 0 in codes", "q": "What is ok?", "opts": ["True", "False"], "right": 1, "fb": ["Not quite. Slot 0 exists, but no item equals 0.", "Right. in checks the items 10 and 20, and neither is 0."] } }, "range": { "title": "What happens at index 3 of a 3-item list?", "recap": "A list of 3 has slots 0, 1 and 2. nums[3] asked for a slot that does not exist, so Python raised IndexError and stopped. Negative indexes have a limit too: -3 is the first item, and -4 is out of range.", "code": "nums = [4, 5, 6]\nlast = nums[2]\nmissing = nums[3]\nprint(missing)\n", "pseudo": ["Make a list of three numbers. Call it nums.", "Take the item in slot 2. Call it last.", "Try to take the item in slot 3.", "Show it."], "lines": { "1": { "t": "Make the list", "b": "Three items, so the slots are 0, 1 and 2.", "look": "The last index is 2, one less than the length." }, "2": { "t": "Read the last slot", "b": "nums[2] is the last item, because indexes start at 0.", "look": "The pointer lands on slot 2." }, "3": { "t": "Read past the end", "b": "There is no slot 3. Python stops the program with an IndexError instead of guessing a value.", "look": "The dashed red cell is where slot 3 would be." }, "4": { "t": "Print", "b": "This line never runs, because the error stopped the program on the line before.", "look": "The output box stays empty." } }, "predict": { "line": 3, "q": "What happens when Python runs nums[3]?", "target": { "v": "missing" }, "opts": ["6", "None", "An error"], "fb": { "6": "Not quite. 6 is in slot 2. Slot 3 does not exist.", "None": "Not quite. Python does not invent a value for a missing slot. It raises an IndexError." } }, "variants": [{ "label": "nums[3]" }, { "label": "nums[-3]", "from": "nums[3]", "to": "nums[-3]", "opts": ["4", "6", "An error"] }, { "label": "nums[-4]", "from": "nums[3]", "to": "nums[-4]", "opts": ["4", "6", "An error"] }], "check": { "code": "letters = ['a', 'b']\nx = letters[2]", "q": "What happens?", "opts": ["x is 'b'", "An IndexError"], "right": 1, "fb": ["Not quite. 'b' is in slot 1. A list of 2 has no slot 2.", "Right. The slots are 0 and 1, so index 2 is out of range."] } }, "loop_for": { "topic": "Loops", "title": "How does for take each item?", "recap": "for p in pets moved p to each item in turn: cat, then dog, then eel. The body ran once per item. After the last item, p still refers to 'eel', and the program continued after the loop.", "dec": "Each time round: is there another item? Yes: move p to it and run the body. No: leave the loop.", "code": "pets = ['cat', 'dog', 'eel']\nfor p in pets:\n    print(p.upper())\nprint('done')\n", "pseudo": ["pets is a list of three names.", "For each item in pets, call it p:", "show p in capitals.", "After the loop, show done."], "lines": { "2": { "t": "Take the next item", "b": "for moves the name p to the next item of the list. When there are no items left, the loop ends and Python jumps past the indented block.", "look": "p in the Main program box changes each time." }, "3": { "t": "Run the body", "b": "The indented block runs once for the current p.", "look": "One new line in the output." }, "4": { "t": "After the loop", "b": "The list ran out of items, so Python left the loop.", "look": "The output box." } }, "predict": { "line": 4, "q": "After the loop, what does p refer to?", "target": { "v": "p" }, "opts": ["'eel'", "'cat'", "An error"], "fb": {} }, "variants": [{ "label": "3 pets" }], "check": { "code": "for c in 'hi':\n    print(c)", "q": "What is printed?", "opts": ["h then i", "hi", "An error"], "right": 0, "fb": ["Right. A string gives its characters one at a time.", "Not quite. for walks through a string one character at a time.", "Not quite. Strings can be looped over."] } }, "loop_total": { "topic": "Loops", "title": "How does a running total grow?", "recap": "A running total needs three parts: start it before the loop, update it inside with old + value, and read it after the loop. Resetting it inside the loop throws away the progress each time.", "dec": "Another price left? Yes: add it to total and ask again. No: print total.", "code": "prices = [4, 10, 6]\ntotal = 0\nfor x in prices:\n    total = total + x\nprint(total)\n", "pseudo": ["Three prices.", "Start the total at 0.", "For each price x:", "new total = old total + x.", "Show the total."], "lines": { "2": { "t": "Start at zero", "b": "The accumulator must exist before the loop, starting at a value that changes nothing: 0 for adding.", "look": "total is 0." }, "3": { "t": "Next price", "b": "x moves to the next price.", "look": "x changes." }, "4": { "t": "Old + value = new", "b": "The right side uses the old total, adds x, and then total moves to the new value.", "look": "total grows by x." }, "5": { "t": "Show the result", "b": "After the last price, total holds the sum.", "look": "The output box." } }, "predict": { "line": 5, "q": "What will print(total) show?", "target": { "out": true }, "opts": ["20", "6", "0"], "fb": { "0": "Not quite. The loop body ran three times and changed total.", "6": "Not quite. total kept growing: each pass added to the old total, it did not replace it." } }, "variants": [{ "label": "[4, 10, 6]" }, { "label": "[]", "from": "[4, 10, 6]", "to": "[]", "opts": ["0", "An error", "None"] }, { "label": "total inside", "from": "total = 0\nfor x in prices:\n", "to": "for x in prices:\n    total = 0\n", "opts": ["6", "20", "0"] }], "check": { "code": "n = 1\nfor k in [2, 3]:\n    n = n * k", "q": "What is n?", "opts": ["6", "5", "3"], "right": 0, "fb": ["Right. 1 * 2 * 3.", "Not quite. The update multiplies.", "Not quite. n kept the result from the first pass too."] } }, "loop_count": { "topic": "Loops", "title": "How do I count matches?", "recap": "Counting is a running total that adds 1 only when a condition is True. The if inside the loop decides, item by item, whether to count.", "dec": "For each word: starts with a? Yes: count it. No: skip to the next word.", "code": "words = ['ant', 'bee', 'ape', 'cat']\ncount = 0\nfor w in words:\n    if w.startswith('a'):\n        count = count + 1\nprint(count)\n", "pseudo": ["Four words.", "No matches yet.", "For each word w:", "does it start with a?", "yes: add one to count.", "Show count."], "lines": { "4": { "t": "Check this item", "b": "The if runs once per word. Only matching words reach the next line.", "look": "Which line runs next." }, "5": { "t": "Count it", "b": "A match: count goes up by one.", "look": "count changes." } }, "predict": { "line": 6, "q": "What will print(count) show?", "target": { "out": true }, "opts": ["2", "4", "1"], "fb": { "1": "Not quite. ape starts with a too.", "4": "Not quite. count only goes up when the if is True." } }, "variants": [{ "label": "starts with 'a'" }, { "label": "contains 'e'", "from": "w.startswith('a')", "to": "'e' in w", "opts": ["2", "4", "1"] }], "check": { "code": "c = 0\nfor n in [3, 8, 5, 10]:\n    if n > 4:\n        c = c + 1", "q": "What is c?", "opts": ["3", "2", "4"], "right": 0, "fb": ["Right. 8, 5 and 10.", "Not quite. 5 > 4 is True too.", "Not quite. 3 is not more than 4."] } }, "loop_filter": { "topic": "Loops", "title": "How do I keep only some items?", "recap": "Filtering builds a new list: start empty, loop over the original, and append only the items that pass the test. nums itself is never changed.", "dec": "For each number: positive? Yes: append it. No: move on.", "code": "nums = [5, -2, 8, -1]\npositives = []\nfor n in nums:\n    if n > 0:\n        positives.append(n)\nprint(positives)\n", "pseudo": ["Four numbers.", "Start an empty result list.", "For each n:", "is it positive?", "yes: add it to the result.", "Show the result."], "lines": { "2": { "t": "An empty result", "b": "The filtered items go into a new list. The original list is not changed.", "look": "positives is an empty list." }, "5": { "t": "Keep it", "b": "append adds n to the end of positives.", "look": "A new cell appears in positives." } }, "predict": { "line": 6, "q": "What will print(positives) show?", "target": { "out": true }, "opts": ["[5, 8]", "[5, -2, 8, -1]", "[-2, -1]"], "fb": { "[5, -2, 8, -1]": "Not quite. Only items that pass the if are appended." } }, "variants": [{ "label": "n > 0" }, { "label": "n % 2 == 0", "from": "n > 0", "to": "n % 2 == 0", "opts": ["[-2, 8]", "[8]", "[5, -1]"] }], "check": { "code": "out = []\nfor s in ['a', '', 'b']:\n    if s:\n        out.append(s)", "q": "What is out?", "opts": ["['a', 'b']", "['a', '', 'b']", "['']"], "right": 0, "fb": ["Right. An empty string counts as False.", "Not quite. The empty string fails the if.", "Not quite. That is the one that was left out."] } }, "loop_while": { "topic": "Loops", "title": "When does a while loop stop?", "recap": "A while loop checks before each pass, so the value that finally fails the check is the one left behind: 27. If the condition is False at the start, the body never runs at all.", "dec": "Is n < 20? Yes: triple n and ask again. No: leave the loop and print.", "code": "n = 1\nwhile n < 20:\n    n = n * 3\nprint(n)\n", "pseudo": ["n is 1.", "While n is below 20:", "triple n.", "Show n."], "lines": { "2": { "t": "Check first", "b": "while checks its condition before every pass. True: run the body. False: leave the loop.", "look": "Which line runs next." }, "3": { "t": "Change the condition", "b": "The body must move n toward the exit, or the loop never ends.", "look": "n grows." }, "4": { "t": "After the loop", "b": "The check was False, so the loop stopped.", "look": "The output box." } }, "predict": { "line": 4, "q": "What will print(n) show?", "target": { "out": true }, "opts": ["27", "9", "20"], "fb": { "9": "Not quite. 9 < 20 is still True, so the body ran once more.", "20": "Not quite. n only takes values 1, 3, 9, 27." } }, "variants": [{ "label": "n < 20" }, { "label": "n < 9", "from": "n < 20", "to": "n < 9", "opts": ["9", "27", "3"] }, { "label": "n = 50", "from": "n = 1\n", "to": "n = 50\n", "opts": ["50", "150", "An error"] }], "check": { "code": "k = 10\nwhile k > 0:\n    k = k - 4", "q": "What is k at the end?", "opts": ["-2", "2", "0"], "right": 0, "fb": ["Right. 10, 6, 2, then -2 fails the check.", "Not quite. 2 > 0 is True, so it ran once more.", "Not quite. k skips over 0: 2 - 4 is -2."] } }, "loop_break": { "topic": "Loops", "title": "What do break and continue skip?", "recap": "Output was 1, 3, end. continue skipped printing 2 but kept looping. break stopped the loop at 4, so 4 and 5 were never printed, and n was left at 4.", "dec": "For each n: is it 2? Skip to the next n. Is it 4? Leave the loop. Otherwise print it.", "code": "for n in [1, 2, 3, 4, 5]:\n    if n == 2:\n        continue\n    if n == 4:\n        break\n    print(n)\nprint('end')\n", "pseudo": ["For each n from 1 to 5:", "if n is 2,", "skip the rest of this pass.", "if n is 4,", "leave the loop completely.", "show n.", "Show end."], "lines": { "3": { "t": "continue", "b": "continue skips the rest of this pass and goes straight back to take the next item.", "look": "print(n) is skipped for 2." }, "5": { "t": "break", "b": "break leaves the loop at once. The remaining items are never taken.", "look": "The next line is after the loop." } }, "predict": { "line": 7, "q": "After the loop, what is n?", "target": { "v": "n" }, "opts": ["4", "5", "2"], "fb": {} }, "variants": [{ "label": "continue at 2, break at 4" }], "check": { "code": "for c in 'abc':\n    if c == 'b':\n        break\n    print(c)", "q": "What is printed?", "opts": ["a", "a c", "a b"], "right": 0, "fb": ["Right. break stops before c.", "Not quite. That would be continue.", "Not quite. break runs before print(c) for b."] } }, "dict_lookup": { "topic": "Dicts, tuples and sets", "title": "How does a dict find a value by key?", "recap": "A dict maps keys to values. d[key] = value adds a pair, or replaces the value if the key already exists. Each key appears at most once.", "code": "ages = {'Ana': 9, 'Ben': 11}\nages['Cy'] = 7\nb = ages['Ben']\nprint(b, len(ages))\n", "pseudo": ["A dict from names to ages.", "Add a new key Cy.", "Look up Ben.", "Show it and the size."], "lines": { "1": { "t": "Keys and values", "b": "A dict stores pairs. You look things up by key, not by position.", "look": "The dict object with two rows." }, "2": { "t": "Add a pair", "b": "Assigning to a new key adds a row. Assigning to an existing key would replace its value.", "look": "A new row Cy appears." }, "3": { "t": "Look up", "b": "ages['Ben'] goes straight to the key Ben and gives its value.", "look": "b holds 11." } }, "predict": { "line": 3, "q": "What will b = ages['Ben'] hold?", "target": { "v": "b" }, "opts": ["11", "1", "'Ben'"], "fb": { "1": "Not quite. Dicts are looked up by key, not by position." } }, "variants": [{ "label": "ages['Ben']" }, { "label": "ages['Ben'] = 7", "from": "ages['Cy'] = 7", "to": "ages['Ben'] = 7", "q": "After ages['Ben'] = 7, what will b hold?", "opts": ["7", "11", "An error"] }], "check": { "code": "d = {'a': 1}\nd['a'] = 5\nn = len(d)", "q": "What is n?", "opts": ["1", "2"], "right": 0, "fb": ["Right. a was replaced, not added again.", "Not quite. Keys are unique; the value of a was replaced."] } }, "dict_get": { "topic": "Dicts, tuples and sets", "title": "What happens with a missing key?", "recap": "Use d[key] when the key must be there (a missing key is a bug you want to see). Use d.get(key, default) when a missing key is normal.", "code": "stock = {'apple': 3}\nn = stock.get('pear', 0)\nm = stock['pear']\nprint(n, m)\n", "pseudo": ["A dict with one key.", "Get pear, or 0 if it is missing.", "Look up pear directly.", "Show both."], "lines": { "2": { "t": "get with a default", "b": "get returns the value if the key exists, and the default you give otherwise. It never raises an error.", "look": "n holds 0." }, "3": { "t": "Square brackets", "b": "d[key] insists that the key exists. A missing key raises KeyError.", "look": "Watch for an error." } }, "predict": { "line": 3, "q": "What happens on m = stock['pear']?", "target": { "v": "m" }, "opts": ["An error", "0", "None"], "fb": { "0": "Not quite. Only get uses a default. Square brackets raise KeyError.", "None": "Not quite. A missing key with [] is an error, not None." } }, "variants": [{ "label": "'pear'" }, { "label": "'apple'", "from": "stock['pear']", "to": "stock['apple']", "q": "What will m = stock['apple'] hold?", "opts": ["3", "An error", "0"] }], "check": { "code": "d = {}\nx = d.get('k')", "q": "What is x?", "opts": ["None", "An error", "0"], "right": 0, "fb": ["Right. Without a default, get returns None.", "Not quite. get never raises KeyError.", "Not quite. 0 only if you pass it as the default."] } }, "dict_count": { "topic": "Dicts, tuples and sets", "title": "How do I count things with a dict?", "recap": "counts[v] = counts.get(v, 0) + 1 is the standard counting pattern. With counts[v] instead of get, the very first vote fails with KeyError because there is no old count yet.", "dec": "For each vote: seen before? Add 1 to its count. Not seen? Start it at 0 + 1.", "code": "votes = ['red', 'blue', 'red', 'red']\ncounts = {}\nfor v in votes:\n    counts[v] = counts.get(v, 0) + 1\nprint(counts)\n", "pseudo": ["Four votes.", "An empty tally.", "For each vote v:", "its count is the old count (or 0) plus one.", "Show the tally."], "lines": { "2": { "t": "An empty tally", "b": "The dict will map each colour to how many times it was seen.", "look": "counts is empty." }, "4": { "t": "Update the tally", "b": "get(v, 0) gives the old count, or 0 the first time a colour is seen. Then 1 is added and stored back.", "look": "One row changes or appears." } }, "predict": { "line": 5, "q": "What will print(counts) show?", "target": { "out": true }, "opts": ["{'red': 3, 'blue': 1}", "{'red': 1, 'blue': 1}", "{'red': 4}"], "fb": { "{'red': 1, 'blue': 1}": "Not quite. The old count is read each time, so red keeps growing." } }, "variants": [{ "label": "get(v, 0)" }, { "label": "counts[v]", "from": "counts.get(v, 0)", "to": "counts[v]", "pline": 4, "q": "What happens the first time counts[v] + 1 runs?", "opts": ["counts becomes {'red': 1}", "An error"] }], "check": { "code": "c = {}\nfor ch in 'aba':\n    c[ch] = c.get(ch, 0) + 1", "q": "What is c['a']?", "opts": ["2", "1", "3"], "right": 0, "fb": ["Right. a appears twice.", "Not quite. The count is updated, not replaced.", "Not quite. There are only two a characters."] } }, "tup_unpack": { "topic": "Dicts, tuples and sets", "title": "How does tuple unpacking work?", "recap": "Unpacking gives each part of a tuple its own name, and the counts must match: three values into two names raises ValueError. x, y = y, x swaps safely because the right side is finished first.", "code": "point = (3, 8)\nx, y = point\nx, y = y, x\nprint(x, y)\n", "pseudo": ["A pair of numbers.", "Give each part its own name.", "Swap the two names.", "Show them."], "lines": { "1": { "t": "A tuple", "b": "A tuple is an ordered group of values that cannot be changed after it is made.", "look": "point refers to a tuple." }, "2": { "t": "Unpack", "b": "The names on the left get the parts on the right, in order. The counts must match.", "look": "x is 3 and y is 8." }, "3": { "t": "Swap", "b": "The right side y, x is built first, as a new tuple (8, 3). Then it is unpacked into x and y. No temporary name is needed.", "look": "x and y trade values." } }, "predict": { "line": 3, "q": "What will x hold after x, y = y, x?", "target": { "v": "x" }, "opts": ["8", "3", "An error"], "fb": { "3": "Not quite. The right side (8, 3) is built before anything is assigned." } }, "variants": [{ "label": "(3, 8)" }, { "label": "(3, 8, 1)", "from": "(3, 8)", "to": "(3, 8, 1)", "pline": 2, "q": "With point = (3, 8, 1), what happens on x, y = point?", "opts": ["x is 3, y is 8", "An error"] }], "check": { "code": "a, b = 'hi'", "q": "What is b?", "opts": ["'i'", "'h'", "An error"], "right": 0, "fb": ["Right. Any sequence can be unpacked, even a string.", "Not quite. b gets the second item.", "Not quite. The string has exactly two characters, so it works."] } }, "set_dedupe": { "topic": "Dicts, tuples and sets", "title": "How does a set drop duplicates?", "recap": 'set(tags) kept py, web and ai once each, so its length is 3. Use a set when you need unique values or fast "is it in here?" checks. If you need order or positions, use a list.', "code": "tags = ['py', 'web', 'py', 'ai', 'web']\nunique = set(tags)\nn = len(unique)\nprint(n, 'ai' in unique)\n", "pseudo": ["Five tags with repeats.", "Build a set: each value kept once.", "Count them.", "Show the count and whether ai is in it."], "lines": { "2": { "t": "Build a set", "b": "A set keeps each value at most once. Adding a value that is already there does nothing. A set has no order and no index.", "look": "The set has fewer items than the list." }, "4": { "t": "Fast membership", "b": "in on a set does not walk the items; it jumps straight to where the value would be.", "look": "The output box." } }, "predict": { "line": 3, "q": "What will n hold?", "target": { "v": "n" }, "opts": ["3", "5", "2"], "fb": { "5": "Not quite. The set keeps py and web only once each." } }, "variants": [{ "label": "5 tags" }], "check": { "code": "s = {1, 2}\ns.add(2)\nk = len(s)", "q": "What is k?", "opts": ["2", "3"], "right": 0, "fb": ["Right. 2 was already in the set.", "Not quite. Adding an existing value does nothing."] } }, "fn_frame": { "topic": "Functions", "title": "Where do arguments go when a function is called?", "recap": "Calling area made a fresh frame. The arguments went into the parameters by position, result lived only in that frame, and return carried the value back to a. When the call ended, its frame was thrown away.", "dec": "There are no branches here. The key question at each line is: which frame am I in?", "code": "def area(width, height):\n    result = width * height\n    return result\n\na = area(3, 4)\nprint(a)\n", "pseudo": ["Define area: it takes a width and a height.", "Inside: multiply them and call it result.", "Send result back to whoever called.", "(blank)", "Call area with 3 and 4. Store the answer in a.", "Show a."], "lines": { "1": { "t": "Define the function", "b": "def stores the function under the name area. Its body does not run yet.", "look": "The Main program box now holds area. Nothing else happened." }, "2": { "t": "Work inside the frame", "b": "result is a local name. It lives in the call’s frame, not in the Main program box (Python calls it the global frame).", "look": "result appears inside the area() frame only." }, "3": { "t": "Return", "b": "return sends the value back to the line that called area. The frame and its local names disappear.", "look": "The area() frame is gone, and a holds the returned value." }, "5": { "t": "Call the function", "b": "Python creates a new frame for this call. The parameters width and height receive the argument values, in order.", "look": "A second frame appears below the global one." }, "6": { "t": "Print", "b": "a is an ordinary global name now.", "look": "The output box." } }, "predict": { "line": 5, "q": "What will a hold after the call?", "target": { "v": "a" }, "opts": ["12", "7", "None"], "fb": { "7": "Not quite. The body multiplies: width * height.", "None": "Not quite. area ends with return result, so the call hands back a value." } }, "variants": [{ "label": "area(3, 4)" }, { "label": "area(5, 2)", "from": "area(3, 4)", "to": "area(5, 2)", "opts": ["10", "7", "None"] }, { "label": "area(0, 9)", "from": "area(3, 4)", "to": "area(0, 9)", "opts": ["0", "9", "None"] }], "check": { "code": "def half(n):\n    h = n / 2\n    return h\n\nx = half(10)\nprint(h)", "q": "What happens on the last line?", "opts": ["It prints 5.0", "A NameError"], "right": 1, "fb": ["Not quite. h was local to half. Its frame is gone once the call returns.", "Right. h existed only inside the call’s frame, so the Main program box has no h."] } }, "fn_return": { "topic": "Functions", "title": "Why did my function print but give back None?", "recap": "show_double printed 10 and then gave back None, because it had no return. double printed nothing and gave back 10. Use print to show something to a person, and return to give a value to the code that called you.", "code": "def show_double(n):\n    print(n * 2)\n\ndef double(n):\n    return n * 2\n\nx = show_double(5)\ny = double(5)\nprint(x, y)\n", "pseudo": ["Define show_double: it prints twice n.", "(its body)", "(blank)", "Define double: it returns twice n.", "(its body)", "(blank)", "Call show_double(5) and store what it gives back in x.", "Call double(5) and store what it gives back in y.", "Show x and y."], "lines": { "2": { "t": "print shows a value", "b": "print writes to the output. It does not hand anything back to the caller.", "look": "10 appears in the output, but no value is returned yet." }, "5": { "t": "return hands back a value", "b": "return gives 10 to the caller. Nothing is printed.", "look": "The output did not change." }, "7": { "t": "Call show_double", "b": "A frame is created with n = 5.", "look": "The show_double() frame." }, "8": { "t": "Back with nothing", "b": "show_double ended without a return statement, so Python handed back None.", "look": "x holds None." }, "9": { "t": "Print both", "b": "x is None and y is 10.", "look": "The output box." } }, "predict": { "line": 7, "q": "What will x hold after show_double(5)?", "target": { "v": "x" }, "opts": ["10", "None", "An error"], "fb": { "10": "Not quite. 10 is printed, but print does not give a value back. A function with no return gives back None.", "An error": "No error. Calling a function with no return is fine. It just gives back None." } }, "variants": [{ "label": "n = 5" }], "check": { "code": "def f():\n    print('hi')\n\nr = f()", "q": "What is r?", "opts": ["'hi'", "None"], "right": 1, "fb": ["Not quite. hi is printed, but f has no return.", "Right. A function without return gives back None."] } }, "fn_params": { "topic": "Functions", "title": "How do default and keyword arguments fill the parameters?", "recap": "greet('Ana') used the default greeting. greet('Ben', 'Hi') filled the parameters by position. greet(greeting='Yo', name='Cy') matched by name, so the order of the keywords did not matter.", "code": "def greet(name, greeting='Hello'):\n    return greeting + ', ' + name\n\na = greet('Ana')\nb = greet('Ben', 'Hi')\nc = greet(greeting='Yo', name='Cy')\nprint(a)\nprint(b)\nprint(c)\n", "pseudo": ["Define greet. greeting is optional and defaults to Hello.", "Join greeting and name.", "(blank)", "Call with one argument: the default fills greeting.", "Call with two: they fill name, then greeting.", "Call with keywords: each value goes to the parameter it names.", "Show a.", "Show b.", "Show c."], "lines": { "4": { "t": "Use the default", "b": "Only name was given, so greeting takes its default value.", "look": "The frame shows both parameters filled." }, "5": { "t": "Positional arguments", "b": "Arguments fill parameters left to right.", "look": "name and greeting in the new frame." }, "6": { "t": "Keyword arguments", "b": "With name=value, order does not matter. Each value goes to the parameter with that name.", "look": "Compare the order in the call with the frame." } }, "predict": { "line": 6, "q": "What will c hold?", "target": { "v": "c" }, "opts": ["'Yo, Cy'", "'Cy, Yo'", "An error"], "fb": { "'Cy, Yo'": "Not quite. Keywords match by name, not position: greeting is Yo and name is Cy.", "An error": "No error. Keyword arguments may come in any order." } }, "variants": [{ "label": "keywords" }], "check": { "code": "def box(w, h=1):\n    return w * h\n\nv = box(h=3, w=2)", "q": "What is v?", "opts": ["6", "2", "An error"], "right": 0, "fb": ["Right. w is 2 and h is 3, matched by name.", "Not quite. h was given as 3, so the default 1 is not used.", "No error. Keywords can be in any order."] } }, "fn_scope": { "topic": "Functions", "title": "Why did the global count stay the same?", "recap": "Two names called count existed at once: a global one holding 10 and a local one holding 1. Inside bump, Python found the local one first. When bump finished, the local name vanished and the global count was untouched.", "dec": "Name lookup asks, in order: is the name local? If not, is it in an enclosing function? If not, is it global? If not, is it built in? (the LEGB rule)", "code": "count = 10\n\ndef bump():\n    count = 1\n    return count + 1\n\nr = bump()\nprint(r, count)\n", "pseudo": ["Make a global name count = 10.", "(blank)", "Define bump.", "Inside bump: make a local name count = 1.", "Return local count + 1.", "(blank)", "Call bump; store the result in r.", "Show r and the global count."], "lines": { "4": { "t": "A local name with the same spelling", "b": "Assigning inside a function creates a local name. It does not touch the global count.", "look": "Two different count names: one per frame." }, "5": { "t": "Return", "b": "Python looks up count in the nearest frame first: the local one.", "look": "The local count, not the global one." }, "8": { "t": "Print", "b": "Outside bump, count means the global name again.", "look": "The output box." } }, "predict": { "line": 8, "q": "What will print(r, count) show?", "target": { "out": true }, "opts": ["2 10", "2 1", "11 10"], "fb": { "2 1": "Not quite. count = 1 made a local name inside bump. The global count is still 10.", "11 10": "Not quite. Inside bump, count means the local one, which is 1." } }, "variants": [{ "label": "count = 1 inside" }], "check": { "code": "x = 5\n\ndef f():\n    return x * 2\n\nprint(f())", "q": "What is printed?", "opts": ["10", "An error"], "right": 0, "fb": ["Right. f has no local x, so Python looks outward and finds the global x.", "Not quite. Reading a global inside a function is fine. Only assigning creates a local."] } }, "fd_legb": { "topic": "Functions in depth", "title": "Where does Python look up a name?", "recap": "Python looks a name up in four places, in order: Local, Enclosing function, Global, Built-in (LEGB). The first match wins. Remove outer’s x and the search continues out to the global x.", "dec": "Looking up x: is it local to inner? No. Is it in outer? Yes: use it. (If not, try global, then built-in.)", "code": "x = 'global'\n\ndef outer():\n    x = 'enclosing'\n    def inner():\n        return x\n    return inner()\n\nr = outer()\nprint(r, x)\n", "pseudo": ["A global x.", "(blank)", "Define outer:", "it has its own x.", "Define inner inside it:", "inner returns x (it has no x of its own).", "outer returns what inner gives.", "(blank)", "Call outer.", "Show r and the global x."], "lines": { "4": { "t": "An enclosing name", "b": "This x is local to outer. It does not touch the global x.", "look": "The outer() frame has its own x." }, "6": { "t": "Look up x", "b": "inner has no x. Python searches outward: Local, then Enclosing (outer), then Global, then Built-in. That order is called LEGB. It finds outer’s x first.", "look": "The inner() frame has no names at all." }, "10": { "t": "The global is untouched", "b": "The global x was never changed.", "look": "The output box." } }, "predict": { "line": 9, "q": "What will r hold?", "target": { "v": "r" }, "opts": ["'enclosing'", "'global'", "An error"], "fb": { "'global'": "Not quite. The enclosing function’s x is found before the global one." } }, "variants": [{ "label": "outer has x" }, { "label": "outer has no x", "from": "    x = 'enclosing'\n", "to": "    pass\n", "opts": ["'global'", "'enclosing'", "An error"] }], "check": { "code": "len = 3\nn = len('abc')", "q": "What happens?", "opts": ["An error", "n is 3"], "right": 0, "fb": ["Right. The global len (an int) hides the built-in len, so calling it fails.", "Not quite. The global name len is found before the built-in, and 3 cannot be called."] } }, "fd_default": { "topic": "Functions in depth", "title": "Why does my default list remember old calls?", "recap": "A mutable default (a list or dict) is shared by every call. The fix is bag=None, then make a new list inside the function when bag is None.", "code": "def add(item, bag=[]):\n    bag.append(item)\n    return bag\n\na = add('pen')\nb = add('cup')\nprint(b)\n", "pseudo": ["Define add, with a default bag made ONCE, when def runs.", "Put the item in the bag.", "Return the bag.", "(blank)", "Call without a bag.", "Call again without a bag.", "Show b."], "lines": { "1": { "t": "The default is made once", "b": "Default values are created when def runs, not on each call. Every call that leaves bag out shares that one list.", "look": "The function object is created." }, "2": { "t": "Change the shared list", "b": "append changes the default list itself.", "look": "The list grows." }, "6": { "t": "Second call", "b": "bag again refers to the same default list, which already holds pen.", "look": "bag points at the same list as a." } }, "predict": { "line": 7, "q": "What will print(b) show?", "target": { "out": true }, "opts": ["['pen', 'cup']", "['cup']", "['pen']"], "fb": { "['cup']": "Not quite. Both calls used the same default list, created once." } }, "variants": [{ "label": "bag=[]" }, { "label": "bag=None", "from": "def add(item, bag=[]):\n    bag.append(item)\n", "to": "def add(item, bag=None):\n    bag = bag or []; bag.append(item)\n", "opts": ["['cup']", "['pen', 'cup']", "None"] }], "check": { "code": "def f(d={}):\n    d['n'] = d.get('n', 0) + 1\n    return d['n']\nf()\nx = f()", "q": "What is x?", "opts": ["2", "1"], "right": 0, "fb": ["Right. The same dict is reused.", "Not quite. The default dict is shared, so n keeps counting."] } }, "fd_args": { "topic": "Functions in depth", "title": "What do *args and **kwargs collect?", "recap": "*args packs extra positional arguments into a tuple; **kwargs packs extra keyword arguments into a dict. The same stars unpack when calling: f(*xs, **opts).", "code": "def report(title, *args, **kwargs):\n    return title, args, kwargs\n\nr = report('Q1', 5, 9, unit='kg', round=True)\nprint(r[1], r[2])\n", "pseudo": ["Define report: one named parameter, then a catch-all for extra positions and one for extra keywords.", "Return all three.", "(blank)", "Call it with 2 extra values and 2 keywords.", "Show what was collected."], "lines": { "4": { "t": "Collect the extras", "b": "title takes 'Q1'. *args gathers every extra positional value into a tuple. **kwargs gathers every extra keyword into a dict.", "look": "The report() frame shows args and kwargs." } }, "predict": { "line": 5, "q": "What will print(r[1], r[2]) show?", "target": { "out": true }, "opts": ["(5, 9) {'unit': 'kg', 'round': True}", "[5, 9] {'unit': 'kg', 'round': True}", "5 9"], "fb": { "[5, 9] {'unit': 'kg', 'round': True}": "Not quite. *args is always a tuple, not a list." } }, "variants": [{ "label": "2 extras" }], "check": { "code": "def f(*a):\n    return len(a)\nn = f()", "q": "What is n?", "opts": ["0", "An error", "None"], "right": 0, "fb": ["Right. args is just an empty tuple.", "Not quite. *args accepts zero values too.", "Not quite. len of an empty tuple is 0."] } }, "fd_kwonly": { "topic": "Functions in depth", "title": "What does a bare * in the parameters do?", "recap": "Parameters after a bare * are keyword-only. area(2, 3, unit='cm') works; area(2, 3, 'cm') raises TypeError. Use it for options that would be confusing as a bare value.", "code": "def area(w, h, *, unit='m'):\n    return str(w * h) + unit\n\na = area(2, 3, unit='cm')\nb = area(2, 3, 'cm')\n", "pseudo": ["Define area: w and h by position; unit only by name.", "Return the area with its unit.", "(blank)", "Call with unit by name.", "Try to pass unit by position."], "lines": { "1": { "t": "Keyword-only", "b": "Every parameter after a bare * must be passed by name. This stops callers mixing up arguments.", "look": "The function is defined." }, "5": { "t": "Passed by position", "b": "Only w and h can be filled by position. A third positional value has nowhere to go.", "look": "Watch for an error." } }, "predict": { "line": 5, "q": "What happens on b = area(2, 3, 'cm')?", "target": { "v": "b" }, "opts": ["An error", "'6cm'", "'6m'"], "fb": { "'6cm'": "Not quite. unit comes after *, so it can only be passed as unit=..." } }, "variants": [{ "label": "with *" }, { "label": "without *", "from": "w, h, *, unit", "to": "w, h, unit", "opts": ["'6cm'", "An error", "'6m'"] }], "check": { "code": "def f(a, *, b):\n    return a + b\nx = f(1, b=2)", "q": "What is x?", "opts": ["3", "An error"], "right": 0, "fb": ["Right. b is passed by name.", "Not quite. Passing b by name is exactly what is required."] } }, "fd_lambda": { "topic": "Functions in depth", "title": "What is a lambda?", "recap": "A lambda is a one-expression function written inline. It is handy for small keys and callbacks. For anything longer, a def with a name is clearer.", "code": "words = ['kiwi', 'fig', 'banana']\nby_len = sorted(words, key=lambda w: len(w))\nprint(by_len)\n", "pseudo": ["Three words.", "Sort them, using each word’s length as its sort key.", "Show the sorted list."], "lines": { "2": { "t": "A small function", "b": "lambda w: len(w) is a function with no name. sorted calls it on each word and sorts by what it returns.", "look": "by_len is a new list." } }, "predict": { "line": 2, "q": "What will by_len hold?", "target": { "v": "by_len" }, "opts": ["['fig', 'kiwi', 'banana']", "['banana', 'fig', 'kiwi']", "['kiwi', 'fig', 'banana']"], "fb": { "['banana', 'fig', 'kiwi']": "Not quite. That is alphabetical order. The key sorts by length." } }, "variants": [{ "label": "key=len" }, { "label": "last letter", "from": "len(w)", "to": "w[-1]", "opts": ["['banana', 'fig', 'kiwi']", "['kiwi', 'fig', 'banana']", "['fig', 'kiwi', 'banana']"] }], "check": { "code": "f = lambda a, b: a * b\nx = f(3, 4)", "q": "What is x?", "opts": ["12", "7"], "right": 0, "fb": ["Right. The expression after the colon is returned.", "Not quite. The body multiplies."] } }, "fd_recursion": { "topic": "Functions in depth", "title": "How does recursion use the call stack?", "recap": "fact(3) waited on fact(2), which waited on fact(1). The base case returned 1, and the answers multiplied on the way back: 1, 2, 6. Without a reachable base case (try fact(0)), the calls never stop: standard Python raises RecursionError after about 1000 frames, and this site stops it after 600 steps.", "dec": "Is n == 1? Yes: return 1. No: call fact(n - 1) and wait, then multiply.", "code": "def fact(n):\n    if n == 1:\n        return 1\n    return n * fact(n - 1)\n\nx = fact(3)\nprint(x)\n", "pseudo": ["Define fact(n):", "if n is 1,", "the answer is 1 (the base case).", "otherwise n times fact of n - 1.", "(blank)", "Call fact(3).", "Show it."], "lines": { "2": { "t": "Base case?", "b": "Every recursive function needs a case that stops without calling itself.", "look": "The frame stack on the left." }, "3": { "t": "Bottom reached", "b": "fact(1) returns 1 directly. Now the waiting frames finish, one by one, in reverse order.", "look": "Frames start to disappear." }, "4": { "t": "Call itself", "b": "fact(3) cannot finish yet: it needs fact(2) first. A new frame is pushed for every call, each with its own n.", "look": "Frames stack up." } }, "predict": { "line": 6, "q": "What will x hold?", "target": { "v": "x" }, "opts": ["6", "3", "1"], "fb": { "1": "Not quite. 1 is only what the deepest call returns. Each waiting call multiplies it on the way back." } }, "variants": [{ "label": "fact(3)" }, { "label": "fact(0)", "from": "fact(3)", "to": "fact(0)", "opts": ["An error", "0", "1"] }], "check": { "code": "def s(n):\n    if n == 0:\n        return 0\n    return n + s(n - 1)\nx = s(3)", "q": "What is x?", "opts": ["6", "3", "0"], "right": 0, "fb": ["Right. 3 + 2 + 1 + 0.", "Not quite. The calls add up on the way back.", "Not quite. 0 is only the base case."] } }, "mut_immut": { "topic": "Mutability and copying", "title": "Why does += change a list but not a string?", "recap": "Immutable values (int, str, tuple) never change; operations make new ones. Mutable ones (list, dict, set) can change in place, and every name that refers to them sees it. xs = xs + [2] makes a new list, so ys keeps the old one.", "code": "s = 'ab'\nt = s\ns += 'c'\nxs = [1]\nys = xs\nxs += [2]\nprint(t, ys)\n", "pseudo": ["s is a string.", "t names the same string.", '"Add" to s.', "xs is a list.", "ys names the same list.", '"Add" to xs.', "Show t and ys."], "lines": { "3": { "t": "Strings are immutable", "b": "A string cannot change, so s += 'c' builds a new string and moves s to it. t still refers to the old one.", "look": "s and t now point at different strings." }, "6": { "t": "Lists are mutable", "b": "For a list, += extends the same list in place. ys refers to that list too, so it sees the change.", "look": "xs and ys still share one list." } }, "predict": { "line": 7, "q": "What will print(t, ys) show?", "target": { "out": true }, "opts": ["ab [1, 2]", "abc [1, 2]", "ab [1]"], "fb": { "abc [1, 2]": "Not quite. Strings cannot change. s moved to a new string; t kept the old one.", "ab [1]": "Not quite. += on a list changes that same list, which ys also refers to." } }, "variants": [{ "label": "+=" }, { "label": "xs = xs + [2]", "from": "xs += [2]", "to": "xs = xs + [2]", "opts": ["ab [1]", "ab [1, 2]", "abc [1]"] }], "check": { "code": "a = (1, 2)\nb = a\na += (3,)", "q": "What is b?", "opts": ["(1, 2)", "(1, 2, 3)"], "right": 0, "fb": ["Right. Tuples are immutable, so a moved to a new tuple.", "Not quite. A tuple cannot be extended in place."] } }, "mut_shallow": { "topic": "Mutability and copying", "title": "Why is copy() only one level deep?", "recap": "A shallow copy duplicates only the outer container. Inner objects are shared, so changing them through either name changes both. Adding or removing items in the outer list does not.", "code": "grid = [[1, 2], [3, 4]]\ncopy1 = grid.copy()\ncopy1[0].append(9)\ncopy1.append([5])\nprint(grid)\n", "pseudo": ["A list of two inner lists.", "Copy the outer list only.", "Change an inner list through the copy.", "Add a new row to the copy.", "Show the original."], "lines": { "2": { "t": "A shallow copy", "b": "copy() makes a new outer list, but its slots point at the same inner lists.", "look": "Two outer lists, sharing the inner ones." }, "3": { "t": "Change a shared inner list", "b": "copy1[0] is the same list object as grid[0].", "look": "The inner list changes for both." }, "4": { "t": "Change the outer copy", "b": "Appending to copy1 only changes the new outer list.", "look": "grid does not get the new row." } }, "predict": { "line": 5, "q": "What will print(grid) show?", "target": { "out": true }, "opts": ["[[1, 2, 9], [3, 4]]", "[[1, 2], [3, 4]]", "[[1, 2, 9], [3, 4], [5]]"], "fb": { "[[1, 2], [3, 4]]": "Not quite. The inner lists are shared, so the 9 shows in grid too.", "[[1, 2, 9], [3, 4], [5]]": "Not quite. The outer lists are separate, so the new row only went into copy1." } }, "variants": [{ "label": "copy()" }], "check": { "code": "a = [[0]]\nb = a[:]\nb[0][0] = 7", "q": "What is a?", "opts": ["[[7]]", "[[0]]"], "right": 0, "fb": ["Right. a[:] is a shallow copy; the inner list is shared.", "Not quite. Slicing copies only the outer list."] } }, "mut_deep": { "topic": "Mutability and copying", "title": "When do I need deepcopy?", "recap": "Use deepcopy when the data is nested and the copy must be fully independent. copy.copy (like list.copy() and slicing) is shallow.", "code": "import copy\ngrid = [[1, 2], [3, 4]]\nsafe = copy.deepcopy(grid)\nsafe[0].append(9)\nprint(grid, safe)\n", "pseudo": ["Load the copy module.", "A nested list.", "Copy every level.", "Change an inner list of the copy.", "Show both."], "lines": { "3": { "t": "A deep copy", "b": "deepcopy copies the outer list and, recursively, everything inside it. Nothing is shared.", "look": "Two separate sets of inner lists." }, "4": { "t": "Change the copy", "b": "safe[0] is its own list now.", "look": "Only safe changes." } }, "predict": { "line": 5, "q": "What will print(grid, safe) show?", "target": { "out": true }, "opts": ["[[1, 2], [3, 4]] [[1, 2, 9], [3, 4]]", "[[1, 2, 9], [3, 4]] [[1, 2, 9], [3, 4]]"], "fb": { "[[1, 2, 9], [3, 4]] [[1, 2, 9], [3, 4]]": "Not quite. That is what a shallow copy would do. deepcopy shares nothing." } }, "variants": [{ "label": "deepcopy" }, { "label": "copy.copy", "from": "copy.deepcopy(grid)", "to": "copy.copy(grid)", "opts": ["[[1, 2], [3, 4]] [[1, 2, 9], [3, 4]]", "[[1, 2, 9], [3, 4]] [[1, 2, 9], [3, 4]]"] }], "check": { "code": "import copy\na = {'k': [1]}\nb = copy.deepcopy(a)\nb['k'].append(2)", "q": "What is a['k']?", "opts": ["[1]", "[1, 2]"], "right": 0, "fb": ["Right. The inner list was copied too.", "Not quite. deepcopy made a new inner list."] } }, "mut_param": { "topic": "Mutability and copying", "title": "Can a function change the list I pass in?", "recap": "Arguments are passed by sharing a reference. Changing the object (append, item assignment) is visible to the caller. Assigning the parameter name to something new is not.", "code": "def add_bonus(scores):\n    scores.append(10)\n    scores = [0]\n\nmine = [5]\nadd_bonus(mine)\nprint(mine)\n", "pseudo": ["Define add_bonus(scores):", "add 10 to the list it was given,", "then point the local name at a new list.", "(blank)", "My list.", "Pass it in.", "Show my list."], "lines": { "2": { "t": "Change the shared list", "b": "append changes the object itself, so mine sees it.", "look": "The list grows." }, "3": { "t": "Rebind the local name", "b": "= only moves the local name scores. mine is not affected.", "look": "scores now points at a different list." }, "6": { "t": "Pass the list", "b": "The parameter scores refers to the same list object as mine. Nothing is copied.", "look": "Both names point at one list." } }, "predict": { "line": 7, "q": "What will print(mine) show?", "target": { "out": true }, "opts": ["[5, 10]", "[0]", "[5]"], "fb": { "[0]": "Not quite. scores = [0] only moved the local name.", "[5]": "Not quite. append changed the shared list." } }, "variants": [{ "label": "append then rebind" }], "check": { "code": "def f(n):\n    n = n + 1\nx = 1\nf(x)", "q": "What is x?", "opts": ["1", "2"], "right": 0, "fb": ["Right. n = n + 1 only rebinds the local name.", "Not quite. ints cannot change in place."] } }, "comp_loop": { "topic": "Comprehensions", "title": "How is a comprehension like a loop?", "recap": "[expression for item in iterable] builds a new list by running the expression once per item. It is shorter than the loop-and-append version and does exactly the same thing.", "code": "nums = [1, 2, 3]\nsquares = [n * n for n in nums]\nprint(squares)\n", "pseudo": ["Three numbers.", "Make a new list: n * n for each n in nums.", "Show it."], "lines": { "2": { "t": "A loop in one line", "b": "Read it as: for each n in nums, put n * n into a new list. It does the same work as an empty list plus a for loop with append.", "look": "squares is a new list." } }, "predict": { "line": 2, "q": "What will squares hold?", "target": { "v": "squares" }, "opts": ["[1, 4, 9]", "[1, 2, 3]", "14"], "fb": { "14": "Not quite. A list comprehension builds a list, not a sum." } }, "variants": [{ "label": "n * n" }, { "label": "n + 10", "from": "n * n", "to": "n + 10", "opts": ["[11, 12, 13]", "[1, 2, 3]", "36"] }], "check": { "code": "xs = [c.upper() for c in 'hi']", "q": "What is xs?", "opts": ["['H', 'I']", "'HI'"], "right": 0, "fb": ["Right. One item per character.", "Not quite. Square brackets make a list."] } }, "comp_filter": { "topic": "Comprehensions", "title": "How does if filter inside a comprehension?", "recap": "[x for x in items if test] keeps only the items that pass the test. It is the one-line version of the filtering loop.", "code": "temps = [18, 25, 31, 12]\nwarm = [t for t in temps if t > 20]\nprint(warm)\n", "pseudo": ["Four temperatures.", "Keep each t only if it is above 20.", "Show them."], "lines": { "2": { "t": "Filter", "b": "The if at the end decides which items go into the new list. Items that fail are skipped.", "look": "warm has fewer items." } }, "predict": { "line": 2, "q": "What will warm hold?", "target": { "v": "warm" }, "opts": ["[25, 31]", "[18, 25, 31, 12]", "[True, True]"], "fb": { "[True, True]": "Not quite. The if filters; the items themselves are kept." } }, "variants": [{ "label": "t > 20" }, { "label": "t % 2 == 0", "from": "t > 20", "to": "t % 2 == 0", "opts": ["[18, 12]", "[25, 31]", "[18]"] }], "check": { "code": "xs = [n for n in range(6) if n % 3 == 0]", "q": "What is xs?", "opts": ["[0, 3]", "[3]", "[0, 3, 6]"], "right": 0, "fb": ["Right. range(6) is 0 to 5.", "Not quite. 0 % 3 is 0 too.", "Not quite. range(6) stops before 6."] } }, "comp_dictset": { "topic": "Comprehensions", "title": "How do dict and set comprehensions work?", "recap": "Curly braces with key: value make a dict comprehension; curly braces with just a value make a set comprehension. Both drop duplicates by key or value.", "code": "names = ['ana', 'ben', 'ana']\nlengths = {n: len(n) for n in names}\nfirsts = {n[0] for n in names}\nprint(lengths, len(firsts))\n", "pseudo": ["Three names, one repeated.", "Build a dict: name to length.", "Build a set of first letters.", "Show both."], "lines": { "2": { "t": "Dict comprehension", "b": "{key: value for ...} builds a dict. A repeated key just overwrites itself.", "look": "lengths has 2 keys." }, "3": { "t": "Set comprehension", "b": "{value for ...} builds a set, so duplicates disappear.", "look": "firsts has 2 items." } }, "predict": { "line": 2, "q": "What will lengths hold?", "target": { "v": "lengths" }, "opts": ["{'ana': 3, 'ben': 3}", "{'ana': 3, 'ben': 3, 'ana': 3}", "[3, 3, 3]"], "fb": { "{'ana': 3, 'ben': 3, 'ana': 3}": "Not quite. A dict cannot hold the same key twice." } }, "variants": [{ "label": "3 names" }], "check": { "code": "d = {k: k * 2 for k in [1, 2]}", "q": "What is d?", "opts": ["{1: 2, 2: 4}", "[2, 4]"], "right": 0, "fb": ["Right.", "Not quite. key: value inside braces makes a dict."] } }, "cls_blueprint": { "topic": "Classes and objects", "title": "What is the difference between a class and an object?", "recap": "One class, Dog, built two separate objects. Each object stored its own name through self. A class is the blueprint, and an object is one thing built from it.", "code": "class Dog:\n    def __init__(self, name):\n        self.name = name\n\na = Dog('Rex')\nb = Dog('Bo')\nprint(a.name, b.name)\n", "pseudo": ["Define the class Dog: the blueprint.", "When a Dog is built, store its name on it.", "(store the name)", "(blank)", "Build a Dog named Rex. Call it a.", "Build a Dog named Bo. Call it b.", "Show both names."], "lines": { "1": { "t": "Define the class", "b": "class creates a blueprint. No dog exists yet.", "look": "The class box on the right lists the methods." }, "3": { "t": "Store data on the object", "b": "self.name = name puts an attribute on this object only.", "look": "The object box gains a name row." }, "5": { "t": "Build an object", "b": "Dog('Rex') makes a new, empty object and runs __init__ on it. self is that new object.", "look": "self in the __init__ frame points to the new object." }, "6": { "t": "Build a second object", "b": "The same blueprint builds another, separate object with its own name.", "look": "Two object boxes, both pointing to the one class." } }, "predict": { "line": 7, "q": "What will print(a.name, b.name) show?", "target": { "out": true }, "opts": ["Rex Bo", "Bo Bo", "Rex Rex"], "fb": { "Bo Bo": "Not quite. Each object keeps its own name. Building b did not change a.", "Rex Rex": "Not quite. b was built with Bo, and it is a separate object." } }, "variants": [{ "label": "two dogs" }], "check": { "code": "class Cup:\n    def __init__(self, ml):\n        self.ml = ml\n\nx = Cup(200)\ny = Cup(300)\nx.ml = 50", "q": "What is y.ml?", "opts": ["50", "300"], "right": 1, "fb": ["Not quite. x and y are different objects. Changing x.ml leaves y alone.", "Right. Each object has its own ml."] } }, "cls_self": { "topic": "Classes and objects", "title": "How does a method know which object to change?", "recap": "Every call c.tick() passed the object before the dot in as self. So tick changed c1’s count twice and c2’s count once. self is how one method works for every object.", "code": "class Counter:\n    def __init__(self):\n        self.count = 0\n\n    def tick(self):\n        self.count = self.count + 1\n\nc1 = Counter()\nc2 = Counter()\nc1.tick()\nc1.tick()\nc2.tick()\nprint(c1.count, c2.count)\n", "pseudo": ["Define Counter.", "When built, start count at 0.", "(start at 0)", "(blank)", "tick adds 1 to this object’s count.", "(add 1)", "(blank)", "Build c1.", "Build c2.", "Tick c1.", "Tick c1 again.", "Tick c2.", "Show both counts."], "lines": { "6": { "t": "Change through self", "b": "self.count changes the object that self refers to, and no other.", "look": "Only one object’s count changes." }, "10": { "t": "Call a method", "b": "c1.tick() is the same as Counter.tick(c1). Python passes the object before the dot as self.", "look": "self in the tick() frame points to the object c1 points to." }, "12": { "t": "Tick the other object", "b": "This time self is c2’s object.", "look": "Follow the self arrow." } }, "predict": { "line": 13, "q": "What will print(c1.count, c2.count) show?", "target": { "out": true }, "opts": ["2 1", "3 3", "1 1"], "fb": { "3 3": "Not quite. Each object has its own count. c1 was ticked twice and c2 once.", "1 1": "Not quite. c1.tick() ran twice, so c1’s count reached 2." } }, "variants": [{ "label": "tick c1 twice" }], "check": { "code": "class Lamp:\n    def __init__(self):\n        self.on = False\n    def flip(self):\n        self.on = not self.on\n\na = Lamp()\nb = Lamp()\nb.flip()", "q": "What is a.on?", "opts": ["True", "False"], "right": 1, "fb": ["Not quite. flip ran with self = b. a was never flipped.", "Right. Only b was passed as self."] } }, "cls_attr": { "topic": "Classes and objects", "title": "Why did one change reach every object?", "recap": "p.team looked on p first, found nothing, then found the class value Blue. q.team found q’s own attribute Green first. Attribute lookup checks the object, then its class.", "dec": "Looking up obj.attr asks: does the object have it? If yes, use it. If not, does its class have it? If not, its parent class? Otherwise an AttributeError.", "code": "class Player:\n    team = 'Red'\n\n    def __init__(self, name):\n        self.name = name\n\np = Player('Ana')\nq = Player('Ben')\nPlayer.team = 'Blue'\nq.team = 'Green'\nprint(p.team, q.team)\n", "pseudo": ["Define Player.", "A class attribute team, shared by all players.", "(blank)", "When built, store this player’s name.", "(store)", "(blank)", "Build Ana.", "Build Ben.", "Change the shared team on the class.", "Give q its own team attribute.", "Show both teams."], "lines": { "1": { "t": "A class attribute", "b": "team belongs to the class, so every Player shares it.", "look": "team sits in the class box, not in an object." }, "9": { "t": "Change the class attribute", "b": "Changing Player.team changes the one shared value. Every object that does not have its own team sees it.", "look": "The team row in the class box." }, "10": { "t": "Shadow it on one object", "b": "q.team = ... creates a new attribute on q only. It hides the class value for q.", "look": "q’s object box gains its own team row." } }, "predict": { "line": 11, "q": "What will print(p.team, q.team) show?", "target": { "out": true }, "opts": ["Blue Green", "Red Green", "Blue Blue"], "fb": { "Red Green": "Not quite. Player.team was changed to Blue, and p has no team of its own, so p sees Blue.", "Blue Blue": "Not quite. q.team = 'Green' gave q its own attribute, which wins over the class value." } }, "variants": [{ "label": "shared team" }], "check": { "code": "class A:\n    n = 1\n\nx = A()\ny = A()\nA.n = 5", "q": "What is x.n + y.n?", "opts": ["2", "10", "6"], "right": 1, "fb": ["Not quite. Both read the shared class value, which is now 5.", "Right. Neither object has its own n, so both read 5 from the class.", "Not quite. Neither object has its own n."] } }, "cls_state": { "topic": "Classes and objects", "title": "How does a method keep track of a balance?", "recap": "The object stored balance as state. Each deposit call read it through self, added to it and saved it back. The second call started from 70, not 50.", "code": "class Account:\n    def __init__(self, balance):\n        self.balance = balance\n\n    def deposit(self, amount):\n        self.balance = self.balance + amount\n        return self.balance\n\nacct = Account(50)\nacct.deposit(20)\ntotal = acct.deposit(5)\nprint(total)\n", "pseudo": ["Define Account.", "When built, store the starting balance.", "(store)", "(blank)", "deposit adds an amount to this account.", "(add)", "Give back the new balance.", "(blank)", "Open an account with 50.", "Deposit 20.", "Deposit 5 and keep the returned balance.", "Show it."], "lines": { "6": { "t": "Update the state", "b": "The object remembers its balance between calls. That stored data is its state.", "look": "The balance row changes in the object box." }, "10": { "t": "Call deposit", "b": "self is acct’s object and amount is the argument.", "look": "The deposit() frame." } }, "predict": { "line": 11, "q": "What will total hold?", "target": { "v": "total" }, "opts": ["75", "25", "70"], "fb": { "25": "Not quite. The object kept the balance from the first deposit.", "70": "Not quite. 70 was the balance after the first deposit. Then 5 more was added." } }, "variants": [{ "label": "deposit 20 then 5" }, { "label": "deposit 20 then -30", "from": "acct.deposit(5)", "to": "acct.deposit(-30)", "opts": ["40", "20", "An error"] }], "check": { "code": "class T:\n    def __init__(self):\n        self.n = 0\n    def add(self):\n        self.n += 2\n        return self.n\n\nt = T()\nt.add()\nr = t.add()", "q": "What is r?", "opts": ["2", "4"], "right": 1, "fb": ["Not quite. The first add already raised n to 2.", "Right. n went 0, 2, 4."] } }, "cls_repr": { "topic": "Classes and objects", "title": "Why does print show <__main__.Plain object>?", "recap": "print asked each object for its text form. Plain had none, so Python showed a generic <__main__.Plain object>. Nice defined __repr__, and Python called it to get Nice(3). Defining __repr__ makes your objects readable in output and while debugging.", "code": "class Plain:\n    def __init__(self, x):\n        self.x = x\n\nclass Nice:\n    def __init__(self, x):\n        self.x = x\n\n    def __repr__(self):\n        return 'Nice(' + str(self.x) + ')'\n\nprint(Plain(3))\nprint(Nice(3))\n", "pseudo": ["Define Plain, with no text form of its own.", "(init)", "(store x)", "(blank)", "Define Nice.", "(init)", "(store x)", "(blank)", "Nice’s text form is Nice(x).", "(build the text)", "(blank)", "Print a Plain object.", "Print a Nice object."], "lines": { "12": { "t": "Print a plain object", "b": "Plain defines no text form, so Python falls back to a generic one with the class name.", "look": "The output box." }, "13": { "t": "Print a Nice object", "b": "print asks the object for its text form. Nice defines __repr__, so Python calls it.", "look": "A __repr__ frame appears." } }, "predict": { "line": 13, "q": "What will print(Nice(3)) show?", "target": { "out": true }, "opts": ["Nice(3)", "<__main__.Nice object>", "3"], "fb": { "3": "Not quite. print shows the object’s text form, which __repr__ builds as Nice(3).", "<__main__.Nice object>": "Not quite. Nice defines __repr__, so print uses it." } }, "variants": [{ "label": "with __repr__" }], "check": { "code": "class P:\n    def __repr__(self):\n        return 'P!'\n\nprint([P(), P()])", "q": "What is printed?", "opts": ["[P!, P!]", "[<P object>, <P object>]"], "right": 0, "fb": ["Right. A list prints each item using its __repr__.", "Not quite. P defines __repr__, so the list uses it."] } }, "enc_private": { "topic": "Encapsulation", "title": "Does a leading underscore make a name private?", "recap": "_cash changed to 999 without any complaint. In Python, a leading underscore marks an attribute as internal by convention only. Good code respects it, and uses methods or properties to change internal data.", "code": "class Wallet:\n    def __init__(self):\n        self._cash = 10\n\nw = Wallet()\nw._cash = 999\nprint(w._cash)\n", "pseudo": ["Define Wallet.", "When built:", "store _cash = 10. The underscore says: internal, please don’t touch.", "(blank)", "Build a wallet.", "Change _cash from outside anyway.", "Show it."], "lines": { "3": { "t": "An internal attribute", "b": "A single leading underscore is a naming convention. It tells other programmers the attribute is internal.", "look": "_cash on the object." }, "6": { "t": "Change it from outside", "b": "Python does not stop you. The underscore is a promise between programmers, not a lock.", "look": "_cash changes." } }, "predict": { "line": 6, "q": "What happens when outside code sets w._cash = 999?", "target": { "out": true }, "ok": "_cash becomes 999", "opts": ["_cash becomes 999", "An error"], "fb": { "An error": "Not quite. Python has no private keyword. _cash is just a normal attribute with a name that signals intent." } }, "variants": [{ "label": "_cash" }], "check": { "code": "class A:\n    def __init__(self):\n        self._x = 1\n\na = A()\nprint(a._x)", "q": "What happens?", "opts": ["It prints 1", "An error"], "right": 0, "fb": ["Right. The underscore is only a convention.", "Not quite. Python allows it. The underscore is a hint, not a lock."] } }, "enc_mangle": { "topic": "Encapsulation", "title": "What does a double underscore do to a name?", "recap": "self.__code was stored as _Safe__code. Reading s.__code from outside failed with an AttributeError, but s._Safe__code still works. Double underscores prevent accidents and name clashes in subclasses. They are not real security.", "code": "class Safe:\n    def __init__(self):\n        self.__code = 1234\n\ns = Safe()\nprint(s.__dict__)\nprint(s.__code)\n", "pseudo": ["Define Safe.", "When built:", "store __code. Python renames it to _Safe__code.", "(blank)", "Build a safe.", "Show the object’s real attribute names.", "Try to read __code from outside."], "lines": { "3": { "t": "Name mangling", "b": "Inside a class, a name that starts with two underscores is renamed to _ClassName__name. This avoids clashes with subclasses.", "look": "The attribute is stored as _Safe__code." }, "6": { "t": "Look at the real names", "b": "__dict__ shows the attributes stored on the object.", "look": "The output shows _Safe__code." }, "7": { "t": "Read from outside", "b": "Outside the class there is no renaming, so Python looks for an attribute literally called __code, and none exists.", "look": "The error on this line." } }, "predict": { "line": 7, "q": "What will print(s.__code) do?", "target": { "out": true }, "opts": ["Print 1234", "An error", "Print None"], "fb": { "Print 1234": "Not quite. The attribute was stored as _Safe__code, so __code is not found outside the class.", "Print None": "Not quite. A missing attribute is an AttributeError, not None." } }, "variants": [{ "label": "s.__code" }, { "label": "s._Safe__code", "from": "print(s.__code)", "to": "print(s._Safe__code)", "opts": ["Print 1234", "An error", "Print None"], "q": "What will print(s._Safe__code) do?" }], "check": { "code": "class K:\n    def __init__(self):\n        self.__v = 7\n    def get(self):\n        return self.__v\n\nprint(K().get())", "q": "What is printed?", "opts": ["7", "An error"], "right": 0, "fb": ["Right. Inside the class, self.__v is renamed the same way, so it is found.", "Not quite. Inside the class, the same renaming applies, so self.__v works."] } }, "enc_property": { "topic": "Encapsulation", "title": "How can a class reject a bad value?", "recap": "Outside code wrote t.c = 25 and t.c = -300 like plain attributes, but each one ran the setter. 25 passed the check and was stored. -300 was refused with a ValueError, so _c stayed 25. A property lets a class protect its data without changing how callers use it.", "dec": "The setter asks one question: is the value below -273? Yes: raise ValueError and store nothing. No: store it in _c.", "code": "class Temp:\n    def __init__(self, c):\n        self._c = c\n\n    @property\n    def c(self):\n        return self._c\n\n    @c.setter\n    def c(self, value):\n        if value < -273:\n            raise ValueError('below absolute zero')\n        self._c = value\n\nt = Temp(20)\nt.c = 25\nt.c = -300\nprint(t.c)\n", "pseudo": ["Define Temp.", "When built, store the temperature in _c.", "(store)", "(blank)", "c is a property:", "reading t.c runs this method,", "which gives back _c.", "(blank)", "Setting t.c runs this method instead:", "(setter)", "if the value is below -273,", "refuse it with a ValueError.", "Otherwise store it.", "(blank)", "Make a Temp of 20.", "Set c to 25.", "Set c to -300.", "Show c."], "lines": { "11": { "t": "Check the value", "b": "The setter checks the rule before it stores anything.", "look": "value in the frame." }, "12": { "t": "Refuse", "b": "raise stops the setter with a ValueError. _c is never changed.", "look": "_c still holds 25." }, "13": { "t": "Store it", "b": "The value passed the check, so it goes into _c.", "look": "_c changes on the object." }, "16": { "t": "Set through the property", "b": "t.c = 25 looks like a plain assignment, but Python calls the setter method with value = 25.", "look": "A c() frame opens with value = 25." }, "17": { "t": "Try a bad value", "b": "The setter runs again with value = -300.", "look": "Watch which branch the check takes." } }, "predict": { "line": 17, "q": "What happens on t.c = -300?", "target": { "out": true }, "opts": ["_c becomes -300", "An error"], "fb": { "_c becomes -300": "Not quite. The setter checks the value first and raises a ValueError for anything below -273." } }, "variants": [{ "label": "-300" }, { "label": "-100", "from": "t.c = -300", "to": "t.c = -100", "q": "What happens on t.c = -100?", "ok": "It is stored", "opts": ["It is stored", "An error"] }], "check": { "code": "class Age:\n    def __init__(self):\n        self._a = 0\n    @property\n    def a(self):\n        return self._a\n    @a.setter\n    def a(self, v):\n        if v < 0:\n            raise ValueError('neg')\n        self._a = v\n\nx = Age()\nx.a = 5", "q": "What is x._a now?", "opts": ["0", "5", "An error"], "right": 1, "fb": ["Not quite. 5 passed the check and was stored.", "Right. The setter stored 5 in _a.", "Not quite. 5 is not negative, so no error."] } }, "inh_reuse": { "topic": "Inheritance", "title": "How does a subclass reuse its parent’s code?", "recap": "Cat defined nothing, but a Cat object could still be built and described. For each missing method, Python looked in Cat first, then in its parent Animal. Inheritance lets a subclass reuse everything its parent already does.", "code": "class Animal:\n    def __init__(self, name):\n        self.name = name\n\n    def describe(self):\n        return self.name + ' is an animal'\n\nclass Cat(Animal):\n    pass\n\nc = Cat('Tom')\nprint(c.describe())\n", "pseudo": ["Define Animal.", "When built, store the name.", "(store)", "(blank)", "describe gives back a sentence.", "(build it)", "(blank)", "Define Cat as a kind of Animal, with nothing new.", "(empty body)", "(blank)", "Build a Cat named Tom.", "Show its description."], "lines": { "8": { "t": "Define a subclass", "b": "class Cat(Animal) says: a Cat is an Animal. Cat defines nothing of its own.", "look": 'The dashed "inherits from" arrow from Cat to Animal.' }, "11": { "t": "Build a Cat", "b": "Cat has no __init__, so Python looks in its parent and runs Animal.__init__.", "look": "The frame name says Animal.__init__." }, "12": { "t": "Call an inherited method", "b": "Cat has no describe either. Python climbs to Animal and finds it there.", "look": "The describe frame belongs to Animal." } }, "predict": { "line": 12, "q": "What will print(c.describe()) show?", "target": { "out": true }, "opts": ["Tom is an animal", "An error", "Cat"], "fb": { "An error": "Not quite. Cat inherits describe from Animal, so the call works.", "Cat": "Not quite. describe builds a sentence from the name." } }, "variants": [{ "label": "Cat(Animal)" }], "check": { "code": "class A:\n    def hi(self):\n        return 'hi'\n\nclass B(A):\n    pass\n\nclass C(B):\n    pass\n\nprint(C().hi())", "q": "What happens?", "opts": ["It prints hi", "An error"], "right": 0, "fb": ["Right. Python climbs C, then B, then A, and finds hi in A.", "Not quite. Lookup keeps climbing through every parent."] } }, "inh_override": { "topic": "Inheritance", "title": "Which version of a method runs?", "recap": "Both objects ran the same speak method from Animal. Inside it, self.sound() was looked up on the actual object: the Duck’s own sound gave quack, and the plain Animal’s gave .... Overriding means the subclass’s version wins, even when the parent’s code makes the call.", "dec": "For self.sound(), Python asks: does the object’s own class define sound? Duck: yes, use it. Animal object: use Animal.sound.", "code": "class Animal:\n    def sound(self):\n        return '...'\n\n    def speak(self):\n        return 'It says ' + self.sound()\n\nclass Duck(Animal):\n    def sound(self):\n        return 'quack'\n\nd = Duck()\na = Animal()\nprint(d.speak())\nprint(a.speak())\n", "pseudo": ["Define Animal.", "sound gives back ...", "(return)", "(blank)", "speak builds a sentence using self.sound().", "(build)", "(blank)", "Define Duck as an Animal.", "Duck replaces sound with its own version.", "(return quack)", "(blank)", "Build a Duck.", "Build a plain Animal.", "Make the duck speak.", "Make the animal speak."], "lines": { "6": { "t": "self.sound() inside the parent", "b": "Python looks up sound on self, which is a Duck. Duck has its own sound, so that one wins.", "look": "The next frame is Duck.sound." }, "14": { "t": "Call an inherited method", "b": "Duck has no speak, so Animal.speak runs, with self = the duck.", "look": "The Animal.speak frame, and what self points to." }, "15": { "t": "Same code, different object", "b": "This time self is a plain Animal, so Animal.sound runs.", "look": "Compare the sound frame with the duck’s." } }, "predict": { "line": 14, "q": "What will print(d.speak()) show?", "target": { "out": true }, "opts": ["It says quack", "It says ...", "An error"], "fb": { "It says ...": "Not quite. speak is Animal’s code, but it calls self.sound(), and self is a Duck. Duck’s sound overrides the parent’s.", "An error": "No error. Duck inherits speak from Animal." } }, "variants": [{ "label": "Duck overrides sound" }], "check": { "code": "class P:\n    def name(self):\n        return 'P'\n    def show(self):\n        return self.name()\n\nclass Q(P):\n    def name(self):\n        return 'Q'\n\nprint(Q().show())", "q": "What is printed?", "opts": ["P", "Q"], "right": 1, "fb": ["Not quite. self is a Q object, so self.name() finds Q.name first.", "Right. Lookup starts at the object’s own class, Q."] } }, "inh_super": { "topic": "Inheritance", "title": "Why call super().__init__?", "recap": "Bike’s own __init__ replaced Vehicle’s. Calling super().__init__(2) let Vehicle set wheels on the same object before Bike added color. Without that call, wheels is never set, and reading it fails with an AttributeError.", "code": "class Vehicle:\n    def __init__(self, wheels):\n        self.wheels = wheels\n\nclass Bike(Vehicle):\n    def __init__(self, color):\n        super().__init__(2)\n        self.color = color\n\nb = Bike('red')\nprint(b.wheels, b.color)\n", "pseudo": ["Define Vehicle.", "When built, store the number of wheels.", "(store)", "(blank)", "Define Bike as a Vehicle.", "Bike has its own __init__:", "first let Vehicle set up its part, with 2 wheels,", "then store the color.", "(blank)", "Build a red Bike.", "Show wheels and color."], "lines": { "3": { "t": "Parent sets its part", "b": "Vehicle stores wheels on the Bike object.", "look": "wheels appears on the object." }, "7": { "t": "Hand over to the parent", "b": "super().__init__(2) runs Vehicle.__init__ on the same object, so the parent can set up its attributes.", "look": "A Vehicle.__init__ frame appears with the same self." }, "8": { "t": "Child sets its part", "b": "Back in Bike.__init__, color is added.", "look": "color appears on the object." }, "10": { "t": "Build a Bike", "b": "Bike defines its own __init__, so Python runs Bike.__init__, not Vehicle’s.", "look": "The Bike.__init__ frame." } }, "predict": { "line": 11, "q": "What will print(b.wheels, b.color) show?", "target": { "out": true }, "opts": ["2 red", "An error", "red"], "fb": { "An error": 'Not quite with this code. super().__init__(2) set wheels. Try the "without super()" input to see the error.', "red": "Not quite. print shows both values." } }, "variants": [{ "label": "with super()" }, { "label": "without super()", "from": "        super().__init__(2)\n", "to": "", "opts": ["2 red", "An error", "red"] }], "check": { "code": "class A:\n    def __init__(self):\n        self.x = 1\n\nclass B(A):\n    def __init__(self):\n        self.y = 2\n\nprint(B().x)", "q": "What happens?", "opts": ["It prints 1", "An AttributeError"], "right": 1, "fb": ["Not quite. B.__init__ replaced A.__init__ and never called super(), so x was never set.", "Right. Without super().__init__(), A never set x."] } }, "inh_isinstance": { "topic": "Inheritance", "title": "Is a Bike also a Vehicle?", "recap": "A Bike object counts as a Vehicle, because isinstance checks the whole chain of parents. A plain Vehicle is not a Bike. issubclass asks the same question about classes instead of objects.", "code": "class Vehicle:\n    pass\n\nclass Bike(Vehicle):\n    pass\n\nb = Bike()\nv = Vehicle()\nr1 = isinstance(b, Vehicle)\nr2 = isinstance(v, Bike)\nr3 = issubclass(Bike, Vehicle)\nprint(r1, r2, r3)\n", "pseudo": ["Define Vehicle.", "(empty)", "(blank)", "Define Bike as a Vehicle.", "(empty)", "(blank)", "Build a Bike.", "Build a Vehicle.", "Is the bike a Vehicle?", "Is the vehicle a Bike?", "Is Bike a subclass of Vehicle?", "Show the three answers."], "lines": { "9": { "t": "isinstance follows the chain", "b": "isinstance(b, Vehicle) checks the object’s class and every parent of it.", "look": 'The "inherits from" arrow from Bike to Vehicle.' }, "10": { "t": "The chain goes one way", "b": "A Vehicle object is not a Bike. Parents do not inherit from children.", "look": "There is no arrow from Vehicle to Bike." } }, "predict": { "line": 10, "q": "What will r2 = isinstance(v, Bike) hold?", "target": { "v": "r2" }, "opts": ["True", "False"], "fb": { "True": "Not quite. Every Bike is a Vehicle, but not every Vehicle is a Bike." } }, "variants": [{ "label": "v is a Vehicle" }], "check": { "code": "class A: pass\nclass B(A): pass\nclass C(B): pass\n\nprint(isinstance(C(), A))", "q": "What is printed?", "opts": ["True", "False"], "right": 0, "fb": ["Right. C inherits from B, which inherits from A.", "Not quite. isinstance follows the chain all the way up."] } }, "poly_same": { "topic": "Polymorphism", "title": "One call, different objects: which code runs?", "recap": "The loop called sh.area() on every shape without knowing its class. For the circle, Circle.area ran. For the square, Square.area ran. That is polymorphism: one call, and each object answers in its own way.", "code": "class Circle:\n    def __init__(self, r):\n        self.r = r\n\n    def area(self):\n        return 3 * self.r * self.r\n\nclass Square:\n    def __init__(self, s):\n        self.s = s\n\n    def area(self):\n        return self.s * self.s\n\nshapes = [Circle(1), Square(2)]\ntotal = 0\nfor sh in shapes:\n    total = total + sh.area()\nprint(total)\n", "pseudo": ["Define Circle.", "(init)", "(store r)", "(blank)", "A circle’s area (using 3 for pi to keep numbers small).", "(compute)", "(blank)", "Define Square.", "(init)", "(store s)", "(blank)", "A square’s area.", "(compute)", "(blank)", "Put a circle and a square in one list.", "Start the total at 0.", "For each shape:", "add its area. The same call runs different code for each.", "Show the total."], "lines": { "15": { "t": "Mixed objects in one list", "b": "The list holds objects of two different classes.", "look": "The list cells point to a Circle and a Square." }, "18": { "t": "The same line, two classes", "b": "sh.area() is one line of code. Python picks the area method from whatever class sh’s object belongs to.", "look": "Which class the area frame belongs to." } }, "predict": { "line": 19, "q": "What will print(total) show?", "target": { "out": true }, "opts": ["7", "5", "An error"], "fb": { "5": "Not quite. The circle’s area is 3 * 1 * 1 = 3, and the square’s is 2 * 2 = 4.", "An error": "No error. Both classes define area, so sh.area() works for each." } }, "variants": [{ "label": "Circle(1), Square(2)" }, { "label": "Circle(2), Square(3)", "from": "[Circle(1), Square(2)]", "to": "[Circle(2), Square(3)]", "opts": ["21", "13", "25"] }], "check": { "code": "class A:\n    def go(self):\n        return 1\nclass B:\n    def go(self):\n        return 10\n\nprint(sum(x.go() for x in [A(), B(), B()]))", "q": "What is printed?", "opts": ["21", "3", "30"], "right": 0, "fb": ["Right. 1 + 10 + 10.", "Not quite. Each object runs its own go.", "Not quite. A’s go returns 1."] } }, "poly_duck": { "topic": "Polymorphism", "title": "Does Python check the type before calling a method?", "recap": "chat worked with a Duck and a Robot, two unrelated classes, because both had a talk method. It failed with a Rock, which had none. This is duck typing: Python cares whether an object can do the job, not what class it is.", "code": "class Duck:\n    def talk(self):\n        return 'Quack'\n\nclass Robot:\n    def talk(self):\n        return 'Beep'\n\nclass Rock:\n    pass\n\ndef chat(thing):\n    return thing.talk()\n\nprint(chat(Duck()))\nprint(chat(Robot()))\nprint(chat(Rock()))\n", "pseudo": ["Define Duck, which can talk.", "(talk)", "(return)", "(blank)", "Define Robot, which can also talk.", "(talk)", "(return)", "(blank)", "Define Rock, which cannot talk.", "(empty)", "(blank)", "chat asks any thing to talk.", "(call talk)", "(blank)", "Chat with a duck.", "Chat with a robot.", "Chat with a rock."], "lines": { "15": { "t": "Pass a Duck", "b": "chat does not check the type. It just calls talk.", "look": "thing points to a Duck object." }, "16": { "t": "Pass a Robot", "b": "Robot is unrelated to Duck, but it also has talk, so chat works.", "look": "thing points to a Robot object." }, "17": { "t": "Pass a Rock", "b": "Rock has no talk method, so the call fails with an AttributeError.", "look": "The error on this line." } }, "predict": { "line": 17, "q": "What will chat(Rock()) do?", "target": { "out": true }, "opts": ["An error", "Print None", "Print Rock"], "fb": { "Print None": "Not quite. A missing method is an error, not None.", "Print Rock": "Not quite. chat calls thing.talk(), and Rock has no talk." } }, "variants": [{ "label": "Rock()" }], "check": { "code": "def size(x):\n    return len(x)\n\nprint(size('abc'), size([1, 2]))", "q": "What is printed?", "opts": ["3 2", "An error"], "right": 0, "fb": ["Right. Strings and lists both support len.", "Not quite. Both types support len, so size works with both."] } }, "poly_ops": { "topic": "Polymorphism", "title": "How does + work on your own objects?", "recap": "a + b ran Money.__add__ and built a new Money(200). print used __repr__. c == Money(200) ran __eq__, which compared cents and said True. Without __eq__, == only checks whether both sides are the same object, which they are not.", "code": "class Money:\n    def __init__(self, cents):\n        self.cents = cents\n\n    def __add__(self, other):\n        return Money(self.cents + other.cents)\n\n    def __eq__(self, other):\n        return self.cents == other.cents\n\n    def __repr__(self):\n        return 'Money(' + str(self.cents) + ')'\n\na = Money(150)\nb = Money(50)\nc = a + b\nprint(c)\nprint(c == Money(200))\n", "pseudo": ["Define Money.", "(init)", "(store cents)", "(blank)", "a + b means: make a new Money with both amounts added.", "(build)", "(blank)", "a == b means: same number of cents?", "(compare)", "(blank)", "Its text form.", "(build text)", "(blank)", "Make 150 cents.", "Make 50 cents.", "Add them.", "Show the sum.", "Compare with 200 cents."], "lines": { "6": { "t": "Build a new object", "b": "__add__ returns a brand new Money. Neither a nor b changes.", "look": "A third Money object appears." }, "16": { "t": "a + b calls __add__", "b": "For a + b, Python calls a.__add__(b). self is a and other is b.", "look": "The __add__ frame, with self and other." }, "18": { "t": "== calls __eq__", "b": 'Without __eq__, == would ask "same object?". With it, Python compares cents.', "look": "The __eq__ frame." } }, "predict": { "line": 18, "q": "What will print(c == Money(200)) show?", "target": { "out": true }, "opts": ["True", "False", "An error"], "fb": { "False": "Not quite. They are different objects, but __eq__ compares cents, and both hold 200." } }, "variants": [{ "label": "with __eq__" }, { "label": "without __eq__", "from": "    def __eq__(self, other):\n        return self.cents == other.cents\n\n", "to": "", "opts": ["True", "False", "An error"] }], "check": { "code": "class V:\n    def __init__(self, n):\n        self.n = n\n    def __len__(self):\n        return self.n\n\nprint(len(V(4)))", "q": "What is printed?", "opts": ["4", "An error"], "right": 0, "fb": ["Right. len(v) calls v.__len__().", "Not quite. Defining __len__ makes len() work on V objects."] } }, "abs_abc": { "topic": "Abstraction and composition", "title": "Why can’t I create an abstract class?", "recap": 'Shape declared area as abstract, so it can describe what every shape must do but cannot be built itself. Sq filled in area, so Sq(3) worked and gave 9. Abstraction lets you write code against "any Shape" while each subclass supplies the details.', "code": "from abc import ABC, abstractmethod\n\nclass Shape(ABC):\n    @abstractmethod\n    def area(self):\n        pass\n\nclass Sq(Shape):\n    def __init__(self, s):\n        self.s = s\n\n    def area(self):\n        return self.s * self.s\n\nprint(Sq(3).area())\ns = Shape()\n", "pseudo": ["Bring in the tools for abstract classes.", "(blank)", "Define Shape as an abstract class:", "every shape must have an area method,", "but Shape itself does not say how.", "(no body)", "(blank)", "Define Sq as a Shape.", "(init)", "(store s)", "(blank)", "Sq fills in area.", "(compute)", "(blank)", "Build a square and show its area.", "Try to build a plain Shape."], "lines": { "3": { "t": "An abstract class", "b": "Shape promises that every shape has area, without saying how. It is a contract.", "look": "In the Shape class box, area is marked abstract." }, "8": { "t": "A concrete subclass", "b": "Sq inherits from Shape and fills in area. Nothing is left abstract.", "look": "Sq’s own area method." }, "16": { "t": "Build the abstract class", "b": "Shape still has an abstract method, so Python refuses to build it.", "look": "The TypeError message names the missing method." } }, "predict": { "line": 16, "q": "What will s = Shape() do?", "target": { "out": true }, "opts": ["An error", "Build a Shape", "Print 0"], "fb": { "Build a Shape": "Not quite. Shape has an abstract method, so it cannot be built.", "Print 0": "Not quite. Nothing is printed. Building a Shape is refused." } }, "variants": [{ "label": "Shape()" }], "check": { "code": "from abc import ABC, abstractmethod\n\nclass Pet(ABC):\n    @abstractmethod\n    def feed(self):\n        pass\n\nclass Cat(Pet):\n    pass\n\nc = Cat()", "q": "What happens?", "opts": ["A Cat is built", "A TypeError"], "right": 1, "fb": ["Not quite. Cat did not fill in feed, so it is still abstract.", "Right. Cat inherits the abstract feed without filling it in."] } }, "abs_comp": { "topic": "Abstraction and composition", "title": "What does a has-a relationship look like?", "recap": 'The Car object held an Engine object, and car.start() handed the work to it. Inheritance says "is a" (a Duck is an Animal). Composition says "has a" (a Car has an Engine). Composition lets you swap or change parts without building a deep class tree.', "code": "class Engine:\n    def __init__(self, hp):\n        self.hp = hp\n\n    def start(self):\n        return 'Vroom ' + str(self.hp)\n\nclass Car:\n    def __init__(self, hp):\n        self.engine = Engine(hp)\n\n    def start(self):\n        return self.engine.start()\n\ncar = Car(120)\nprint(car.start())\n", "pseudo": ["Define Engine.", "(init)", "(store hp)", "(blank)", "Starting an engine makes a sound with its power.", "(build text)", "(blank)", "Define Car. A car is not an engine; it has one.", "When built:", "build an Engine and keep it.", "(blank)", "Starting the car asks its engine to start.", "(delegate)", "(blank)", "Build a car with 120 hp.", "Start it."], "lines": { "10": { "t": "A car has an engine", "b": "The car stores an Engine object in its engine attribute. That is composition: one object built from others.", "look": "An arrow from the car’s engine row to the Engine object." }, "15": { "t": "Build a Car", "b": "Car.__init__ runs with hp = 120.", "look": "The Car.__init__ frame." }, "16": { "t": "Delegate the work", "b": "car.start() does not know how to make the sound. It passes the job to its engine.", "look": "Car.start, then Engine.start frames." } }, "predict": { "line": 16, "q": "What will print(car.start()) show?", "target": { "out": true }, "opts": ["Vroom 120", "An error", "Car"], "fb": { "An error": "Not quite. Car.start calls self.engine.start(), which exists.", "Car": "Not quite. start returns the engine’s text." } }, "variants": [{ "label": "Car(120)" }, { "label": "Car(300)", "from": "Car(120)", "to": "Car(300)", "opts": ["Vroom 300", "Vroom 120", "An error"] }], "check": { "code": "class Wheel:\n    def spin(self):\n        return 'spin'\n\nclass Bike:\n    def __init__(self):\n        self.front = Wheel()\n\nprint(Bike().front.spin())", "q": "What is printed?", "opts": ["spin", "An error"], "right": 0, "fb": ["Right. The bike has a Wheel object in front.", "Not quite. front holds a Wheel, which has spin."] } }, "abs_choose": { "topic": "Abstraction and composition", "title": "Should this be inheritance or composition?", "recap": 'Ask "is a" or "has a". A Dog is an Animal: inheritance fits. A Car has an Engine: composition fits. Composition keeps classes small, lets you swap parts (an ElectricEngine), and avoids deep, fragile class trees.', "dec": "Is the new class a kind of the other one, everywhere it is used? Yes: inherit. No, it only uses it: hold it as an attribute.", "code": "class Engine:\n    def start(self):\n        return 'vroom'\n\nclass Radio:\n    def play(self):\n        return 'music'\n\nclass Car:\n    def __init__(self):\n        self.engine = Engine()\n        self.radio = Radio()\n\n    def drive(self):\n        return self.engine.start()\n\ncar = Car()\nprint(car.drive(), car.radio.play())\n", "pseudo": ["An Engine can start.", "(body)", "(body)", "(blank)", "A Radio can play.", "(body)", "(body)", "(blank)", "A Car HAS an engine and a radio:", "when built,", "make an engine,", "make a radio.", "(blank)", "Driving asks the engine to start.", "(body)", "(blank)", "Build a car.", "Drive it and play the radio."], "lines": { "11": { "t": "Has-a", "b": "A car is not an engine and is not a radio. It has them. So it holds them as attributes instead of inheriting from them.", "look": "The car object points at two part objects." }, "15": { "t": "Delegate", "b": "Car does not know how to start; it asks its engine. This is called delegation.", "look": "The call goes into Engine.start." } }, "predict": { "line": 18, "q": "What will print(car.drive(), car.radio.play()) show?", "target": { "out": true }, "opts": ["vroom music", "An error", "None None"], "fb": {} }, "variants": [{ "label": "composition" }], "check": { "code": "# A Stack needs push and pop.\n# Should Stack inherit from list?", "q": "Which is safer?", "opts": ["Hold a list inside (has-a)", "Inherit from list (is-a)"], "right": 0, "fb": ["Right. Inheriting would also expose insert, sort and every other list method, which a stack should not allow.", "Not quite. A stack is not a list; it only uses one."] } }, "exc_trace": { "topic": "Exceptions", "title": "How do I read a traceback?", "recap": "Read a traceback from the bottom: the last line is the error type and message (ZeroDivisionError), and the line above it is where it happened (inside average). The lines above that show how you got there: line 8 called report, which called average.", "code": "def average(xs):\n    return sum(xs) / len(xs)\n\ndef report(xs):\n    return 'avg ' + str(average(xs))\n\nprint(report([4, 6]))\nprint(report([]))\n", "pseudo": ["Define average: total divided by count.", "(body)", "(blank)", "Define report: wraps average in text.", "(body)", "(blank)", "Report on two numbers.", "Report on an empty list."], "lines": { "2": { "t": "Inside average", "b": "This is the line that actually fails. A traceback lists every frame from the outside in, and the last line names the error and where it happened.", "look": "The red line in the code." }, "7": { "t": "A normal call", "b": "report calls average; both return normally.", "look": "The frames appear and disappear." }, "8": { "t": "The failing call", "b": "This time len(xs) is 0, and dividing by zero raises ZeroDivisionError deep inside average.", "look": "Watch the frame stack when it fails." } }, "predict": { "line": 8, "q": "What happens on print(report([]))?", "target": { "out": true }, "opts": ["An error", "Print avg 0", "Print avg None"], "fb": { "Print avg 0": "Not quite. Nothing checks for an empty list, so len(xs) is 0 and the division fails." } }, "variants": [{ "label": "report([])" }], "check": { "code": "d = {}\nx = d['k']", "q": "What does the last line of the traceback name?", "opts": ["KeyError", "NameError"], "right": 0, "fb": ["Right.", "Not quite. d exists; the key k does not."] } }, "exc_try": { "topic": "Exceptions", "title": "Which path does try / except take?", "recap": "When a line in try raises, Python skips the rest of the try block and looks for a matching except. If none matches (KeyError does not match ValueError), the error keeps travelling up and the program stops.", "dec": "Did int(text) raise? No: finish the try block. Yes, a ValueError: run the except block. Some other error: it is not caught.", "code": "def parse(text):\n    try:\n        n = int(text)\n        status = 'ok'\n    except ValueError:\n        n = 0\n        status = 'bad'\n    return n, status\n\nprint(parse('12'))\nprint(parse('x'))\n", "pseudo": ["Define parse:", "try the risky part:", "convert the text,", "note success.", "if conversion failed with ValueError:", "use 0,", "note failure.", "return both.", "(blank)", "Parse good text.", "Parse bad text."], "lines": { "3": { "t": "The risky line", "b": "If int() fails here, the rest of the try block is skipped and Python jumps to the matching except.", "look": "Which line runs next." }, "6": { "t": "Handled", "b": "The except block runs instead of crashing the program.", "look": "n gets a fallback value." } }, "predict": { "line": 11, "q": "What will print(parse('x')) show?", "target": { "out": true }, "opts": ["(0, 'bad')", "An error", "(0, 'ok')"], "fb": { "(0, 'ok')": "Not quite. status = 'ok' was skipped when int() failed.", "An error": "Not quite. except ValueError catches it." } }, "variants": [{ "label": "except ValueError" }, { "label": "except KeyError", "from": "except ValueError", "to": "except KeyError" }], "check": { "code": "try:\n    x = 1 / 0\nexcept ZeroDivisionError:\n    x = -1", "q": "What is x?", "opts": ["-1", "An error"], "right": 0, "fb": ["Right. The except caught it.", "Not quite. The error matched the except."] } }, "exc_finally": { "topic": "Exceptions", "title": "When does finally run?", "recap": "finally always runs on the way out of a try: after a return, after an error, or after normal completion. With job(0) the division fails, cleanup still runs, and then the error continues.", "code": "log = []\ndef job(x):\n    try:\n        log.append('start')\n        return 10 / x\n    finally:\n        log.append('cleanup')\n\nr = job(2)\nprint(r, log)\n", "pseudo": ["An empty log.", "Define job:", "try:", "record start,", "return 10 / x.", "no matter what happens:", "record cleanup.", "(blank)", "Run the job.", "Show the result and the log."], "lines": { "5": { "t": "Return... but first", "b": "return is about to leave the function, but a finally block must run first.", "look": "Which line runs next." }, "7": { "t": "Always runs", "b": "finally runs whether the try block returned, finished, or raised. That makes it the place for cleanup.", "look": "cleanup is added." } }, "predict": { "line": 10, "q": "What will print(r, log) show?", "target": { "out": true }, "opts": ["5.0 ['start', 'cleanup']", "5.0 ['start']", "An error"], "fb": { "5.0 ['start']": "Not quite. finally runs even when try returns." } }, "variants": [{ "label": "job(2)" }, { "label": "job(0)", "from": "job(2)", "to": "job(0)", "pline": 9, "q": "What happens on r = job(0)?", "opts": ["An error", "r is None"] }], "check": { "code": "def f():\n    try:\n        return 'a'\n    finally:\n        print('b')\nx = f()", "q": "What is printed?", "opts": ["b", "a", "nothing"], "right": 0, "fb": ["Right. finally prints b; a is returned, not printed.", "Not quite. return does not print.", "Not quite. finally always runs."] } }, "exc_custom": { "topic": "Exceptions", "title": "How do I write my own exception?", "recap": "Your own exception class gives a problem a clear name. raise sends it up; except OutOfStock catches only that kind, so unrelated bugs are not hidden.", "dec": "Is n more than stock? Yes: raise OutOfStock, and the caller’s except handles it. No: return the rest.", "code": "class OutOfStock(Exception):\n    pass\n\ndef buy(stock, n):\n    if n > stock:\n        raise OutOfStock('only ' + str(stock) + ' left')\n    return stock - n\n\ntry:\n    left = buy(3, 5)\nexcept OutOfStock as e:\n    left = 'sorry: ' + str(e)\nprint(left)\n", "pseudo": ["A new kind of error, built on Exception.", "(body)", "(blank)", "Define buy:", "not enough?", "raise our own error with a message.", "otherwise return what is left.", "(blank)", "try:", "buy 5 of 3.", "if OutOfStock was raised, keep it as e:", "build a polite message.", "Show the result."], "lines": { "1": { "t": "A custom exception", "b": "Subclassing Exception creates a named error type. Callers can catch exactly this one.", "look": "A new class appears." }, "6": { "t": "raise", "b": "raise stops buy immediately and sends the error up to the caller.", "look": "The buy() frame disappears." }, "12": { "t": "Caught by type", "b": "except OutOfStock matches because the raised object is an OutOfStock. e is the error object, and str(e) is its message.", "look": "left gets the message." } }, "predict": { "line": 13, "q": "What will print(left) show?", "target": { "out": true }, "opts": ["sorry: only 3 left", "-2", "An error"], "fb": { "-2": "Not quite. raise stopped buy before the subtraction." } }, "variants": [{ "label": "buy(3, 5)" }, { "label": "buy(3, 2)", "from": "buy(3, 5)", "to": "buy(3, 2)", "opts": ["1", "sorry: only 3 left", "An error"] }], "check": { "code": "class E(ValueError):\n    pass\ntry:\n    raise E()\nexcept ValueError:\n    r = 'caught'", "q": "Is it caught?", "opts": ["Yes", "No"], "right": 0, "fb": ["Right. E is a ValueError, so except ValueError catches it.", "Not quite. except matches subclasses too."] } }, "mod_import": { "topic": "Modules and files", "title": "What does import actually do?", "recap": "import math gives you the module; from math import sqrt gives you just one name; as renames it. Remove the alias and the name root no longer exists, so using it raises NameError.", "code": "import math\nfrom math import sqrt as root\n\nr = math.floor(7.8)\ns = root(49)\nprint(r, s)\n", "pseudo": ["Load the math module and name it math.", "Also take its sqrt function and call it root.", "(blank)", "Use a function through the module.", "Use the imported name directly.", "Show both."], "lines": { "1": { "t": "import", "b": "Python runs the module once, creates a module object, and binds the name math to it. Later imports reuse the same object.", "look": "(Modules are hidden in the diagram to keep it clear.)" }, "2": { "t": "from ... import ... as", "b": "This copies one name out of the module into your namespace, under a new name.", "look": "root is a function." }, "4": { "t": "Module.attribute", "b": "math.floor looks floor up inside the module object.", "look": "r is 7." } }, "predict": { "line": 5, "q": "What will s = root(49) hold?", "target": { "v": "s" }, "opts": ["7.0", "7", "An error"], "fb": { "7": "Not quite. sqrt always returns a float." } }, "variants": [{ "label": "as root" }, { "label": "no alias", "from": "sqrt as root", "to": "sqrt", "opts": ["An error", "7.0", "7"] }], "check": { "code": "import math as m\nx = m.pi > 3", "q": "What is x?", "opts": ["True", "An error"], "right": 0, "fb": ["Right. m is the math module.", "Not quite. as m just renames the module."] } }, "mod_main": { "topic": "Modules and files", "title": 'What is if __name__ == "__main__" for?', "recap": "The __main__ guard runs code only when the file is the program being run. When another file does import this one, __name__ is the module name, the condition is False, and main() does not start by accident.", "code": "def main():\n    print('running the app')\n\nprint('module name:', __name__)\nif __name__ == '__main__':\n    main()\n", "pseudo": ["Define main.", "(body)", "(blank)", "Show this module’s name.", "Only when run directly, not imported:", "call main."], "lines": { "4": { "t": "__name__", "b": "Every module has a __name__. When you run a file directly it is '__main__'. When another file imports it, it is the module’s own name.", "look": "The output box." }, "5": { "t": "The guard", "b": "This check lets one file be both a runnable program and an importable library. Importing it will not start the app.", "look": "Which line runs next." } }, "predict": { "line": 6, "q": "Will main() run here?", "target": { "out": true }, "opts": ["running the app", "Nothing more is printed"], "fb": { "Nothing more is printed": "Not quite. This file is being run directly, so __name__ is '__main__'." } }, "variants": [{ "label": "run directly" }], "check": { "code": "# helper.py is imported by app.py.\n# Inside helper.py, what is __name__?", "q": "Pick one:", "opts": ["'helper'", "'__main__'"], "right": 0, "fb": ["Right. Only the file you run is __main__.", "Not quite. helper.py is imported, not run."] } }, "mod_files": { "topic": "Modules and files", "title": "Why open files with with?", "recap": "with open(...) as f opens a file and guarantees it is closed when the block ends. 'w' overwrites, 'a' appends, 'r' reads. Opening a file that does not exist for reading raises an error (FileNotFoundError in standard Python). On this site, files live in memory only while the program runs.", "code": "with open('notes.txt', 'w') as f:\n    f.write('milk\\n')\n    f.write('eggs\\n')\n\nwith open('notes.txt') as f:\n    items = f.readlines()\nprint(items, f.closed)\n", "pseudo": ["Open notes.txt for writing, call it f:", "write a line,", "write another line.", "(the file is closed here, automatically)", "Open it again for reading:", "read all lines into a list.", "Show the lines and whether f is closed."], "lines": { "1": { "t": "Open for writing", "b": "Mode 'w' creates the file, or empties it if it exists. with promises to close the file when the block ends, even if something fails inside it.", "look": "f is a file object." }, "2": { "t": "Write text", "b": "write adds text exactly as given. It does not add a newline for you, which is why each string ends with \\n.", "look": "Nothing printed: the text goes to the file." }, "6": { "t": "Read it back", "b": "Mode 'r' (the default) reads. readlines gives a list with one string per line, newline included.", "look": "items is a list of two strings." }, "7": { "t": "Closed for you", "b": "Leaving the with block called f.close().", "look": "The output box." } }, "predict": { "line": 7, "q": "What will print(items, f.closed) show?", "target": { "out": true }, "opts": ["['milk\\n', 'eggs\\n'] True", "['milk', 'eggs'] True", "['milk\\n', 'eggs\\n'] False"], "fb": { "['milk', 'eggs'] True": "Not quite. readlines keeps the \\n at the end of each line.", "['milk\\n', 'eggs\\n'] False": "Not quite. Leaving a with block closes the file." } }, "variants": [{ "label": "'w' then read" }, { "label": "read a missing file", "from": "open('notes.txt')", "to": "open('todo.txt')", "pline": 5, "q": "What happens on open('todo.txt')?", "opts": ["An error", "items is empty"] }], "check": { "code": "with open('a.txt', 'w') as f:\n    f.write('x')\nwith open('a.txt', 'w') as f:\n    f.write('y')", "q": "What does a.txt contain?", "opts": ["'y'", "'xy'"], "right": 0, "fb": ["Right. 'w' empties the file first.", "Not quite. That would need mode 'a'."] } }, "clo_keep": { "topic": "Closures and decorators", "title": "How does a closure keep a variable alive?", "recap": "Each call to make_multiplier created a new k and a new times that remembers it. double keeps k = 2 and triple keeps k = 3, long after make_multiplier has returned.", "code": "def make_multiplier(k):\n    def times(x):\n        return x * k\n    return times\n\ndouble = make_multiplier(2)\ntriple = make_multiplier(3)\nprint(double(5), triple(5))\n", "pseudo": ["Define a factory that takes k:", "inside, define times(x), which uses k,", "times returns x * k.", "hand times back.", "(blank)", "Make one with k = 2.", "Make another with k = 3.", "Use both."], "lines": { "3": { "t": "Use the captured k", "b": "When double runs, k is found in the enclosing scope that was captured, not in the Main program box.", "look": "The times() frame has only x." }, "4": { "t": "Return a function", "b": "make_multiplier returns the inner function. Its frame ends, but times still needs k, so Python keeps k alive alongside times. That pairing is a closure.", "look": "The frame disappears; double now refers to a function." } }, "predict": { "line": 8, "q": "What will print(double(5), triple(5)) show?", "target": { "out": true }, "opts": ["10 15", "15 15", "10 10"], "fb": { "15 15": "Not quite. Each call to make_multiplier captured its own k." } }, "variants": [{ "label": "k = 2 and 3" }], "check": { "code": "def greet(word):\n    def say(name):\n        return word + ' ' + name\n    return say\nhi = greet('hi')\nx = hi('Bo')", "q": "What is x?", "opts": ["'hi Bo'", "An error"], "right": 0, "fb": ["Right. say remembers word.", "Not quite. The closure kept word alive."] } }, "clo_nonlocal": { "topic": "Closures and decorators", "title": "Why does count += 1 fail inside a closure?", "recap": "Assigning to a name inside a function makes it local, so count += 1 raised UnboundLocalError. In standard Python, the fix is one line, nonlocal count, which tells Python to rebind the enclosing variable. (This site’s runner cannot run nonlocal yet, so the second input shows the older fix: change an object, count[0], instead of rebinding the name.)", "code": "def counter():\n    count = 0\n    def inc():\n        count += 1\n        return count\n    return inc\n\nc = counter()\nn = c()\n", "pseudo": ["Define counter:", "count starts at 0.", "Define inc:", "add one to count,", "return it.", "hand inc back.", "(blank)", "Make a counter.", "Call it."], "lines": { "4": { "t": "Assignment makes it local", "b": "count += 1 assigns to count, so Python treats count as a local name of inc for the whole function. Reading the local count before it has a value fails.", "look": "Watch for an error." } }, "predict": { "line": 9, "q": "What happens on n = c()?", "target": { "v": "n" }, "opts": ["An error", "1", "0"], "fb": { "1": "Not quite. The assignment inside inc makes count local to inc, and that local count has no value yet." } }, "variants": [{ "label": "count += 1" }, { "label": "list cell", "from": "    count = 0\n    def inc():\n        count += 1\n        return count\n", "to": "    count = [0]\n    def inc():\n        count[0] += 1\n        return count[0]\n", "opts": ["An error", "1", "0"] }], "check": { "code": "total = 0\ndef add():\n    total = total + 1\nadd()", "q": "What happens?", "opts": ["An error", "total becomes 1"], "right": 0, "fb": ["Right. The same rule: total is local to add because it is assigned there. Fix with global total.", "Not quite. Without global total, the assignment makes total local."] } }, "clo_decorator": { "topic": "Closures and decorators", "title": "What does a decorator do to a function?", "recap": "A decorator is a function that takes a function and returns a replacement, usually a wrapper that runs code before or after the original. @shout is exactly greet = shout(greet).", "code": "def shout(fn):\n    def wrapper(name):\n        return fn(name).upper() + '!'\n    return wrapper\n\n@shout\ndef greet(name):\n    return 'hi ' + name\n\nprint(greet('ana'))\n", "pseudo": ["Define shout: it takes a function,", "builds a wrapper around it,", "the wrapper calls the original and changes the result,", "and returns the wrapper.", "(blank)", "Decorate the next function with shout:", "greet makes a greeting.", "(body)", "(blank)", "Call greet."], "lines": { "6": { "t": "@ is shorthand", "b": "@shout above def greet means: define greet, then run greet = shout(greet). The name greet now refers to wrapper.", "look": "greet in the Main program box." }, "10": { "t": "Call the decorated name", "b": "greet('ana') actually calls wrapper, which calls the original greet inside.", "look": "Two frames appear: wrapper, then greet." } }, "predict": { "line": 10, "q": "What will print(greet('ana')) show?", "target": { "out": true }, "opts": ["HI ANA!", "hi ana", "An error"], "fb": { "hi ana": "Not quite. The name greet now refers to the wrapper, which changes the result." } }, "variants": [{ "label": "@shout" }, { "label": "no decorator", "from": "@shout\n", "to": "\n", "opts": ["hi ana", "HI ANA!", "An error"] }], "check": { "code": "def twice(f):\n    def w():\n        f()\n        f()\n    return w\n@twice\ndef hi():\n    print('hi')\nhi()", "q": "How many times is hi printed?", "opts": ["2", "1"], "right": 0, "fb": ["Right. The wrapper calls f twice.", "Not quite. hi now refers to w, which calls the original twice."] } }, "clo_wraps": { "topic": "Closures and decorators", "title": "Why use functools.wraps?", "recap": "Every decorator should use @functools.wraps(fn) on its wrapper. The behaviour is the same, but the function keeps its real name and docstring, which makes debugging and documentation honest.", "code": "import functools\n\ndef logged(fn):\n    @functools.wraps(fn)\n    def wrapper(*args):\n        return fn(*args)\n    return wrapper\n\n@logged\ndef area(w, h):\n    return w * h\n\nprint(area.__name__, area(2, 3))\n", "pseudo": ["Load functools.", "(blank)", "Define a decorator logged:", "copy fn’s name and docs onto the wrapper,", "the wrapper passes all arguments through,", "(body)", "return it.", "(blank)", "Decorate area.", "area multiplies.", "(body)", "(blank)", "Show the name and a result."], "lines": { "4": { "t": "Keep the identity", "b": "Without wraps, the decorated function would be called wrapper in error messages, help() and logs. wraps copies the original name and docstring onto the wrapper.", "look": "The wrapper is created." }, "13": { "t": "Check the name", "b": "area.__name__ reports the original name.", "look": "The output box." } }, "predict": { "line": 13, "q": "What will print(area.__name__, area(2, 3)) show?", "target": { "out": true }, "opts": ["area 6", "wrapper 6", "An error"], "fb": { "wrapper 6": "Not quite. That is what happens without functools.wraps." } }, "variants": [{ "label": "with wraps" }, { "label": "without wraps", "from": "    @functools.wraps(fn)\n", "to": "\n", "opts": ["wrapper 6", "area 6", "An error"] }], "check": { "code": "# A decorator without wraps is applied to save().\n# What is save.__name__?", "q": "Pick one:", "opts": ["The wrapper's name", "'save'"], "right": 0, "fb": ["Right. The name save now refers to the wrapper.", "Not quite. Only wraps copies the original name."] } }, "gen_iter": { "topic": "Iterators and generators", "title": "What do iter and next do?", "recap": "for x in items is really: it = iter(items), then call next(it) until StopIteration. An iterator moves only forward and cannot be restarted; ask the list for a fresh iterator to go again.", "code": "letters = ['a', 'b']\nit = iter(letters)\nfirst = next(it)\nsecond = next(it)\nthird = next(it)\n", "pseudo": ["A list of two letters.", "Ask the list for an iterator: a bookmark that walks it.", "Take the next item.", "Take the next item.", "Take the next item."], "lines": { "2": { "t": "An iterator", "b": "iter() returns an object that remembers how far it has got. A for loop does exactly this behind the scenes.", "look": "it is a new object." }, "3": { "t": "next", "b": "next() returns the current item and moves the bookmark on.", "look": "first holds 'a'." }, "5": { "t": "Run out", "b": "With no items left, next raises StopIteration. A for loop catches this and simply ends.", "look": "Watch for an error." } }, "predict": { "line": 5, "q": "What happens on third = next(it)?", "target": { "v": "third" }, "opts": ["An error", "'a'", "None"], "fb": { "'a'": "Not quite. An iterator does not start over. It is used up.", "None": "Not quite. next raises StopIteration instead of returning None." } }, "variants": [{ "label": "two items" }], "check": { "code": "it = iter('xy')\nnext(it)\nr = next(it)", "q": "What is r?", "opts": ["'y'", "'x'"], "right": 0, "fb": ["Right. The first next took x.", "Not quite. The iterator had already moved past x."] } }, "gen_yield": { "topic": "Iterators and generators", "title": "How does a generator pause at yield?", "recap": "Calling countdown(3) did not run its body; it made a generator. Each loop step resumed the body until the next yield. When the body finished (after liftoff), the generator raised StopIteration and the for loop ended. Values are produced one at a time, never stored as a full list.", "code": "def countdown(n):\n    while n > 0:\n        yield n\n        n = n - 1\n    print('liftoff')\n\nfor x in countdown(3):\n    print(x)\n", "pseudo": ["Define countdown: a generator because it contains yield.", "while n is above 0:", "hand n out and pause here,", "when resumed, decrease n.", "after the loop, print liftoff.", "(blank)", "Take values from countdown(3) one at a time,", "and print each."], "lines": { "3": { "t": "yield pauses", "b": "yield hands a value to the for loop and freezes the generator right here, with n remembered.", "look": "The countdown frame stays alive between values." }, "4": { "t": "Resume", "b": "The for loop asks for the next value, so the generator continues from just after yield.", "look": "n decreases." }, "8": { "t": "Use the value", "b": "The loop body runs with the value that was yielded.", "look": "The output box." } }, "predict": { "line": 8, "q": "What does the first print(x) show?", "target": { "out": true, "first": true }, "opts": ["3", "1", "None"], "fb": { "1": "Not quite. The first value yielded is n itself, 3." } }, "variants": [{ "label": "countdown(3)" }], "check": { "code": "def g():\n    yield 'a'\n    yield 'b'\nx = list(g())", "q": "What is x?", "opts": ["['a', 'b']", "'a'"], "right": 0, "fb": ["Right. list() runs the generator to the end.", "Not quite. list() keeps asking for values until it is used up."] } }, "gen_usedup": { "topic": "Iterators and generators", "title": "Why is my generator empty the second time?", "recap": "A generator can be read only once. If you need the values twice, build a list (square brackets) or create a new generator. The trade-off: a list holds everything in memory, a generator holds only one value at a time.", "code": "squares = (n * n for n in [1, 2, 3])\ntotal = sum(squares)\nagain = list(squares)\nprint(total, again)\n", "pseudo": ["A generator expression: squares made on demand.", "Add them up (this uses every value).", "Try to read them again.", "Show both."], "lines": { "1": { "t": "A generator expression", "b": "Round brackets make a generator, not a list. No squares are computed yet.", "look": "squares is a generator object." }, "2": { "t": "Consume it", "b": "sum pulls every value out of the generator.", "look": "total is 14." }, "3": { "t": "Nothing left", "b": "A generator runs once. It is now exhausted, so list() gets no values.", "look": "again is empty." } }, "predict": { "line": 3, "q": "What will again hold?", "target": { "v": "again" }, "opts": ["[]", "[1, 4, 9]", "An error"], "fb": { "[1, 4, 9]": "Not quite. sum already used up every value." } }, "variants": [{ "label": "( ) generator" }, { "label": "[ ] list", "from": "(n * n for n in [1, 2, 3])", "to": "[n * n for n in [1, 2, 3]]", "opts": ["[1, 4, 9]", "[]", "An error"] }], "check": { "code": "g = (c for c in 'ab')\nn = len(list(g)) + len(list(g))", "q": "What is n?", "opts": ["2", "4"], "right": 0, "fb": ["Right. The second list() gets nothing.", "Not quite. The generator is empty after the first list()."] } }, "gen_pipeline": { "topic": "Iterators and generators", "title": "How do generators chain into a pipeline?", "recap": "Generator stages pass one item at a time: read strips a line, hands it to non_empty, which keeps or drops it, then the next line starts. This works on huge inputs because no stage builds a full list.", "code": "def read(lines):\n    for line in lines:\n        yield line.strip()\n\ndef non_empty(items):\n    for s in items:\n        if s:\n            yield s\n\nraw = [' a ', '', ' b']\nclean = list(non_empty(read(raw)))\nprint(clean)\n", "pseudo": ["Stage 1: strip each line,", "(body)", "(body)", "(blank)", "Stage 2: drop empty strings,", "(body)", "(body)", "(body)", "(blank)", "Raw input.", "Connect the stages and collect the results.", "Show them."], "lines": { "11": { "t": "Connect the stages", "b": "read(raw) and non_empty(...) are generators. Nothing runs until list() asks for values. Then each value flows through both stages, one at a time.", "look": "Frames for read and non_empty take turns." } }, "predict": { "line": 11, "q": "What will clean hold?", "target": { "v": "clean" }, "opts": ["['a', 'b']", "[' a ', ' b']", "['a', '', 'b']"], "fb": { "[' a ', ' b']": "Not quite. read strips each line first.", "['a', '', 'b']": "Not quite. non_empty drops the empty string." } }, "variants": [{ "label": "two stages" }], "check": { "code": "def dbl(xs):\n    for x in xs:\n        yield x * 2\nr = sum(dbl(dbl([1, 2])))", "q": "What is r?", "opts": ["12", "6"], "right": 0, "fb": ["Right. 1 and 2 become 4 and 8.", "Not quite. The values pass through dbl twice."] } }, "adv_classmethod": { "topic": "Advanced OOP", "title": "When do I use @classmethod and @staticmethod?", "recap": "Use @classmethod when the method needs the class, usually to build objects in another way (from_f). Use @staticmethod for a helper that needs neither the object nor the class. Plain methods get self, the object.", "code": "class Temp:\n    def __init__(self, c):\n        self.c = c\n\n    @classmethod\n    def from_f(cls, f):\n        return cls((f - 32) * 5 / 9)\n\n    @staticmethod\n    def is_valid(c):\n        return c >= -273\n\nt = Temp.from_f(212)\nok = Temp.is_valid(t.c)\nprint(t.c, ok)\n", "pseudo": ["Define Temp.", "Build from Celsius:", "store it.", "(blank)", "A class method: gets the class, not an object.", "another way to build a Temp, from Fahrenheit.", "(body)", "(blank)", "A static method: gets neither.", "a plain helper that lives in the class.", "(body)", "(blank)", "Build a Temp from 212 °F.", "Check it.", "Show both."], "lines": { "13": { "t": "Call on the class", "b": "Temp.from_f(212) passes the class itself as cls. from_f then calls cls(...) to build a new object. This is an alternative constructor.", "look": "A from_f frame with cls." }, "14": { "t": "A static method", "b": "is_valid receives no self and no cls. It is an ordinary function kept in the class because it belongs with it.", "look": "An is_valid frame with only c." } }, "predict": { "line": 15, "q": "What will print(t.c, ok) show?", "target": { "out": true }, "opts": ["100.0 True", "212 True", "An error"], "fb": { "212 True": "Not quite. from_f converts: (212 - 32) * 5 / 9 is 100.0." } }, "variants": [{ "label": "212 °F" }], "check": { "code": "class A:\n    @classmethod\n    def make(cls):\n        return cls()\nclass B(A):\n    pass\nx = B.make()", "q": "What type is x?", "opts": ["B", "A"], "right": 0, "fb": ["Right. cls is whichever class the method was called on.", "Not quite. B.make() passes B as cls."] } }, "adv_mro": { "topic": "Advanced OOP", "title": "Which parent wins in multiple inheritance?", "recap": "With several parents, Python builds one ordered list (Child.__mro__) and every super() call moves one step along it. That is how each class gets called exactly once. Change the order of parents and the order of calls changes too.", "code": "class Base:\n    def hello(self):\n        return 'Base'\n\nclass Left(Base):\n    def hello(self):\n        return 'Left>' + super().hello()\n\nclass Right(Base):\n    def hello(self):\n        return 'Right>' + super().hello()\n\nclass Child(Left, Right):\n    pass\n\nprint(Child().hello())\n", "pseudo": ["Base says Base.", "(body)", "(body)", "(blank)", "Left adds its name, then asks super().", "(body)", "(body)", "(blank)", "Right adds its name, then asks super().", "(body)", "(body)", "(blank)", "Child inherits from Left, then Right.", "(body)", "(blank)", "Ask a Child to say hello."], "lines": { "7": { "t": "super() means next in line", "b": "super() in Left does not mean Base. It means the next class in the MRO, which for a Child is Right.", "look": "The next frame is Right.hello." }, "16": { "t": "Method resolution order", "b": "Python lines up the classes in one order, the MRO: Child, Left, Right, Base, object. A method is looked up along that line.", "look": "Which hello frame appears first." } }, "predict": { "line": 16, "q": "What will print(Child().hello()) show?", "target": { "out": true }, "opts": ["Left>Right>Base", "Left>Base", "Right>Left>Base"], "fb": { "Left>Base": "Not quite. super() follows the MRO of the actual object, Child, so after Left comes Right." } }, "variants": [{ "label": "(Left, Right)" }, { "label": "(Right, Left)", "from": "Child(Left, Right)", "to": "Child(Right, Left)", "opts": ["Right>Left>Base", "Left>Right>Base", "Right>Base"] }], "check": { "code": "class A: pass\nclass B(A): pass\nclass C(A): pass\nclass D(B, C): pass\nm = [k.__name__ for k in D.__mro__]", "q": "What is m?", "opts": ["['D', 'B', 'C', 'A', 'object']", "['D', 'B', 'A', 'C', 'object']"], "right": 0, "fb": ["Right. A shared parent comes after all its children.", "Not quite. A comes only after both B and C."] } }, "adv_mixin": { "topic": "Advanced OOP", "title": "What is a mixin?", "recap": 'A mixin is a small class that adds one focused ability and is meant to be combined with other classes. It does not stand alone and does not represent an "is a" relationship; it is a reusable add-on.', "code": "class ReprMixin:\n    def __repr__(self):\n        pairs = [k + '=' + repr(v) for k, v in self.__dict__.items()]\n        return type(self).__name__ + '(' + ', '.join(pairs) + ')'\n\nclass Point(ReprMixin):\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\nprint(Point(1, 2))\n", "pseudo": ["A small class that only adds one ability:", "a readable text form,", "built from the object’s attributes,", "with the real class name.", "(blank)", "Point gets that ability by inheriting it.", "Build a point:", "(body)", "(body)", "(blank)", "Show a point."], "lines": { "11": { "t": "Borrowed behaviour", "b": "Point does not define __repr__. Python finds it in ReprMixin. Inside it, self is the Point, so self.__dict__ holds x and y.", "look": "The __repr__ frame belongs to ReprMixin." } }, "predict": { "line": 11, "q": "What will print(Point(1, 2)) show?", "target": { "out": true }, "opts": ["Point(x=1, y=2)", "ReprMixin(x=1, y=2)", "<__main__.Point object>"], "fb": { "ReprMixin(x=1, y=2)": "Not quite. type(self) is Point, the object’s real class." } }, "variants": [{ "label": "with mixin" }], "check": { "code": "class Loud:\n    def shout(self):\n        return self.name.upper()\nclass Dog(Loud):\n    name = 'rex'\nx = Dog().shout()", "q": "What is x?", "opts": ["'REX'", "An error"], "right": 0, "fb": ["Right. self is the Dog, which has name.", "Not quite. Loud uses self.name, and the Dog provides it."] } }, "adv_dataclass": { "topic": "Advanced OOP", "title": "What does @dataclass write for me?", "recap": "@dataclass turns a list of typed fields into a full class: constructor, readable repr, and field-by-field equality. Fields without a default are required, so Item() fails. Add frozen=True to make the objects read-only.", "code": "from dataclasses import dataclass\n\n@dataclass\nclass Item:\n    name: str\n    price: float = 1.0\n\na = Item('pen')\nb = Item('pen', 1.0)\nprint(a, a == b)\n", "pseudo": ["Load dataclass.", "(blank)", "Generate the boring methods for the class below.", "class Item, listing its fields:", "Item has a name,", "and a price, 1.0 by default.", "(blank)", "Build one with the default price.", "Build another, same values.", "Show one and compare."], "lines": { "3": { "t": "A class generator", "b": "@dataclass reads the fields listed in the class and writes __init__, __repr__ and __eq__ for you.", "look": "The Item class is created." }, "10": { "t": "Value equality", "b": "The generated __eq__ compares the fields, so two items with the same values are equal.", "look": "The output box." } }, "predict": { "line": 10, "q": "What will print(a, a == b) show?", "target": { "out": true }, "opts": ["Item(name='pen', price=1.0) True", "Item(name='pen', price=1.0) False", "<__main__.Item object> False"], "fb": { "Item(name='pen', price=1.0) False": "Not quite. Without @dataclass, == would compare identity. The generated __eq__ compares fields." } }, "variants": [{ "label": "Item('pen')" }, { "label": "Item()", "from": "Item('pen')\n", "to": "Item()\n", "opts": ["An error", "Item(name='', price=1.0)"], "pline": 8, "q": "What happens on a = Item()?" }], "check": { "code": "# @dataclass\n# class P:\n#     x: int\n#     y: int\n# P(1, 2) == P(1, 2)", "q": "True or False?", "opts": ["True", "False"], "right": 0, "fb": ["Right. Same fields, so equal.", "Not quite. @dataclass generates __eq__ that compares fields."] } }, "adv_descriptor": { "topic": "Advanced OOP", "title": "How does @property actually work?", "recap": "A descriptor is an object on a class with __get__ and/or __set__. Attribute access on instances is routed through it. @property is a ready-made descriptor; writing your own lets you reuse one validation rule across many attributes and classes.", "code": "class Positive:\n    def __init__(self, key):\n        self.key = key\n\n    def __get__(self, obj, objtype=None):\n        return getattr(obj, self.key)\n\n    def __set__(self, obj, value):\n        if value <= 0:\n            raise ValueError('must be positive')\n        setattr(obj, self.key, value)\n\nclass Box:\n    width = Positive('_width')\n\nb = Box()\nb.width = 5\nb.width = -1\n", "pseudo": ["A descriptor class:", "when created, remember where to store the real value,", "(body)", "(blank)", "reading the attribute calls __get__,", "(body)", "(blank)", "writing it calls __set__,", "which checks the value,", "(body)", "then stores it.", "(blank)", "Box uses it for width:", "(body)", "(blank)", "Build a box.", "Set a good width.", "Set a bad width."], "lines": { "17": { "t": "Assignment calls __set__", "b": "width is a descriptor object stored on the class. b.width = 5 does not simply store 5; Python calls Positive.__set__(descriptor, b, 5).", "look": "A __set__ frame appears." }, "18": { "t": "Validation", "b": "The same check runs on every assignment, for every Box.", "look": "Watch for an error." } }, "predict": { "line": 18, "q": "What happens on b.width = -1?", "target": { "v": "b" }, "opts": ["An error", "width becomes -1"], "fb": { "width becomes -1": "Not quite. The assignment goes through __set__, which rejects values that are not positive." } }, "variants": [{ "label": "-1" }], "check": { "code": "# Which method runs for  print(b.width)  ?", "q": "Pick one:", "opts": ["__get__", "__set__"], "right": 0, "fb": ["Right. Reading calls __get__.", "Not quite. __set__ is for assignment."] } }, "ctx_protocol": { "topic": "Context managers", "title": "What do __enter__ and __exit__ do?", "recap": "with X() as t: calls X().__enter__(), runs the block, then calls __exit__ no matter how the block ends. That is why files, locks and timers use with: cleanup cannot be forgotten.", "code": "class Timer:\n    def __enter__(self):\n        print('start')\n        return self\n\n    def __exit__(self, kind, value, tb):\n        print('stop')\n        return False\n\nwith Timer() as t:\n    print('working')\nprint('after')\n", "pseudo": ["A context manager class:", "on entering the with block,", "announce start,", "hand back the object (this becomes t).", "(blank)", "on leaving the block, for any reason,", "announce stop,", "do not hide errors.", "(blank)", "Enter the block with a Timer,", "do the work,", "continue after the block."], "lines": { "7": { "t": "Exit", "b": "Leaving the block calls __exit__. If an error happened, its details arrive in kind, value and tb; returning False lets the error continue.", "look": "stop is printed." }, "10": { "t": "Enter", "b": "with calls __enter__. Whatever it returns is bound to the name after as.", "look": "An __enter__ frame appears." } }, "predict": { "line": 10, "q": "What is printed when the with line runs?", "target": { "out": true }, "opts": ["start", "start and working", "Nothing yet"], "fb": { "Nothing yet": "Not quite. Entering the with block calls __enter__ right away, which prints start." } }, "variants": [{ "label": "no error" }], "check": { "code": "with Timer():\n    raise ValueError()", "q": "Is stop printed?", "opts": ["Yes", "No"], "right": 0, "fb": ["Right. __exit__ runs even when the block raises.", "Not quite. __exit__ always runs."] } }, "ctx_contextmanager": { "topic": "Context managers", "title": "How does a generator become a context manager?", "recap": "contextmanager splits one generator into setup (before yield) and cleanup (after yield). It is the quickest way to write a small context manager. In real code, put yield inside try/finally so the cleanup also runs when the block raises.", "code": "from contextlib import contextmanager\n\ndef tag(label):\n    print('<' + label + '>')\n    yield label\n    print('</' + label + '>')\n\ntag = contextmanager(tag)\n\nwith tag('b') as t:\n    print('bold text')\n", "pseudo": ["Load the helper.", "(blank)", "A generator with one yield:", "setup: print the opening tag,", "pause here and hand name to the with block,", "cleanup: print the closing tag.", "(blank)", "Wrap it (the same as writing @contextmanager above def).", "(blank)", "Use it in a with block:", "the block runs while the generator is paused."], "lines": { "6": { "t": "Resume after yield", "b": "Leaving the block resumes the generator after yield: the cleanup part.", "look": "The closing tag is printed." }, "8": { "t": "The decorator, written out", "b": "@contextmanager above def tag would do exactly this: tag = contextmanager(tag).", "look": "tag now refers to a wrapper." }, "10": { "t": "Run up to yield", "b": "Entering the block runs the generator up to yield. The yielded value becomes t.", "look": "The opening tag is printed." } }, "predict": { "line": 10, "q": "What is printed when the with line runs?", "target": { "out": true }, "opts": ["<b>", "bold text", "</b>"], "fb": { "</b>": "Not quite. Entering runs the generator only up to yield." } }, "variants": [{ "label": "tag('b')" }], "check": { "code": "# setup ... yield ... cleanup\n# Where does the with block run?", "q": "Pick one:", "opts": ["At the yield", "After the cleanup"], "right": 0, "fb": ["Right. The generator is paused at yield while the block runs.", "Not quite. Cleanup runs after the block."] } }, "typ_hints": { "topic": "Typing and testing", "title": "Does Python enforce type hints?", "recap": "Type hints are for people and tools, not for the interpreter. Python ran add('ab', 'c') happily. add(1, 'c') failed only because + cannot mix them, not because of the hints. Run a type checker to catch these before the program runs.", "code": "def add(a: int, b: int) -> int:\n    return a + b\n\nx = add(2, 3)\ny = add('ab', 'c')\nprint(x, y)\n", "pseudo": ["Define add: a and b should be ints, and it returns an int.", "(body)", "(blank)", "Call with ints.", "Call with strings.", "Show both."], "lines": { "1": { "t": "Hints, not rules", "b": "The annotations document what the function expects. Python itself does not check them when it runs.", "look": "The function is created." }, "5": { "t": "Wrong types still run", "b": "Strings support + too, so this runs. A type checker such as mypy, run before the program, would flag this line.", "look": "y holds a string." } }, "predict": { "line": 5, "q": "What happens on y = add('ab', 'c')?", "target": { "v": "y" }, "opts": ["'abc'", "An error", "None"], "fb": { "An error": "Not quite. Type hints are not checked at run time." } }, "variants": [{ "label": "strings" }, { "label": "int and str", "from": "add('ab', 'c')", "to": "add(1, 'c')", "opts": ["An error", "'1c'", "None"] }], "check": { "code": "def f(n: int) -> str:\n    return n\nx = f(5)", "q": "What is x?", "opts": ["5", "An error"], "right": 0, "fb": ["Right. The wrong return type is not checked at run time.", "Not quite. Nothing enforces -> str while running."] } }, "typ_protocol": { "topic": "Typing and testing", "title": "What is a Protocol?", "recap": "A Protocol names a set of methods. Any class with those methods satisfies it, with no inheritance. Abstract base classes (topic 16) require inheritance; Protocols do not. Both are checked by type checkers; at run time, Python just calls the method.", "code": "from typing import Protocol\n\nclass Drawable(Protocol):\n    def draw(self) -> str:\n        ...\n\nclass Circle:\n    def draw(self):\n        return 'O'\n\ndef render(item: Drawable) -> str:\n    return '[' + item.draw() + ']'\n\nprint(render(Circle()))\n", "pseudo": ["Load Protocol.", "(blank)", "Describe a shape of object: anything with a draw method.", "(the method it must have)", "(no body: this is only a description)", "(blank)", "Circle never mentions Drawable,", "but it has draw.", "(body)", "(blank)", "render accepts anything Drawable.", "(body)", "(blank)", "Render a circle."], "lines": { "3": { "t": "A described shape", "b": "A Protocol describes which methods an object must have. It is a typed version of duck typing.", "look": "A Drawable class appears." }, "7": { "t": "No inheritance needed", "b": "Circle matches Drawable just by having draw. A type checker accepts it; this is called structural typing.", "look": "Circle does not inherit from Drawable." } }, "predict": { "line": 14, "q": "What will print(render(Circle())) show?", "target": { "out": true }, "opts": ["[O]", "An error", "[None]"], "fb": { "An error": "Not quite. Circle does not inherit from Drawable, but it has draw, which is all render needs." } }, "variants": [{ "label": "Circle has draw" }], "check": { "code": "# Square has draw() and does not inherit from anything.\n# Is Square a Drawable to a type checker?", "q": "Pick one:", "opts": ["Yes", "No"], "right": 0, "fb": ["Right. Matching methods are enough.", "Not quite. Protocols match by shape, not by inheritance."] } }, "typ_assert": { "topic": "Typing and testing", "title": "How does a test with assert work?", "recap": "A test calls your code with known inputs and asserts the expected outputs. Here the test itself was wrong (it expected a_b). A failing test means the code and the expectation disagree; read the message to decide which is right.", "code": "def slugify(title):\n    return title.lower().replace(' ', '-')\n\ndef test_slugify():\n    assert slugify('Hello World') == 'hello-world'\n    assert slugify('A B') == 'a_b', 'spaces should become dashes'\n\ntest_slugify()\n", "pseudo": ["The code under test.", "(body)", "(blank)", "A test: call the code with known inputs and check the results.", "First check.", "Second check, with a message for when it fails.", "(blank)", "Run the test."], "lines": { "5": { "t": "A passing check", "b": "assert does nothing when its condition is True.", "look": "No output, no error." }, "6": { "t": "A failing check", "b": "When the condition is False, assert raises AssertionError with the message. Test runners such as pytest find functions named test_... and report each failure.", "look": "Watch for an error." } }, "predict": { "line": 8, "q": "What happens when test_slugify() runs?", "target": { "out": true }, "opts": ["An error", "Nothing: both checks pass"], "fb": { "Nothing: both checks pass": "Not quite. slugify('A B') returns 'a-b', not 'a_b'. The second check is wrong, so it fails." } }, "variants": [{ "label": "wrong expectation" }, { "label": "fixed test", "from": "== 'a_b'", "to": "== 'a-b'", "opts": ["An error", "Nothing: both checks pass"], "ok": "Nothing: both checks pass" }], "check": { "code": "assert 2 + 2 == 4", "q": "What happens?", "opts": ["Nothing", "An error"], "right": 0, "fb": ["Right. A true assert is silent.", "Not quite. The condition is True."] } }, "des_srp": { "topic": "Design", "title": "Why give each class one job?", "recap": "SOLID is five design rules: Single responsibility, Open for extension but closed for modification, Liskov substitution, Interface segregation, Dependency inversion. Here Report has one reason to change (the data), each printer has another (its format), and adding JSON later would not change existing code.", "code": "class Report:\n    def __init__(self, rows):\n        self.rows = rows\n\n    def total(self):\n        return sum(self.rows)\n\nclass TextPrinter:\n    def show(self, report):\n        return 'Total: ' + str(report.total())\n\nclass CsvPrinter:\n    def show(self, report):\n        return ','.join([str(r) for r in report.rows])\n\nr = Report([3, 4])\nprint(TextPrinter().show(r))\nprint(CsvPrinter().show(r))\n", "pseudo": ["Report holds data and does maths: one job.", "(body)", "(body)", "(blank)", "its calculation,", "(body)", "(blank)", "TextPrinter only formats as text.", "(body)", "(body)", "(blank)", "CsvPrinter only formats as CSV.", "(body)", "(body)", "(blank)", "Some data.", "Show it one way.", "Show it another way."], "lines": { "17": { "t": "One job each", "b": "Report does not know how it will be shown. Adding a new format means adding a new printer class, without touching Report. This is the Single Responsibility Principle, the S in SOLID.", "look": "The frames: TextPrinter.show calls Report.total." } }, "predict": { "line": 18, "q": "What will the CSV printer show?", "target": { "out": true }, "opts": ["3,4", "Total: 7", "7"], "fb": {} }, "variants": [{ "label": "two printers" }], "check": { "code": "# A User class also sends emails and writes to a database.\n# Which SOLID rule does that break?", "q": "Pick one:", "opts": ["Single responsibility", "Liskov substitution"], "right": 0, "fb": ["Right. It has three reasons to change.", "Not quite. Liskov is about subclasses being usable in place of their parent."] } }, "des_strategy": { "topic": "Design", "title": "How does the strategy pattern swap behaviour?", "recap": "The strategy pattern puts each variation of an algorithm behind the same interface and lets the caller choose. In Python a strategy is often just a function. Checkout never changes when you add a new pricing rule.", "code": "def no_discount(price):\n    return price\n\ndef sale(price):\n    return price * 0.8\n\nclass Checkout:\n    def __init__(self, pricing):\n        self.pricing = pricing\n\n    def pay(self, price):\n        return self.pricing(price)\n\nc = Checkout(sale)\nprint(c.pay(50))\n", "pseudo": ["Strategy 1: full price.", "(body)", "(blank)", "Strategy 2: 20% off.", "(body)", "(blank)", "Checkout is given a pricing strategy:", "keep it.", "(body)", "(blank)", "Paying asks the strategy.", "(body)", "(blank)", "A checkout using the sale strategy.", "Pay 50."], "lines": { "12": { "t": "Delegate", "b": "pay calls whatever strategy it was given.", "look": "A sale() frame appears." }, "14": { "t": "Inject a strategy", "b": "Checkout receives a function and stores it. It does not know or care which one.", "look": "pricing points at the sale function." } }, "predict": { "line": 15, "q": "What will print(c.pay(50)) show?", "target": { "out": true }, "opts": ["40.0", "50", "An error"], "fb": {} }, "variants": [{ "label": "sale" }, { "label": "no_discount", "from": "Checkout(sale)", "to": "Checkout(no_discount)", "opts": ["50", "40.0", "An error"] }], "check": { "code": "# sort(key=...) takes a function to decide the order.\n# Which pattern is that?", "q": "Pick one:", "opts": ["Strategy", "Factory"], "right": 0, "fb": ["Right. The ordering rule is a pluggable strategy.", "Not quite. A factory creates objects."] } }, "des_factory": { "topic": "Design", "title": "What does a factory decide?", "recap": 'A factory hides which class gets created. Callers ask for "sms" and get something with send. Adding a new channel means one new class and one new dict entry. An unknown name raises KeyError, which a real factory would turn into a clear error message.', "code": "class Email:\n    def send(self, msg):\n        return 'email: ' + msg\n\nclass Sms:\n    def send(self, msg):\n        return 'sms: ' + msg\n\ndef make_notifier(kind):\n    kinds = {'email': Email, 'sms': Sms}\n    return kinds[kind]()\n\nn = make_notifier('sms')\nprint(n.send('hi'))\n", "pseudo": ["One kind of notifier.", "(body)", "(body)", "(blank)", "Another kind, same send method.", "(body)", "(body)", "(blank)", "A factory: given a name, build the right object.", "look the class up by name,", "create and return one.", "(blank)", "Ask the factory for an sms notifier.", "Use it."], "lines": { "10": { "t": "Map names to classes", "b": "Classes are objects, so they can sit in a dict like any value.", "look": "kinds holds two classes." }, "11": { "t": "Build the chosen one", "b": "kinds[kind] picks the class; () creates an instance. The caller never names Email or Sms directly.", "look": "A new Sms object." } }, "predict": { "line": 14, "q": "What will print(n.send('hi')) show?", "target": { "out": true }, "opts": ["sms: hi", "email: hi", "An error"], "fb": {} }, "variants": [{ "label": "'sms'" }, { "label": "'fax'", "from": "make_notifier('sms')", "to": "make_notifier('fax')", "pline": 13, "q": "What happens on make_notifier('fax')?", "opts": ["An error", "n is None"] }], "check": { "code": "# Your code says Email() in 40 places.\n# You now need Sms sometimes.\n# What helps most?", "q": "Pick one:", "opts": ["A factory function", "Copying the code"], "right": 0, "fb": ["Right. One place decides which class to build.", "Not quite. That spreads the decision across 40 places."] } }, "big_linear": { "topic": "Searching and Big-O", "title": "How many checks does a linear search make?", "recap": "A linear search checks items one by one from the start. In the worst case it checks every item, so the work grows in step with the list: n items, up to n checks. That growth is written O(n).", "dec": "At each item: is it the target? Yes: stop. No: move to the next item.", "code": "nums = [7, 3, 9, 4, 8]\ntarget = 4\nchecks = 0\nfor n in nums:\n    checks += 1\n    if n == target:\n        break\nprint(checks)\n", "pseudo": ["A list of 5 numbers.", "The number we want.", "Count the checks.", "Take each number in turn:", "count one check,", "and if it is the target,", "stop looking.", "Show how many checks it took."], "lines": { "4": { "t": "Start at the front", "b": "A linear search has no shortcut. It looks at the first item, then the next, and so on.", "look": "n takes each value in turn." }, "5": { "t": "Count the work", "b": "Each time round the loop is one comparison. Counting them is how we measure how much work a search does.", "look": "checks goes up by one." }, "7": { "t": "Found it", "b": "break leaves the loop at once. The items after 4 are never looked at.", "look": "The loop ends early." } }, "predict": { "line": 8, "q": "How many checks did it take to find 4?", "target": { "out": true }, "opts": ["4", "5", "1"], "fb": { "5": "Not quite. 4 is the 4th item, and break stops the loop as soon as it is found.", "1": "Not quite. A linear search cannot jump to the answer. It starts at the first item." } }, "variants": [{ "label": "target = 4" }, { "label": "target = 6 (missing)", "from": "target = 4", "to": "target = 6", "q": "6 is not in the list. How many checks?", "opts": ["5", "0", "6"] }], "check": { "code": "# a list of 1,000 names, the name you want is last\nnames = [...]\n", "q": "How many checks does a linear search make?", "opts": ["1,000", "10", "1"], "right": 0, "fb": ["Right. The worst case checks every item: n items, n checks. That is O(n).", "Not quite. Halving only works on a sorted list with binary search. Linear search checks one by one.", "Not quite. Linear search starts at the front, so the last item is found last."] } }, "big_binary": { "topic": "Searching and Big-O", "title": "How does binary search halve the work?", "recap": "Binary search only works on a sorted list. It checks the middle item and throws away the half that cannot hold the target. Each check halves what is left, so 1,000 items need about 10 checks. That growth is written O(log n).", "dec": "Is the middle item the target? Yes: done. Too small: keep the right half. Too big: keep the left half.", "code": "nums = [2, 5, 8, 12, 16, 23, 38]\ntarget = 23\nlo, hi = 0, len(nums) - 1\nchecks = 0\nwhile lo <= hi:\n    mid = (lo + hi) // 2\n    checks += 1\n    if nums[mid] == target:\n        break\n    elif nums[mid] < target:\n        lo = mid + 1\n    else:\n        hi = mid - 1\nprint(checks)\n", "pseudo": ["A sorted list of 7 numbers.", "The number we want.", "lo and hi mark the part still to search: all of it.", "Count the checks.", "While there is still a part to search:", "find its middle position,", "count one check,", "and if the middle item is the target,", "stop.", "If the middle item is too small,", "keep only the right half.", "Otherwise it is too big,", "so keep only the left half.", "Show how many checks it took."], "lines": { "3": { "t": "The search window", "b": "lo and hi are positions. Everything between them could still hold the target. At the start that is the whole list, positions 0 to 6.", "look": "lo is 0 and hi is 6." }, "6": { "t": "Check the middle", "b": "// divides and drops the remainder, so mid is a whole position halfway between lo and hi.", "look": "mid is the middle position." }, "11": { "t": "Throw away the left half", "b": "The list is sorted, so if the middle item is too small, every item to its left is too small as well. None of them can be the target.", "look": "lo jumps past mid." }, "13": { "t": "Throw away the right half", "b": "The middle item is too big, so everything to its right is too big as well.", "look": "hi moves before mid." } }, "predict": { "line": 14, "q": "How many checks did binary search need to find 23?", "target": { "out": true }, "opts": ["2", "6", "7"], "fb": { "6": "Not quite. That is how many a linear search would need. Binary search jumps to the middle first.", "7": "Not quite. Binary search never needs to check every item in a list this size." } }, "variants": [{ "label": "target = 23" }, { "label": "target = 2", "from": "target = 23", "to": "target = 2", "q": "How many checks to find 2, the first item?", "opts": ["3", "1", "7"] }], "check": { "code": "# a sorted list of 1,000,000 numbers\n", "q": "About how many checks does binary search need in the worst case?", "opts": ["About 20", "About 1,000", "About 500,000"], "right": 0, "fb": ["Right. Halving 1,000,000 about 20 times gets down to 1 item. That is O(log n).", "Not quite. Each check halves what is left, which shrinks much faster than that.", "Not quite. That is a linear search on average. Halving is far faster."] } }, "big_nested": { "topic": "Searching and Big-O", "title": "Why are two nested loops so slow?", "recap": "A loop inside a loop runs the inner body once for every pair. With n items that is n × n steps, written O(n²). Double the list and the work goes up four times.", "dec": "For each a, go through every b. Count every pair.", "code": "items = [1, 2, 3]\nsteps = 0\nfor a in items:\n    for b in items:\n        steps += 1\nprint(steps)\n", "pseudo": ["A list of 3 items.", "Count the work.", "For each item a,", "go through every item b,", "and count one step.", "Show how many steps it took."], "lines": { "3": { "t": "The outer loop", "b": "The outer loop runs once for each of the 3 items.", "look": "a takes each value." }, "4": { "t": "The inner loop starts again", "b": "Every time the outer loop moves on, the inner loop runs through all the items again from the start.", "look": "b goes back to 1 each time a changes." } }, "predict": { "line": 6, "q": "How many steps does a list of 3 items take?", "target": { "out": true }, "opts": ["9", "6", "3"], "fb": { "6": "Not quite. The loops multiply, not add: 3 values of a, each with 3 values of b.", "3": "Not quite. The inner loop runs 3 times for each of the 3 outer items." } }, "variants": [{ "label": "3 items" }, { "label": "4 items", "from": "items = [1, 2, 3]", "to": "items = [1, 2, 3, 4]", "q": "With 4 items, how many steps?", "opts": ["16", "8", "12"] }], "check": { "code": "# the same nested loops on 1,000 items\n", "q": "How many steps?", "opts": ["1,000,000", "2,000", "1,000"], "right": 0, "fb": ["Right. 1,000 × 1,000 is a million. That is why O(n²) code gets slow on big inputs.", "Not quite. The loops multiply: 1,000 × 1,000.", "Not quite. The inner loop runs fully for every outer item."] } }, "big_set": { "topic": "Searching and Big-O", "title": "Why is in faster on a set than on a list?", "recap": "x in a_list checks items one by one: O(n). x in a_set jumps straight to where x would be stored, using its hash: about one step, O(1), however big the set is. When you check membership many times, turn the list into a set first.", "dec": "For each guest, is the name on the banned list? The set answers in one step.", "code": "banned = ['ann', 'bo', 'cy', 'di']\nfast = set(banned)\nguests = ['eve', 'cy']\nfor g in guests:\n    print(g, g in fast)\n", "pseudo": ["A list of banned names.", "The same names as a set.", "Today's guests.", "For each guest,", "show the name and whether it is banned."], "lines": { "2": { "t": "Build a set once", "b": "A set stores each item at a place worked out from its hash. Building it takes one pass over the list.", "look": "fast refers to a set with the same 4 names." }, "5": { "t": "One-step lookups", "b": "g in fast does not scan. It works out where g would be and looks only there. A list would compare g with every name.", "look": "The output box." } }, "predict": { "line": 5, "q": "What does the first guest print?", "target": { "out": true, "first": true }, "opts": ["eve False", "eve True", "An error"], "fb": { "eve True": "Not quite. eve is not in banned, so in gives False." } }, "variants": [{ "label": "set" }], "check": { "code": "# 10,000 guests, checked against 10,000 banned names\n", "q": "Which is far faster?", "opts": ["g in set(banned)", "g in banned (the list)"], "right": 0, "fb": ["Right. About 10,000 one-step lookups, instead of up to 100,000,000 comparisons.", "Not quite. Each list check scans up to 10,000 names, so 10,000 guests means up to 100 million comparisons."] } }, "sort_bubble": { "topic": "Sorting", "title": "How does one pass of bubble sort move the biggest item?", "recap": "Bubble sort compares neighbours and swaps them when they are in the wrong order. One pass carries the biggest item to the end. n items need up to n - 1 passes, each of up to n comparisons, so bubble sort is O(n²).", "dec": "Is the left neighbour bigger than the right one? Yes: swap them. No: leave them.", "code": "nums = [5, 1, 4, 2]\nfor i in range(len(nums) - 1):\n    if nums[i] > nums[i + 1]:\n        nums[i], nums[i + 1] = nums[i + 1], nums[i]\nprint(nums)\n", "pseudo": ["An unsorted list.", "For each pair of neighbours, left to right:", "if the left one is bigger,", "swap the two.", "Show the list after one pass."], "lines": { "2": { "t": "Walk the pairs", "b": "i goes 0, 1, 2: the pairs (0, 1), (1, 2) and (2, 3). A list of 4 items has 3 pairs of neighbours.", "look": "i takes each position." }, "4": { "t": "Swap in one line", "b": "The right side is worked out first, as a tuple of the two values. Then they are unpacked back in the opposite order.", "look": "Two cells of the list change places." } }, "predict": { "line": 5, "q": "What is the list after one pass?", "target": { "out": true }, "opts": ["[1, 4, 2, 5]", "[1, 2, 4, 5]", "[5, 1, 4, 2]"], "fb": { "[1, 2, 4, 5]": "Not quite. One pass only carries the biggest item, 5, to the end. 4 and 2 are never compared with each other in this pass, so they stay out of order.", "[5, 1, 4, 2]": "Not quite. 5 is bigger than 1, so the very first comparison swaps them." } }, "variants": [{ "label": "[5, 1, 4, 2]" }, { "label": "[3, 9, 2, 7]", "from": "nums = [5, 1, 4, 2]", "to": "nums = [3, 9, 2, 7]", "opts": ["[3, 2, 7, 9]", "[2, 3, 7, 9]", "[3, 9, 2, 7]"] }], "check": { "code": "nums = [4, 3, 2, 1]\n# after one pass of bubble sort", "q": "Which item is now certainly in its final place?", "opts": ["4, at the end", "1, at the start", "None of them"], "right": 0, "fb": ["Right. Each pass carries the biggest remaining item to the end.", "Not quite. 1 only moves one step left per pass.", "Not quite. One pass always settles the biggest item at the end."] } }, "sort_insertion": { "topic": "Sorting", "title": "How does insertion sort slide an item into place?", "recap": "Insertion sort keeps the left part of the list sorted. It takes the next item and slides it left past every bigger item. On a list that is already nearly sorted it is very fast, but in the worst case it is O(n²).", "dec": "Is the item to the left bigger than the one we hold? Yes: move it right one place. No: drop our item here.", "code": "nums = [2, 5, 7, 3]\nkey = nums[3]\nj = 2\nwhile j >= 0 and nums[j] > key:\n    nums[j + 1] = nums[j]\n    j -= 1\nnums[j + 1] = key\nprint(nums)\n", "pseudo": ["The first 3 items are sorted. 3 is not in place yet.", "Pick up the item to place.", "Start comparing with the item to its left.", "While that item is bigger than the one we hold,", "move it one place right,", "and look one further left.", "Drop the held item into the gap.", "Show the list."], "lines": { "2": { "t": "Pick up the item", "b": "key holds the value 3. Its old cell can now be written over, because we have a copy.", "look": "key is 3." }, "5": { "t": "Shift right", "b": "A bigger item moves one place right, leaving a gap where it was.", "look": "One value is copied one cell to the right." }, "7": { "t": "Drop it in the gap", "b": "The loop stopped at an item smaller than key (or ran off the front), so key belongs just after it.", "look": "3 lands in its place." } }, "predict": { "line": 7, "q": "What is j when the while loop stops?", "target": { "v": "j" }, "opts": ["0", "1", "2"], "fb": { "1": "Not quite. j moves left past 7 and 5, then stops at 2, which is at position 0. 3 then lands at j + 1.", "2": "Not quite. 7 and 5 are both bigger than 3, so j moves left twice." } }, "variants": [{ "label": "insert 3" }], "check": { "code": "nums = [1, 2, 3, 4, 0]\n# insert the last item, 0", "q": "How many items have to shift right?", "opts": ["4", "1", "0"], "right": 0, "fb": ["Right. Every item is bigger than 0, so all 4 shift. That is the worst case.", "Not quite. The loop keeps going while the item to the left is bigger, and all of them are.", "Not quite. 0 is smaller than everything, so everything must make room."] } }, "sort_merge": { "topic": "Sorting", "title": "How do you merge two sorted lists?", "recap": "Merging two sorted lists compares their fronts and takes the smaller one each time. It touches every item once, so it is O(n). Merge sort splits a list in half again and again, then merges the halves: O(n log n), much faster than O(n²) sorts on big lists.", "dec": "Which front item is smaller? Take that one and move that list's pointer on.", "code": "a = [1, 4, 9]\nb = [2, 3, 10]\nout = []\ni = j = 0\nwhile i < len(a) and j < len(b):\n    if a[i] <= b[j]:\n        out.append(a[i])\n        i += 1\n    else:\n        out.append(b[j])\n        j += 1\nout += a[i:] + b[j:]\nprint(out)\n", "pseudo": ["A sorted list.", "Another sorted list.", "The merged result starts empty.", "i points at the front of a, j at the front of b.", "While both lists still have items:", "if a's front item is smaller (or equal),", "take it,", "and move along a.", "Otherwise,", "take b's front item,", "and move along b.", "Add whatever is left in either list.", "Show the merged list."], "lines": { "6": { "t": "Compare the fronts", "b": "Both lists are sorted, so the smallest item left must be at one of the two fronts.", "look": "a[i] and b[j] are compared." }, "12": { "t": "Add the leftovers", "b": "One list ran out. Everything left in the other is bigger than all of out, and already sorted, so it goes on the end.", "look": "out gets its last items." } }, "predict": { "line": 12, "q": "What is out after line 12 adds the leftovers?", "target": { "v": "out" }, "opts": ["[1, 2, 3, 4, 9, 10]", "[1, 2, 3, 4, 9]", "[1, 4, 9, 2, 3, 10]"], "fb": { "[1, 2, 3, 4, 9]": "Not quite. That is out when the loop stops. Line 12 then adds 10, which was left over in b.", "[1, 4, 9, 2, 3, 10]": "Not quite. That is a + b. Merging takes the smaller front item each time." } }, "variants": [{ "label": "merge two lists" }], "check": { "code": "a = [5, 6]\nb = [1, 2, 3]", "q": "Which list runs out first while merging?", "opts": ["b", "a"], "right": 0, "fb": ["Right. 1, 2 and 3 are all smaller than 5, so b is used up first.", "Not quite. b's items are all smaller, so they are taken first."] } }, "sort_key": { "topic": "Sorting", "title": "What does key= do in sorted?", "recap": "sorted(items, key=f) sorts by f(item) instead of by the item itself. Python's sort is stable: items with equal keys keep their original order. In real code, use sorted or .sort(). They run in O(n log n).", "dec": "Sort by the value key gives back, not by the item.", "code": "words = ['pear', 'fig', 'banana', 'kiwi']\nby_len = sorted(words, key=len)\nprint(by_len)\n", "pseudo": ["Four words.", "Sort them by their length, shortest first.", "Show the result."], "lines": { "2": { "t": "Sort by a key", "b": "Python works out len(word) for each word: 4, 3, 6, 4. It sorts by those numbers. pear and kiwi tie at 4, so they keep their original order: pear first.", "look": "by_len is a new list. words is unchanged." } }, "predict": { "line": 3, "q": "What does print(by_len) show?", "target": { "out": true }, "opts": ["['fig', 'pear', 'kiwi', 'banana']", "['fig', 'kiwi', 'pear', 'banana']", "['banana', 'fig', 'kiwi', 'pear']"], "fb": { "['fig', 'kiwi', 'pear', 'banana']": "Not quite. pear and kiwi have the same length, and a stable sort keeps them in their original order.", "['banana', 'fig', 'kiwi', 'pear']": "Not quite. That is alphabetical order. key=len sorts by length." } }, "variants": [{ "label": "key=len" }], "check": { "code": "people = [('Ann', 30), ('Bo', 25)]\nsorted(people, key=lambda p: p[1])", "q": "Who comes first?", "opts": ["Bo", "Ann"], "right": 0, "fb": ["Right. The key is p[1], the age, and 25 comes before 30.", "Not quite. The key is the age, not the name."] } }, "ds_stack": { "topic": "Data structures", "title": "How does a stack undo the last thing first?", "recap": "A stack is last in, first out. With a list, append pushes onto the top and pop takes from the top. Both are O(1). Undo buttons, the browser back button and Python's own call stack all work this way.", "dec": "pop always takes the item that was pushed most recently.", "code": "undo = []\nundo.append('type A')\nundo.append('type B')\nundo.append('bold')\nlast = undo.pop()\nprint(last, undo)\n", "pseudo": ["An empty stack of actions.", "Push: typed A.", "Push: typed B.", "Push: made it bold.", "Pop: take the top action off.", "Show it, and what is left."], "lines": { "2": { "t": "Push", "b": "append adds to the end of the list. We treat the end as the top of the stack.", "look": "The list grows by one." }, "5": { "t": "Pop", "b": "pop() removes the last item and gives it back. Nothing has to shift, so it is O(1).", "look": "The top item leaves the list." } }, "predict": { "line": 5, "q": "Which action does pop() take off?", "target": { "v": "last" }, "opts": ["'bold'", "'type A'", "'type B'"], "fb": { "'type A'": "Not quite. That would be a queue, first in first out. A stack gives back the newest item.", "'type B'": "Not quite. bold was pushed after type B, so it is on top." } }, "variants": [{ "label": "three pushes" }], "check": { "code": "s = [1, 2]\ns.append(3)\ns.pop()\ns.append(4)\ns.pop()", "q": "What does the last pop() give back?", "opts": ["4", "3", "2"], "right": 0, "fb": ["Right. 4 was pushed last.", "Not quite. 3 was already popped.", "Not quite. 2 is still underneath."] } }, "ds_linked": { "topic": "Data structures", "title": "How does a linked list connect its nodes?", "recap": "A linked list is a chain of nodes. Each node holds a value and a reference to the next node. To reach an item you follow the arrows from the head, so finding the nth item is O(n), but adding at the front is O(1): no items need to move.", "dec": "Follow next from node to node until next is None.", "code": "class Node:\n    def __init__(self, value, next=None):\n        self.value = value\n        self.next = next\n\nhead = Node(3)\nhead = Node(2, head)\nhead = Node(1, head)\nnode = head\ntotal = 0\nwhile node is not None:\n    total += node.value\n    node = node.next\nprint(total)\n", "pseudo": ["A node holds:", "a value and a link to the next node.", "(store the value)", "(store the link)", "(blank)", "Make a node holding 3. It is the whole list.", "Make a node holding 2 that links to it. It becomes the head.", "Make a node holding 1 in front of that.", "Start at the head.", "A running total.", "While there is a node,", "add its value,", "and follow the link to the next one.", "Show the total."], "lines": { "7": { "t": "Add at the front", "b": "The new node's next points at the old head. Then head moves to the new node. Nothing else moves, so this is O(1).", "look": "A new object with an arrow to the old head." }, "13": { "t": "Follow the arrow", "b": "node moves to whatever its next refers to. After the last node, next is None and the loop ends.", "look": "node moves along the chain." } }, "predict": { "line": 12, "q": "The loop starts at head. Which value is added to total first?", "target": { "v": "total" }, "opts": ["1", "3", "2"], "fb": { "3": "Not quite. 3 was made first, so it ends up at the back. Each new node goes in front.", "2": "Not quite. Line 8 put a new node holding 1 in front of the 2, so 1 is the head." } }, "variants": [{ "label": "1 → 2 → 3" }], "check": { "code": "# a linked list of 1,000 nodes\n# read the value of the 500th node", "q": "How many arrows must you follow?", "opts": ["499", "1", "0"], "right": 0, "fb": ["Right. There is no index jump: start at the head and follow next 499 times. O(n).", "Not quite. A list can jump to an index. A linked list has to walk node by node.", "Not quite. Only the head is reachable without following arrows."] } }, "ds_bst": { "topic": "Data structures", "title": "How does a binary search tree decide left or right?", "recap": "In a binary search tree, everything smaller than a node goes in its left subtree and everything bigger goes in its right subtree. Each comparison skips half of a balanced tree, so search and insert are O(log n). An unbalanced tree can decay into a chain and become O(n).", "dec": "Is the new value smaller than this node? Go left. Otherwise go right. Stop at an empty spot.", "code": "class Tree:\n    def __init__(self, value):\n        self.value = value\n        self.left = None\n        self.right = None\n\ndef insert(node, value):\n    if value < node.value:\n        if node.left is None:\n            node.left = Tree(value)\n        else:\n            insert(node.left, value)\n    else:\n        if node.right is None:\n            node.right = Tree(value)\n        else:\n            insert(node.right, value)\n\nroot = Tree(8)\ninsert(root, 3)\ninsert(root, 10)\ninsert(root, 6)\nprint(root.left.right.value)\n", "pseudo": ["A tree node holds:", "(set up the node)", "its value,", "an empty left branch,", "and an empty right branch.", "(blank)", "To insert a value below a node:", "if it is smaller,", "and the left spot is empty,", "put a new node there,", "otherwise,", "insert into the left subtree.", "If it is not smaller,", "and the right spot is empty,", "put a new node there,", "otherwise,", "insert into the right subtree.", "(blank)", "The root holds 8.", "Insert 3.", "Insert 10.", "Insert 6.", "Show the value at root, then left, then right."], "lines": { "8": { "t": "Compare", "b": "One comparison decides the whole direction. Everything in the other subtree is never looked at.", "look": "value is compared with node.value." }, "12": { "t": "Go deeper", "b": "The left spot is taken, so the same function runs again one level down. That is recursion.", "look": "A new insert() frame appears." } }, "predict": { "line": 23, "q": "What is root.left.right.value?", "target": { "out": true }, "opts": ["6", "10", "3"], "fb": { "10": "Not quite. 10 is bigger than 8, so it is root.right.", "3": "Not quite. 3 is root.left. 6 is smaller than 8 (go left) but bigger than 3 (go right)." } }, "variants": [{ "label": "insert 3, 10, 6" }], "check": { "code": "# insert 1, 2, 3, 4, 5 in that order into an empty tree", "q": "What shape does the tree take?", "opts": ["A chain going right", "A balanced tree", "A chain going left"], "right": 0, "fb": ["Right. Each value is bigger than the last, so every insert goes right. Search becomes O(n). Self-balancing trees fix this.", "Not quite. A plain BST does not rebalance itself.", "Not quite. Bigger values go right."] } }, "ds_heap": { "topic": "Data structures", "title": "How does a heap always know the smallest item?", "recap": 'heapq keeps a list arranged as a heap: the smallest item is always at index 0. heappush and heappop are O(log n), and reading the smallest is O(1). Use a heap for priority queues, schedulers, and "top k" problems.', "dec": "heappop always gives back the smallest item left.", "code": "import heapq\ntasks = []\nheapq.heappush(tasks, 5)\nheapq.heappush(tasks, 1)\nheapq.heappush(tasks, 3)\nfirst = heapq.heappop(tasks)\nprint(first, tasks[0])\n", "pseudo": ["Use the heapq module.", "An empty heap (a plain list).", "Push priority 5.", "Push priority 1. It moves up to the front.", "Push priority 3.", "Pop the smallest.", "Show it, and the new smallest."], "lines": { "4": { "t": "Sift up", "b": "1 is smaller than its parent, 5, so they swap. The smallest item is always at index 0.", "look": "tasks[0] becomes 1." }, "6": { "t": "Pop the smallest", "b": "The front item is removed and the heap is repaired in O(log n) steps.", "look": "first is the smallest." } }, "predict": { "line": 7, "q": "What does print(first, tasks[0]) show?", "target": { "out": true }, "opts": ["1 3", "5 1", "1 5"], "fb": { "5 1": "Not quite. A heap is not first in, first out. It always gives back the smallest.", "1 5": "Not quite. After 1 is removed, the smallest left is 3, and it moves to the front." } }, "variants": [{ "label": "push 5, 1, 3" }], "check": { "code": "# you need the 3 smallest of 1,000,000 numbers", "q": "Which is the better tool?", "opts": ["heapq.nsmallest(3, nums)", "sorted(nums)[:3]"], "right": 0, "fb": ["Right. A heap of size 3 is O(n log 3), close to O(n). Sorting everything is O(n log n).", "Not quite. That works, but sorts a million items to keep three."] } }, "dp_fib_calls": { "topic": "Recursion and dynamic programming", "title": "Why is the plain recursive Fibonacci so slow?", "recap": "fib(n) calls fib(n - 1) and fib(n - 2), and each of those calls two more. The same values are worked out again and again, so the number of calls roughly doubles with each step up in n: O(2ⁿ). fib(30) makes over a million calls.", "dec": "Is n below 2? Return it. Otherwise make two more calls and add their answers.", "code": "calls = 0\n\ndef fib(n):\n    global calls\n    calls += 1\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint(fib(4), calls)\n", "pseudo": ["Count every call.", "(blank)", "Define fib(n):", "(use the global counter)", "count this call,", "if n is 0 or 1,", "that is the answer.", "Otherwise add the two Fibonacci numbers before it.", "(blank)", "Show fib(4) and how many calls it took."], "lines": { "5": { "t": "Count the call", "b": "Every time fib starts, the counter goes up. Watch how many frames stack up in the canvas.", "look": "calls grows." }, "8": { "t": "Two calls each time", "b": "Each call that is not a base case starts two more. fib(2) is worked out twice for fib(4), and fib(1) three times.", "look": "A new fib() frame appears." } }, "predict": { "line": 10, "q": "What does print(fib(4), calls) show?", "target": { "out": true }, "opts": ["3 9", "3 4", "3 5"], "fb": { "3 4": "Not quite. fib does not call each n once. It repeats the same work: fib(2) runs twice and fib(1) three times.", "3 5": "Not quite. Count every call, including the base cases fib(1) and fib(0)." } }, "variants": [{ "label": "fib(4)" }, { "label": "fib(5)", "from": "print(fib(4), calls)", "to": "print(fib(5), calls)", "q": "What does print(fib(5), calls) show?", "opts": ["5 15", "5 10", "5 6"] }], "check": { "code": "fib(4) made 9 calls\nfib(5) made 15 calls", "q": "Roughly how does the number of calls grow?", "opts": ["It almost doubles each time n goes up by 1", "It goes up by 6 each time", "It stays about the same"], "right": 0, "fb": ["Right. That is exponential growth, O(2ⁿ). fib(40) would make hundreds of millions of calls.", "Not quite. fib(6) makes 25 calls and fib(7) makes 41. The gap keeps growing.", "Not quite. Each extra level adds a whole extra tree of calls."] } }, "dp_memo": { "topic": "Recursion and dynamic programming", "title": "How does memoization stop repeated work?", "recap": "Memoization saves each answer the first time it is worked out, in a dict. Later calls with the same n return the saved answer at once. fib becomes O(n): each value is computed once. functools.lru_cache does the same thing for you.", "dec": "Is n already in memo? Return the saved answer. Otherwise work it out, save it, then return it.", "code": "memo = {}\ncalls = 0\n\ndef fib(n):\n    global calls\n    calls += 1\n    if n in memo:\n        return memo[n]\n    if n < 2:\n        return n\n    memo[n] = fib(n - 1) + fib(n - 2)\n    return memo[n]\n\nprint(fib(5), calls)\n", "pseudo": ["A dict of answers already worked out.", "Count every call.", "(blank)", "Define fib(n):", "(use the global counter)", "count this call,", "if the answer is saved,", "return it straight away.", "If n is 0 or 1,", "that is the answer.", "Otherwise work it out once and save it,", "then return it.", "(blank)", "Show fib(5) and how many calls it took."], "lines": { "7": { "t": "Check the notebook", "b": "A dict lookup is O(1). If the answer was saved earlier, no more calls are needed.", "look": "memo is checked." }, "11": { "t": "Save the answer", "b": "The answer goes in memo under the key n. The next time anyone asks for fib(n), it is already there.", "look": "memo gains a key." } }, "predict": { "line": 14, "q": "What does print(fib(5), calls) show?", "target": { "out": true }, "opts": ["5 9", "5 15", "5 5"], "fb": { "5 15": "Not quite. That is the plain version. Saved answers stop the repeated calls.", "5 5": "Not quite. Each n from 5 down to 0 is called, and a few calls return a saved answer straight away." } }, "variants": [{ "label": "memo" }], "check": { "code": "from functools import lru_cache\n\n@lru_cache\ndef fib(n): ...", "q": "What does @lru_cache do here?", "opts": ["Saves answers like memo does", "Makes fib run in a thread", "Limits fib to small numbers"], "right": 0, "fb": ["Right. It wraps fib with a dict of saved answers, keyed by the arguments.", "Not quite. It has nothing to do with threads. It caches results.", "Not quite. It caches results so repeated calls are instant."] } }, "dp_table": { "topic": "Recursion and dynamic programming", "title": "How does a table solve the problem from the bottom up?", "recap": "Bottom-up dynamic programming fills a table from the smallest case upward, so every answer it needs is already there. No recursion, no call stack limit. Climbing stairs one or two at a time: ways[i] = ways[i - 1] + ways[i - 2].", "dec": "To reach step i, you came from step i - 1 or step i - 2. Add the ways to reach those.", "code": "n = 5\nways = [0] * (n + 1)\nways[0] = 1\nways[1] = 1\nfor i in range(2, n + 1):\n    ways[i] = ways[i - 1] + ways[i - 2]\nprint(ways[n])\n", "pseudo": ["A staircase of 5 steps. You climb 1 or 2 steps at a time.", "A table with one cell for each step, 0 to 5.", "One way to stand at the bottom.", "One way to reach step 1.", "For each step from 2 up,", "add the ways to reach the two steps below it.", "Show the ways to reach the top."], "lines": { "2": { "t": "Make the table", "b": "[0] * 6 makes a list of six zeros. Each cell will hold the number of ways to reach that step.", "look": "ways is a list of 6 zeros." }, "6": { "t": "Use earlier answers", "b": "The two cells to the left were filled on earlier passes, so the new cell is one addition. Each cell is filled once: O(n).", "look": "One cell of ways fills in." } }, "predict": { "line": 7, "q": "How many ways are there to climb 5 steps?", "target": { "out": true }, "opts": ["8", "5", "10"], "fb": { "5": "Not quite. Each step's ways is the sum of the two before it: 1, 1, 2, 3, 5, 8.", "10": "Not quite. Follow the table: 1, 1, 2, 3, 5, 8." } }, "variants": [{ "label": "n = 5" }, { "label": "n = 6", "from": "n = 5", "to": "n = 6", "q": "How many ways are there to climb 6 steps?", "opts": ["13", "12", "21"] }], "check": { "code": "# the recursive fib and this table both give the same answers", "q": "What does the table version avoid?", "opts": ["Deep recursion and repeated work", "Using any memory", "Loops"], "right": 0, "fb": ["Right. It works upward, so it never recomputes and never hits the recursion limit.", "Not quite. It uses a list, which is memory. It trades memory for speed.", "Not quite. It is a loop. That is the point: no recursion."] } }, "got_grid": { "topic": "Python gotchas", "title": "Why did changing one row change every row?", "recap": "[[0] * 3] * 3 does not make three rows. It makes one row and three references to it, so a change through any of them shows in all. Build each row separately with a comprehension: [[0] * 3 for _ in range(3)].", "dec": "How many list objects are there? Count the objects, not the names.", "code": "grid = [[0] * 3] * 3\ngrid[0][0] = 9\nprint(grid)\n", "pseudo": ["Make one row of three zeros, then a list holding that same row three times.", "Change the first cell of row 0.", "Show the grid."], "lines": { "1": { "t": "One row, three references", "b": "* 3 on the outer list copies the reference, not the row. All three slots point at the same inner list.", "look": "Three arrows point at one list." }, "2": { "t": "Change through one reference", "b": "grid[0] is the shared row. Changing it changes what grid[1] and grid[2] see too, because they are the same object.", "look": "The single inner list changes." } }, "predict": { "line": 3, "q": "What does print(grid) show?", "target": { "out": true }, "opts": ["[[9, 0, 0], [9, 0, 0], [9, 0, 0]]", "[[9, 0, 0], [0, 0, 0], [0, 0, 0]]", "An error"], "fb": { "[[9, 0, 0], [0, 0, 0], [0, 0, 0]]": "Not quite. There is only one row object. All three slots refer to it." } }, "variants": [{ "label": "[[0] * 3] * 3" }, { "label": "comprehension", "from": "grid = [[0] * 3] * 3", "to": "grid = [[0] * 3 for _ in range(3)]", "opts": ["[[9, 0, 0], [0, 0, 0], [0, 0, 0]]", "[[9, 0, 0], [9, 0, 0], [9, 0, 0]]", "An error"] }], "check": { "code": "a = [[]] * 2\na[0].append(1)", "q": "What is a?", "opts": ["[[1], [1]]", "[[1], []]"], "right": 0, "fb": ["Right. Both slots refer to the same empty list.", "Not quite. * 2 copied the reference, so there is only one inner list."] } }, "got_lambda_loop": { "topic": "Python gotchas", "title": "Why do all my lambdas give the same answer?", "recap": "A lambda (or any inner function) looks up a variable when it runs, not when it is made. After the loop, i is 2, so every lambda sees 2. Bind the current value with a default argument: lambda i=i: i * 10.", "dec": "When the lambda runs, what is i right now?", "code": "fns = []\nfor i in range(3):\n    fns.append(lambda: i * 10)\nprint([f() for f in fns])\n", "pseudo": ["An empty list of functions.", "For i = 0, 1, 2:", "store a function that will work out i * 10 later.", "Call every stored function and show the results."], "lines": { "3": { "t": "Store a function, not a value", "b": "The lambda's body does not run yet. It keeps a link to the name i, not to i's current value.", "look": "fns gains a function object." }, "4": { "t": "Run them later", "b": "By now the loop has finished and i is 2. Every lambda looks up i and finds 2.", "look": "The output box." } }, "predict": { "line": 4, "q": "What does the last line show?", "target": { "out": true }, "opts": ["[20, 20, 20]", "[0, 10, 20]", "An error"], "fb": { "[0, 10, 20]": "Not quite. The lambdas look up i when they are called. By then the loop is over and i is 2." } }, "variants": [{ "label": "lambda: i * 10" }, { "label": "lambda i=i: i * 10", "from": "lambda: i * 10", "to": "lambda i=i: i * 10", "opts": ["[0, 10, 20]", "[20, 20, 20]", "An error"] }], "check": { "code": "x = 1\nf = lambda: x\nx = 5", "q": "What does f() give?", "opts": ["5", "1"], "right": 0, "fb": ["Right. f looks x up when it is called, and x is 5 by then.", "Not quite. A lambda does not copy x when it is made."] } }, "got_remove_loop": { "topic": "Python gotchas", "title": "Why does removing items in a for loop skip some?", "recap": "Removing from a list while looping over it shifts the items left, so the loop jumps over the item that slid into the current position. Loop over a copy, or build a new list: [n for n in nums if n % 2].", "dec": "After a removal, which item now sits at the next position the loop will read?", "code": "nums = [2, 4, 5, 6]\nfor n in nums:\n    if n % 2 == 0:\n        nums.remove(n)\nprint(nums)\n", "pseudo": ["A list with three even numbers.", "For each number in the list (the loop counts positions),", "if it is even,", "remove it from the same list.", "Show what is left."], "lines": { "4": { "t": "The list shifts", "b": "Removing 2 slides every item one place left. 4 is now at position 0, but the loop moves on to position 1, so 4 is never checked.", "look": "The list gets shorter." } }, "predict": { "line": 5, "q": "What is left in nums?", "target": { "out": true }, "opts": ["[4, 5]", "[5]", "[2, 4, 5, 6]"], "fb": { "[5]": "Not quite. That is what you would want, but after 2 is removed, 4 slides into a spot the loop has already passed." } }, "variants": [{ "label": "remove in the loop" }, { "label": "loop over a copy", "from": "for n in nums:", "to": "for n in nums[:]:", "opts": ["[5]", "[4, 5]", "[2, 4, 5, 6]"] }], "check": { "code": "nums = [1, 2, 3, 4]\nodd = [n for n in nums if n % 2]", "q": "Why is this safe?", "opts": ["It builds a new list and never changes nums", "Comprehensions loop backwards"], "right": 0, "fb": ["Right. nums is only read, never changed, so nothing shifts.", "Not quite. They loop forwards. They are safe because they build a new list."] } }, "got_and_or": { "topic": "Python gotchas", "title": "What do and and or really give back?", "recap": "and and or do not always give True or False. They give back one of their operands. a or b gives a if a is truthy, otherwise b. a and b gives a if a is falsy, otherwise b. That is why name or 'guest' works as a default, and also why 0 or 10 gives 10 when 0 was a real value.", "dec": "Is the left side truthy? or keeps it, and moves on.", "code": "name = ''\nshown = name or 'guest'\ncount = 0\ntotal = count or 10\nprint(shown, total)\n", "pseudo": ["An empty name.", "Use name, or 'guest' if name is empty.", "A count that really is zero.", "Use count, or 10 if count is falsy.", "Show both."], "lines": { "2": { "t": "or gives an operand", "b": "An empty string is falsy, so or gives back the right side, 'guest'.", "look": "shown is 'guest'." }, "4": { "t": "The trap", "b": "0 is also falsy, so or throws the real value away and gives 10. If 0 is a valid count, write: total = 10 if count is None else count.", "look": "total is 10, not 0." } }, "predict": { "line": 4, "q": "What is total?", "target": { "v": "total" }, "opts": ["10", "0", "True"], "fb": { "0": "Not quite. 0 is falsy, so or skips it and gives back 10.", "True": "Not quite. or gives back one of its operands, not a bool." } }, "variants": [{ "label": "count = 0" }, { "label": "count = 3", "from": "count = 0", "to": "count = 3", "opts": ["3", "10", "True"] }], "check": { "code": "x = [] and 'full' ", "q": "What is x?", "opts": ["[]", "'full'", "False"], "right": 0, "fb": ["Right. [] is falsy, so and stops and gives back the left side.", "Not quite. and stops at the first falsy operand.", "Not quite. and gives back an operand, here []."] } } };
var LISTS_ORDER = ["index", "slice", "append", "member", "range", "alias"];
var PY_TOPIC_LESSONS = { "00": ["start_print", "start_names", "start_errors"], "01": ["val_assign", "val_keep", "val_strnum", "val_int"], "02": ["num_floordiv", "num_mod", "num_float", "num_order"], "03": ["str_index", "str_slice", "str_immut", "str_find", "str_fstring"], "04": ["cond_branch", "cond_boundary", "cond_and", "cond_elif"], "06": ["loop_for", "loop_total", "loop_count", "loop_filter", "loop_while", "loop_break"], "07": ["dict_lookup", "dict_get", "dict_count", "tup_unpack", "set_dedupe"], "08": ["fn_frame", "fn_return", "fn_params", "fn_scope"], "09": ["fd_legb", "fd_default", "fd_args", "fd_kwonly", "fd_lambda", "fd_recursion"], "10": ["mut_immut", "mut_shallow", "mut_deep", "mut_param"], "11": ["comp_loop", "comp_filter", "comp_dictset"], "12": ["cls_blueprint", "cls_self", "cls_attr", "cls_state", "cls_repr"], "13": ["enc_private", "enc_mangle", "enc_property"], "14": ["inh_reuse", "inh_override", "inh_super", "inh_isinstance"], "15": ["poly_same", "poly_duck", "poly_ops"], "16": ["abs_abc", "abs_comp", "abs_choose"], "17": ["exc_trace", "exc_try", "exc_finally", "exc_custom"], "18": ["mod_import", "mod_main", "mod_files"], "19": ["clo_keep", "clo_nonlocal", "clo_decorator", "clo_wraps"], "20": ["gen_iter", "gen_yield", "gen_usedup", "gen_pipeline"], "21": ["adv_classmethod", "adv_mro", "adv_mixin", "adv_dataclass", "adv_descriptor"], "22": ["ctx_protocol", "ctx_contextmanager"], "23": ["typ_hints", "typ_protocol", "typ_assert"], "24": ["des_srp", "des_strategy", "des_factory"], "25": ["big_linear", "big_binary", "big_nested", "big_set"], "26": ["sort_bubble", "sort_insertion", "sort_merge", "sort_key"], "27": ["ds_stack", "ds_linked", "ds_bst", "ds_heap"], "28": ["dp_fib_calls", "dp_memo", "dp_table"], "29": ["got_grid", "got_lambda_loop", "got_remove_loop", "got_and_or"] };
var CURRICULUM = { "py": [{ "n": "00", "t": "Start here", "level": "Level 1: Beginner", "subs": ["What does a program do?", "Can a program remember things?", "What happens when Python finds a mistake?"], "book": "Crash Course ch. 1" }, { "n": "01", "t": "Values and names", "level": "Level 1: Beginner", "subs": ["What does = do?", "Why did x keep its old value?", '"7" vs 7', "Converting with int()"], "book": "Crash Course ch. 2; Lutz Part II" }, { "n": "02", "t": "Numbers and operators", "level": "Level 1: Beginner", "subs": ["7 // 2", "What % keeps", "0.1 + 0.2", "Operator order"], "book": "Crash Course ch. 2; Lutz ch. 5" }, { "n": "03", "t": "Strings", "level": "Level 1: Beginner", "subs": ["Index 0", "Slicing", "Why can't I change a letter?", "find on a miss", "f-strings"], "book": "Crash Course ch. 2; Lutz ch. 7" }, { "n": "04", "t": "Conditions and logic", "level": "Level 1: Beginner", "subs": ["Which branch runs?", "Boundaries with >=", "When and stops early", "elif chains"], "book": "Crash Course ch. 5; Lutz ch. 12" }, { "n": "05", "t": "Lists", "level": "Level 1: Beginner", "subs": ["Index -1", "Slices", "append vs insert", "in", "Out of range", "Why did both lists change?"], "book": "Crash Course ch. 3 and 4" }, { "n": "06", "t": "Loops", "level": "Level 1: Beginner", "subs": ["How for takes each item", "Running total", "Counting matches", "Filtering", "while and its exit", "break and continue"], "book": "Crash Course ch. 4 and 7; Lutz ch. 13" }, { "n": "07", "t": "Dicts, tuples and sets", "level": "Level 1: Beginner", "subs": ["Key lookup", "Missing key: [] vs .get", "Counting with a dict", "Tuple unpacking", "Sets drop duplicates"], "book": "Crash Course ch. 6; Lutz ch. 8 and 9" }, { "n": "08", "t": "Functions: the basics", "level": "Level 1: Beginner", "subs": ["Arguments enter a call frame", "return vs print", "Parameters vs arguments", "No return gives None"], "book": "Crash Course ch. 8; Lutz ch. 16" }, { "n": "09", "t": "Functions in depth", "level": "Level 2: Intermediate", "subs": ["Scope and the LEGB rule", "The shared default list trap", "*args and **kwargs", "Keyword-only arguments", "lambda", "Recursion and the call stack"], "book": "Lutz ch. 17 to 19" }, { "n": "10", "t": "Mutability and copying", "level": "Level 2: Intermediate", "subs": ["Mutable vs immutable", "copy() is shallow", "deepcopy", "Passing a list into a function"], "book": "Ramalho ch. 6" }, { "n": "11", "t": "Comprehensions", "level": "Level 2: Intermediate", "subs": ["A comprehension is a loop", "Filtering inside it", "Dict and set comprehensions"], "book": "Lutz ch. 14 and 20" }, { "n": "12", "t": "Classes and objects", "level": "Level 2: Intermediate", "subs": ["Class vs object", "__init__ and self", "Instance vs class attributes", "Methods change state", "__repr__ and __str__"], "book": "Crash Course ch. 9; Lutz ch. 26 to 28" }, { "n": "13", "t": "Encapsulation", "level": "Level 2: Intermediate", "subs": ["The _private convention", "Name mangling with __", "@property getters and setters with validation"], "book": "Lutz ch. 38; Ramalho ch. 11" }, { "n": "14", "t": "Inheritance", "level": "Level 2: Intermediate", "subs": ["A subclass reuses code", "Overriding a method", "super().__init__", "isinstance and issubclass"], "book": "Crash Course ch. 9; Lutz ch. 29; Ramalho ch. 14" }, { "n": "15", "t": "Polymorphism", "level": "Level 2: Intermediate", "subs": ["One call, different classes", "Duck typing", "Operator overloading with __add__, __eq__, __len__"], "book": "Lutz ch. 30; Ramalho ch. 13 and 16" }, { "n": "16", "t": "Abstraction and composition", "level": "Level 2: Intermediate", "subs": ["Abstract base classes with @abstractmethod", "Composition: has-a vs is-a", "Choosing between them"], "book": "Lutz ch. 31; Ramalho ch. 13" }, { "n": "17", "t": "Exceptions", "level": "Level 2: Intermediate", "subs": ["Reading a traceback", "try / except path", "finally", "Writing your own exception class"], "book": "Crash Course ch. 10; Lutz Part VII" }, { "n": "18", "t": "Modules and files", "level": "Level 2: Intermediate", "subs": ["How import works", 'if __name__ == "__main__"', "Reading and writing files with with"], "book": "Crash Course ch. 10; Lutz Part V" }, { "n": "19", "t": "Closures and decorators", "level": "Level 3: Professional", "subs": ["A closure keeps a variable alive", "nonlocal", "A decorator wraps a function", "functools.wraps"], "book": "Ramalho ch. 9; Lutz ch. 39" }, { "n": "20", "t": "Iterators and generators", "level": "Level 3: Professional", "subs": ["The iter / next protocol", "A generator pauses at yield", "A used-up generator", "Generator pipelines"], "book": "Ramalho ch. 17; Lutz ch. 20" }, { "n": "21", "t": "Advanced OOP", "level": "Level 3: Professional", "subs": ["@classmethod and @staticmethod", "Multiple inheritance and the MRO", "Mixins", "@dataclass", "How @property works (descriptors)"], "book": "Ramalho ch. 5, 14 and 23; Lutz ch. 32 and 38" }, { "n": "22", "t": "Context managers", "level": "Level 3: Professional", "subs": ["The with protocol: __enter__ and __exit__", "contextlib.contextmanager"], "book": "Ramalho ch. 18" }, { "n": "23", "t": "Typing and testing", "level": "Level 3: Professional", "subs": ["Type hints", "Protocols", "Writing a test with assert"], "book": "Ramalho ch. 8 and 13" }, { "n": "24", "t": "Design", "level": "Level 3: Professional", "subs": ["SOLID in Python", "Strategy pattern", "Factory pattern"], "book": "Ramalho ch. 10" }, { "n": "25", "t": "Searching and Big-O", "level": "Level 4: Senior", "subs": ["How many checks does a linear search make?", "How does binary search halve the work?", "Why are two nested loops so slow?", "Why is in faster on a set than on a list?"], "book": "Grokking Algorithms ch. 1; Bhargava" }, { "n": "26", "t": "Sorting", "level": "Level 4: Senior", "subs": ["How does one pass of bubble sort move the biggest item?", "How does insertion sort slide an item into place?", "How do you merge two sorted lists?", "What does key= do in sorted?"], "book": "Grokking Algorithms ch. 2 and 4" }, { "n": "27", "t": "Data structures", "level": "Level 4: Senior", "subs": ["How does a stack undo the last thing first?", "How does a linked list connect its nodes?", "How does a binary search tree decide left or right?", "How does a heap always know the smallest item?"], "book": "Problem Solving with Algorithms and Data Structures (Miller and Ranum)" }, { "n": "28", "t": "Recursion and dynamic programming", "level": "Level 4: Senior", "subs": ["Why is the plain recursive Fibonacci so slow?", "How does memoization stop repeated work?", "How does a table solve the problem from the bottom up?"], "book": "Grokking Algorithms ch. 3 and 9" }, { "n": "29", "t": "Python gotchas", "level": "Level 4: Senior", "subs": ["Why did changing one row change every row?", "Why do all my lambdas give the same answer?", "Why does removing items in a for loop skip some?", "What do and and or really give back?"], "book": "Fluent Python; Effective Python" }], "java": [{ "n": "01", "t": "Primitives and references", "level": "Level 1: Beginner", "subs": ["Why does int copy but an array share?", "What new creates", "null", "Stack vs heap"], "book": "Head First ch. 3; Core Java ch. 3" }, { "n": "02", "t": "Operators and casting", "level": "Level 1: Beginner", "subs": ["7 / 2 is 3", "% with negatives", "Widening vs narrowing casts", "int overflow"], "book": "Core Java ch. 3" }, { "n": "03", "t": "Strings", "level": "Level 1: Beginner", "subs": ["Why a String is immutable", "== vs .equals", "substring end index", "StringBuilder"], "book": "Head First ch. 10; Core Java ch. 3" }, { "n": "04", "t": "Conditions and loops", "level": "Level 1: Beginner", "subs": ["if / else path", "switch", "for vs enhanced for", "while exit", "Off-by-one in i <= n"], "book": "Head First ch. 5; Core Java ch. 3" }, { "n": "05", "t": "Arrays", "level": "Level 1: Beginner", "subs": ["Fixed length", "Index out of bounds", "Arrays.copyOf", "Two variables, one array"], "book": "Head First ch. 3; Core Java ch. 3" }, { "n": "06", "t": "Methods", "level": "Level 1: Beginner", "subs": ["Arguments are copied into the frame", "Why a method can change my array but not my int", "Return values", "Recursion"], "book": "Head First ch. 4; Core Java ch. 4" }, { "n": "07", "t": "Classes and objects", "level": "Level 2: Intermediate, the OOP core", "subs": ["Fields per object", "Constructors and constructor overloading", "this", "static vs instance members", "toString"], "book": "Head First ch. 2 and 9; Core Java ch. 4" }, { "n": "08", "t": "Encapsulation", "level": "Level 2: Intermediate, the OOP core", "subs": ["Private fields with getters and setters", "Validation in a setter", "Access modifiers: public, protected, package, private"], "book": "Head First ch. 4; Core Java ch. 4" }, { "n": "09", "t": "Inheritance", "level": "Level 2: Intermediate, the OOP core", "subs": ["extends", "super() in constructors", "Overriding with @Override", "final classes and methods"], "book": "Head First ch. 7; Core Java ch. 5" }, { "n": "10", "t": "Polymorphism", "level": "Level 2: Intermediate, the OOP core", "subs": ["Superclass variable, subclass object", "Dynamic dispatch: which method runs?", "Overloading vs overriding", "Casting and instanceof"], "book": "Head First ch. 7 and 8; Core Java ch. 5" }, { "n": "11", "t": "Abstraction", "level": "Level 2: Intermediate, the OOP core", "subs": ["Abstract classes", "Interfaces", "Default methods", "Abstract class or interface?"], "book": "Head First ch. 8; Core Java ch. 6; Effective Java item 20" }, { "n": "12", "t": "The Object contract", "level": "Level 2: Intermediate, the OOP core", "subs": ["equals and hashCode together", "== vs equals on objects", "Comparable and Comparator"], "book": "Core Java ch. 5; Effective Java items 10 to 14" }, { "n": "13", "t": "Collections", "level": "Level 2: Intermediate, the OOP core", "subs": ["Why did both lists change?", "ArrayList growth", "HashMap lookups", "HashSet duplicates", "Removing while looping"], "book": "Head First ch. 11; Core Java ch. 9" }, { "n": "14", "t": "Generics", "level": "Level 2: Intermediate, the OOP core", "subs": ["Why List<Integer> and not List<int>", "Autoboxing", "Generic methods and bounded types"], "book": "Core Java ch. 8; Effective Java ch. 5" }, { "n": "15", "t": "Exceptions", "level": "Level 2: Intermediate, the OOP core", "subs": ["Reading a stack trace", "try / catch / finally", "Checked vs unchecked", "Custom exceptions"], "book": "Head First ch. 13; Core Java ch. 7" }, { "n": "16", "t": "Immutability and records", "level": "Level 3: Professional", "subs": ["final fields", "Defensive copies", "Records"], "book": "Effective Java items 17 and 50" }, { "n": "17", "t": "Enums and nested classes", "level": "Level 3: Professional", "subs": ["Enums with fields and methods", "Inner vs static nested classes", "Anonymous classes"], "book": "Core Java ch. 5 and 6" }, { "n": "18", "t": "Lambdas and streams", "level": "Level 3: Professional", "subs": ["Functional interfaces", "Lambdas", "Method references", "filter / map / collect", "Optional"], "book": "Head First ch. 12; Core Java ch. 6 and Volume II ch. 1" }, { "n": "19", "t": "Composition and design", "level": "Level 3: Professional", "subs": ["Composition over inheritance", "SOLID", "Strategy pattern", "Builder pattern"], "book": "Effective Java items 2 and 18" }, { "n": "20", "t": "Files and concurrency", "level": "Level 3: Professional", "subs": ["try-with-resources", "Reading a file", "Threads and a race on shared state"], "book": "Head First ch. 16 and 17; Core Java ch. 12" }] };
var PROBLEMS = { "00": [{ "id": "banner", "lesson": "start_print", "review": "py-print", "title": "Print a banner", "level": "Easy", "kind": "output", "story": "Print this banner exactly, one line at a time:\n\n*****\nHi!\n*****", "hints": ["Each print(...) shows one line.", 'Text goes in quotes: print("*****").'], "approach": "Three print lines, each with its text in quotes, in the order the banner shows.", "keywords": "python print function", "starter": "# Print the banner below.\n", "solution": 'print("*****")\nprint("Hi!")\nprint("*****")\n', "tests": [{ "output": "*****\nHi!\n*****\n" }] }, { "id": "greet_name", "lesson": "start_names", "review": "py-assign", "title": "Greet by name", "level": "Easy", "kind": "output", "story": "A name is stored in name. Print Hello followed by the name, with a space between them.", "hints": ["The name is already in name, so do not put it in quotes.", 'print("Hello", name) puts a space between the two parts.'], "approach": "print can show several things separated by commas. Text in quotes is shown as it is; name without quotes is looked up.", "keywords": "python variables", "starter": "# The input is already in: name\n# Write your code below and print the answer.\n", "solution": 'print("Hello", name)\n', "tests": [{ "before": 'name = "Sam"\n', "output": "Hello Sam\n" }, { "before": 'name = "Ava"\n', "output": "Hello Ava\n" }, { "before": 'name = "Lee"\n', "output": "Hello Lee\n" }] }, { "id": "fix_total", "lesson": "start_errors", "review": "py-error", "title": "Fix the crash", "level": "Easy", "kind": "output", "story": "price and qty are given. The program should print the total cost, price times qty, but it stops with an error. Find the mistake and fix it.", "hints": ["Run it and read the error. Which line does it name?", "Names are case sensitive: Total and total are different names."], "approach": "The program created total with a small t, then asked for Total with a capital T. Using the same spelling fixes it.", "keywords": "python nameerror", "starter": "total = price * qty\nprint(Total)\n", "solution": "total = price * qty\nprint(total)\n", "tests": [{ "before": "price = 3\nqty = 4\n", "output": "12\n" }, { "before": "price = 10\nqty = 0\n", "output": "0\n" }, { "before": "price = 7\nqty = 5\n", "output": "35\n" }] }], "01": [{ "id": "swap", "lesson": "val_assign", "review": "py-swap", "title": "Swap two values", "level": "Easy", "kind": "output", "story": "Two numbers are stored in a and b. Swap them so that a holds b's old value and b holds a's old value. Then print a, then b, on separate lines.", "hints": ["If you write a = b first, a's old value is lost. Save it in another name first.", "Python can also swap in one line: a, b = b, a."], "approach": "a, b = b, a works out both values on the right first, then gives them to the names on the left, so nothing is lost.", "keywords": "python swap two variables", "starter": "# The input is already in: a, b\n# Write your code below and print the answer.\n", "solution": "a, b = b, a\nprint(a)\nprint(b)\n", "tests": [{ "before": "a = 1\nb = 2\n", "output": "2\n1\n" }, { "before": "a = 50\nb = -3\n", "output": "-3\n50\n" }, { "before": "a = 7\nb = 7\n", "output": "7\n7\n" }] }, { "id": "score_update", "lesson": "val_keep", "review": "py-change-var", "title": "Update the score", "level": "Easy", "kind": "output", "story": "score is given. Add 10 to it, then double it, then print the final score.", "hints": ["score + 10 on its own works out a value but does not change score.", "Write score = score + 10 so the name points at the new value."], "approach": "Each line works out a new value and points score at it. The second line uses the score from the first.", "keywords": "python variables assignment", "starter": "score + 10\nscore * 2\nprint(score)\n", "solution": "score = score + 10\nscore = score * 2\nprint(score)\n", "tests": [{ "before": "score = 5\n", "output": "30\n" }, { "before": "score = 0\n", "output": "20\n" }, { "before": "score = -10\n", "output": "0\n" }] }, { "id": "join_or_add", "lesson": "val_strnum", "review": "py-convert", "title": "Join or add?", "level": "Easy", "kind": "output", "story": 'a and b hold digits as text, like "3" and "4". Print them joined together on the first line (34), and their sum as numbers on the second line (7).', "hints": ["a + b on two pieces of text joins them.", 'int(a) turns the text "3" into the number 3.'], "approach": "+ joins text and adds numbers. Converting with int() first changes which one happens.", "keywords": "python type conversion", "starter": "# The input is already in: a, b\n# Write your code below and print the answer.\n", "solution": "print(a + b)\nprint(int(a) + int(b))\n", "tests": [{ "before": 'a = "3"\nb = "4"\n', "output": "34\n7\n" }, { "before": 'a = "10"\nb = "5"\n', "output": "105\n15\n" }, { "before": 'a = "0"\nb = "9"\n', "output": "09\n9\n" }] }, { "id": "age_next_year", "lesson": "val_int", "review": "py-input-number", "title": "Age next year", "level": "Easy", "kind": "output", "story": 'age_text holds an age as text, for example "15". Print the age the person will be next year.', "hints": ["You cannot add 1 to text. Convert it first.", "int(age_text) + 1"], "approach": "int() turns the text into a number, and then + 1 is normal maths.", "keywords": "python int function", "starter": "print(age_text + 1)\n", "solution": "print(int(age_text) + 1)\n", "tests": [{ "before": 'age_text = "15"\n', "output": "16\n" }, { "before": 'age_text = "0"\n', "output": "1\n" }, { "before": 'age_text = "99"\n', "output": "100\n" }] }], "02": [{ "id": "full_weeks", "lesson": "num_floordiv", "review": "py-floordiv-mod", "title": "Full weeks", "level": "Easy", "kind": "output", "story": "days holds a number of days. Print how many full weeks it contains.", "hints": ["A week has 7 days.", "// divides and drops the part after the point."], "approach": "Floor division // gives the whole number of times 7 fits into days.", "keywords": "python floor division", "starter": "# The input is already in: days\n# Write your code below and print the answer.\n", "solution": "print(days // 7)\n", "tests": [{ "before": "days = 20\n", "output": "2\n" }, { "before": "days = 7\n", "output": "1\n" }, { "before": "days = 6\n", "output": "0\n" }, { "before": "days = 365\n", "output": "52\n" }] }, { "id": "last_digit", "lesson": "num_mod", "review": "py-floordiv-mod", "title": "Last digit", "level": "Easy", "kind": "output", "story": "n is a whole number of 0 or more. Print its last digit.", "hints": ["What is left over after dividing by 10?", "% gives the remainder: 1234 % 10 is 4."], "approach": "The remainder after dividing by 10 is exactly the last digit.", "keywords": "python modulo operator", "starter": "# The input is already in: n\n# Write your code below and print the answer.\n", "solution": "print(n % 10)\n", "tests": [{ "before": "n = 1234\n", "output": "4\n" }, { "before": "n = 7\n", "output": "7\n" }, { "before": "n = 90\n", "output": "0\n" }] }, { "id": "money_total", "lesson": "num_float", "review": "py-int-float", "title": "Total to the cent", "level": "Easy", "kind": "output", "story": "price is a price in dollars and qty is how many you buy. Print the total, rounded to 2 decimal places.", "hints": ["Multiply first, then round.", "round(x, 2) keeps 2 digits after the point."], "approach": "Floats can carry tiny errors, like 0.30000000000000004. round(..., 2) removes them for money.", "keywords": "python round function", "starter": "# The input is already in: price, qty\n# Write your code below and print the answer.\n", "solution": "print(round(price * qty, 2))\n", "tests": [{ "before": "price = 0.1\nqty = 3\n", "output": "0.3\n" }, { "before": "price = 2.5\nqty = 4\n", "output": "10.0\n" }, { "before": "price = 1.1\nqty = 3\n", "output": "3.3\n" }] }, { "id": "average3", "lesson": "num_order", "review": "py-precedence", "title": "Average of three", "level": "Easy", "kind": "output", "story": "a, b and c are numbers. Print their average.", "hints": ["Python does / before +, so a + b + c / 3 only divides c.", "Use brackets: (a + b + c) / 3."], "approach": "Brackets make the addition happen before the division.", "keywords": "python operator precedence", "starter": "print(a + b + c / 3)\n", "solution": "print((a + b + c) / 3)\n", "tests": [{ "before": "a = 1\nb = 2\nc = 3\n", "output": "2.0\n" }, { "before": "a = 10\nb = 0\nc = 5\n", "output": "5.0\n" }, { "before": "a = 4\nb = 4\nc = 4\n", "output": "4.0\n" }] }], "03": [{ "id": "first_last", "lesson": "str_index", "review": "py-str-index", "title": "First and last letter", "level": "Easy", "kind": "output", "story": "word holds a word. Print its first letter on one line and its last letter on the next.", "hints": ["The first letter is at index 0.", "Index -1 is always the last one."], "approach": "word[0] counts from the start and word[-1] counts from the end.", "keywords": "python string indexing", "starter": "# The input is already in: word\n# Write your code below and print the answer.\n", "solution": "print(word[0])\nprint(word[-1])\n", "tests": [{ "before": 'word = "python"\n', "output": "p\nn\n" }, { "before": 'word = "a"\n', "output": "a\na\n" }, { "before": 'word = "level"\n', "output": "l\nl\n" }] }, { "id": "middle", "lesson": "str_slice", "review": "py-str-slice", "title": "Drop the ends", "level": "Easy", "kind": "output", "story": "word has at least 2 letters. Print it without its first and last letter.", "hints": ["A slice word[start:end] stops just before end.", "word[1:-1] starts after the first letter and stops before the last."], "approach": "Slicing from 1 to -1 skips one letter at each end.", "keywords": "python string slicing", "starter": "# The input is already in: word\n# Write your code below and print the answer.\n", "solution": "print(word[1:-1])\n", "tests": [{ "before": 'word = "python"\n', "output": "ytho\n" }, { "before": 'word = "ab"\n', "output": "\n" }, { "before": 'word = "hello"\n', "output": "ell\n" }] }, { "id": "capitalize", "lesson": "str_immut", "review": "py-str-immutable", "title": "Capital first letter", "level": "Easy", "kind": "output", "story": "word is a lowercase word. Print it with its first letter changed to a capital.", "hints": ["Strings cannot be changed in place, so word[0] = ... fails. Build a new string.", "word[0].upper() + word[1:]"], "approach": "You build a new string from a capital first letter plus the rest of the word.", "keywords": "python string capitalize", "starter": "# The input is already in: word\n# Write your code below and print the answer.\n", "solution": "print(word[0].upper() + word[1:])\n", "tests": [{ "before": 'word = "python"\n', "output": "Python\n" }, { "before": 'word = "a"\n', "output": "A\n" }, { "before": 'word = "london"\n', "output": "London\n" }] }, { "id": "email_domain", "lesson": "str_find", "review": "py-str-methods", "title": "Email domain", "level": "Easy", "kind": "output", "story": "email holds an email address. Print the part after the @.", "hints": ['email.find("@") gives the position of the @.', "Slice from one past that position to the end."], "approach": "find tells you where the @ is, and a slice takes everything after it.", "keywords": "python string find", "starter": "# The input is already in: email\n# Write your code below and print the answer.\n", "solution": 'at = email.find("@")\nprint(email[at + 1:])\n', "tests": [{ "before": 'email = "sam@mail.example"\n', "output": "mail.example\n" }, { "before": 'email = "a@b.example"\n', "output": "b.example\n" }, { "before": 'email = "first.last@school.example"\n', "output": "school.example\n" }] }, { "id": "receipt_line", "lesson": "str_fstring", "review": "py-fstring", "title": "Receipt line", "level": "Easy", "kind": "output", "story": "item is a name and price is a number. Print a receipt line like apple: $1.50, always with 2 digits after the point.", "hints": ["An f-string puts values in with {item}.", "{price:.2f} shows a number with 2 decimals."], "approach": "Inside an f-string, the part after the colon controls how the number is shown.", "keywords": "python f-string format", "starter": "# The input is already in: item, price\n# Write your code below and print the answer.\n", "solution": 'print(f"{item}: ${price:.2f}")\n', "tests": [{ "before": 'item = "apple"\nprice = 1.5\n', "output": "apple: $1.50\n" }, { "before": 'item = "pen"\nprice = 2\n', "output": "pen: $2.00\n" }, { "before": 'item = "tea"\nprice = 0.75\n', "output": "tea: $0.75\n" }] }], "04": [{ "id": "even_odd", "lesson": "cond_branch", "review": "py-if-else", "title": "Even or odd", "level": "Easy", "kind": "output", "story": "n is a whole number. Print even if it is even, otherwise print odd.", "hints": ["A number is even when dividing by 2 leaves nothing over.", "if n % 2 == 0:"], "approach": "n % 2 is 0 for even numbers and 1 for odd ones, so one test chooses the branch.", "keywords": "python check even or odd", "starter": "# The input is already in: n\n# Write your code below and print the answer.\n", "solution": 'if n % 2 == 0:\n    print("even")\nelse:\n    print("odd")\n', "tests": [{ "before": "n = 4\n", "output": "even\n" }, { "before": "n = 7\n", "output": "odd\n" }, { "before": "n = 0\n", "output": "even\n" }, { "before": "n = -3\n", "output": "odd\n" }] }, { "id": "pass_fail", "lesson": "cond_boundary", "review": "py-compare", "title": "Pass or fail", "level": "Easy", "kind": "output", "story": "score is a mark from 0 to 100. Print pass if it is 50 or more, otherwise fail.", "hints": ['"50 or more" includes 50 itself.', "Use >= rather than >."], "approach": ">= includes the boundary, so exactly 50 passes.", "keywords": "python comparison operators", "starter": 'if score > 50:\n    print("pass")\nelse:\n    print("fail")\n', "solution": 'if score >= 50:\n    print("pass")\nelse:\n    print("fail")\n', "tests": [{ "before": "score = 50\n", "output": "pass\n" }, { "before": "score = 49\n", "output": "fail\n" }, { "before": "score = 100\n", "output": "pass\n" }, { "before": "score = 0\n", "output": "fail\n" }] }, { "id": "leap_year", "lesson": "cond_and", "review": "py-if-andor", "title": "Leap year", "level": "Easy", "kind": "output", "story": "year is a year. Print leap if it is a leap year, otherwise print not leap. A leap year divides by 4, except years that divide by 100, which must also divide by 400.", "hints": ["Two ways to be a leap year: divisible by 400, or divisible by 4 but not by 100.", "Combine the tests with and / or, and use brackets to keep them clear."], "approach": "The or covers the 400 rule; the and covers the 4-but-not-100 rule.", "keywords": "python program to check leap year", "starter": "# The input is already in: year\n# Write your code below and print the answer.\n", "solution": 'if year % 400 == 0 or (year % 4 == 0 and year % 100 != 0):\n    print("leap")\nelse:\n    print("not leap")\n', "tests": [{ "before": "year = 2024\n", "output": "leap\n" }, { "before": "year = 1900\n", "output": "not leap\n" }, { "before": "year = 2000\n", "output": "leap\n" }, { "before": "year = 2023\n", "output": "not leap\n" }] }, { "id": "grade", "lesson": "cond_elif", "review": "py-elif", "title": "Letter grade", "level": "Easy", "kind": "output", "story": "score is a mark from 0 to 100. Print A for 90 or more, B for 80 or more, C for 70 or more, and F for anything lower.", "hints": ["Only the first true branch of an if / elif chain runs.", "Check the highest grade first."], "approach": "Checking from the top down means each elif only sees scores below the ones above it.", "keywords": "python if elif else", "starter": 'if score >= 70:\n    print("C")\nelif score >= 80:\n    print("B")\nelif score >= 90:\n    print("A")\nelse:\n    print("F")\n', "solution": 'if score >= 90:\n    print("A")\nelif score >= 80:\n    print("B")\nelif score >= 70:\n    print("C")\nelse:\n    print("F")\n', "tests": [{ "before": "score = 95\n", "output": "A\n" }, { "before": "score = 80\n", "output": "B\n" }, { "before": "score = 72\n", "output": "C\n" }, { "before": "score = 10\n", "output": "F\n" }] }], "05": [{ "id": "second_last", "lesson": "index", "review": "py-list-index", "title": "Second to last", "level": "Easy", "kind": "output", "story": "items is a list with at least 2 things in it. Print the second to last item.", "hints": ["Negative indexes count from the end.", "-1 is the last item, so the one before it is -2."], "approach": "items[-2] counts two places back from the end, whatever the length.", "keywords": "python list negative indexing", "starter": "# The input is already in: items\n# Write your code below and print the answer.\n", "solution": "print(items[-2])\n", "tests": [{ "before": 'items = ["a", "b", "c"]\n', "output": "b\n" }, { "before": "items = [10, 20]\n", "output": "10\n" }, { "before": 'items = ["x", "y", "z", "w"]\n', "output": "z\n" }] }, { "id": "first_three", "lesson": "slice", "review": "py-list-slice", "title": "First three", "level": "Easy", "kind": "output", "story": "nums is a list. Print a list of its first three items (or all of them if it has fewer).", "hints": ["A slice stops before its end index.", "nums[:3] takes indexes 0, 1 and 2."], "approach": "Slicing never fails for being too long: nums[:3] on a 2-item list just gives both.", "keywords": "python list slicing", "starter": "# The input is already in: nums\n# Write your code below and print the answer.\n", "solution": "print(nums[:3])\n", "tests": [{ "before": "nums = [5, 6, 7, 8, 9]\n", "output": "[5, 6, 7]\n" }, { "before": "nums = [1, 2]\n", "output": "[1, 2]\n" }, { "before": "nums = []\n", "output": "[]\n" }] }, { "id": "both_ends", "lesson": "append", "review": "py-list-add", "title": "Add to both ends", "level": "Easy", "kind": "output", "story": "nums is a list and x is a number. Put x at the start of the list and also at the end, then print the list.", "hints": ["append adds to the end.", "insert(0, x) puts x at the front."], "approach": "insert takes a position; append always goes to the end.", "keywords": "python list insert append", "starter": "# The input is already in: nums, x\n# Write your code below and print the answer.\n", "solution": "nums.insert(0, x)\nnums.append(x)\nprint(nums)\n", "tests": [{ "before": "nums = [1, 2, 3]\nx = 0\n", "output": "[0, 1, 2, 3, 0]\n" }, { "before": "nums = []\nx = 5\n", "output": "[5, 5]\n" }, { "before": 'nums = ["b"]\nx = "a"\n', "output": "['a', 'b', 'a']\n" }] }, { "id": "on_the_list", "lesson": "member", "review": "py-linear-search", "title": "On the guest list?", "level": "Easy", "kind": "output", "story": "guests is a list of names and name is a name. Print True if name is on the list, otherwise False.", "hints": ["in checks the items in a list.", "print(name in guests)"], "approach": "name in guests is already True or False, so you can print it directly.", "keywords": "python check if element exists in list", "starter": "# The input is already in: guests, name\n# Write your code below and print the answer.\n", "solution": "print(name in guests)\n", "tests": [{ "before": 'guests = ["Ana", "Ben"]\nname = "Ben"\n', "output": "True\n" }, { "before": 'guests = ["Ana", "Ben"]\nname = "Cy"\n', "output": "False\n" }, { "before": 'guests = []\nname = "Ana"\n', "output": "False\n" }] }, { "id": "safe_index", "lesson": "range", "review": "py-list-index", "title": "Safe index", "level": "Easy", "kind": "output", "story": "items is a list and i is a whole number of 0 or more. Print items[i] if that position exists, otherwise print out of range.", "hints": ["A list of 3 items has indexes 0, 1 and 2.", "Check i < len(items) before you use it."], "approach": "The last valid index is len(items) - 1, so i must be smaller than len(items).", "keywords": "python list index out of range", "starter": "print(items[i])\n", "solution": 'if i < len(items):\n    print(items[i])\nelse:\n    print("out of range")\n', "tests": [{ "before": 'items = ["a", "b", "c"]\ni = 2\n', "output": "c\n" }, { "before": 'items = ["a", "b", "c"]\ni = 3\n', "output": "out of range\n" }, { "before": "items = []\ni = 0\n", "output": "out of range\n" }] }, { "id": "copy_first", "lesson": "alias", "review": "py-alias", "title": "Change a copy", "level": "Easy", "kind": "output", "story": "nums is a list. Make a second list that is nums with 0 added to the end, but leave nums unchanged. Print nums, then the new list.", "hints": ["extra = nums does not copy: both names point at one list.", "nums.copy() or nums[:] makes a real copy."], "approach": "copy() makes a new list, so appending to it leaves the original alone.", "keywords": "python list copy", "starter": "extra = nums\nextra.append(0)\nprint(nums)\nprint(extra)\n", "solution": "extra = nums.copy()\nextra.append(0)\nprint(nums)\nprint(extra)\n", "tests": [{ "before": "nums = [1, 2]\n", "output": "[1, 2]\n[1, 2, 0]\n" }, { "before": "nums = []\n", "output": "[]\n[0]\n" }, { "before": "nums = [5]\n", "output": "[5]\n[5, 0]\n" }] }], "06": [{ "id": "letters", "lesson": "loop_for", "review": "py-str-loop", "title": "One letter per line", "level": "Easy", "kind": "output", "story": "word holds a word. Print each letter on its own line.", "hints": ["A for loop over a string gives one letter at a time.", "for ch in word:"], "approach": "for takes each item in turn, and the body runs once per letter.", "keywords": "python iterate over string", "starter": "# The input is already in: word\n# Write your code below and print the answer.\n", "solution": "for ch in word:\n    print(ch)\n", "tests": [{ "before": 'word = "cat"\n', "output": "c\na\nt\n" }, { "before": 'word = "a"\n', "output": "a\n" }, { "before": 'word = "hello"\n', "output": "h\ne\nl\nl\no\n" }] }, { "id": "list_sum", "lesson": "loop_total", "review": "py-running-total", "title": "Sum of a list", "level": "Easy", "kind": "output", "story": "nums is a list of numbers. Print their total without using sum().", "hints": ["Start a total at 0 before the loop.", "Inside the loop: total = total + n."], "approach": "The running total grows by one number each time round the loop.", "keywords": "python sum of list elements", "starter": "# The input is already in: nums\n# Write your code below and print the answer.\n", "solution": "total = 0\nfor n in nums:\n    total = total + n\nprint(total)\n", "tests": [{ "before": "nums = [1, 2, 3]\n", "output": "6\n" }, { "before": "nums = []\n", "output": "0\n" }, { "before": "nums = [10, -4, 6]\n", "output": "12\n" }] }, { "id": "count_vowels", "lesson": "loop_count", "review": "py-counting", "title": "Count the vowels", "level": "Easy", "kind": "output", "story": "word is a lowercase word. Print how many of its letters are vowels (a, e, i, o, u).", "hints": ["Start a count at 0.", 'if ch in "aeiou": count = count + 1'], "approach": "The loop checks each letter and adds 1 only when it is a vowel.", "keywords": "python count vowels in string", "starter": "# The input is already in: word\n# Write your code below and print the answer.\n", "solution": 'count = 0\nfor ch in word:\n    if ch in "aeiou":\n        count = count + 1\nprint(count)\n', "tests": [{ "before": 'word = "banana"\n', "output": "3\n" }, { "before": 'word = "sky"\n', "output": "0\n" }, { "before": 'word = "audio"\n', "output": "4\n" }] }, { "id": "keep_even", "lesson": "loop_filter", "review": "py-for-list", "title": "Keep the even numbers", "level": "Easy", "kind": "output", "story": "nums is a list of whole numbers. Print a new list holding only the even ones, in the same order.", "hints": ["Start with an empty list.", "Append n only when n % 2 == 0."], "approach": "The if inside the loop decides which items get appended.", "keywords": "python program to print even numbers in a list", "starter": "# The input is already in: nums\n# Write your code below and print the answer.\n", "solution": "evens = []\nfor n in nums:\n    if n % 2 == 0:\n        evens.append(n)\nprint(evens)\n", "tests": [{ "before": "nums = [1, 2, 3, 4]\n", "output": "[2, 4]\n" }, { "before": "nums = [1, 3]\n", "output": "[]\n" }, { "before": "nums = [0, -2, 5]\n", "output": "[0, -2]\n" }] }, { "id": "digit_count", "lesson": "loop_while", "review": "py-while", "title": "Count the digits", "level": "Easy", "kind": "output", "story": "n is a whole number of 1 or more. Print how many digits it has, using a while loop (not len or str).", "hints": ["n // 10 drops the last digit.", "Keep dividing while n > 0 and count the steps."], "approach": "Each pass removes one digit, so the number of passes is the number of digits.", "keywords": "python count digits in number", "starter": "# The input is already in: n\n# Write your code below and print the answer.\n", "solution": "count = 0\nwhile n > 0:\n    n = n // 10\n    count = count + 1\nprint(count)\n", "tests": [{ "before": "n = 1234\n", "output": "4\n" }, { "before": "n = 7\n", "output": "1\n" }, { "before": "n = 100000\n", "output": "6\n" }] }, { "id": "first_negative", "lesson": "loop_break", "review": "py-break", "title": "First negative", "level": "Easy", "kind": "output", "story": "nums is a list of numbers. Print the first negative number in it, or none if there is no negative number.", "hints": ["Stop the loop with break once you find one.", "A for loop can have an else that runs only if it did not break."], "approach": "break stops at the first match. The loop's else runs only when the loop finished without a break.", "keywords": "python break statement", "starter": "# The input is already in: nums\n# Write your code below and print the answer.\n", "solution": 'for n in nums:\n    if n < 0:\n        print(n)\n        break\nelse:\n    print("none")\n', "tests": [{ "before": "nums = [3, -1, -5]\n", "output": "-1\n" }, { "before": "nums = [1, 2]\n", "output": "none\n" }, { "before": "nums = [-9]\n", "output": "-9\n" }] }], "07": [{ "id": "phone_book", "lesson": "dict_lookup", "review": "py-dict-create", "title": "Phone book", "level": "Easy", "kind": "output", "story": "book is a dict from names to phone numbers, and name is a name that is in it. Print that person's number.", "hints": ["A dict finds a value by its key.", "book[name]"], "approach": "Square brackets with a key give the value stored under it.", "keywords": "python dictionary access", "starter": "# The input is already in: book, name\n# Write your code below and print the answer.\n", "solution": "print(book[name])\n", "tests": [{ "before": 'book = {"ana": "555-1234", "ben": "555-9876"}\nname = "ben"\n', "output": "555-9876\n" }, { "before": 'book = {"cy": "555-0000"}\nname = "cy"\n', "output": "555-0000\n" }] }, { "id": "price_or_unknown", "lesson": "dict_get", "review": "py-dict-get", "title": "Price or unknown", "level": "Easy", "kind": "output", "story": "prices is a dict from item names to prices, and item is an item name. Print its price, or unknown if it is not in the dict.", "hints": ["prices[item] crashes with KeyError when the key is missing.", 'prices.get(item, "unknown") gives a fallback instead.'], "approach": "get returns the second argument when the key is missing, so nothing crashes.", "keywords": "python dictionary get method", "starter": "print(prices[item])\n", "solution": 'print(prices.get(item, "unknown"))\n', "tests": [{ "before": 'prices = {"tea": 2, "cake": 3}\nitem = "tea"\n', "output": "2\n" }, { "before": 'prices = {"tea": 2}\nitem = "pie"\n', "output": "unknown\n" }] }, { "id": "letter_counts", "lesson": "dict_count", "review": "py-dict-count", "title": "Count each letter", "level": "Easy", "kind": "output", "story": "word is a word. Print a dict that maps each letter to how many times it appears, with letters in the order they first appear.", "hints": ["Start with an empty dict.", "counts[ch] = counts.get(ch, 0) + 1"], "approach": "get(ch, 0) gives 0 for a new letter, so every letter starts its count correctly.", "keywords": "python count frequency of characters", "starter": "# The input is already in: word\n# Write your code below and print the answer.\n", "solution": "counts = {}\nfor ch in word:\n    counts[ch] = counts.get(ch, 0) + 1\nprint(counts)\n", "tests": [{ "before": 'word = "banana"\n', "output": "{'b': 1, 'a': 3, 'n': 2}\n" }, { "before": 'word = "abc"\n', "output": "{'a': 1, 'b': 1, 'c': 1}\n" }, { "before": 'word = "aaa"\n', "output": "{'a': 3}\n" }] }, { "id": "order_total", "lesson": "tup_unpack", "review": "py-unpack", "title": "Order total", "level": "Easy", "kind": "output", "story": "orders is a list of (name, qty, price) tuples. Print the total cost of all orders: qty times price, added up.", "hints": ["You can unpack a tuple right in the loop.", "for name, qty, price in orders:"], "approach": "Unpacking gives each part of the tuple its own name, which reads better than order[1] * order[2].", "keywords": "python tuple unpacking", "starter": "# The input is already in: orders\n# Write your code below and print the answer.\n", "solution": "total = 0\nfor name, qty, price in orders:\n    total = total + qty * price\nprint(total)\n", "tests": [{ "before": 'orders = [("pen", 2, 3), ("pad", 1, 5)]\n', "output": "11\n" }, { "before": "orders = []\n", "output": "0\n" }, { "before": 'orders = [("cup", 4, 1)]\n', "output": "4\n" }] }, { "id": "count_unique", "lesson": "set_dedupe", "review": "py-set", "title": "Count unique values", "level": "Easy", "kind": "output", "story": "nums is a list. Print how many different values it holds.", "hints": ["A set keeps one copy of each value.", "len(set(nums))"], "approach": "Turning the list into a set drops the duplicates, and len counts what is left.", "keywords": "python count unique values in list", "starter": "# The input is already in: nums\n# Write your code below and print the answer.\n", "solution": "print(len(set(nums)))\n", "tests": [{ "before": "nums = [1, 2, 2, 3, 3, 3]\n", "output": "3\n" }, { "before": "nums = []\n", "output": "0\n" }, { "before": "nums = [7, 7]\n", "output": "1\n" }] }], "08": [{ "id": "rect_area", "lesson": "fn_frame", "review": "py-def", "title": "Rectangle area", "level": "Easy", "kind": "function", "story": "Write area(width, height) that returns the area of a rectangle.", "hints": ["The area is width times height.", "Use return, not print."], "approach": "The arguments arrive in width and height, and return hands the answer back to the caller.", "keywords": "python functions", "starter": "def area(width, height):\n    # Write your code here\n    pass\n", "solution": "def area(width, height):\n    return width * height\n", "tests": [{ "call": "area(3, 4)", "expect": "12" }, { "call": "area(5, 0)", "expect": "0" }, { "call": "area(1, 1)", "expect": "1" }] }, { "id": "is_even_fn", "lesson": "fn_return", "review": "py-return", "title": "Return, don't print", "level": "Easy", "kind": "function", "story": "is_even(n) should return True if n is even and False otherwise. The current version prints the answer instead of returning it, so callers get None. Fix it.", "hints": ["print shows a value; return hands it back to the caller.", "return n % 2 == 0"], "approach": "Without return, a function gives back None, however much it prints.", "keywords": "python return statement", "starter": "def is_even(n):\n    print(n % 2 == 0)\n", "solution": "def is_even(n):\n    return n % 2 == 0\n", "tests": [{ "call": "is_even(4)", "expect": "True" }, { "call": "is_even(7)", "expect": "False" }, { "call": "is_even(0)", "expect": "True" }] }, { "id": "greet_default", "lesson": "fn_params", "review": "py-default-args", "title": "Greeting with a default", "level": "Easy", "kind": "function", "story": 'Write greet(name, greeting="Hello") that returns text like "Hello, Sam!". If no greeting is given, use Hello.', "hints": ['A default value goes in the def line: greeting="Hello".', 'Build the text with an f-string: f"{greeting}, {name}!"'], "approach": "The default fills greeting only when the caller leaves it out; a keyword argument can still change it.", "keywords": "python default arguments", "starter": 'def greet(name, greeting="Hello"):\n    # Write your code here\n    pass\n', "solution": 'def greet(name, greeting="Hello"):\n    return f"{greeting}, {name}!"\n', "tests": [{ "call": 'greet("Sam")', "expect": "'Hello, Sam!'" }, { "call": 'greet("Ava", "Hi")', "expect": "'Hi, Ava!'" }, { "call": 'greet(greeting="Hey", name="Lee")', "expect": "'Hey, Lee!'" }] }, { "id": "count_long", "lesson": "fn_scope", "review": "py-scope", "title": "Count long words", "level": "Easy", "kind": "function", "story": "count_long(words) should return how many words have more than 3 letters. The current version crashes because it changes a global count. Make the count local and return it.", "hints": ["Python treats count as local inside the function because you assign to it.", "Start count = 0 inside the function and return it at the end."], "approach": "A local counter starts fresh on every call and is handed back with return.", "keywords": "python global and local variables", "starter": "count = 0\n\ndef count_long(words):\n    for w in words:\n        if len(w) > 3:\n            count += 1\n", "solution": "def count_long(words):\n    count = 0\n    for w in words:\n        if len(w) > 3:\n            count += 1\n    return count\n", "tests": [{ "call": 'count_long(["tree", "a", "house"])', "expect": "2" }, { "call": "count_long([])", "expect": "0" }, { "call": 'count_long(["cat", "dog"])', "expect": "0" }] }], "09": [{ "id": "with_tax", "lesson": "fd_legb", "review": "py-scope", "title": "Add the tax", "level": "Easy", "kind": "function", "story": "TAX_RATE is a global set to 0.2. Write with_tax(price) that returns the price plus tax, rounded to 2 decimal places.", "hints": ["Reading a global inside a function works without any extra keyword.", "round(price * (1 + TAX_RATE), 2)"], "approach": "Python looks for TAX_RATE locally, does not find it, then finds it in the global scope.", "keywords": "python scope legb rule", "starter": "TAX_RATE = 0.2\n\ndef with_tax(price):\n    # Write your code here\n    pass\n", "solution": "TAX_RATE = 0.2\n\ndef with_tax(price):\n    return round(price * (1 + TAX_RATE), 2)\n", "tests": [{ "call": "with_tax(10)", "expect": "12.0" }, { "call": "with_tax(0)", "expect": "0.0" }, { "call": "with_tax(2.5)", "expect": "3.0" }] }, { "id": "add_item_fresh", "lesson": "fd_default", "review": "py-mutable-default", "title": "A fresh list each call", "level": "Medium", "kind": "function", "story": "add_item(item, basket=None) should add item to basket and return it. When no basket is passed, each call must start with a new empty list. The current version shares one list between calls. Fix it.", "hints": ["A default like basket=[] is made once, when def runs, and then shared.", "Use None as the default and make the list inside: if basket is None: basket = []"], "approach": "Creating the list inside the function gives every call its own list.", "keywords": "python mutable default arguments", "starter": "def add_item(item, basket=[]):\n    basket.append(item)\n    return basket\n", "solution": "def add_item(item, basket=None):\n    if basket is None:\n        basket = []\n    basket.append(item)\n    return basket\n", "tests": [{ "call": '(add_item("a"), add_item("b"))', "expect": "(['a'], ['b'])" }, { "call": 'add_item("c", ["x"])', "expect": "['x', 'c']" }] }, { "id": "total_any", "lesson": "fd_args", "review": "py-star-args", "title": "Add any amount of numbers", "level": "Easy", "kind": "function", "story": "Write total(*nums) that returns the sum of however many numbers are passed. total() with nothing returns 0.", "hints": ["*nums collects all the arguments into a tuple.", "sum(nums) works on that tuple."], "approach": "*nums packs every positional argument into one tuple, even when there are none.", "keywords": "python args and kwargs", "starter": "def total(*nums):\n    # Write your code here\n    pass\n", "solution": "def total(*nums):\n    return sum(nums)\n", "tests": [{ "call": "total(1, 2, 3)", "expect": "6" }, { "call": "total()", "expect": "0" }, { "call": "total(5)", "expect": "5" }] }, { "id": "make_user", "lesson": "fd_kwonly", "review": "py-kwargs", "title": "Keyword-only flag", "level": "Medium", "kind": "function", "story": 'Write make_user(name, *, admin=False) that returns a dict {"name": name, "admin": admin}. admin must only be settable by keyword, so make_user("Sam", True) is an error.', "hints": ["A bare * in the parameters means everything after it is keyword-only.", "Return a dict literal with the two keys."], "approach": "The bare * stops extra positional arguments, so admin can only be set by name.", "keywords": "python keyword only arguments", "starter": "def make_user(name, *, admin=False):\n    # Write your code here\n    pass\n", "solution": 'def make_user(name, *, admin=False):\n    return {"name": name, "admin": admin}\n', "tests": [{ "call": 'make_user("Sam")', "expect": "{'name': 'Sam', 'admin': False}" }, { "call": 'make_user("Ava", admin=True)', "expect": "{'name': 'Ava', 'admin': True}" }] }, { "id": "by_length", "lesson": "fd_lambda", "review": "py-sorted-key", "title": "Sort by length", "level": "Easy", "kind": "function", "story": "Write sort_by_length(words) that returns the words sorted from shortest to longest. Words of the same length keep their order.", "hints": ["sorted takes a key function that says what to compare.", "key=lambda w: len(w), or simply key=len"], "approach": "The lambda turns each word into its length, and sorted compares those. Python's sort is stable, so ties keep their order.", "keywords": "python lambda sorted key", "starter": "def sort_by_length(words):\n    # Write your code here\n    pass\n", "solution": "def sort_by_length(words):\n    return sorted(words, key=lambda w: len(w))\n", "tests": [{ "call": 'sort_by_length(["ccc", "a", "bb"])', "expect": "['a', 'bb', 'ccc']" }, { "call": "sort_by_length([])", "expect": "[]" }, { "call": 'sort_by_length(["to", "be", "or"])', "expect": "['to', 'be', 'or']" }] }, { "id": "sum_digits", "lesson": "fd_recursion", "review": "py-recursion", "title": "Sum of digits", "level": "Medium", "kind": "function", "story": "Write sum_digits(n) that returns the sum of the digits of a whole number n of 0 or more, using recursion (the function calls itself).", "hints": ["Base case: a number under 10 is its own digit sum.", "Otherwise: n % 10 + sum_digits(n // 10)"], "approach": "Each call peels off the last digit and asks a smaller call for the rest, until one digit is left.", "keywords": "python program to find sum of digits using recursion", "starter": "def sum_digits(n):\n    # Write your code here\n    pass\n", "solution": "def sum_digits(n):\n    if n < 10:\n        return n\n    return n % 10 + sum_digits(n // 10)\n", "tests": [{ "call": "sum_digits(1234)", "expect": "10" }, { "call": "sum_digits(0)", "expect": "0" }, { "call": "sum_digits(909)", "expect": "18" }] }], "10": [{ "id": "add_exclaim", "lesson": "mut_immut", "review": "py-func-change-list", "title": "Exclaim without changing", "level": "Easy", "kind": "function", "story": 'Write add_exclaim(words) that returns a new list with "!" added to the end of each word. The original list must not change.', "hints": ["Build a new list instead of changing the old one.", 'Append w + "!" for each word to a fresh list.'], "approach": 'Strings cannot change, so w + "!" makes a new string, and the new list holds those.', "keywords": "python list copy vs reference", "starter": "def add_exclaim(words):\n    # Write your code here\n    pass\n", "solution": 'def add_exclaim(words):\n    out = []\n    for w in words:\n        out.append(w + "!")\n    return out\n', "tests": [{ "setup": 'w = ["hi", "yo"]\n', "call": "(add_exclaim(w), w)", "expect": "(['hi!', 'yo!'], ['hi', 'yo'])" }, { "setup": "w = []\n", "call": "add_exclaim(w)", "expect": "[]" }] }, { "id": "copy_grid", "lesson": "mut_shallow", "review": "py-deepcopy", "title": "Copy a grid", "level": "Medium", "kind": "function", "story": "Write copy_grid(grid) that returns a copy of a list of lists, so that changing the copy never changes the original, not even inside a row.", "hints": ["grid.copy() copies only the outer list; the rows are still shared.", "Copy each row too: [row.copy() for row in grid]"], "approach": "Copying every inner list as well means the copy and the original share nothing that can change.", "keywords": "python shallow copy vs deep copy", "starter": "def copy_grid(grid):\n    return grid.copy()\n", "solution": "def copy_grid(grid):\n    return [row.copy() for row in grid]\n", "tests": [{ "setup": "g = [[1, 2], [3, 4]]\nc = copy_grid(g)\nc[0][0] = 9\n", "call": "(g, c)", "expect": "([[1, 2], [3, 4]], [[9, 2], [3, 4]])" }, { "setup": "g = []\n", "call": "copy_grid(g)", "expect": "[]" }] }, { "id": "clone_scores", "lesson": "mut_deep", "review": "py-deepcopy", "title": "Clone nested data", "level": "Medium", "kind": "function", "story": 'Write clone_scores(scores) for a dict of lists such as {"ann": [1, 2]}. Return a copy where changing any list in the copy does not touch the original.', "hints": ["copy.deepcopy copies every level.", "import copy, then return copy.deepcopy(scores)"], "approach": "deepcopy walks the whole structure and copies each object inside it.", "keywords": "python deepcopy", "starter": "def clone_scores(scores):\n    return dict(scores)\n", "solution": "import copy\n\ndef clone_scores(scores):\n    return copy.deepcopy(scores)\n", "tests": [{ "setup": 's = {"ann": [1, 2]}\nc = clone_scores(s)\nc["ann"].append(3)\n', "call": "(s, c)", "expect": "({'ann': [1, 2]}, {'ann': [1, 2, 3]})" }] }, { "id": "remove_negatives", "lesson": "mut_param", "review": "py-pass-list", "title": "Remove negatives in place", "level": "Medium", "kind": "function", "story": "Write remove_negatives(nums) that removes every negative number from the list it is given. Change that list itself; do not return a new one.", "hints": ["The caller keeps its own name for the list, so you must change that same list object.", "nums[:] = [n for n in nums if n >= 0] replaces the contents in place."], "approach": "Slice assignment replaces the items of the existing list, so the caller sees the change.", "keywords": "python modify list in function", "starter": "def remove_negatives(nums):\n    nums = [n for n in nums if n >= 0]\n", "solution": "def remove_negatives(nums):\n    nums[:] = [n for n in nums if n >= 0]\n", "tests": [{ "setup": "a = [1, -2, 3, -4]\nremove_negatives(a)\n", "call": "a", "expect": "[1, 3]" }, { "setup": "a = [-1]\nremove_negatives(a)\n", "call": "a", "expect": "[]" }, { "setup": "a = []\nremove_negatives(a)\n", "call": "a", "expect": "[]" }] }], "11": [{ "id": "squares", "lesson": "comp_loop", "review": "py-list-comp", "title": "List of squares", "level": "Easy", "kind": "function", "story": "Write squares(n) that returns [1, 4, 9, ..., n*n] using a list comprehension.", "hints": ["range(1, n + 1) gives 1 up to n.", "[i * i for i in range(1, n + 1)]"], "approach": "A comprehension is a loop that collects one value per pass into a new list.", "keywords": "python list comprehension", "starter": "def squares(n):\n    # Write your code here\n    pass\n", "solution": "def squares(n):\n    return [i * i for i in range(1, n + 1)]\n", "tests": [{ "call": "squares(4)", "expect": "[1, 4, 9, 16]" }, { "call": "squares(0)", "expect": "[]" }, { "call": "squares(1)", "expect": "[1]" }] }, { "id": "long_words", "lesson": "comp_filter", "review": "py-comp-if", "title": "Words longer than n", "level": "Easy", "kind": "function", "story": "Write long_words(words, n) that returns the words with more than n letters, in order.", "hints": ["Add an if at the end of the comprehension.", "[w for w in words if len(w) > n]"], "approach": "The if part keeps only the words that pass the test.", "keywords": "python filter list comprehension", "starter": "def long_words(words, n):\n    # Write your code here\n    pass\n", "solution": "def long_words(words, n):\n    return [w for w in words if len(w) > n]\n", "tests": [{ "call": 'long_words(["a", "tree", "go", "house"], 2)', "expect": "['tree', 'house']" }, { "call": "long_words([], 3)", "expect": "[]" }] }, { "id": "word_lengths", "lesson": "comp_dictset", "review": "py-dict-comp", "title": "Word lengths", "level": "Easy", "kind": "function", "story": "Write word_lengths(words) that returns a dict mapping each word to its length, using a dict comprehension.", "hints": ["A dict comprehension uses key: value.", "{w: len(w) for w in words}"], "approach": "Each word becomes a key, and its length becomes the value.", "keywords": "python dictionary comprehension", "starter": "def word_lengths(words):\n    # Write your code here\n    pass\n", "solution": "def word_lengths(words):\n    return {w: len(w) for w in words}\n", "tests": [{ "call": 'word_lengths(["hi", "sun"])', "expect": "{'hi': 2, 'sun': 3}" }, { "call": "word_lengths([])", "expect": "{}" }] }], "12": [{ "id": "point_class", "lesson": "cls_blueprint", "review": "py-class-blueprint", "title": "A Point class", "level": "Easy", "kind": "function", "story": "Write a class Point made with Point(x, y). Give it a method distance() that returns how far the point is from (0, 0).", "hints": ["__init__ stores x and y on self.", "The distance is (x*x + y*y) ** 0.5."], "approach": "The class is the blueprint; each Point(...) call makes an object with its own x and y.", "keywords": "python classes and objects", "starter": "class Point:\n    def __init__(self, x, y):\n        # Write your code here\n        pass\n", "solution": "class Point:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\n    def distance(self):\n        return (self.x ** 2 + self.y ** 2) ** 0.5\n", "tests": [{ "call": "Point(3, 4).distance()", "expect": "5.0" }, { "call": "Point(0, 0).distance()", "expect": "0.0" }, { "call": "(Point(1, 2).x, Point(1, 2).y)", "expect": "(1, 2)" }] }, { "id": "counter_class", "lesson": "cls_self", "review": "py-init-self", "title": "A click counter", "level": "Easy", "kind": "function", "story": "Write a class Counter. A new Counter has value 0. increment() adds 1 to value, and reset() sets it back to 0.", "hints": ["Store the value on self in __init__.", "Methods change self.value, the value of this particular object."], "approach": "self is the object the method was called on, so each counter keeps its own value.", "keywords": "python self in class", "starter": "class Counter:\n    # Write your code here\n    pass\n", "solution": "class Counter:\n    def __init__(self):\n        self.value = 0\n\n    def increment(self):\n        self.value += 1\n\n    def reset(self):\n        self.value = 0\n", "tests": [{ "setup": "c = Counter()\nc.increment()\nc.increment()\n", "call": "c.value", "expect": "2" }, { "setup": "a = Counter()\nb = Counter()\na.increment()\n", "call": "(a.value, b.value)", "expect": "(1, 0)" }, { "setup": "c = Counter()\nc.increment()\nc.reset()\n", "call": "c.value", "expect": "0" }] }, { "id": "dog_tricks", "lesson": "cls_attr", "review": "py-class-attr", "title": "Each dog's own tricks", "level": "Medium", "kind": "function", "story": "Every Dog should have its own list of tricks. Right now, teaching one dog a trick teaches every dog. Fix the class.", "hints": ["tricks = [] in the class body makes one list shared by all dogs.", "Create the list in __init__ with self.tricks = []."], "approach": "An attribute set on self in __init__ belongs to one object; one set in the class body is shared.", "keywords": "python class vs instance attributes", "starter": "class Dog:\n    tricks = []\n\n    def add_trick(self, trick):\n        self.tricks.append(trick)\n", "solution": "class Dog:\n    def __init__(self):\n        self.tricks = []\n\n    def add_trick(self, trick):\n        self.tricks.append(trick)\n", "tests": [{ "setup": 'a = Dog()\nb = Dog()\na.add_trick("sit")\n', "call": "(a.tricks, b.tricks)", "expect": "(['sit'], [])" }] }, { "id": "bank_account", "lesson": "cls_state", "review": "py-methods", "title": "Bank account", "level": "Medium", "kind": "function", "story": "Write a class BankAccount with a balance starting at 0 (or a given amount). deposit(amount) adds money. withdraw(amount) takes money out and returns True, but if there is not enough it changes nothing and returns False.", "hints": ["__init__(self, balance=0) sets self.balance.", "In withdraw, check amount > self.balance before changing anything."], "approach": "The object's state (balance) only changes through its methods, which can protect it from going negative.", "keywords": "python bank account class", "starter": "class BankAccount:\n    # Write your code here\n    pass\n", "solution": "class BankAccount:\n    def __init__(self, balance=0):\n        self.balance = balance\n\n    def deposit(self, amount):\n        self.balance += amount\n\n    def withdraw(self, amount):\n        if amount > self.balance:\n            return False\n        self.balance -= amount\n        return True\n", "tests": [{ "setup": "a = BankAccount()\na.deposit(50)\n", "call": "(a.withdraw(20), a.balance)", "expect": "(True, 30)" }, { "setup": "a = BankAccount(10)\n", "call": "(a.withdraw(30), a.balance)", "expect": "(False, 10)" }] }, { "id": "book_repr", "lesson": "cls_repr", "review": "py-repr", "title": "Show a Book clearly", "level": "Easy", "kind": "function", "story": "Book(title, author) objects print as <__main__.Book object at ...>. Add a __repr__ so they show as Book('Dune', 'Herbert').", "hints": ["__repr__ returns the text Python shows for the object.", 'Use !r in an f-string to put quotes round strings: f"Book({self.title!r}, {self.author!r})"'], "approach": "Python calls __repr__ whenever it shows the object, including inside lists.", "keywords": "python repr method", "starter": "class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n", "solution": 'class Book:\n    def __init__(self, title, author):\n        self.title = title\n        self.author = author\n\n    def __repr__(self):\n        return f"Book({self.title!r}, {self.author!r})"\n', "tests": [{ "call": '[Book("Dune", "Herbert")]', "expect": "[Book('Dune', 'Herbert')]" }, { "call": 'repr(Book("Emma", "Austen"))', "expect": `"Book('Emma', 'Austen')"` }] }], "13": [{ "id": "thermo", "lesson": "enc_private", "review": "py-private", "title": "Internal temperature", "level": "Easy", "kind": "function", "story": "Write a class Thermo made with Thermo(celsius). Keep the value in an internal attribute _celsius and give a method fahrenheit() that returns celsius * 9 / 5 + 32.", "hints": ["A leading underscore tells other programmers the attribute is internal.", "self._celsius = celsius"], "approach": "The underscore is a convention: code outside the class should use fahrenheit(), not the internal value.", "keywords": "python private variables", "starter": "class Thermo:\n    # Write your code here\n    pass\n", "solution": "class Thermo:\n    def __init__(self, celsius):\n        self._celsius = celsius\n\n    def fahrenheit(self):\n        return self._celsius * 9 / 5 + 32\n", "tests": [{ "call": "Thermo(100).fahrenheit()", "expect": "212.0" }, { "call": "Thermo(0).fahrenheit()", "expect": "32.0" }, { "call": "Thermo(-40).fahrenheit()", "expect": "-40.0" }] }, { "id": "wallet", "lesson": "enc_mangle", "review": "py-private", "title": "A hidden balance", "level": "Medium", "kind": "function", "story": "Write a class Wallet made with Wallet(amount). Store the money in a double-underscore attribute __money so it is name-mangled, and give a method balance() that returns it.", "hints": ["Inside the class you write self.__money as normal.", "From outside, wallet.__money does not exist: Python renamed it to _Wallet__money."], "approach": "Two leading underscores make Python rename the attribute, so it is hard to touch from outside by accident.", "keywords": "python name mangling", "starter": "class Wallet:\n    def __init__(self, amount):\n        self.money = amount\n\n    def balance(self):\n        return self.money\n", "solution": "class Wallet:\n    def __init__(self, amount):\n        self.__money = amount\n\n    def balance(self):\n        return self.__money\n", "tests": [{ "setup": "w = Wallet(10)\n", "call": '(w.balance(), hasattr(w, "money"), hasattr(w, "_Wallet__money"))', "expect": "(10, False, True)" }] }, { "id": "age_property", "lesson": "enc_property", "review": "py-setter", "title": "Reject a bad age", "level": "Medium", "kind": "function", "story": "Write a class Person made with Person(age). age must be a property: reading it gives the age, and setting it to a negative number raises ValueError and keeps the old age.", "hints": ["@property makes a method that reads like an attribute.", "Add @age.setter and raise ValueError when value < 0."], "approach": "Every assignment to age goes through the setter, so a bad value is rejected before it is stored.", "keywords": "python property decorator", "starter": "class Person:\n    def __init__(self, age):\n        self.age = age\n", "solution": 'class Person:\n    def __init__(self, age):\n        self.age = age\n\n    @property\n    def age(self):\n        return self._age\n\n    @age.setter\n    def age(self, value):\n        if value < 0:\n            raise ValueError("age cannot be negative")\n        self._age = value\n', "tests": [{ "setup": 'p = Person(30)\ntry:\n    p.age = -1\n    result = "accepted"\nexcept ValueError:\n    result = "rejected"\n', "call": "(result, p.age)", "expect": "('rejected', 30)" }, { "setup": "p = Person(5)\np.age = 6\n", "call": "p.age", "expect": "6" }] }], "14": [{ "id": "dog_speak", "lesson": "inh_reuse", "review": "py-child-class", "title": "A Dog is an Animal", "level": "Easy", "kind": "function", "story": 'Animal is given. Write a class Dog that inherits from Animal and adds speak(), which returns "Rex says woof" for a dog named Rex.', "hints": ["class Dog(Animal): gives Dog everything Animal has, including name.", 'return f"{self.name} says woof"'], "approach": "Dog reuses Animal's __init__, so it only needs to add the new method.", "keywords": "python inheritance", "starter": "class Animal:\n    def __init__(self, name):\n        self.name = name\n\n\n# Write class Dog here\n", "solution": 'class Animal:\n    def __init__(self, name):\n        self.name = name\n\n\nclass Dog(Animal):\n    def speak(self):\n        return f"{self.name} says woof"\n', "tests": [{ "call": 'Dog("Rex").speak()', "expect": "'Rex says woof'" }, { "call": 'Dog("Bo").name', "expect": "'Bo'" }] }, { "id": "square_area", "lesson": "inh_override", "review": "py-override", "title": "Override area", "level": "Easy", "kind": "function", "story": "Shape is given and its area() returns 0. Write Square(Shape), made with Square(side), whose area() returns side * side.", "hints": ["Define area in Square with the same name to replace the parent's version.", "Store side in __init__."], "approach": "Python looks in Square first, so its area() wins over Shape's.", "keywords": "python method overriding", "starter": "class Shape:\n    def area(self):\n        return 0\n\n\n# Write class Square here\n", "solution": "class Shape:\n    def area(self):\n        return 0\n\n\nclass Square(Shape):\n    def __init__(self, side):\n        self.side = side\n\n    def area(self):\n        return self.side * self.side\n", "tests": [{ "call": "Square(3).area()", "expect": "9" }, { "call": "Shape().area()", "expect": "0" }, { "call": "Square(0).area()", "expect": "0" }] }, { "id": "employee_super", "lesson": "inh_super", "review": "py-super", "title": "Call the parent's __init__", "level": "Medium", "kind": "function", "story": `Person is given. Employee(name, salary) should inherit from Person, set name through Person's __init__ using super(), and have describe() return "Ann earns 500".`, "hints": ["super().__init__(name) runs Person's setup on this object.", "Then store self.salary = salary."], "approach": "Calling super().__init__ keeps the parent's setup in one place instead of copying it.", "keywords": "python super function", "starter": 'class Person:\n    def __init__(self, name):\n        self.name = name\n\n\nclass Employee(Person):\n    def __init__(self, name, salary):\n        self.salary = salary\n\n    def describe(self):\n        return f"{self.name} earns {self.salary}"\n', "solution": 'class Person:\n    def __init__(self, name):\n        self.name = name\n\n\nclass Employee(Person):\n    def __init__(self, name, salary):\n        super().__init__(name)\n        self.salary = salary\n\n    def describe(self):\n        return f"{self.name} earns {self.salary}"\n', "tests": [{ "call": 'Employee("Ann", 500).describe()', "expect": "'Ann earns 500'" }, { "call": 'Employee("Bo", 0).name', "expect": "'Bo'" }] }, { "id": "count_vehicles", "lesson": "inh_isinstance", "review": "py-isinstance", "title": "Count the vehicles", "level": "Easy", "kind": "function", "story": "Vehicle, Bike(Vehicle) and Rock are given. Write count_vehicles(items) that returns how many items are vehicles, counting subclasses too.", "hints": ["isinstance(x, Vehicle) is True for a Bike as well.", "Count with a loop or sum(1 for x in items if ...)."], "approach": "isinstance follows the inheritance chain, while type(x) == Vehicle would miss the Bike.", "keywords": "python isinstance", "starter": "class Vehicle:\n    pass\n\nclass Bike(Vehicle):\n    pass\n\nclass Rock:\n    pass\n\n\ndef count_vehicles(items):\n    # Write your code here\n    pass\n", "solution": "class Vehicle:\n    pass\n\nclass Bike(Vehicle):\n    pass\n\nclass Rock:\n    pass\n\n\ndef count_vehicles(items):\n    return sum(1 for x in items if isinstance(x, Vehicle))\n", "tests": [{ "call": "count_vehicles([Vehicle(), Bike(), Rock()])", "expect": "2" }, { "call": "count_vehicles([])", "expect": "0" }, { "call": "count_vehicles([Rock()])", "expect": "0" }] }], "15": [{ "id": "total_area", "lesson": "poly_same", "review": "py-poly", "title": "Total area of mixed shapes", "level": "Easy", "kind": "function", "story": "Square and Rect are given; each has area(). Write total_area(shapes) that returns the sum of the areas of all the shapes in the list.", "hints": ["Do not check the type: just call s.area() on each one.", "sum(s.area() for s in shapes)"], "approach": "One call, s.area(), runs different code depending on the object: that is polymorphism.", "keywords": "python polymorphism", "starter": "class Square:\n    def __init__(self, side):\n        self.side = side\n\n    def area(self):\n        return self.side * self.side\n\n\nclass Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n\ndef total_area(shapes):\n    # Write your code here\n    pass\n", "solution": "class Square:\n    def __init__(self, side):\n        self.side = side\n\n    def area(self):\n        return self.side * self.side\n\n\nclass Rect:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n\ndef total_area(shapes):\n    return sum(s.area() for s in shapes)\n", "tests": [{ "call": "total_area([Square(2), Rect(2, 3)])", "expect": "10" }, { "call": "total_area([])", "expect": "0" }] }, { "id": "all_speak", "lesson": "poly_duck", "review": "py-duck", "title": "Anything that speaks", "level": "Easy", "kind": "function", "story": "Write all_speak(things) that returns a list of what each thing says, by calling its speak() method. Duck and Robot are given and share no parent class.", "hints": ["Python does not care about the class, only that the method exists.", "[t.speak() for t in things]"], "approach": "Duck typing: if it has speak(), you can call it, whatever its class.", "keywords": "python duck typing", "starter": 'class Duck:\n    def speak(self):\n        return "quack"\n\n\nclass Robot:\n    def speak(self):\n        return "beep"\n\n\ndef all_speak(things):\n    # Write your code here\n    pass\n', "solution": 'class Duck:\n    def speak(self):\n        return "quack"\n\n\nclass Robot:\n    def speak(self):\n        return "beep"\n\n\ndef all_speak(things):\n    return [t.speak() for t in things]\n', "tests": [{ "call": "all_speak([Duck(), Robot(), Duck()])", "expect": "['quack', 'beep', 'quack']" }, { "call": "all_speak([])", "expect": "[]" }] }, { "id": "vector_add", "lesson": "poly_ops", "review": "py-add", "title": "Add two vectors", "level": "Medium", "kind": "function", "story": "Vector(x, y) is given with as_tuple(). Add __add__ so that Vector(1, 2) + Vector(3, 4) gives Vector(4, 6).", "hints": ["a + b calls a.__add__(b).", "Return a new Vector(self.x + other.x, self.y + other.y)."], "approach": "Defining __add__ teaches + what to do with your own objects.", "keywords": "python operator overloading", "starter": "class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\n    def as_tuple(self):\n        return (self.x, self.y)\n", "solution": "class Vector:\n    def __init__(self, x, y):\n        self.x = x\n        self.y = y\n\n    def as_tuple(self):\n        return (self.x, self.y)\n\n    def __add__(self, other):\n        return Vector(self.x + other.x, self.y + other.y)\n", "tests": [{ "call": "(Vector(1, 2) + Vector(3, 4)).as_tuple()", "expect": "(4, 6)" }, { "call": "(Vector(0, 0) + Vector(-1, 5)).as_tuple()", "expect": "(-1, 5)" }] }], "16": [{ "id": "abstract_shape", "lesson": "abs_abc", "review": "py-abc", "title": "An abstract Shape", "level": "Medium", "kind": "function", "story": "Make Shape an abstract class (from abc) with an abstract method area(), so Shape() cannot be created. Then write Rectangle(w, h) that inherits from Shape and implements area().", "hints": ["class Shape(ABC): with @abstractmethod above def area(self).", "Rectangle must define area, or it is abstract too."], "approach": "An abstract method is a promise: every concrete subclass must provide it, and the abstract class itself cannot be made.", "keywords": "python abstract base class", "starter": "from abc import ABC, abstractmethod\n\n\nclass Shape:\n    def area(self):\n        return 0\n\n\nclass Rectangle(Shape):\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n", "solution": "from abc import ABC, abstractmethod\n\n\nclass Shape(ABC):\n    @abstractmethod\n    def area(self):\n        pass\n\n\nclass Rectangle(Shape):\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n", "tests": [{ "call": "Rectangle(2, 3).area()", "expect": "6" }, { "setup": 'try:\n    Shape()\n    result = "created"\nexcept TypeError:\n    result = "blocked"\n', "call": "result", "expect": "'blocked'" }] }, { "id": "car_engine", "lesson": "abs_comp", "review": "py-composition", "title": "A Car has an Engine", "level": "Easy", "kind": "function", "story": `Engine is given. Write Car(engine) that keeps the engine it is given, and start() that returns "Car started: " followed by the engine's start() text.`, "hints": ["Composition: store the engine object on the car (self.engine = engine).", "Car.start can call self.engine.start()."], "approach": "The car does not inherit from Engine; it has one and passes work to it.", "keywords": "python composition", "starter": 'class Engine:\n    def __init__(self, kind):\n        self.kind = kind\n\n    def start(self):\n        return f"{self.kind} engine on"\n\n\n# Write class Car here\n', "solution": 'class Engine:\n    def __init__(self, kind):\n        self.kind = kind\n\n    def start(self):\n        return f"{self.kind} engine on"\n\n\nclass Car:\n    def __init__(self, engine):\n        self.engine = engine\n\n    def start(self):\n        return "Car started: " + self.engine.start()\n', "tests": [{ "call": 'Car(Engine("V8")).start()', "expect": "'Car started: V8 engine on'" }, { "call": 'Car(Engine("electric")).start()', "expect": "'Car started: electric engine on'" }] }, { "id": "stack_has_list", "lesson": "abs_choose", "review": "py-composition", "title": "A Stack that has a list", "level": "Medium", "kind": "function", "story": "Write a class Stack with push(x), pop() and size(). Build it with composition: keep a list inside it rather than inheriting from list, so users cannot call list methods like insert on it.", "hints": ["self._items = [] in __init__.", "push appends, pop uses self._items.pop()."], "approach": "Composition exposes only the three methods a stack needs. Inheriting from list would expose dozens.", "keywords": "python stack implementation", "starter": "class Stack(list):\n    def push(self, x):\n        self.append(x)\n\n    def size(self):\n        return len(self)\n", "solution": "class Stack:\n    def __init__(self):\n        self._items = []\n\n    def push(self, x):\n        self._items.append(x)\n\n    def pop(self):\n        return self._items.pop()\n\n    def size(self):\n        return len(self._items)\n", "tests": [{ "setup": "s = Stack()\ns.push(1)\ns.push(2)\n", "call": "(s.pop(), s.size())", "expect": "(2, 1)" }, { "setup": "s = Stack()\n", "call": '(isinstance(s, list), hasattr(s, "insert"))', "expect": "(False, False)" }] }], "17": [{ "id": "safe_average", "lesson": "exc_trace", "review": "py-exc-stops", "title": "Fix the empty average", "level": "Easy", "kind": "function", "story": "average(nums) crashes on an empty list. Run it, read the traceback, and fix it so an empty list gives 0.0.", "hints": ["The traceback names ZeroDivisionError: len(nums) is 0.", "Check for an empty list first and return 0.0."], "approach": "The traceback's last line tells you which error and which line, so you know exactly what to guard.", "keywords": "python zerodivisionerror", "starter": "def average(nums):\n    return sum(nums) / len(nums)\n", "solution": "def average(nums):\n    if not nums:\n        return 0.0\n    return sum(nums) / len(nums)\n", "tests": [{ "call": "average([2, 4])", "expect": "3.0" }, { "call": "average([])", "expect": "0.0" }, { "call": "average([5])", "expect": "5.0" }] }, { "id": "safe_int", "lesson": "exc_try", "review": "py-try", "title": "Safe number parsing", "level": "Easy", "kind": "function", "story": "Write to_int(text, default=0) that returns int(text), or default if the text is not a whole number.", "hints": ['int("abc") raises ValueError.', "Put the int() call in try and return default in except ValueError."], "approach": "try runs the risky line; except catches only the error you expect.", "keywords": "python try except", "starter": "def to_int(text, default=0):\n    # Write your code here\n    pass\n", "solution": "def to_int(text, default=0):\n    try:\n        return int(text)\n    except ValueError:\n        return default\n", "tests": [{ "call": 'to_int("42")', "expect": "42" }, { "call": 'to_int("abc")', "expect": "0" }, { "call": 'to_int("", -1)', "expect": "-1" }] }, { "id": "divide_logged", "lesson": "exc_finally", "review": "py-else-finally", "title": "Always log", "level": "Medium", "kind": "function", "story": 'Write divide(a, b, log) that returns a / b, or None if b is 0. Whatever happens, it must append "done" to the list log before it finishes.', "hints": ["A finally block runs whether or not there was an error, even after return.", 'try: return a / b / except ZeroDivisionError: return None / finally: log.append("done")'], "approach": "finally is the place for clean-up that must always happen.", "keywords": "python finally keyword", "starter": "def divide(a, b, log):\n    # Write your code here\n    pass\n", "solution": 'def divide(a, b, log):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        return None\n    finally:\n        log.append("done")\n', "tests": [{ "setup": "log = []\nr = divide(6, 3, log)\n", "call": "(r, log)", "expect": "(2.0, ['done'])" }, { "setup": "log = []\nr = divide(1, 0, log)\n", "call": "(r, log)", "expect": "(None, ['done'])" }] }, { "id": "insufficient_funds", "lesson": "exc_custom", "review": "py-custom-exc", "title": "Your own exception", "level": "Medium", "kind": "function", "story": "Write an exception class InsufficientFunds and a function withdraw(balance, amount) that returns the new balance, or raises InsufficientFunds when amount is more than balance.", "hints": ["class InsufficientFunds(Exception): pass", "raise InsufficientFunds() when the amount is too big."], "approach": "A custom exception lets callers catch exactly this problem and nothing else.", "keywords": "python user defined exceptions", "starter": "# Write class InsufficientFunds here\n\n\ndef withdraw(balance, amount):\n    # Write your code here\n    pass\n", "solution": 'class InsufficientFunds(Exception):\n    pass\n\n\ndef withdraw(balance, amount):\n    if amount > balance:\n        raise InsufficientFunds(f"need {amount}, have {balance}")\n    return balance - amount\n', "tests": [{ "call": "withdraw(50, 20)", "expect": "30" }, { "setup": 'try:\n    withdraw(10, 30)\n    result = "no error"\nexcept InsufficientFunds:\n    result = "caught"\n', "call": "result", "expect": "'caught'" }] }], "18": [{ "id": "hypotenuse", "lesson": "mod_import", "review": "py-import", "title": "Use the math module", "level": "Easy", "kind": "function", "story": "Write hypotenuse(a, b) that returns the long side of a right triangle: the square root of a*a + b*b. Use math.sqrt.", "hints": ["import math at the top.", "math.sqrt(a * a + b * b)"], "approach": "import loads the module once; then math.sqrt is a normal function call.", "keywords": "python math module", "starter": "import math\n\ndef hypotenuse(a, b):\n    # Write your code here\n    pass\n", "solution": "import math\n\ndef hypotenuse(a, b):\n    return math.sqrt(a * a + b * b)\n", "tests": [{ "call": "hypotenuse(3, 4)", "expect": "5.0" }, { "call": "hypotenuse(5, 12)", "expect": "13.0" }] }, { "id": "palindrome_main", "lesson": "mod_main", "review": "py-import", "title": "Keep demo code out of imports", "level": "Easy", "kind": "function", "story": 'Write is_palindrome(text) that returns True if text reads the same backwards. Any demo prints should sit under if __name__ == "__main__":, so importing the file shows nothing.', "hints": ["text[::-1] is the text reversed.", 'The demo goes in the if __name__ == "__main__": block.'], "approach": '__name__ is "__main__" only when the file is run directly, so the demo does not run on import.', "keywords": "python if name main", "starter": "def is_palindrome(text):\n    # Write your code here\n    pass\n", "solution": 'def is_palindrome(text):\n    return text == text[::-1]\n\n\nif __name__ == "__main__":\n    print(is_palindrome("level"))\n', "tests": [{ "call": 'is_palindrome("level")', "expect": "True" }, { "call": 'is_palindrome("hello")', "expect": "False" }, { "call": 'is_palindrome("")', "expect": "True" }] }, { "id": "count_lines", "lesson": "mod_files", "review": "py-file-read", "title": "Count lines in a file", "level": "Medium", "kind": "function", "story": "Write count_lines(path) that opens the text file at path and returns how many lines it has. Use with so the file is closed.", "hints": ["with open(path) as f: opens the file and closes it at the end of the block.", "Count the lines with a loop over f, or len(f.readlines())."], "approach": "with guarantees the file is closed, even if something inside goes wrong.", "keywords": "python count lines in file", "starter": "def count_lines(path):\n    # Write your code here\n    pass\n", "solution": "def count_lines(path):\n    with open(path) as f:\n        return len(f.readlines())\n", "tests": [{ "setup": 'with open("notes.txt", "w") as f:\n    f.write("a\\nb\\nc\\n")\n', "call": 'count_lines("notes.txt")', "expect": "3" }, { "setup": 'with open("empty.txt", "w") as f:\n    f.write("")\n', "call": 'count_lines("empty.txt")', "expect": "0" }] }], "19": [{ "id": "multiplier", "lesson": "clo_keep", "review": "py-closure", "title": "Make a multiplier", "level": "Medium", "kind": "function", "story": "Write make_multiplier(n) that returns a function. That function takes x and returns x * n.", "hints": ["Define an inner function inside make_multiplier and return it (without calling it).", "The inner function can use n: the closure keeps it alive."], "approach": "The inner function remembers n from the call that created it, even after that call has finished.", "keywords": "python closures", "starter": "def make_multiplier(n):\n    # Write your code here\n    pass\n", "solution": "def make_multiplier(n):\n    def multiply(x):\n        return x * n\n    return multiply\n", "tests": [{ "call": "make_multiplier(3)(5)", "expect": "15" }, { "call": "(make_multiplier(2)(10), make_multiplier(0)(10))", "expect": "(20, 0)" }] }, { "id": "make_counter", "lesson": "clo_nonlocal", "review": "py-nonlocal", "title": "A counter function", "level": "Medium", "kind": "function", "story": "Write make_counter() that returns a function. Each call of that function returns the next number: 1, then 2, then 3.", "hints": ["The usual way is nonlocal count, but this site's Python does not support nonlocal yet.", "Keep the count in a one-item list (count = [0]) and change count[0]: changing an item is not assigning to the name."], "approach": "Assigning to a name inside the inner function would make it local. Changing an item inside a list does not, so the closure keeps working.", "keywords": "python closure counter", "starter": "def make_counter():\n    # Write your code here\n    pass\n", "solution": "def make_counter():\n    count = [0]\n    def next_number():\n        count[0] += 1\n        return count[0]\n    return next_number\n", "tests": [{ "setup": "c = make_counter()\nc()\nc()\n", "call": "c()", "expect": "3" }, { "setup": "a = make_counter()\nb = make_counter()\na()\n", "call": "(a(), b())", "expect": "(2, 1)" }] }, { "id": "shout_decorator", "lesson": "clo_decorator", "review": "py-decorator", "title": "A shouting decorator", "level": "Medium", "kind": "function", "story": "Write a decorator shout that makes a function's returned text uppercase. greet is already decorated with it.", "hints": ["A decorator takes a function and returns a new function.", "The new function calls the original and returns result.upper()."], "approach": "@shout replaces greet with wrapper, which calls the real greet and changes its result.", "keywords": "python decorators", "starter": 'def shout(func):\n    # Write your code here\n    return func\n\n\n@shout\ndef greet(name):\n    return f"hello, {name}"\n', "solution": 'def shout(func):\n    def wrapper(*args, **kwargs):\n        return func(*args, **kwargs).upper()\n    return wrapper\n\n\n@shout\ndef greet(name):\n    return f"hello, {name}"\n', "tests": [{ "call": 'greet("sam")', "expect": "'HELLO, SAM'" }, { "call": 'greet("ava")', "expect": "'HELLO, AVA'" }] }, { "id": "logged_wraps", "lesson": "clo_wraps", "review": "py-decorator", "title": "Keep the function's name", "level": "Medium", "kind": "function", "story": 'The decorator logged replaces add with wrapper, so add.__name__ is now "wrapper". Use functools.wraps so add keeps its own name, while still working.', "hints": ["from functools import wraps", "Put @wraps(func) on the line above def wrapper."], "approach": "wraps copies the original name and docstring onto the wrapper, so tools and error messages still show add.", "keywords": "python functools wraps", "starter": "def logged(func):\n    def wrapper(*args):\n        return func(*args)\n    return wrapper\n\n\n@logged\ndef add(a, b):\n    return a + b\n", "solution": "from functools import wraps\n\n\ndef logged(func):\n    @wraps(func)\n    def wrapper(*args):\n        return func(*args)\n    return wrapper\n\n\n@logged\ndef add(a, b):\n    return a + b\n", "tests": [{ "call": "(add.__name__, add(2, 3))", "expect": "('add', 5)" }] }], "20": [{ "id": "first_n", "lesson": "gen_iter", "review": "py-iter-next", "title": "Take the first n", "level": "Medium", "kind": "function", "story": "Write first_n(iterable, n) that returns a list of the first n items, using iter() and next(). If there are fewer than n items, return all of them.", "hints": ["it = iter(iterable), then next(it) gives one item at a time.", "next raises StopIteration when it runs out: catch it and stop."], "approach": "This is what a for loop does for you: call next until StopIteration.", "keywords": "python iter and next", "starter": "def first_n(iterable, n):\n    # Write your code here\n    pass\n", "solution": "def first_n(iterable, n):\n    it = iter(iterable)\n    out = []\n    for _ in range(n):\n        try:\n            out.append(next(it))\n        except StopIteration:\n            break\n    return out\n", "tests": [{ "call": 'first_n("hello", 3)', "expect": "['h', 'e', 'l']" }, { "call": "first_n([1, 2], 5)", "expect": "[1, 2]" }, { "call": "first_n(range(100), 0)", "expect": "[]" }] }, { "id": "countdown_gen", "lesson": "gen_yield", "review": "py-yield", "title": "Countdown generator", "level": "Easy", "kind": "function", "story": "Write a generator countdown(n) that yields n, n - 1, ..., 1.", "hints": ["Use yield inside a loop instead of building a list.", "while n > 0: yield n; n -= 1"], "approach": "Each yield pauses the function and hands out one value; the next request resumes it.", "keywords": "python generators", "starter": "def countdown(n):\n    # Write your code here\n    pass\n", "solution": "def countdown(n):\n    while n > 0:\n        yield n\n        n -= 1\n", "tests": [{ "call": "list(countdown(3))", "expect": "[3, 2, 1]" }, { "call": "list(countdown(0))", "expect": "[]" }] }, { "id": "stats_once", "lesson": "gen_usedup", "review": "py-iter-next", "title": "Use an iterator once", "level": "Medium", "kind": "function", "story": "Write stats(numbers) that returns (total, count). numbers may be a generator, which can only be read once. The current version reads it twice and gets the count wrong.", "hints": ["After sum() reads a generator, it is empty.", "Turn it into a list first: nums = list(numbers)."], "approach": "A list can be read as often as you like; a generator is used up after one pass.", "keywords": "python generator exhausted", "starter": "def stats(numbers):\n    return (sum(numbers), len(list(numbers)))\n", "solution": "def stats(numbers):\n    nums = list(numbers)\n    return (sum(nums), len(nums))\n", "tests": [{ "call": "stats(x for x in [1, 2, 3])", "expect": "(6, 3)" }, { "call": "stats([4, 5])", "expect": "(9, 2)" }, { "call": "stats(iter([]))", "expect": "(0, 0)" }] }, { "id": "even_squares", "lesson": "gen_pipeline", "review": "py-genexpr", "title": "A generator pipeline", "level": "Medium", "kind": "function", "story": "Write even_squares(nums), a generator that yields the square of each even number, using two small generator steps chained together.", "hints": ["evens = (n for n in nums if n % 2 == 0)", "Then yield from (n * n for n in evens), or loop and yield."], "approach": "Each step pulls one value at a time from the step before, so nothing builds a full list in between.", "keywords": "python generator pipeline", "starter": "def even_squares(nums):\n    # Write your code here\n    pass\n", "solution": "def even_squares(nums):\n    evens = (n for n in nums if n % 2 == 0)\n    for n in evens:\n        yield n * n\n", "tests": [{ "call": "list(even_squares([1, 2, 3, 4]))", "expect": "[4, 16]" }, { "call": "list(even_squares([]))", "expect": "[]" }, { "call": "list(even_squares([5, 7]))", "expect": "[]" }] }], "21": [{ "id": "date_from_string", "lesson": "adv_classmethod", "review": "py-methods", "title": "A second constructor", "level": "Medium", "kind": "function", "story": 'Date(year, month, day) is given. Add a @classmethod from_string(text) that builds a Date from text like "2024-05-01".', "hints": ["A classmethod receives the class as cls.", 'Split on "-", convert to int, then return cls(y, m, d).'], "approach": "A classmethod is an alternative constructor: it works on the class and returns a new object.", "keywords": "python classmethod", "starter": "class Date:\n    def __init__(self, year, month, day):\n        self.year = year\n        self.month = month\n        self.day = day\n\n    def as_tuple(self):\n        return (self.year, self.month, self.day)\n", "solution": 'class Date:\n    def __init__(self, year, month, day):\n        self.year = year\n        self.month = month\n        self.day = day\n\n    def as_tuple(self):\n        return (self.year, self.month, self.day)\n\n    @classmethod\n    def from_string(cls, text):\n        y, m, d = text.split("-")\n        return cls(int(y), int(m), int(d))\n', "tests": [{ "call": 'Date.from_string("2024-05-01").as_tuple()', "expect": "(2024, 5, 1)" }, { "call": 'Date.from_string("1999-12-31").as_tuple()', "expect": "(1999, 12, 31)" }] }, { "id": "duck_mro", "lesson": "adv_mro", "review": "py-multilevel", "title": "Which parent wins?", "level": "Medium", "kind": "function", "story": 'Duck inherits from Flyer and Swimmer, which both define move(). Ducks should swim first, so Duck().move() must return "swim". Change only the class line of Duck.', "hints": ["Python searches parents from left to right (the MRO).", "Put Swimmer before Flyer."], "approach": "The method resolution order lists Duck, then its parents in the order written.", "keywords": "python method resolution order", "starter": 'class Flyer:\n    def move(self):\n        return "fly"\n\n\nclass Swimmer:\n    def move(self):\n        return "swim"\n\n\nclass Duck(Flyer, Swimmer):\n    pass\n', "solution": 'class Flyer:\n    def move(self):\n        return "fly"\n\n\nclass Swimmer:\n    def move(self):\n        return "swim"\n\n\nclass Duck(Swimmer, Flyer):\n    pass\n', "tests": [{ "call": "Duck().move()", "expect": "'swim'" }, { "call": "[c.__name__ for c in Duck.__mro__]", "expect": "['Duck', 'Swimmer', 'Flyer', 'object']" }] }, { "id": "pairs_mixin", "lesson": "adv_mixin", "review": "py-child-class", "title": "A reusable mixin", "level": "Medium", "kind": "function", "story": "Write a mixin PairsMixin with a method to_pairs() that returns sorted(self.__dict__.items()). Then User(name, age) should use it by inheriting from it.", "hints": ["A mixin is a small class that only adds methods.", "class User(PairsMixin):"], "approach": "Any class can mix in to_pairs by listing PairsMixin as a parent.", "keywords": "python mixin", "starter": "# Write class PairsMixin here\n\n\nclass User:\n    def __init__(self, name, age):\n        self.name = name\n        self.age = age\n", "solution": "class PairsMixin:\n    def to_pairs(self):\n        return sorted(self.__dict__.items())\n\n\nclass User(PairsMixin):\n    def __init__(self, name, age):\n        self.name = name\n        self.age = age\n", "tests": [{ "call": 'User("ann", 3).to_pairs()', "expect": "[('age', 3), ('name', 'ann')]" }] }, { "id": "item_dataclass", "lesson": "adv_dataclass", "review": "py-dataclass", "title": "Let @dataclass write __init__", "level": "Medium", "kind": "function", "story": "Write Item as a @dataclass with fields name, price and qty (default 1), plus a method total() that returns price * qty.", "hints": ["from dataclasses import dataclass", "Fields are written as name: str, price: float, qty: int = 1."], "approach": "@dataclass reads the annotated fields and writes __init__ (and __repr__, __eq__) for you.", "keywords": "python dataclasses", "starter": "from dataclasses import dataclass\n\n\nclass Item:\n    pass\n", "solution": "from dataclasses import dataclass\n\n\n@dataclass\nclass Item:\n    name: str\n    price: float\n    qty: int = 1\n\n    def total(self):\n        return self.price * self.qty\n", "tests": [{ "call": 'Item("pen", 2, 3).total()', "expect": "6" }, { "call": 'Item("cup", 5).total()', "expect": "5" }, { "call": 'Item("a", 1).name', "expect": "'a'" }] }, { "id": "fahrenheit_prop", "lesson": "adv_descriptor", "review": "py-property", "title": "A two-way property", "level": "Hard", "kind": "function", "story": "Temp(celsius) is given. Add a fahrenheit property: reading it converts from celsius, and setting it converts back and updates celsius.", "hints": ["F = C * 9 / 5 + 32, and C = (F - 32) * 5 / 9.", "Use @property for the getter and @fahrenheit.setter for the setter."], "approach": "Only celsius is stored. The property computes fahrenheit on demand, so the two never disagree.", "keywords": "python property setter", "starter": "class Temp:\n    def __init__(self, celsius):\n        self.celsius = celsius\n", "solution": "class Temp:\n    def __init__(self, celsius):\n        self.celsius = celsius\n\n    @property\n    def fahrenheit(self):\n        return self.celsius * 9 / 5 + 32\n\n    @fahrenheit.setter\n    def fahrenheit(self, value):\n        self.celsius = (value - 32) * 5 / 9\n", "tests": [{ "call": "Temp(100).fahrenheit", "expect": "212.0" }, { "setup": "t = Temp(0)\nt.fahrenheit = 212\n", "call": "t.celsius", "expect": "100.0" }] }], "22": [{ "id": "recorder_ctx", "lesson": "ctx_protocol", "review": "py-with", "title": "Write a context manager class", "level": "Medium", "kind": "function", "story": 'Write a class Recorder(log) that works with with. Entering the block appends "start" to log; leaving it appends "end", even if the block raised an error.', "hints": ["with calls __enter__ at the start and __exit__ at the end.", "__exit__(self, exc_type, exc, tb) runs even after an error. Return False so the error still shows."], "approach": "__exit__ is guaranteed to run, which is what makes with safe for clean-up.", "keywords": "python context manager class", "starter": "class Recorder:\n    def __init__(self, log):\n        self.log = log\n", "solution": 'class Recorder:\n    def __init__(self, log):\n        self.log = log\n\n    def __enter__(self):\n        self.log.append("start")\n        return self\n\n    def __exit__(self, exc_type, exc, tb):\n        self.log.append("end")\n        return False\n', "tests": [{ "setup": 'log = []\nwith Recorder(log):\n    log.append("work")\n', "call": "log", "expect": "['start', 'work', 'end']" }, { "setup": 'log = []\ntry:\n    with Recorder(log):\n        1 / 0\nexcept ZeroDivisionError:\n    log.append("caught")\n', "call": "log", "expect": "['start', 'end', 'caught']" }] }, { "id": "recording_cm", "lesson": "ctx_contextmanager", "review": "py-with", "title": "A context manager from a generator", "level": "Medium", "kind": "function", "story": 'Write recording(log) as a generator-based context manager: append "start", yield, then append "end" in a finally block.', "hints": ["Code before yield is the setup; code after it is the clean-up.", "This site's Python ignores @contextmanager on generators, so write recording = contextmanager(recording) under the function instead."], "approach": "contextmanager turns the generator into an object with __enter__ (run to the yield) and __exit__ (run the rest).", "keywords": "python contextlib contextmanager", "starter": "from contextlib import contextmanager\n\n\ndef recording(log):\n    # Write your code here\n    pass\n\n\nrecording = contextmanager(recording)\n", "solution": 'from contextlib import contextmanager\n\n\ndef recording(log):\n    log.append("start")\n    try:\n        yield\n    finally:\n        log.append("end")\n\n\nrecording = contextmanager(recording)\n', "tests": [{ "setup": 'log = []\nwith recording(log):\n    log.append("work")\n', "call": "log", "expect": "['start', 'work', 'end']" }] }], "23": [{ "id": "clamp_typed", "lesson": "typ_hints", "review": "py-params", "title": "Clamp with type hints", "level": "Easy", "kind": "function", "story": "Write clamp(value: int, low: int, high: int) -> int that returns value limited to the range low to high.", "hints": ["Type hints describe the types; Python does not check them when the code runs.", "return max(low, min(value, high))"], "approach": "min caps the value at high and max lifts it to low. The hints are documentation for people and tools.", "keywords": "python type hints", "starter": "def clamp(value: int, low: int, high: int) -> int:\n    # Write your code here\n    pass\n", "solution": "def clamp(value: int, low: int, high: int) -> int:\n    return max(low, min(value, high))\n", "tests": [{ "call": "clamp(5, 0, 10)", "expect": "5" }, { "call": "clamp(-3, 0, 10)", "expect": "0" }, { "call": "clamp(99, 0, 10)", "expect": "10" }] }, { "id": "describe_all", "lesson": "typ_protocol", "review": "py-duck", "title": "Anything describable", "level": "Medium", "kind": "function", "story": 'Describable is a Protocol with describe() -> str. Write describe_all(items) that returns "; " joined descriptions. Cat and Car do not inherit from Describable but still fit it.', "hints": ["A Protocol is checked by shape, not by inheritance.", '"; ".join(i.describe() for i in items)'], "approach": "Any object with the right method fits the Protocol, so the function works for both classes.", "keywords": "python typing protocol", "starter": 'from typing import Protocol\n\n\nclass Describable(Protocol):\n    def describe(self) -> str:\n        ...\n\n\nclass Cat:\n    def describe(self) -> str:\n        return "a cat"\n\n\nclass Car:\n    def describe(self) -> str:\n        return "a car"\n\n\ndef describe_all(items) -> str:\n    # Write your code here\n    pass\n', "solution": 'from typing import Protocol\n\n\nclass Describable(Protocol):\n    def describe(self) -> str:\n        ...\n\n\nclass Cat:\n    def describe(self) -> str:\n        return "a cat"\n\n\nclass Car:\n    def describe(self) -> str:\n        return "a car"\n\n\ndef describe_all(items) -> str:\n    return "; ".join(i.describe() for i in items)\n', "tests": [{ "call": "describe_all([Cat(), Car()])", "expect": "'a cat; a car'" }, { "call": "describe_all([])", "expect": "''" }] }, { "id": "valid_password", "lesson": "typ_assert", "review": "py-raise", "title": "Password rules", "level": "Medium", "kind": "function", "story": "Write is_valid_password(pw): True when pw has at least 8 characters and at least one digit. Then add a few assert lines under it that test your function.", "hints": ["any(ch.isdigit() for ch in pw) checks for a digit.", 'assert is_valid_password("abc12345") stays silent when it passes.'], "approach": "Each assert is a tiny test: it does nothing when true and stops the program when false.", "keywords": "python assert", "starter": "def is_valid_password(pw):\n    # Write your code here\n    pass\n", "solution": 'def is_valid_password(pw):\n    return len(pw) >= 8 and any(ch.isdigit() for ch in pw)\n\n\nassert is_valid_password("abc12345")\nassert not is_valid_password("short1")\nassert not is_valid_password("noDigitsHere")\n', "tests": [{ "call": 'is_valid_password("abc12345")', "expect": "True" }, { "call": 'is_valid_password("abcdefgh")', "expect": "False" }, { "call": 'is_valid_password("a1")', "expect": "False" }] }], "24": [{ "id": "parse_csv_line", "lesson": "des_srp", "review": "py-str-methods", "title": "One job: parse a line", "level": "Medium", "kind": "function", "story": 'Write parse_line(line) that turns a line like " ann , 30 , paris " into ["ann", "30", "paris"]. It only parses: no printing, no file reading.', "hints": ['line.split(",") splits on commas.', "strip() removes spaces at both ends of each part."], "approach": "A function with one job is easy to test and reuse. Reading files and printing belong elsewhere.", "keywords": "python split string by comma", "starter": "def parse_line(line):\n    # Write your code here\n    pass\n", "solution": 'def parse_line(line):\n    return [part.strip() for part in line.split(",")]\n', "tests": [{ "call": 'parse_line(" ann , 30 , paris ")', "expect": "['ann', '30', 'paris']" }, { "call": 'parse_line("a,b")', "expect": "['a', 'b']" }] }, { "id": "checkout_strategy", "lesson": "des_strategy", "review": "py-func-values", "title": "Swap the discount", "level": "Medium", "kind": "function", "story": "Write two discount functions, half_off(price) and ten_off(price) (10 off, never below 0), and checkout(price, discount) that applies whichever discount function it is given.", "hints": ["Functions can be passed around like any value.", "checkout just returns discount(price)."], "approach": "checkout does not know which discount it has; you can add new strategies without changing it.", "keywords": "python strategy pattern", "starter": "def half_off(price):\n    pass\n\n\ndef ten_off(price):\n    pass\n\n\ndef checkout(price, discount):\n    pass\n", "solution": "def half_off(price):\n    return price / 2\n\n\ndef ten_off(price):\n    return max(price - 10, 0)\n\n\ndef checkout(price, discount):\n    return discount(price)\n", "tests": [{ "call": "checkout(100, half_off)", "expect": "50.0" }, { "call": "checkout(100, ten_off)", "expect": "90" }, { "call": "checkout(4, ten_off)", "expect": "0" }] }, { "id": "shape_factory", "lesson": "des_factory", "review": "py-raise", "title": "A shape factory", "level": "Medium", "kind": "function", "story": 'Square and Circle are given. Write make_shape(kind, size) that returns a Square for "square", a Circle for "circle", and raises ValueError for anything else.', "hints": ["A dict from names to classes keeps the choice in one place.", "Look the class up, then call it with size."], "approach": "The factory is the one place that decides which class to build; callers only name what they want.", "keywords": "python factory method", "starter": "class Square:\n    def __init__(self, size):\n        self.size = size\n\n    def area(self):\n        return self.size * self.size\n\n\nclass Circle:\n    def __init__(self, size):\n        self.size = size\n\n    def area(self):\n        return round(3.14159 * self.size * self.size, 2)\n\n\ndef make_shape(kind, size):\n    # Write your code here\n    pass\n", "solution": 'class Square:\n    def __init__(self, size):\n        self.size = size\n\n    def area(self):\n        return self.size * self.size\n\n\nclass Circle:\n    def __init__(self, size):\n        self.size = size\n\n    def area(self):\n        return round(3.14159 * self.size * self.size, 2)\n\n\nSHAPES = {"square": Square, "circle": Circle}\n\n\ndef make_shape(kind, size):\n    if kind not in SHAPES:\n        raise ValueError(f"unknown shape: {kind}")\n    return SHAPES[kind](size)\n', "tests": [{ "call": 'make_shape("square", 3).area()', "expect": "9" }, { "call": 'make_shape("circle", 1).area()', "expect": "3.14" }, { "setup": 'try:\n    make_shape("blob", 1)\n    result = "made"\nexcept ValueError:\n    result = "refused"\n', "call": "result", "expect": "'refused'" }] }], "25": [{ "id": "linear_search", "lesson": "big_linear", "review": "py-linear-search", "title": "Linear search", "level": "Easy", "kind": "function", "story": "Write find_index(nums, target) that returns the index of the first target in nums, or -1. Do not use .index().", "hints": ["Check each position in turn.", "for i in range(len(nums)): if nums[i] == target: return i"], "approach": "Worst case it checks every item once: O(n) time, O(1) extra space.", "keywords": "linear search python", "starter": "def find_index(nums, target):\n    # Write your code here\n    pass\n", "solution": "def find_index(nums, target):\n    for i in range(len(nums)):\n        if nums[i] == target:\n            return i\n    return -1\n", "tests": [{ "call": "find_index([4, 2, 7], 7)", "expect": "2" }, { "call": "find_index([4, 2, 7], 5)", "expect": "-1" }, { "call": "find_index([], 1)", "expect": "-1" }] }, { "id": "binary_search", "lesson": "big_binary", "review": "py-binary-search", "title": "Binary search", "level": "Medium", "kind": "function", "story": "Write binary_search(nums, target) for a sorted list. Return the index of target or -1, halving the search range every step.", "hints": ["Keep lo and hi. Look at mid = (lo + hi) // 2.", "If nums[mid] < target, the answer is right of mid: lo = mid + 1."], "approach": "Each step throws away half of what is left: O(log n) time, O(1) space.", "keywords": "binary search python", "starter": "def binary_search(nums, target):\n    # Write your code here\n    pass\n", "solution": "def binary_search(nums, target):\n    lo, hi = 0, len(nums) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[mid] < target:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1\n", "tests": [{ "call": "binary_search([2, 5, 8, 12, 16], 12)", "expect": "3" }, { "call": "binary_search([2, 5, 8, 12, 16], 2)", "expect": "0" }, { "call": "binary_search([2, 5, 8, 12, 16], 7)", "expect": "-1" }, { "call": "binary_search([], 1)", "expect": "-1" }] }, { "id": "two_sum", "lesson": "big_nested", "review": "py-nested-for", "title": "Two sum", "level": "Medium", "kind": "function", "story": "Write two_sum(nums, target) that returns the indexes (i, j), i < j, of two numbers that add up to target, or None. Aim for one pass, not two nested loops.", "hints": ["For each number n, the partner you need is target - n.", "Store each number's index in a dict as you go, and check it before storing."], "approach": "The dict turns the inner search into one O(1) lookup: O(n) time instead of O(n^2), using O(n) space.", "keywords": "two sum problem", "starter": "def two_sum(nums, target):\n    # Write your code here\n    pass\n", "solution": "def two_sum(nums, target):\n    seen = {}\n    for j, n in enumerate(nums):\n        if target - n in seen:\n            return (seen[target - n], j)\n        seen[n] = j\n    return None\n", "tests": [{ "call": "two_sum([4, 9, 13, 6], 19)", "expect": "(2, 3)" }, { "call": "two_sum([5, 8, 3], 11)", "expect": "(1, 2)" }, { "call": "two_sum([1, 2], 7)", "expect": "None" }] }, { "id": "first_repeat", "lesson": "big_set", "review": "py-set", "title": "First repeated value", "level": "Medium", "kind": "function", "story": "Write first_repeat(nums) that returns the first value that appears for a second time while reading left to right, or None.", "hints": ['A set answers "have I seen this?" in O(1).', "Check before you add."], "approach": "Checking a list would make this O(n^2). A set keeps it O(n).", "keywords": "find first repeating element", "starter": "def first_repeat(nums):\n    # Write your code here\n    pass\n", "solution": "def first_repeat(nums):\n    seen = set()\n    for n in nums:\n        if n in seen:\n            return n\n        seen.add(n)\n    return None\n", "tests": [{ "call": "first_repeat([3, 1, 4, 1, 3])", "expect": "1" }, { "call": "first_repeat([1, 2, 3])", "expect": "None" }, { "call": "first_repeat([])", "expect": "None" }] }], "26": [{ "id": "bubble_sort", "lesson": "sort_bubble", "review": "py-bubble-sort", "title": "Bubble sort", "level": "Medium", "kind": "function", "story": "Write bubble_sort(nums) that returns a new list sorted smallest first, by repeatedly swapping neighbours that are out of order. Do not use sorted() or .sort().", "hints": ["Work on a copy: out = list(nums).", "Each full pass moves the biggest remaining item to the end. Stop early if a pass makes no swaps."], "approach": "O(n^2) comparisons in the worst case, but the early stop makes an already-sorted list O(n).", "keywords": "bubble sort python", "starter": "def bubble_sort(nums):\n    # Write your code here\n    pass\n", "solution": "def bubble_sort(nums):\n    out = list(nums)\n    n = len(out)\n    for end in range(n - 1, 0, -1):\n        swapped = False\n        for i in range(end):\n            if out[i] > out[i + 1]:\n                out[i], out[i + 1] = out[i + 1], out[i]\n                swapped = True\n        if not swapped:\n            break\n    return out\n", "tests": [{ "call": "bubble_sort([5, 1, 4, 2])", "expect": "[1, 2, 4, 5]" }, { "call": "bubble_sort([])", "expect": "[]" }, { "call": "bubble_sort([1, 2, 3])", "expect": "[1, 2, 3]" }] }, { "id": "insert_sorted", "lesson": "sort_insertion", "review": "dsa:insertion-sort", "title": "Insert into a sorted list", "level": "Easy", "kind": "function", "story": "nums is sorted. Write insert_sorted(nums, x) that returns a new sorted list with x added in the right place. Do not sort the whole list again.", "hints": ["Find the first position where the item is bigger than x.", "Return nums[:i] + [x] + nums[i:]."], "approach": "This is the inner step of insertion sort: one O(n) slide instead of an O(n log n) sort.", "keywords": "insertion sort python", "starter": "def insert_sorted(nums, x):\n    # Write your code here\n    pass\n", "solution": "def insert_sorted(nums, x):\n    i = 0\n    while i < len(nums) and nums[i] <= x:\n        i += 1\n    return nums[:i] + [x] + nums[i:]\n", "tests": [{ "call": "insert_sorted([1, 3, 5], 4)", "expect": "[1, 3, 4, 5]" }, { "call": "insert_sorted([], 2)", "expect": "[2]" }, { "call": "insert_sorted([1, 2], 9)", "expect": "[1, 2, 9]" }] }, { "id": "merge_sorted", "lesson": "sort_merge", "review": "dsa:merge-sort", "title": "Merge two sorted lists", "level": "Medium", "kind": "function", "story": "Write merge(a, b) that merges two sorted lists into one sorted list, walking both lists once.", "hints": ["Keep a position in each list and take the smaller front item each time.", "When one list runs out, add the rest of the other."], "approach": "Each item is looked at once: O(len(a) + len(b)). This is the merge step of merge sort.", "keywords": "merge two sorted arrays", "starter": "def merge(a, b):\n    # Write your code here\n    pass\n", "solution": "def merge(a, b):\n    i = j = 0\n    out = []\n    while i < len(a) and j < len(b):\n        if a[i] <= b[j]:\n            out.append(a[i])\n            i += 1\n        else:\n            out.append(b[j])\n            j += 1\n    return out + a[i:] + b[j:]\n", "tests": [{ "call": "merge([1, 4, 9], [2, 3, 10])", "expect": "[1, 2, 3, 4, 9, 10]" }, { "call": "merge([], [1])", "expect": "[1]" }, { "call": "merge([5], [])", "expect": "[5]" }] }, { "id": "sort_people", "lesson": "sort_key", "review": "py-sorted-key", "title": "Sort by two keys", "level": "Medium", "kind": "function", "story": "people is a list of (name, age) tuples. Write sort_people(people) that returns them sorted by age, youngest first, and by name for people of the same age.", "hints": ["key can return a tuple: Python compares the first part, then the second.", "sorted(people, key=lambda p: (p[1], p[0]))"], "approach": "Tuples compare item by item, so (age, name) sorts by age first and breaks ties by name.", "keywords": "python sort list of tuples", "starter": "def sort_people(people):\n    # Write your code here\n    pass\n", "solution": "def sort_people(people):\n    return sorted(people, key=lambda p: (p[1], p[0]))\n", "tests": [{ "call": 'sort_people([("cy", 30), ("ann", 25), ("bo", 30)])', "expect": "[('ann', 25), ('bo', 30), ('cy', 30)]" }, { "call": "sort_people([])", "expect": "[]" }] }], "27": [{ "id": "balanced", "lesson": "ds_stack", "review": "py-stack-ds", "title": "Balanced brackets", "level": "Medium", "kind": "function", "story": "Write is_balanced(text) that returns True if every (, [ and { in text is closed by the matching bracket in the right order.", "hints": ["Push each opening bracket onto a stack.", "On a closing bracket, the top of the stack must be its partner. At the end the stack must be empty."], "approach": "The last bracket opened must be the first closed, which is exactly what a stack gives you. O(n) time.", "keywords": "check for balanced parentheses", "starter": "def is_balanced(text):\n    # Write your code here\n    pass\n", "solution": 'def is_balanced(text):\n    pairs = {")": "(", "]": "[", "}": "{"}\n    stack = []\n    for ch in text:\n        if ch in "([{":\n            stack.append(ch)\n        elif ch in pairs:\n            if not stack or stack.pop() != pairs[ch]:\n                return False\n    return not stack\n', "tests": [{ "call": 'is_balanced("([]{})")', "expect": "True" }, { "call": 'is_balanced("([)]")', "expect": "False" }, { "call": 'is_balanced("((")', "expect": "False" }, { "call": 'is_balanced("")', "expect": "True" }] }, { "id": "reverse_linked", "lesson": "ds_linked", "review": "dsa:linked-list", "title": "Reverse a linked list", "level": "Medium", "kind": "function", "story": "Node, build and to_list are given. Write reverse(head) that reverses the linked list by changing the next links, and returns the new head.", "hints": ["Walk the list keeping prev (starts as None) and current.", "For each node: save next, point it at prev, then move prev and current forward."], "approach": "Each node's arrow is flipped once: O(n) time and O(1) extra space.", "keywords": "reverse a linked list", "starter": "class Node:\n    def __init__(self, value, next=None):\n        self.value = value\n        self.next = next\n\n\ndef build(values):\n    head = None\n    for v in reversed(values):\n        head = Node(v, head)\n    return head\n\n\ndef to_list(head):\n    out = []\n    while head is not None:\n        out.append(head.value)\n        head = head.next\n    return out\n\n\ndef reverse(head):\n    # Write your code here\n    pass\n", "solution": "class Node:\n    def __init__(self, value, next=None):\n        self.value = value\n        self.next = next\n\n\ndef build(values):\n    head = None\n    for v in reversed(values):\n        head = Node(v, head)\n    return head\n\n\ndef to_list(head):\n    out = []\n    while head is not None:\n        out.append(head.value)\n        head = head.next\n    return out\n\n\ndef reverse(head):\n    prev = None\n    while head is not None:\n        nxt = head.next\n        head.next = prev\n        prev = head\n        head = nxt\n    return prev\n", "tests": [{ "call": "to_list(reverse(build([1, 2, 3])))", "expect": "[3, 2, 1]" }, { "call": "to_list(reverse(build([])))", "expect": "[]" }, { "call": "to_list(reverse(build([7])))", "expect": "[7]" }] }, { "id": "bst_insert", "lesson": "ds_bst", "review": "dsa:bst", "title": "Insert into a BST", "level": "Medium", "kind": "function", "story": "TreeNode and inorder are given. Write insert(root, value) that adds value to the binary search tree and returns the root. Smaller values go left, others go right.", "hints": ["If root is None, the new node is the root.", "Otherwise recurse into the left or right subtree and attach the result."], "approach": "Each step goes one level down, so insert is O(height): O(log n) for a balanced tree.", "keywords": "binary search tree insertion", "starter": "class TreeNode:\n    def __init__(self, value):\n        self.value = value\n        self.left = None\n        self.right = None\n\n\ndef inorder(node):\n    if node is None:\n        return []\n    return inorder(node.left) + [node.value] + inorder(node.right)\n\n\ndef insert(root, value):\n    # Write your code here\n    pass\n", "solution": "class TreeNode:\n    def __init__(self, value):\n        self.value = value\n        self.left = None\n        self.right = None\n\n\ndef inorder(node):\n    if node is None:\n        return []\n    return inorder(node.left) + [node.value] + inorder(node.right)\n\n\ndef insert(root, value):\n    if root is None:\n        return TreeNode(value)\n    if value < root.value:\n        root.left = insert(root.left, value)\n    else:\n        root.right = insert(root.right, value)\n    return root\n", "tests": [{ "setup": "root = None\nfor v in [5, 2, 8, 1, 9]:\n    root = insert(root, v)\n", "call": "inorder(root)", "expect": "[1, 2, 5, 8, 9]" }, { "setup": "root = insert(None, 3)\n", "call": "(root.value, root.left, root.right)", "expect": "(3, None, None)" }] }, { "id": "k_smallest", "lesson": "ds_heap", "review": "dsa:top-k", "title": "K smallest numbers", "level": "Medium", "kind": "function", "story": "Write k_smallest(nums, k) that returns the k smallest numbers in increasing order, using the heapq module.", "hints": ["heapq.heapify turns a list into a heap in O(n).", "heapq.heappop takes out the smallest item each time."], "approach": "heapify is O(n) and each pop is O(log n), so this is O(n + k log n).", "keywords": "k smallest elements heap", "starter": "import heapq\n\n\ndef k_smallest(nums, k):\n    # Write your code here\n    pass\n", "solution": "import heapq\n\n\ndef k_smallest(nums, k):\n    heap = list(nums)\n    heapq.heapify(heap)\n    return [heapq.heappop(heap) for _ in range(min(k, len(heap)))]\n", "tests": [{ "call": "k_smallest([5, 1, 9, 3, 7], 3)", "expect": "[1, 3, 5]" }, { "call": "k_smallest([4], 2)", "expect": "[4]" }, { "call": "k_smallest([], 1)", "expect": "[]" }] }], "28": [{ "id": "climb_stairs", "lesson": "dp_fib_calls", "review": "py-fib", "title": "Climbing stairs", "level": "Medium", "kind": "function", "story": "You can climb 1 or 2 steps at a time. Write climb(n) that returns how many different ways there are to reach step n. It must be fast for n = 40.", "hints": ["The last move was 1 step or 2 steps: ways(n) = ways(n - 1) + ways(n - 2).", "Plain recursion repeats work. Keep just the last two answers in a loop."], "approach": "Each answer needs only the two before it, so a loop is O(n) time and O(1) space, versus O(2^n) for plain recursion.", "keywords": "climbing stairs problem", "starter": "def climb(n):\n    # Write your code here\n    pass\n", "solution": "def climb(n):\n    a, b = 1, 1\n    for _ in range(n):\n        a, b = b, a + b\n    return a\n", "tests": [{ "call": "climb(1)", "expect": "1" }, { "call": "climb(3)", "expect": "3" }, { "call": "climb(5)", "expect": "8" }, { "call": "climb(40)", "expect": "165580141" }] }, { "id": "fib_memo", "lesson": "dp_memo", "review": "py-memo", "title": "Fibonacci with memo", "level": "Medium", "kind": "function", "story": "Write fib(n) recursively (fib(0) = 0, fib(1) = 1), but remember answers in a dict so fib(60) is instant.", "hints": ["Pass a dict memo along, or keep one outside the function.", "Before working anything out, check if n is already in memo."], "approach": "Each n is worked out once, so the call tree shrinks from O(2^n) to O(n).", "keywords": "fibonacci memoization", "starter": "def fib(n):\n    if n < 2:\n        return n\n    return fib(n - 1) + fib(n - 2)\n", "solution": "def fib(n, memo=None):\n    if memo is None:\n        memo = {}\n    if n < 2:\n        return n\n    if n not in memo:\n        memo[n] = fib(n - 1, memo) + fib(n - 2, memo)\n    return memo[n]\n", "tests": [{ "call": "fib(0)", "expect": "0" }, { "call": "fib(10)", "expect": "55" }, { "call": "fib(60)", "expect": "1548008755920" }] }, { "id": "min_coins", "lesson": "dp_table", "review": "dsa:dp-coins", "title": "Fewest coins", "level": "Hard", "kind": "function", "story": "Write min_coins(coins, amount) that returns the fewest coins that add up to amount, using any coin as many times as you like, or -1 if it cannot be done.", "hints": ["Build a table best[0..amount], where best[0] = 0.", "For each amount a, try every coin c <= a: best[a] = min(best[a], best[a - c] + 1)."], "approach": "The table is filled from small amounts up, so each answer reuses smaller ones: O(amount x coins) time.", "keywords": "coin change problem", "starter": "def min_coins(coins, amount):\n    # Write your code here\n    pass\n", "solution": "def min_coins(coins, amount):\n    INF = amount + 1\n    best = [0] + [INF] * amount\n    for a in range(1, amount + 1):\n        for c in coins:\n            if c <= a and best[a - c] + 1 < best[a]:\n                best[a] = best[a - c] + 1\n    return best[amount] if best[amount] != INF else -1\n", "tests": [{ "call": "min_coins([1, 4, 6], 12)", "expect": "2" }, { "call": "min_coins([4], 7)", "expect": "-1" }, { "call": "min_coins([3], 0)", "expect": "0" }, { "call": "min_coins([3, 7], 13)", "expect": "3" }] }], "29": [{ "id": "make_grid", "lesson": "got_grid", "review": "py-list-2d", "title": "Independent rows", "level": "Medium", "kind": "function", "story": "make_grid(rows, cols) should return a grid of zeros where every row is its own list. Right now changing one cell changes every row. Fix it.", "hints": ["[[0] * cols] * rows repeats one row object.", "Make a new row each time: [[0] * cols for _ in range(rows)]."], "approach": "The comprehension runs [0] * cols once per row, giving separate lists.", "keywords": "python create 2d list", "starter": "def make_grid(rows, cols):\n    return [[0] * cols] * rows\n", "solution": "def make_grid(rows, cols):\n    return [[0] * cols for _ in range(rows)]\n", "tests": [{ "setup": "g = make_grid(2, 3)\ng[0][0] = 1\n", "call": "g", "expect": "[[1, 0, 0], [0, 0, 0]]" }, { "setup": "g = make_grid(0, 3)\n", "call": "g", "expect": "[]" }] }, { "id": "make_adders", "lesson": "got_lambda_loop", "review": "py-closure", "title": "Adders that remember", "level": "Hard", "kind": "function", "story": "make_adders(n) should return n functions where the i-th one adds i to its argument. Right now every function adds n - 1. Fix it.", "hints": ["A lambda looks i up when it is called, after the loop has finished.", "Freeze the current value with a default: lambda x, i=i: x + i."], "approach": "Default values are worked out when the lambda is made, so each one keeps its own i.", "keywords": "python lambda in loop", "starter": "def make_adders(n):\n    return [lambda x: x + i for i in range(n)]\n", "solution": "def make_adders(n):\n    return [lambda x, i=i: x + i for i in range(n)]\n", "tests": [{ "call": "[f(10) for f in make_adders(3)]", "expect": "[10, 11, 12]" }, { "call": "len(make_adders(0))", "expect": "0" }] }, { "id": "remove_evens", "lesson": "got_remove_loop", "review": "py-list-remove", "title": "Remove while looping", "level": "Medium", "kind": "function", "story": "remove_evens(nums) should remove every even number from the list, changing it in place. Right now it skips some. Fix it.", "hints": ["Removing an item shifts the rest left, so the loop skips the next one.", "Build the kept items first, then nums[:] = kept."], "approach": "Never change a list's length while looping over it. Replace its contents in one step instead.", "keywords": "python remove items from list while iterating", "starter": "def remove_evens(nums):\n    for n in nums:\n        if n % 2 == 0:\n            nums.remove(n)\n", "solution": "def remove_evens(nums):\n    nums[:] = [n for n in nums if n % 2 != 0]\n", "tests": [{ "setup": "a = [2, 4, 6, 1]\nremove_evens(a)\n", "call": "a", "expect": "[1]" }, { "setup": "a = [1, 2, 3, 4]\nremove_evens(a)\n", "call": "a", "expect": "[1, 3]" }, { "setup": "a = []\nremove_evens(a)\n", "call": "a", "expect": "[]" }] }, { "id": "display_name", "lesson": "got_and_or", "review": "py-logic", "title": "Default name with or", "level": "Easy", "kind": "function", "story": 'display_name(name) should return the name, or "Guest" when the name is empty. The current version uses and, which gives the wrong value. Fix it.', "hints": ["and returns the first falsy value, or the last value.", 'or returns the first truthy value: name or "Guest".'], "approach": 'An empty string is falsy, so or moves on to "Guest"; a real name is truthy and is returned as it is.', "keywords": "python and or operators", "starter": 'def display_name(name):\n    return name and "Guest"\n', "solution": 'def display_name(name):\n    return name or "Guest"\n', "tests": [{ "call": 'display_name("Ann")', "expect": "'Ann'" }, { "call": 'display_name("")', "expect": "'Guest'" }] }] };

// src/js/08-trace-lessons.js
var BUILT = { py: Object.assign({ "05": LISTS_ORDER }, PY_TOPIC_LESSONS), java: { "13": ["alias"] } };
function topicOf(lg, id) {
  const B = BUILT[lg];
  return Object.keys(B).find((n) => B[n].includes(id));
}
var tl = { id: null, trace: null, k: 0, answers: {}, variant: 0, cache: {} };
var lessonId = "alias";
function setLessonId(id) {
  lessonId = id;
}
function tlCode() {
  const L0 = TL_LESSONS[tl.id], v = L0.variants[tl.variant];
  return v.from ? L0.code.replace(v.from, v.to) : L0.code;
}
function tlVariant() {
  return TL_LESSONS[tl.id].variants[tl.variant];
}
function tlOrigLine(ln) {
  const a = TL_LESSONS[tl.id].code.split("\n"), b = tlCode().split("\n");
  if (a.length === b.length) return ln;
  const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i2 = n - 1; i2 >= 0; i2--) for (let j2 = m - 1; j2 >= 0; j2--) D[i2][j2] = a[i2] === b[j2] ? D[i2 + 1][j2 + 1] + 1 : Math.max(D[i2 + 1][j2], D[i2][j2 + 1]);
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      if (j === ln - 1) return i + 1;
      i++;
      j++;
    } else if (D[i + 1][j] >= D[i][j + 1]) i++;
    else {
      if (j === ln - 1) return ln;
      j++;
    }
  }
  return ln;
}
function tlPredIdx() {
  const P = TL_LESSONS[tl.id].predict, T2 = tl.trace;
  if (!T2) return -1;
  const pl = tlVariant().pline || P.line;
  return T2.steps.findIndex((st) => !st.error && !st.done && tlOrigLine(st.line) === pl);
}
function tlActual() {
  const P = TL_LESSONS[tl.id].predict, T2 = tl.trace, v = tlVariant();
  const j = tlPredIdx();
  if (j < 0) return null;
  const d = T2.steps[j].frames.length, ln = T2.steps[j].line;
  let after = null;
  for (let i = j + 1; i < T2.steps.length; i++) {
    const st = T2.steps[i];
    if (st.error || st.done || st.frames.length <= d && st.line !== ln) {
      after = st;
      break;
    }
  }
  if (!after) return null;
  if (after.error) return "An error";
  const opts = tlOpts(), ok = v.ok || P.ok;
  if (P.target.out) {
    let before = T2.steps[j].out;
    let txt2 = after.out.startsWith(before) ? after.out.slice(before.length).trim() : after.out.trim();
    if (P.target.first) txt2 = txt2.split("\n")[0];
    const hit = opts.find((o) => o === txt2 || o === "Print " + txt2 || o === "It prints " + txt2);
    return hit || ok || txt2;
  }
  const val = (() => {
    for (let dd = after.frames.length - 1; dd >= 0; dd--) {
      const e = after.frames[dd].vars.find(([n]) => n === P.target.v);
      if (e) return e[1];
    }
    return null;
  })();
  if (!val) return null;
  const txt = val.p !== void 0 ? val.p : objTxt(after.heap[val.r], after.heap);
  return opts.includes(txt) ? txt : ok || txt;
}
function tlOpts() {
  const L0 = TL_LESSONS[tl.id], v = L0.variants[tl.variant];
  return v.opts || L0.predict.opts;
}
function tlTotal() {
  return tl.trace ? tl.trace.steps.length + 1 : 1;
}
async function openTL(id) {
  lessonId = id;
  tl.id = id;
  tl.k = 0;
  tl.variant = 0;
  tl.answers = {};
  $3("#canvas").hidden = true;
  $3("#tl").hidden = false;
  $3(".lesson-title").textContent = TL_LESSONS[id].title;
  $3("#explain").innerHTML = `<div class="meta"><span>Loading the Python runner…</span></div>`;
  await tlRetrace();
}
async function tlRetrace() {
  const code = tlCode();
  try {
    tl.trace = tl.cache[code] || (tl.cache[code] = await tracePy(code, []));
  } catch (e) {
    $3("#explain").innerHTML = `<div class="errbox">${esc4(e.message || String(e))}</div>`;
    return;
  }
  tl.k = Math.min(tl.k, tlTotal() - 1);
  renderTL();
}
function tlPredictHere() {
  return tl.trace && tl.k < tl.trace.steps.length && tl.k === tlPredIdx();
}
function tlCanAdvance() {
  const n = tl.trace.steps.length;
  if (tl.k === n) return tl.answers["check"] !== void 0;
  if (tlPredictHere()) return tl.answers[tl.variant] !== void 0;
  return true;
}
function renderTL() {
  const L0 = TL_LESSONS[tl.id], T2 = tl.trace, n = T2.steps.length, k = tl.k;
  const isRecap = k === n;
  const idx = Math.min(k, n - 1);
  const cur = T2.steps[idx];
  const ran = k > 0 && !isRecap ? T2.steps[k - 1].line : null;
  const ranLine = cur.error ? cur.line : ran;
  const vbar = L0.variants.length < 2 ? "" : `<div class="tl-bar"><span class="tl-lbl">Try another input:</span>` + L0.variants.map((v, i) => `<button class="chip" data-var="${i}" aria-pressed="${i === tl.variant}">${esc4(v.label)}</button>`).join("") + `</div>`;
  let ov = "";
  if (ranLine && !isRecap) ov += `<span class="op"><b>Line ${ranLine}</b>${esc4((T2.src[ranLine - 1] || "").trim())}</span>`;
  else if (k === 0) ov += `<span class="op"><b>Ready</b>nothing has run yet</span>`;
  $3("#tl-top").innerHTML = vbar + `<div class="overlay tl-ov">${ov}</div>`;
  $3("#tl-top").querySelectorAll("[data-var]").forEach((b) => b.onclick = () => {
    tl.variant = +b.dataset.var;
    tl.k = 1;
    tlRetrace();
  });
  if (isRecap) {
    renderMemInto($3("#tl-mem"), T2, n - 1);
  } else if (k === 0) {
    $3("#tl-mem").innerHTML = `<div class="pv-empty">Nothing has run yet. Press <b>${esc4(tlNextLabel())}</b> to run line 1.</div>`;
  } else renderMemInto($3("#tl-mem"), T2, idx);
  const out = isRecap ? T2.steps[n - 1].out : cur.out, pout = k > 1 && !isRecap ? T2.steps[k - 1].out : isRecap ? out : "";
  const showOut = k === 0 ? "" : out;
  let ohtml = esc4(pout.length <= showOut.length && showOut.startsWith(pout) && !isRecap ? pout : showOut);
  if (!isRecap && showOut.length > pout.length && showOut.startsWith(pout)) ohtml += `<span class="new">${esc4(showOut.slice(pout.length))}</span>`;
  if (cur.error && k > 0) ohtml += `<span style="color:var(--bad)">${esc4(cur.errorType || "Error")}: ${esc4(cur.error.replace(/^\w+:\s*/, ""))}</span>`;
  $3("#tl-out").innerHTML = ohtml || '<span style="color:var(--muted)">(nothing printed yet)</span>';
  const ex = $3("#explain");
  let h = `<div class="meta"><span>Step ${k + 1} of ${tlTotal()}</span><span class="phase">${tl.variant ? "Input: " + esc4(L0.variants[tl.variant].label) : "Python · " + esc4(L0.topic || "Lists")}</span></div>`;
  if (k === 0) {
    h += `<h2 class="step-title">Read the program</h2><div class="body"><p>${esc4(L0.title)} Run this program one line at a time and watch each name and object change.</p></div>`;
    h += `<div class="watch"><b>Watch</b><span>The code panel, with line numbers. The canvas fills in as each line runs.</span></div>`;
  } else if (isRecap) {
    h += `<h2 class="step-title">What you learned</h2><div class="body"><p>${esc4(L0.recap)}</p></div>`;
    const C = L0.check, a = tl.answers["check"];
    h += `<div class="pred"><div class="pred-q">One more, with new code. Predict before you finish:</div><pre>${hl2(C.code)}</pre><div class="pred-q">${esc4(C.q)}</div><div class="opts">` + C.opts.map((o, i) => `<button class="opt${a === void 0 ? "" : i === C.right ? " right" : i === a ? " wrong" : ""}" data-copt="${i}" aria-pressed="${a === i}">${esc4(o)}</button>`).join("") + `</div>` + (a !== void 0 ? `<div class="fb ${a === C.right ? "right" : "wrong"}">${esc4(C.fb[a])}</div>` : "") + `</div>`;
  } else {
    const fr = T2.steps[k - 1] && T2.steps[k - 1].frames;
    const inFn = fr && fr.length > 1 ? fr[fr.length - 1].name : null;
    const A = L0.lines[tlOrigLine(ranLine)] || { t: inFn ? "Line " + ranLine + ", inside " + inFn : "Line " + ranLine, b: "", look: "" };
    h += `<h2 class="step-title">${esc4(A.t)}</h2><div class="body"><p>${esc4(A.b)}</p></div>`;
    if (A.look) h += `<div class="watch"><b>Watch</b><span>${esc4(A.look)}</span></div>`;
    const exs = explainStep(T2, idx);
    h += `<div class="did"><div class="did-h">What Python did</div><ul class="happen">` + exs.items.map((it) => `<li class="k-${it.k}"><span>${it.h}</span></li>`).join("") + `</ul></div>`;
  }
  if (!isRecap && tlPredictHere()) {
    const P = L0.predict, opts = tlOpts(), a = tl.answers[tl.variant], actual = tlActual();
    const right = opts.indexOf(actual);
    h += `<div class="pred"><div class="pred-q">Predict: ${esc4(L0.variants[tl.variant].q || P.q.replace(/insert\(0,/, L0.variants[tl.variant].to || "insert(0,"))}</div><div class="opts">` + opts.map((o, i) => `<button class="opt${a === void 0 ? "" : i === right ? " right" : i === a ? " wrong" : ""}" data-opt="${i}" aria-pressed="${a === i}">${esc4(o)}</button>`).join("") + `</div>`;
    if (a !== void 0) {
      const ok = a === right;
      const chosen = opts[a];
      if (actual === null || right < 0) console.warn("predict mismatch", tl.id, actual);
      const msg = ok ? "Right. Step forward to watch it happen." : tl.variant === 0 && P.fb[chosen] || `Not quite. The answer is ${actual}. Step forward and watch the line run.`;
      h += `<div class="fb ${ok ? "right" : "wrong"}">${esc4(msg)}</div>`;
    }
    h += `</div>`;
  }
  const can = tlCanAdvance();
  h += `<div class="controls">
    <button class="icon-btn" id="b-back" aria-label="Back one step" title="Back (←)" ${k === 0 ? "disabled" : ""}>${ICON.back}</button>
    <button class="icon-btn" id="b-replay" aria-label="Replay this step" title="Replay (R)">${ICON.replay}</button>
    <button class="next" id="b-next" ${can ? "" : "disabled"}>${esc4(tlNextLabel())} <span class="arrow">→</span></button>
  </div>`;
  h += can ? `<div class="keys"><kbd>→</kbd> next · <kbd>←</kbd> back · <kbd>R</kbd> replay</div>` : `<div class="keys">Pick an answer to continue.</div>`;
  if (isRecap && PROB_BY_LESSON[tl.id]) h += `<div class="tl-prac"><span>Practice it: <b>${esc4(PROB_BY_LESSON[tl.id].title)}</b></span><button class="btn primary" id="tl-problem">Solve it here</button></div>`;
  if (isRecap) h += `<button class="btn" id="tl-practice" style="align-self:flex-start">Try this code</button>`;
  ex.innerHTML = h;
  ex.querySelector("#b-back").onclick = () => tlGo(tl.k - 1);
  ex.querySelector("#b-replay").onclick = () => renderTL();
  ex.querySelector("#b-next").onclick = tlNext;
  ex.querySelectorAll("[data-opt]").forEach((b) => b.onclick = () => {
    tl.answers[tl.variant] = +b.dataset.opt;
    renderTL();
    const nb = $3("#b-next");
    nb && nb.focus();
  });
  ex.querySelectorAll("[data-copt]").forEach((b) => b.onclick = () => {
    tl.answers["check"] = +b.dataset.copt;
    renderTL();
    const nb = $3("#b-next");
    nb && nb.focus();
  });
  const tq = ex.querySelector("#tl-problem");
  if (tq) tq.onclick = () => tryOpen({ prob: PROB_BY_LESSON[tl.id].id });
  const tp = ex.querySelector("#tl-practice");
  if (tp) tp.onclick = () => tryOpen({ code: tlCode(), title: "Lesson: " + TL_LESSONS[tl.id].title, sel: { kind: "lesson", id: tl.id } });
  $3("#dots").innerHTML = Array.from({ length: tlTotal() }, (_, i) => `<button class="dot${i < k ? " seen" : ""}${i === k ? " now" : ""}" aria-label="Step ${i + 1}" data-i="${i}"></button>`).join("");
  $3("#dots").querySelectorAll(".dot").forEach((d) => d.onclick = () => tlGo(+d.dataset.i));
  renderTLCode(ranLine, isRecap);
}
function tlNextLabel() {
  const T2 = tl.trace;
  if (!T2) return "Next";
  const n = T2.steps.length, k = tl.k;
  if (k === n) return finishLabel(tl.id);
  const nxt = T2.steps[k];
  if (nxt.done || nxt.error) return "See what you learned";
  return "Run line " + nxt.line;
}
function tlGo(i) {
  if (!tl.trace) return;
  tl.k = Math.max(0, Math.min(tlTotal() - 1, i));
  renderTL();
}
function tlNext() {
  if (!tlCanAdvance()) return;
  if (tl.k === tl.trace.steps.length) return finishLesson(tl.id);
  tlGo(tl.k + 1);
}
function tlPseudo(L0) {
  const lines = L0.code.replace(/\n$/, "").split("\n");
  if (L0.pseudo.length === lines.length) return L0.pseudo;
  const items = L0.pseudo.filter((p) => p !== "(blank)");
  let k = 0;
  return lines.map((l) => l.trim() ? items[k++] || "" : "(blank)");
}
function renderTLCode(ranLine, isRecap) {
  const L0 = TL_LESSONS[tl.id], T2 = tl.trace, k = tl.k;
  const nextLine = !isRecap && k < T2.steps.length ? T2.steps[k].line : null;
  $3("#v-code").innerHTML = `<pre class="code">` + T2.src.filter((t, i) => i < T2.src.length - 1 || t.trim()).map((t, i) => {
    const ln = i + 1, active = ln === ranLine, isNext = ln === nextLine;
    const err = active && T2.steps[Math.min(k, T2.steps.length - 1)].error;
    return `<div class="ln${active ? err ? " err" : " active" : ""}${isNext ? " upnext" : ""}"${active ? ' aria-current="true"' : ""}><span class="n">${ln}</span><span>${hl2(t) || " "}</span><span class="edited">${isNext ? "next" : ""}</span></div>`;
  }).join("") + `</pre><p class="vnote">Blue: the line that just ran. Outlined: the line that runs next.</p>`;
  $3("#v-pseudo").innerHTML = `<ol class="pseudo">` + tlPseudo(L0).map((t, i) => `<li class="${ranLine && i + 1 === tlOrigLine(ranLine) ? "active" : ""}">${esc4(t)}</li>`).join("") + `</ol>`;
  const straight = T2.steps.every((st, i) => st.frames.length === 1 && (i === 0 || st.line >= T2.steps[i - 1].line || st.done || st.error));
  const ranSet = new Set(T2.steps.map((st) => st.line));
  const straightAll = straight && ranSet.size === T2.steps.filter((st) => !st.done && !st.error).length && T2.src.every((t, i) => !t.trim() || ranSet.has(i + 1) || T2.steps[T2.steps.length - 1].error);
  if (straight && straightAll) {
    const lines = T2.src.map((t, i) => ({ t: t.trim(), n: i + 1 })).filter((x) => x.t);
    const H = 60 + lines.length * 56 + 40;
    let f = `<svg class="diagram" viewBox="0 0 340 ${H}" role="img" aria-label="Flowchart"><defs><marker id="fa2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="fmark" d="M0,0 L10,5 L0,10 z"/></marker></defs>`;
    f += fbox("s", 170, 22, 90, 28, "Start", k === 0, "term-n");
    lines.forEach((x, i) => {
      const y = 76 + i * 56;
      f += `<path class="fedge" d="M170,${y - 40} L170,${y - 20}" marker-end="url(#fa2)"/>` + fbox("", 170, y, 290, 36, short(x.t, 38), x.n === ranLine);
    });
    const ye = 76 + lines.length * 56;
    const ended = isRecap || T2.steps[Math.min(k, T2.steps.length - 1)].done && k > 0;
    const stopped = T2.steps[T2.steps.length - 1].error && (isRecap || k === T2.steps.length - 1);
    f += `<path class="fedge" d="M170,${ye - 40} L170,${ye - 20}" marker-end="url(#fa2)"/>` + fbox("e", 170, ye - 4, stopped ? 150 : 90, 28, stopped ? "Stopped by error" : "End", ended || stopped, "term-n");
    $3("#v-flow").innerHTML = f + `</svg><p class="vnote">This program runs straight down. There are no branches or loops${stopped ? ", but an error can stop it early" : ""}.</p>`;
  } else {
    const upto = isRecap ? T2.steps.length : k;
    const path = [];
    for (let i = 0; i < upto; i++) {
      const st = T2.steps[i];
      if (st.done) continue;
      path.push({ ln: st.line, d: st.frames.length - 1, fn: st.frames[st.frames.length - 1].name, err: !!st.error });
    }
    const show = path.slice(-14), skipped = path.length - show.length;
    const rowH = 40, H = 44 + show.length * rowH + 30;
    let f = `<svg class="diagram" viewBox="0 0 340 ${H}" role="img" aria-label="Execution path: the lines run so far"><defs><marker id="fa2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path class="fmark" d="M0,0 L10,5 L0,10 z"/></marker></defs>`;
    f += fbox("s", 60, 20, 90, 26, skipped ? "… " + skipped + " earlier" : "Start", k === 0, "term-n");
    let px = 30, py = 33;
    show.forEach((r, i) => {
      const x = 16 + r.d * 26, w = 320 - x, y = 44 + i * rowH, top = y + rowH / 2 - 15;
      f += `<path class="fedge" d="M${px},${py} L${x + 14},${top - 1}" marker-end="url(#fa2)"/>`;
      const last = i === show.length - 1 && !isRecap;
      const label = short(r.ln + "  " + (T2.src[r.ln - 1] || "").trim(), Math.floor((w - 20) / 7.2) - (r.d ? Math.min(14, r.fn.length) : 0));
      f += `<g class="fnode path-n${last ? " active" : ""}${r.err ? " err-n" : ""}"><rect x="${x}" y="${top}" width="${w}" height="30" rx="7"/><text x="${x + 10}" y="${top + 15}">${esc4(label)}</text>${r.d ? `<text class="fn-tag" x="${x + w - 8}" y="${top + 15}">${esc4(short(r.fn, 14))}</text>` : ""}</g>`;
      px = x + 14;
      py = top + 30;
    });
    $3("#v-flow").innerHTML = f + `</svg><p class="vnote">The path Python has taken so far. Each box is one line it ran. Boxes move right when a function or method is called, and back left when it returns.</p>`;
  }
  $3("#v-dec").innerHTML = L0.dec ? `<p class="vnote" style="font-size:14px;color:var(--ink)">${esc4(L0.dec)}</p>` : `<p class="vnote" style="font-size:14px;color:var(--ink)">This lesson has no decisions: each line runs once, top to bottom.</p>${L0.topic ? "" : '<p class="vnote">The question to ask at each line is "which slot?". Read the index, count from 0 (or back from the end for a negative index), and check that the slot exists.</p>'}`;
}

// src/js/03-outline-nav.js
import { Auth } from "lr-shell";
import { goHome } from "lr-shell";
function trophyKey(lg, id) {
  return "cs.trophy." + lg + "." + (id && id !== "alias" ? id : LESSON_ID);
}
function hasTrophy(lg, id) {
  return store.get(trophyKey(lg, id)) === "1";
}
function inTopicOrder(o) {
  return Object.keys(o).sort().map((k) => o[k]);
}
var ALL_LESSONS = { get py() {
  return [].concat(...inTopicOrder(BUILT.py));
}, get java() {
  return [].concat(...inTopicOrder(BUILT.java));
} };
function lessonTitle(id) {
  return id === "alias" ? "Why did both lists change?" : TL_LESSONS[id].title;
}
var openTopics = { py: /* @__PURE__ */ new Set(), java: /* @__PURE__ */ new Set() };
function renderOutline() {
  const C = CURRICULUM[lang2], B = BUILT[lang2], curT = topicOf(lang2, lessonId);
  if (curT) openTopics[lang2].add(curT);
  let h = `<h3>${esc5(L[lang2].name)} course</h3>`, lvl = null;
  C.forEach((t) => {
    if (t.level !== lvl) {
      lvl = t.level;
      const nT = C.filter((x) => x.level === lvl);
      const nb = nT.reduce((c, x) => c + (B[x.n] || []).length, 0);
      h += `<div class="level"><span>${esc5(lvl.replace(/^Level \d+: /, ""))}</span><span class="lvl-n">${nb ? nb + (nb === 1 ? " lesson" : " lessons") : "coming soon"}</span></div>`;
    }
    const built = (B[t.n] || []).map((id) => ({ lesson: id, title: lessonTitle(id) }));
    const subs = built.concat(t.subs.slice(built.length));
    const total = subs.length, done = built.filter((s) => hasTrophy(lang2, s.lesson)).length;
    const open = openTopics[lang2].has(t.n);
    h += `<div class="topic${built.length ? "" : " later"}"><button class="topic-btn" aria-expanded="${open}" data-topic="${t.n}"><span class="tnum">${t.n}</span><span>${esc5(t.t)}</span><span class="tcount" title="${done} of ${total} complete${built.length ? "" : ", not built yet"}">${built.length ? done + "/" + total : "·"}</span></button>`;
    h += `<ul class="subs"${open ? "" : " hidden"}>` + subs.map((s) => s.lesson ? `<li><button class="sub${s.lesson === lessonId ? " active" : ""}${hasTrophy(lang2, s.lesson) ? " done" : ""}"${s.lesson === lessonId ? ' aria-current="page"' : ""} data-lesson="${s.lesson}">${esc5(s.title)}</button></li>` : `<li><button class="sub" disabled>${esc5(s)}<span class="soon">coming soon</span></button></li>`).join("") + `</ul></div>`;
  });
  $4("#outline").innerHTML = h;
  $4("#outline").querySelectorAll(".topic-btn").forEach((b) => b.onclick = () => {
    const ul = b.nextElementSibling;
    ul.hidden = !ul.hidden;
    b.setAttribute("aria-expanded", !ul.hidden);
    openTopics[lang2][ul.hidden ? "delete" : "add"](b.dataset.topic);
  });
  $4("#outline").querySelectorAll("[data-lesson]").forEach((ls) => ls.onclick = () => {
    openLesson(ls.dataset.lesson);
    if (innerWidth <= 980) setOutline(false);
  });
  const ct = C.find((t) => t.n === curT);
  $4("#crumbs").textContent = `${L[lang2].name} › ${ct ? ct.n + " " + ct.t : ""}`;
}
function setOutline(open) {
  $4("#main").classList.toggle("no-outline", !open);
}
$4("#scrim").onclick = () => setOutline(false);
if (innerWidth <= 980) setOutline(false);
addEventListener("resize", () => {
  if (innerWidth > 980) setOutline(true);
});
function renderDots() {
  $4("#dots").innerHTML = STEPS.map((s, i) => `<button class="dot${i < step ? " seen" : ""}${i === step ? " now" : ""}${i > 0 && STEPS[i - 1].phase !== s.phase ? " gap" : ""}" aria-label="Step ${i + 1}: ${esc5(pick(s.title))}" ${i > maxSeen ? "disabled" : ""} data-i="${i}"></button>`).join("");
  $4("#dots").querySelectorAll(".dot").forEach((d) => d.onclick = () => go(+d.dataset.i));
}
var maxSeen = 0;
function render(animate) {
  const s = renderScene();
  renderExplain();
  renderCode();
  renderDots();
  if (animate) playScene(s);
  else stopAnims2();
}
function go(i, animate = true) {
  setStep(Math.max(0, Math.min(STEPS.length - 1, i)));
  maxSeen = Math.max(maxSeen, step);
  render(animate);
}
function next() {
  if (!canAdvance()) return;
  if (step === STEPS.length - 1) {
    finish();
    return;
  }
  go(step + 1, true);
}
function back() {
  if (step > 0) go(step - 1, false);
}
function replay() {
  if (paused2) togglePause();
  render(true);
}
function togglePause() {
  setPaused(!paused2);
  running2.forEach((a) => {
    try {
      paused2 ? a.pause() : a.play();
    } catch (e) {
    }
  });
  $4("#canvas").classList.toggle("paused", paused2);
  const b = $4("#b-pause");
  if (b) {
    b.innerHTML = paused2 ? ICON.play : ICON.pause;
    b.setAttribute("aria-label", (paused2 ? "Resume" : "Pause") + " animation");
  }
}
function finish() {
  finishLesson("alias");
}
function finishLesson(id) {
  const had = hasTrophy(lang2, id);
  if (!had) {
    store.set(trophyKey(lang2, id), "1");
    if (typeof Auth !== "undefined") Auth.save();
  }
  const all = ALL_LESSONS[lang2], nxt = all[all.indexOf(id) + 1];
  const stop = (t) => /[?!.]$/.test(t) ? t : t + ".";
  toast((had ? "Lesson complete." : "Trophy earned: " + stop(lessonTitle(id))) + (nxt ? " Next: " + lessonTitle(nxt) : " You finished the whole course!"));
  if (nxt) return openLesson(nxt);
  renderOutline();
  goHome();
}
function finishLabel(id) {
  const all = ALL_LESSONS[lang2];
  return all[all.indexOf(id) + 1] ? "Next lesson" : "Finish the course";
}
var lessonOpened = false;
function openLesson(id) {
  lessonOpened = true;
  if (!ALL_LESSONS[lang2].includes(id)) id = "alias";
  store.set("cs.last." + lang2, id);
  if (id === "alias") {
    setLessonId("alias");
    $4("#tl").hidden = true;
    $4("#canvas").hidden = false;
    $4(".lesson-title").textContent = lessonTitle("alias");
    renderOutline();
    go(0);
  } else {
    stopAnims2();
    renderOutline();
    return openTL(id).then(renderOutline);
  }
}

// src/js/07-practice.js
import { renderPracticeHub } from "lr-shell";
import { isSolved, solvedKey } from "lr-shell";

// src/js/09-home.js
import { LR_META } from "lr-shell";
import { setMode as setMode2 } from "lr-shell";
import { dsOpen } from "lr-shell";
import { coDone as coDone2 } from "lr-shell";

// src/js/10a-course.js
import { $ as $5, RM as RM3, esc as esc6, lrEmit, lrMark, lrRing, store as store2 } from "lr-shell";
import { lrSteps } from "lr-shell";
import { lrHas, lrPreload, lrWith } from "lr-shell";
import { lang as lang3, mode, setMode } from "lr-shell";
import { coDone, coLangName } from "lr-shell";
import { flChart } from "lr-shell";
import { setLang } from "lr-shell";
var co = { view: "map", id: null, k: 0, pending: 0, answers: {}, play: null, tryIdx: -1, check: null, born: /* @__PURE__ */ new Set() };
var CO_LEVELS = [
  ["beginner", "Beginner", "Start from zero: values, lists, decisions, loops and functions."],
  ["oop", "Objects and classes", "Build your own types: classes, objects, inheritance and errors."],
  ["pro", "Professional", "How the language really works, and how experts write it."]
];
var CO_BOOKS = {
  py: [
    {
      t: "Python Crash Course",
      ed: "3rd edition, 2023",
      by: "Eric Matthes",
      role: "Read alongside the Beginner and Objects levels",
      why: "A popular beginner book that introduces one idea at a time with short programs."
    },
    {
      t: "Fluent Python",
      ed: "2nd edition, 2022",
      by: "Luciano Ramalho",
      role: "Read alongside the Professional level",
      why: 'For going from "it works" to "I know why": references, the data model and generators in depth.'
    },
    {
      t: "Grokking Algorithms",
      ed: "2nd edition, 2024",
      by: "Aditya Y. Bhargava",
      role: "Read alongside the algorithms chapter",
      why: "An illustrated introduction to searching, sorting and recursion."
    }
  ],
  java: [
    {
      t: "Head First Java",
      ed: "3rd edition, 2022",
      by: "Kathy Sierra, Bert Bates and Trisha Gee",
      role: "Read alongside the Beginner and Objects levels",
      why: "A visual introduction to Java that also pictures objects on the heap and variables on the stack."
    },
    {
      t: "Effective Java",
      ed: "3rd edition, 2018",
      by: "Joshua Bloch",
      role: "Read alongside the Professional level",
      why: "A widely used guide to writing Java well."
    },
    {
      t: "Core Java, Volume I",
      ed: "12th edition, 2022",
      by: "Cay S. Horstmann",
      role: "A reference for any level",
      why: "A thorough reference for the language and its standard library."
    }
  ]
};
var CO_BOOKS_NOTE = "Learners Room is an independent educational platform and is not affiliated with the authors or publishers of the recommended books. Our lessons, explanations, programs, pictures and simulations are written for Learners Room; book titles are mentioned only as suggestions for further reading.";
function coFmt(s) {
  return esc6(s || "").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
}
function coAll(lg) {
  return [].concat(...COURSE[lg].map((c) => c.lessons.map((l) => ({ l, c }))));
}
function coFind(id) {
  for (const lg of ["py", "java"]) for (const c of COURSE[lg]) {
    const l = c.lessons.find((l2) => l2.id === id);
    if (l) return { l, c, lg };
  }
  return null;
}
function coStop() {
  if (co.play) {
    clearInterval(co.play);
    co.play = null;
  }
}
function renderCourse() {
  const r = courseDraw();
  lrEmit("render:course");
  return r;
}
function courseDraw() {
  coStop();
  const root = $5("#course");
  if (!root) return;
  if (co.view === "lesson" && co.id && coFind(co.id) && coFind(co.id).lg === lang3) return coRenderLesson();
  co.view = "map";
  const lg = lang3, books = CO_BOOKS[lg], all = coAll(lg), done = all.filter((x) => coDone(x.l.id)).length;
  const last = store2.get("lr.course.last." + lg), lastL = all.find((x) => x.l.id === last);
  const next2 = lastL && !coDone(lastL.l.id) ? lastL : all.find((x) => !coDone(x.l.id)) || all[0];
  root.innerHTML = `<div class="co-map co-lang-${lg === "java" ? "java" : "py"}">
    <header class="co-map-head">
      <p class="co-kicker">${coLangName(lg)} course</p>
      <h1 class="co-h1">${lg === "py" ? "Python, from your first line to professional code" : "Java, from your first class to professional code"}</h1>
      <p class="co-lede">Pick any topic below. Every lesson is recorded from a real run of the program and replayed step by step: you watch each variable and object appear on the stage, follow the same steps in plain English and on a flowchart, and guess what happens next.</p>
      <div class="co-map-cta">${next2 ? `<button class="btn-primary big" id="co-continue">${done ? "Continue" : "Start here"}: ${esc6(next2.l.name || next2.l.title)}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ""}
        <span class="co-progress"><b>${done}</b> of ${all.length} lessons done · ${COURSE[lg].length} chapters</span></div>
      <label class="co-find"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="co-find" type="search" placeholder="Find a topic, like while loop or inheritance" autocomplete="off"></label>
    </header>
    <div class="co-levels">${CO_LEVELS.map(([lv, name, blurb]) => {
    const chs = COURSE[lg].filter((c) => c.level === lv);
    if (!chs.length) return "";
    return `<section class="co-level" data-level="${lv}"><div class="co-level-head"><h2>${esc6(name)}</h2><p>${esc6(blurb)}</p></div><div class="co-chapters">${chs.map((c) => coChapterCard(c)).join("")}</div></section>`;
  }).join("")}</div>
    <p class="co-none" id="co-none" hidden>No topic matches that. Try a shorter word.</p>
    <section class="co-books" aria-label="Recommended reading">
      <h2 class="co-books-h">Recommended reading</h2>
      ${books.map((b) => `<article class="co-book"><div class="co-spine" aria-hidden="true"><span>${esc6(b.t)}</span></div><div><h3>${esc6(b.t)}</h3><p class="co-book-by">${esc6(b.by)} · ${esc6(b.ed)}</p><p class="co-book-role">${esc6(b.role)}</p><p>${esc6(b.why)}</p></div></article>`).join("")}
      <p class="co-books-note">${esc6(CO_BOOKS_NOTE)}</p>
    </section>
  </div>`;
  const cb = $5("#co-continue");
  if (cb && next2) cb.onclick = () => coOpen(next2.l.id);
  root.querySelectorAll("[data-lesson]").forEach((b) => b.onclick = () => coOpen(b.dataset.lesson));
  const f = $5("#co-find");
  f.oninput = () => {
    const q = f.value.trim().toLowerCase();
    let any = false;
    root.querySelectorAll(".co-ch").forEach((card) => {
      const chips = [...card.querySelectorAll(".co-topic")], cardHit = !q || card.dataset.search.includes(q);
      const chipHits = chips.filter((ch) => q && ch.dataset.search.includes(q));
      chips.forEach((ch) => ch.classList.toggle("dim", !!q && !cardHit && !chipHits.includes(ch)));
      card.hidden = !(cardHit || chipHits.length);
      any = any || !card.hidden;
    });
    root.querySelectorAll(".co-level").forEach((sec) => sec.hidden = ![...sec.querySelectorAll(".co-ch")].some((c) => !c.hidden));
    $5("#co-none").hidden = any;
  };
}
function coChapterCard(c) {
  const byName = /* @__PURE__ */ Object.create(null);
  c.lessons.forEach((l) => {
    byName[l.name || l.title] = l;
  });
  const names = c.planned.slice();
  c.lessons.forEach((l) => {
    if (!names.includes(l.name || l.title)) names.push(l.name || l.title);
  });
  const built = c.lessons.length, doneN = c.lessons.filter((l) => coDone(l.id)).length;
  return `<article class="co-ch" data-search="${esc6((c.title + " " + c.about).toLowerCase())}"><div class="co-ch-head">${lrRing("co-ch-n", c.chapter, doneN, built)}<div><h3>${esc6(c.title)}</h3><p class="co-ch-book">Further reading: ${esc6(c.book)}</p></div>${built ? `<span class="co-ch-prog" title="Lessons done">${doneN}/${built}</span>` : ""}</div>
    <p class="co-ch-about">${esc6(c.about)}</p>
    <div class="co-topics">${names.map((nm) => {
    const l = byName[nm];
    return l ? `<button type="button" class="co-topic${coDone(l.id) ? " done" : ""}" data-lesson="${esc6(l.id)}" data-search="${esc6((nm + " " + l.title).toLowerCase())}" title="${esc6(l.title)}">${coDone(l.id) ? '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>' : ""}${esc6(nm)}</button>` : `<span class="co-topic soon" data-search="${esc6(nm.toLowerCase())}" title="Coming soon">${esc6(nm)}</span>`;
  }).join("")}</div></article>`;
}
function coOpen(id) {
  const f = coFind(id);
  if (!f) return;
  if (f.lg !== lang3 && typeof setLang === "function") setLang(f.lg);
  co.view = "lesson";
  co.id = id;
  co.k = 0;
  co.pending = 0;
  co.tryIdx = -1;
  co.check = null;
  co.born = /* @__PURE__ */ new Set();
  Object.keys(co.answers).forEach((k) => {
    if (k.startsWith(id + "|")) delete co.answers[k];
  });
  store2.set("lr.course.last." + f.lg, id);
  lrMark("course", id);
  if (typeof mode !== "undefined" && mode !== "lesson") setMode("lesson");
  else renderCourse();
  const r = $5("#course");
  if (r) r.scrollTop = 0;
  window.scrollTo(0, 0);
}
function coLesson() {
  return coFind(co.id);
}
function coTrace() {
  const { l } = coLesson();
  return co.tryIdx >= 0 ? l.try[co.tryIdx].trace : l.trace;
}
function coCode() {
  const { l } = coLesson();
  return co.tryIdx >= 0 ? l.try[co.tryIdx].code : l.code;
}
function coRenderLesson() {
  const f0 = coLesson();
  if (f0.l._b && !lrHas(f0.l._b)) {
    const id = co.id;
    return lrWith(f0.l._b, () => {
      if (mode === "lesson" && co.view === "lesson" && co.id === id) renderCourse();
    });
  }
  const { l, c, lg } = f0, all = coAll(lg), i = all.findIndex((x) => x.l.id === l.id);
  const prev = all[i - 1], next2 = all[i + 1];
  if (next2 && next2.l._b && !lrHas(next2.l._b) && !(navigator.connection && navigator.connection.saveData)) lrPreload(next2.l._b);
  const root = $5("#course");
  root.innerHTML = `<div class="co-lesson">
    <div class="lr-subbar">
      <button type="button" class="lr-back" id="co-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>All chapters</button>
      <span class="lr-crumb">Chapter ${esc6(c.chapter)} · ${esc6(c.title)} <span class="co-crumb-book">· Further reading: ${esc6(c.book)}</span></span>
      <span class="spacer"></span>
      <div class="lr-pn">
        ${prev ? `<button type="button" class="lr-pn-b" id="co-prev" title="${esc6(prev.l.title)}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Previous</span></button>` : ""}
        ${next2 ? `<button type="button" class="lr-pn-b" id="co-next-lesson" title="${esc6(next2.l.title)}"><span>Next lesson</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : ""}
      </div>
    </div>
    <nav class="co-strip lr-strip" aria-label="Topics in this chapter">${c.lessons.map((x) => `<button type="button" class="co-topic${x.id === l.id ? " on" : ""}${coDone(x.id) ? " done" : ""}" data-lesson="${esc6(x.id)}"${x.id === l.id ? ' aria-current="page"' : ""}>${coDone(x.id) ? '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>' : ""}${esc6(x.name || x.title)}</button>`).join("")}${c.planned.filter((nm) => !c.lessons.some((x) => (x.name || x.title) === nm)).map((nm) => `<span class="co-topic soon">${esc6(nm)}</span>`).join("")}</nav>
    <div class="co-grid">
      <div class="co-left">
        <header class="co-lhead">
          ${l.name ? `<p class="co-topicname">${esc6(l.name)}</p>` : ""}
          <h1 class="co-title">${esc6(l.title)}</h1>
          <p class="co-idea"><span class="co-idea-h">The big idea</span>${coFmt(l.idea)}</p>
        </header>
        <div class="co-codecard">
          <div class="co-views" role="tablist" aria-label="How to read the program">
            <button type="button" role="tab" data-view="code">Code</button>
            <button type="button" role="tab" data-view="both">Code + plain English</button>
            <button type="button" role="tab" data-view="flow">Flowchart</button>
          </div>
          <div class="co-code" id="co-code"></div>
          ${l.try && l.try.length ? `<div class="co-tries" role="tablist" aria-label="Versions of the program"><span class="co-tries-h">Change the program</span><button type="button" role="tab" data-try="-1">Original</button>${l.try.map((t, j) => `<button type="button" role="tab" data-try="${j}">${esc6(t.label)}</button>`).join("")}</div>` : ""}
        </div>
        <section class="co-endcard" id="co-endcard" aria-label="End of the lesson" hidden></section>
      </div>
      <div class="co-right">
        <div class="lr-stagecard">
          <div class="co-nowline" id="co-nowline" aria-hidden="true"></div>
          <div class="co-stage" id="co-stage">
            <div class="sd-floor" aria-hidden="true"></div>
            <svg class="co-svg" id="co-svg" role="img" aria-label="What the program has in memory"></svg>
            <div class="sd-bubble co-bubble" id="co-bubble" hidden></div>
          </div>
          <div class="co-out"><span class="co-out-h">Output</span><pre id="co-out"></pre><span class="co-rec" title="Made by running this program once with the real ${lg === "java" ? "JDK" : "Python"} when the site was built; you watch that run step by step">Recorded from a real run</span></div>
          <div class="co-cap" id="co-cap" aria-live="polite"></div>
          <div class="co-ctl" id="co-ctl"></div>
        </div>
      </div>
    </div>
  </div>`;
  $5("#co-back").onclick = () => {
    co.view = "map";
    renderCourse();
  };
  root.querySelectorAll(".co-strip [data-lesson]").forEach((b) => b.onclick = () => coOpen(b.dataset.lesson));
  root.querySelectorAll("[data-view]").forEach((b) => b.onclick = () => {
    co.codeView = b.dataset.view;
    store2.set("lr.course.view", co.codeView);
    coRenderCode(co.k);
  });
  if (prev) $5("#co-prev").onclick = () => coOpen(prev.l.id);
  if (next2) $5("#co-next-lesson").onclick = () => coOpen(next2.l.id);
  co.bar = lrSteps($5("#co-ctl"), {
    id: "co",
    restart() {
      coStop();
      Object.keys(co.answers).forEach((k) => {
        if (k.startsWith(co.id + "|" + co.tryIdx + "|")) delete co.answers[k];
      });
      co.check = null;
      co.born = /* @__PURE__ */ new Set();
      coGo(0, false);
    },
    back() {
      coStop();
      if (co.pending) {
        co.pending = 0;
        coGo(co.k, false);
      } else coGo(co.k - 1, false);
    },
    next() {
      coStop();
      coGo(co.k + 1, true);
    },
    play() {
      if (co.play) {
        coStop();
        return coSyncPlay();
      }
      if (co.k >= coTrace().length) coGo(0, false);
      co.play = setInterval(() => {
        const n = coTrace().length;
        if (co.pending || co.k >= n) {
          coStop();
          coSyncPlay();
          return;
        }
        coGo(co.k + 1, true);
      }, 1800);
      coGo(co.k + 1, true);
      coSyncPlay();
    },
    jump(t) {
      coStop();
      if (t > co.k + 1) {
        const A = coAskAt();
        for (let j = co.k + 1; j <= t; j++) if (A[j] && !(co.id + "|" + co.tryIdx + "|" + j in co.answers) && co.tryIdx < 0) {
          coGo(j - 1, false);
          return coGo(j, true);
        }
      }
      coGo(t, t === co.k + 1);
    },
    name(k) {
      const st = coTrace()[k - 1];
      return !st ? "" : st.ev === "call" ? "enter " + st.frames[st.frames.length - 1].name : st.ev === "return" ? "return" : "line " + st.line;
    }
  });
  root.querySelectorAll("[data-try]").forEach((b) => b.onclick = () => {
    coStop();
    co.tryIdx = +b.dataset.try;
    co.check = null;
    co.born = /* @__PURE__ */ new Set();
    coLayout = null;
    coGo(0, false);
  });
  coLayout = null;
  coGo(0, false);
}
function coSyncPlay() {
  coButtons(coTrace().length);
}
function coAskAt() {
  const { l } = coLesson(), T2 = coTrace(), at = {};
  (l.ask || []).forEach((a) => {
    let seen = 0;
    for (let i = 0; i < T2.length; i++) {
      if (T2[i].line === a.line && (i === 0 || T2[i - 1].line !== a.line)) {
        seen++;
        if (seen === (a.visit || 1)) {
          at[i + 1] = a;
          break;
        }
      }
    }
  });
  return at;
}
function coNote(k) {
  const { l } = coLesson(), T2 = coTrace(), st = T2[k - 1], S = l.step || {};
  const key = st.ev === "call" ? "call." + st.frames[st.frames.length - 1].name : String(st.line);
  let visit = 0;
  for (let i = 0; i < k; i++) {
    const s = T2[i];
    const kk = s.ev === "call" ? "call." + s.frames[s.frames.length - 1].name : String(s.line);
    if (kk === key) visit++;
  }
  if (co.tryIdx >= 0) return S[key + "." + visit] && S[key + "." + visit].keep ? S[key + "." + visit] : S[key] && S[key].keep ? S[key] : null;
  return S[key + "." + visit] || (visit === 1 ? S[key] : null) || null;
}
function coGo(k, animate) {
  const T2 = coTrace(), n = T2.length;
  k = Math.max(0, Math.min(n, k));
  const asks = coAskAt(), akey = co.id + "|" + co.tryIdx + "|" + k;
  if (k === co.k + 1 && asks[k] && !(akey in co.answers) && co.tryIdx < 0) {
    co.pending = k;
    coStop();
    coSyncPlay();
    coDraw(co.k, false);
    return coAsk(asks[k]);
  }
  co.pending = 0;
  co.k = k;
  coDraw(k, animate && !RM3);
  coNowLine(k);
  coCaption(k, asks);
  coButtons(n);
  if (coBubbleAt) {
    coBubbleAt();
    coBubbleAt = null;
  }
  if (k === n && co.tryIdx < 0) {
    store2.set("lr.course.done." + co.id, "1");
  }
}
function coNowLine(k) {
  const el = $5("#co-nowline");
  if (!el) return;
  const T2 = coTrace(), st = k ? T2[k - 1] : null, nx = T2[k], lines = coCode().replace(/^\n/, "").split("\n");
  const at = st ? st.line : nx ? nx.line : 0, src = at ? (lines[at - 1] || "").trim() : "";
  el.innerHTML = at ? `<span class="co-nl-h">${st ? "Ran" : "Next"} line ${at}</span><code>${coHl(src, coLesson().lg)}</code>` : "";
}
function coButtons(n) {
  if (!co.bar || !co.bar.el.isConnected) return;
  const T2 = coTrace(), nx = T2[co.k], st = co.k ? T2[co.k - 1] : null;
  const nextLabel = co.k === 0 ? "Run line " + (T2[0] ? T2[0].line : 1) : co.k >= n ? "" : nx && nx.ev === "call" ? "Step into the call" : nx ? "Run line " + nx.line : "";
  co.bar.sync({ k: co.k, n, zero: true, playing: !!co.play, held: !!co.pending, nextLabel, title: st ? coStepTitle(st) : "" });
}
function coStepTitle(st) {
  const f = st.frames[st.frames.length - 1];
  if (st.ev === "call") return `Calling <code>${esc6(f.name)}</code>`;
  if (st.ev === "return") return `<code>${esc6(f.name)}</code> returns${f.ret ? " <code>" + esc6(coText(f.ret, st)) + "</code>" : ""}`;
  if (st.ev === "error") return `Line ${st.line} stops with an error`;
  if (st.ev === "end") return `Line ${st.line} ran. The program is finished`;
  return `Line ${st.line} ran`;
}
function coCaption(k, asks) {
  const { l, lg } = coLesson(), T2 = coTrace(), cap = $5("#co-cap"), n = T2.length;
  if (k === 0) {
    cap.innerHTML = `<div class="co-analogy"><b>In everyday terms</b><p>${coFmt(l.analogy)}</p></div><p class="co-say">Press <b>Run line ${T2[0] ? T2[0].line : 1}</b> to start. Each press runs one line; the stage on the right draws what ${coLangName(lg)} now has in memory.${Object.keys(asks).length && co.tryIdx < 0 ? ` You will be asked ${Object.keys(asks).length} questions along the way: guess before you look.` : ""}</p>` + coLegend(lg);
    return;
  }
  const st = T2[k - 1], note = coNote(k) || {}, akey = co.id + "|" + co.tryIdx + "|" + k;
  const auto = coAuto(k);
  let h = `<div class="co-step-h">${coStepTitle(st)}</div>`;
  if (asks[k] && akey in co.answers) h += coAskResult(asks[k], co.answers[akey]);
  const talk = note.talk || auto.talk, bub = $5("#co-bubble");
  if (!bub || bub.hidden || getComputedStyle(bub).display === "none") h += `<p class="co-talk"><b>${esc6(note.who ? coWhoLabel(note.who) : auto.label)}:</b> ${coFmt(talk)}</p>`;
  h += `<p class="co-say">${note.say ? coFmt(note.say) : auto.say}</p>`;
  if (st.ev === "error") h += `<div class="co-err"><b>${esc6(st.error || "Error")}</b><p>${lg === "py" ? "Python" : "Java"} stops at the first error. Read the last line of the message first: it names the kind of error and why.</p></div>`;
  const words = coWords(k);
  if (words.length) h += `<dl class="sd-words"><span class="sd-words-h">Words to know</span>${words.map((w) => `<div><dt>${esc6(w.term)}</dt><dd>${coFmt(w.means)}</dd></div>`).join("")}</dl>`;
  const end = $5("#co-endcard");
  if (k === n && end) {
    h += `<p class="co-endnote">The program is finished. What just happened, a check question and what to try next are under the code.</p>`;
    end.innerHTML = coEnd();
    end.hidden = false;
  } else if (end) {
    end.hidden = true;
    end.innerHTML = "";
  }
  cap.innerHTML = h;
  coBindEnd();
}
function coLegend(lg) {
  return `<div class="co-legend"><span><i class="lg-frame"></i>${lg === "java" ? "Stack: one frame per method call, with its variables" : "Names: one frame per function call"}</span><span><i class="lg-obj"></i>${lg === "java" ? "Heap: objects made with new" : "Objects: lists, dicts and your own objects"}</span><span><i class="lg-ref"></i>Arrow: a reference to an object</span><span><i class="lg-val"></i>Yellow: just changed</span></div>`;
}
function coWhoLabel(w) {
  return w === "out" ? "Output" : w;
}
function coWords(k) {
  const { l, lg } = coLesson(), T2 = coTrace(), want = new Set(l.words || []);
  const list = COURSE_WORDS.filter((w) => want.has(w.term) && (!w.lang || w.lang === lg));
  const text = (i) => {
    const nt = coNoteAt(i);
    return (nt && (nt.say || "") + " " + (nt.talk || "") || "").toLowerCase();
  };
  const has = (t, w) => new RegExp("(^|[^a-z_])" + w.term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "s?(?![a-z_])").test(t);
  const seen = /* @__PURE__ */ new Set();
  for (let i = 1; i < k; i++) {
    const t = text(i);
    list.forEach((w) => {
      if (has(t, w)) seen.add(w.term);
    });
  }
  return list.filter((w) => !seen.has(w.term) && has(text(k), w)).slice(0, 3);
}
function coNoteAt(k) {
  return coNote(k);
}
function coAuto(k) {
  const T2 = coTrace(), st = T2[k - 1], pv = k > 1 ? T2[k - 2] : { frames: [], heap: {}, out: "" };
  const top = st.frames[st.frames.length - 1];
  if (st.ev === "call") return { label: top.name, talk: `A new frame for ${top.name}${top.vars.length ? ", with " + top.vars.map(([n, v]) => n + " = " + coText(v, st)).join(", ") : ""}.`, say: `The call jumps into <code>${esc6(top.name)}</code>. It gets a fresh frame for its own variables, on top of the caller's.` };
  if (st.ev === "return") return { label: top.name, talk: top.ret ? `Done. I hand back ${coText(top.ret, st)}.` : "Done. Back to the caller.", say: `The ${coKind(top)} is finished. Its frame is removed and the program continues where the call was made.` };
  if (st.ev === "error") return { label: "Error", talk: `${st.error}. Nobody caught it.`, say: `Nothing caught <b>${esc6(String(st.error).split(":")[0])}</b>, so it left every waiting frame and the program stopped on this line. The lines after it never run.` };
  const ch = coChanges(pv, st);
  if (st.raised) return { label: "Exception", talk: `${st.raised}. Leaving ${esc6(top.name)}.`, say: `<b>${esc6(st.raised.split(":")[0])}</b> was raised and nothing in <code>${esc6(top.name)}</code> catches it, so this frame is abandoned and the error travels back to the caller.` };
  if (st.caught) return { label: "Exception", talk: `Caught: ${st.caught}.`, say: `This line raised <b>${esc6(st.caught.split(":")[0])}</b>. Instead of crashing, ${coLesson().lg === "java" ? "Java jumped to the <code>catch</code>" : "Python jumped to the <code>except</code>"} block that matches it, on line ${st.next}.` };
  const q = coQuestion(st);
  if (q) return q(ch);
  const flow = !ch.length && st.out.length === (pv.out || "").length ? coQuiet(st, pv, T2, k) : null;
  if (flow) return flow;
  if (st.out.length > (pv.out || "").length && !ch.length) {
    const printed = st.out.slice((pv.out || "").length).replace(/\n$/, "");
    return { label: "Output", talk: `Printed: ${printed}`, say: "The line printed its result in the output box." };
  }
  if (ch.length) {
    const c = ch[0];
    return { label: c.label, talk: c.talk, say: c.say + coPointsAt(st, c.who) };
  }
  if (st.ev === "end") return { label: top ? top.name : "Program", talk: "That was the last line. The program is finished.", say: "Nothing is left to run. Look over the stage: it shows everything the program made." };
  return { label: top ? top.name : "Program", talk: "Nothing in memory changed on this line.", say: "This line ran, but it did not make or change any variable or object." };
}
function coKind(fr) {
  const java = coLesson().lg === "java", n = fr && fr.name || "";
  if (java) return /^new /.test(n) ? "constructor" : "method";
  return fr && (fr.vars || []).some(([v]) => v === "self") ? "method" : "function";
}
function coQuiet(st, pv, T2, k) {
  const { lg } = coLesson(), java = lg === "java", P = java ? "Java" : "Python";
  const src = coCode().split("\n"), raw = src[st.line - 1] || "", s = raw.trim();
  const ind = (t) => (t || "").length - (t || "").trimStart().length;
  const nx = st.next ? src[st.next - 1] || "" : "", inside = st.next > st.line && ind(nx) > ind(raw);
  const c = (t) => `<code>${esc6(t)}</code>`;
  const lastErr = () => {
    for (let i = k - 1; i >= 0; i--) {
      const e = T2[i].caught || T2[i].raised;
      if (e) return String(e).split(":")[0];
    }
    return "";
  };
  if (pv.ev === "return" && pv.next === st.line) {
    const fr = pv.frames[pv.frames.length - 1], nm = fr.name.replace(/^new /, ""), kind = coKind(fr);
    if (nx.trim().startsWith(".")) return { label: nm, talk: `${nm} handed something back; the chain carries on with it.`, say: `The ${kind} ${c(nm)} has finished and handed back its result. Nothing stores it yet: the next call in the chain, on line ${st.next}, works on it straight away.` };
    const kept = fr.ret && !(fr.ret.p === "None" || fr.ret.p === "null") ? `It handed back ${esc6(coText(fr.ret, pv))}, and this line does not keep it, so that value is dropped.` : java ? kind === "constructor" ? "" : `It is a ${c("void")} method, so there is no value to keep.` : `It handed back ${c("None")}, which nothing keeps.`;
    return { label: nm, talk: `Back from ${nm}.`, say: `The call to ${c(nm)} is complete and its frame is gone, so the program is back on line ${st.line}. ${kept} Whatever the ${kind} changed inside objects stays changed; the stage already shows it.`.replace(/\s+/g, " ").trim() };
  }
  if (/^try\s*(:|\{)/.test(s)) return { label: "try", talk: "Trying the lines below.", say: `${P} starts the ${c("try")} block. If any line inside it raises an error, ${P} leaves the block at once and looks for a matching ${c(java ? "catch" : "except")}; if nothing goes wrong, those blocks are skipped.` };
  let m;
  if ((m = s.match(/^except\s+\(?([\w., ]+?)\)?(\s+as\s+\w+)?\s*:$/)) || (m = s.match(/^(?:\}\s*)?catch\s*\(\s*([\w.| ]+?)\s+\w+\s*\)/))) {
    const want = m[1].trim(), err = lastErr();
    return inside ? { label: "Exception", talk: `It is ${want}: handled here.`, say: `The error ${err ? "is <b>" + esc6(err) + "</b>, which" : ""} matches ${c(want)}, so this block runs and the program carries on instead of crashing.`.replace(/error\s+matches/, "error matches") } : { label: "Exception", talk: `Not ${want}. Try the next one.`, say: `The error ${err ? "is <b>" + esc6(err) + "</b>, not" : "is not"} ${c(want)}, so ${P} skips this block and checks the next ${c(java ? "catch" : "except")}.` };
  }
  if (m = s.match(/^match\s+(.+?)\s*:$/)) {
    const v = coVarText(st, m[1]);
    return { label: "match", talk: `What is ${m[1]}?${v ? " " + v + "." : ""}`, say: `${c("match")} takes ${c(m[1])}${v ? " (" + esc6(v) + ")" : ""} and compares it with each ${c("case")} below, top to bottom, until one fits.` };
  }
  if (m = s.match(/^case\s+(.+?)\s*:$/)) return inside ? { label: "case", talk: `It fits ${m[1]}.`, say: `The value fits ${c(m[1])}, so this case's block runs; the cases below it are skipped.` } : { label: "case", talk: `Not ${m[1]}.`, say: `The value does not fit ${c(m[1])}, so ${P} moves on to the next ${c("case")}.` };
  if (m = s.match(/^from\s+([\w.]+)\s+import\s+(.+)$/)) return { label: "import", talk: `Now I can use ${m[2]}.`, say: `${P} loads the ${c(m[1])} module and makes ${m[2].split(/\s*,\s*/).map(c).join(", ")} usable by name in this program. Modules are not drawn on the stage, so the picture stays the same.` };
  if (m = s.match(/^import\s+([\w.]+)/)) return { label: "import", talk: `Now I can use ${m[1]}.`, say: `${P} loads the ${c(m[1])} module, so this program can use what is inside it as ${c(m[1] + ".name")}. Modules are not drawn on the stage, so the picture stays the same.` };
  if (/^continue\s*;?$/.test(s)) return { label: "continue", talk: "Skip the rest of this round.", say: `${c("continue")} skips the rest of the loop body. The loop goes straight back to line ${st.next} for its next round.` };
  if (/^break\s*;?$/.test(s)) return { label: "break", talk: "Leave the loop now.", say: `${c("break")} ends the loop at once, even though it could have gone round again. The program carries on at line ${st.next}.` };
  if (/^pass$/.test(s)) return { label: "pass", talk: "Nothing to do here.", say: `${c("pass")} does nothing: it only holds the place where a block must be.` };
  if (m = s.match(/^(\w+)\.write\(/)) return { label: "File", talk: "Written to the file.", say: `${c(m[1] + ".write()")} adds the text to the file. The file lives on the disk, not in the program's memory, so the stage does not change.` };
  const before = (src[st.line - 2] || "").trim();
  if (/^[\[\{('"\d]/.test(s) || /[,(\[{]$/.test(before)) return { label: "Reading", talk: "Still reading the value.", say: `This line is part of a value that starts higher up and spans several lines. ${P} stores it once the whole value has been read.` };
  if (/^[\w\[\]., ]+\s=[^=]/.test(s) && !/[{(]\s*$/.test(s) && !/\bswitch\b|\bnew\b/.test(s)) return { label: "Same value", talk: "Same values as before.", say: "This assignment ran, but it put back the values that were already there (here both sides name the same thing), so nothing on the stage changes." };
  return null;
}
function coVarText(st, name) {
  const fr = st.frames[st.frames.length - 1];
  const v = fr && fr.vars.find(([n]) => n === name);
  return v ? coText(v[1], st) : "";
}
function coQuestion(st) {
  if (st.ev !== "line" || !st.next) return null;
  const { lg } = coLesson(), src = coCode().split("\n"), raw = src[st.line - 1] || "", s = raw.trim().replace(/^\}\s*/, "");
  const ind = (t) => (t || "").length - (t || "").trimStart().length;
  const inside = st.next > st.line && ind(src[st.next - 1]) > ind(raw);
  const T2 = lg === "java" ? "true" : "True", F = lg === "java" ? "false" : "False";
  let m;
  const cond = (t) => t.replace(/^(else\s+)?(if|elif|while)\s*/, "").replace(/\s*[:{]\s*$/, "").replace(/^\((.*)\)$/, "$1");
  if (/^(if|elif|else if)\b/.test(s)) {
    const c = cond(s);
    return (ch) => ({ label: lg === "java" ? "Condition" : "Question", talk: `Is ${c}? ${inside ? T2 : F}.`, say: inside ? `<code>${esc6(c)}</code> is <b>${T2}</b>, so the indented block under it runs next.` : `<code>${esc6(c)}</code> is <b>${F}</b>, so the block under it is skipped and line ${st.next} runs next.` });
  }
  if (/^while\b/.test(s)) {
    const c = cond(s);
    return (ch) => ({ label: "Loop", talk: `Is ${c}? ${inside ? T2 + ". Go round again." : F + ". The loop ends."}`, say: inside ? `The loop checks <code>${esc6(c)}</code> before every round. It is <b>${T2}</b>, so the loop body runs.` : `<code>${esc6(c)}</code> is now <b>${F}</b>, so the loop stops and the program moves on to line ${st.next}.` });
  }
  if (m = s.match(/^for\s+(.+?)\s+in\s+(.+?):$/)) {
    const v = m[1], src2 = m[2];
    return (ch) => {
      const c = ch.find((x) => x.who && v.split(/\s*,\s*/).includes(x.who));
      const val = c ? c.talk.replace(/^I (am new, and I point at|am new\. I hold|hold|point at) /, "").replace(/ now\.$|\.$/, "") : "";
      return inside ? { label: "Loop", talk: c ? `Next item: ${v} = ${val}.` : `Next round.`, say: `<code>for</code> takes the next item from <code>${esc6(src2)}</code> and ties <code>${esc6(v)}</code> to it, then runs the loop body.` } : { label: "Loop", talk: "No items left. The loop ends.", say: `Every item of <code>${esc6(src2)}</code> has had its turn, so the loop is finished and line ${st.next} runs next.` };
    };
  }
  if (m = s.match(/^for\s*\((.*)\)\s*\{?$/)) {
    const parts = m[1].split(";"), c = (parts[1] || "").trim(), each = m[1].includes(":") && parts.length === 1;
    if (each) {
      const v = m[1].split(":")[0].trim().split(/\s+/).pop(), coll = m[1].split(":")[1].trim();
      return (ch) => inside ? { label: "Loop", talk: `Next item from ${coll}.`, say: `The enhanced for loop gives <code>${esc6(v)}</code> the next item of <code>${esc6(coll)}</code>, then runs the body.` } : { label: "Loop", talk: "No items left. The loop ends.", say: `Every item has had its turn, so the loop is finished.` };
    }
    return (ch) => {
      const nv = ch.map((x) => x.who + " = " + x.talk.replace(/^I (am new\. I hold|hold) /, "").replace(/ now\.$|\.$/, "")).join(", ");
      return { label: "Loop", talk: `${nv ? nv + ". " : ""}Is ${c}? ${inside ? T2 + "." : F + ". The loop ends."}`, say: inside ? `${nv ? "The update part ran (" + esc6(nv) + "). " : ""}Then the loop checks <code>${esc6(c)}</code>. It is <b>${T2}</b>, so the body runs.` : `<code>${esc6(c)}</code> is <b>${F}</b> now, so the loop stops and line ${st.next} runs next.` };
    };
  }
  return null;
}
function coText(v, st) {
  if (!v) return "";
  if ("p" in v) return v.p;
  const o = st.heap[v.r];
  return o ? coObjName(o) : "an object";
}
function coObjName(o) {
  if (!o) return "an object";
  if (o.t === "obj") return o.cls === "iterator" ? "an iterator" : `a ${o.cls} object`;
  if (o.t === "class") return `the class ${o.name}`;
  if (o.t === "func") return `the function ${o.name}`;
  if (o.t === "array") return `an ${o.cls} array`;
  if (o.t === "list") return o.cls ? `an ${o.cls}` : "a list";
  if (o.t === "dict") return o.cls ? `a ${o.cls}` : "a dict";
  if (o.t === "tuple") return "a tuple";
  if (o.t === "set") return o.cls ? `a ${o.cls}` : "a set";
  return o.text || "an object";
}
function coChanges(pv, st) {
  const out = [], fi = st.frames.length - 1, f = st.frames[fi], pf = pv.frames[fi];
  if (f) {
    const old = new Map((pf && pf.name === f.name ? pf.vars : []).map(([n, v]) => [n, v]));
    f.vars.forEach(([n, v]) => {
      const o = old.get(n);
      if (!o) out.push({ who: n, label: n, talk: "r" in v ? `I am new, and I point at ${coText(v, st)}.` : `I am new. I hold ${v.p}.`, say: `The name <code>${esc6(n)}</code> is made and tied to ${"r" in v ? esc6(coText(v, st)) : "<code>" + esc6(v.p) + "</code>"}.` });
      else if (JSON.stringify(o) !== JSON.stringify(v)) out.push({ who: n, label: n, talk: "r" in v ? `I point at ${coText(v, st)} now.` : `I hold ${v.p} now.`, say: `<code>${esc6(n)}</code> changed: it was ${"p" in o ? "<code>" + esc6(o.p) + "</code>" : esc6(coText(o, pv))}.` });
    });
  }
  Object.keys(st.heap).forEach((r) => {
    const a = st.heap[r], b = pv.heap[r];
    if (b && JSON.stringify(a) !== JSON.stringify(b)) out.push({ obj: r, label: coObjName(a).replace(/^(a|an|the) /, ""), talk: "My contents changed.", say: `${esc6(coObjName(a))} was changed in place.` });
  });
  return out;
}
function coAsk(A) {
  const cap = $5("#co-cap");
  cap.innerHTML = `<div class="sd-ask"><div class="sd-ask-h">Guess before you look</div><p class="sd-ask-q">${coFmt(A.q)}</p><div class="sd-ask-opts">${A.options.map((o, i) => `<button type="button" class="sd-opt-btn" data-a="${i}">${coFmt(o)}</button>`).join("")}</div></div>`;
  cap.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => {
    const k = co.pending;
    co.answers[co.id + "|" + co.tryIdx + "|" + k] = +b.dataset.a;
    co.pending = 0;
    coGo(k, true);
  });
  coButtons(coTrace().length);
  const f = cap.querySelector("[data-a]");
  if (f) f.focus({ preventScroll: true });
  $5("#co-bubble").hidden = true;
}
function coAskResult(A, pick2) {
  const ok = pick2 === A.answer;
  return `<div class="sd-ask-res ${ok ? "ok" : "no"}"><b>${ok ? "Right." : "Not quite."}</b> ${ok ? "" : `You picked “${coFmt(A.options[pick2])}”. The answer is “${coFmt(A.options[A.answer])}”. `}${coFmt(A.why || "")}</div>`;
}
function coEnd() {
  const { l, lg } = coLesson(), all = coAll(lg), i = all.findIndex((x) => x.l.id === l.id), next2 = all[i + 1];
  if (co.tryIdx >= 0) return `<div class="co-done"><p>That was the changed program. Compare its last step with the original's, or pick another version above the code.</p></div>`;
  const asks = l.ask || [], A = coAskAt(), keys = Object.keys(A);
  const right = keys.filter((k) => co.answers[co.id + "|-1|" + k] === A[k].answer).length;
  const C = l.check;
  let h = `<div class="co-done"><h3>What just happened</h3><p>${coFmt(l.recap)}</p>${keys.length ? `<p class="co-score">You guessed <b>${right} of ${keys.length}</b> right${right === keys.length ? ". Nicely done." : ". Press Restart to try them again."}</p>` : ""}</div>`;
  if (C) {
    h += `<div class="co-check"><div class="sd-ask-h">Check yourself: new code, same idea</div><pre class="co-check-code">${coHl(C.code.replace(/^\n/, ""), lg)}</pre><p class="sd-ask-q">${coFmt(C.q)}</p><div class="sd-ask-opts">${C.options.map((o, j) => `<button type="button" class="sd-opt-btn${co.check === j ? j === C.answer ? " ok" : " no" : ""}" data-check="${j}">${coFmt(o)}</button>`).join("")}</div>${co.check !== null ? `<div class="sd-ask-res ${co.check === C.answer ? "ok" : "no"}">${coFmt(C.why[co.check])}</div>` : ""}</div>`;
  }
  const probs = typeof PROB_BY_REVIEW !== "undefined" && PROB_BY_REVIEW[l.id] || [];
  probs.forEach((p) => {
    h += `<div class="tl-prac co-prac"><span>Now try it: <b>${esc6(p.title)}</b></span><button type="button" class="btn primary" data-pprob="${esc6(p.id)}">Solve it here</button></div>`;
  });
  if (!probs.length && lg === "py") h += `<div class="tl-prac co-prac"><span>Now try it: <b>change this program and run it</b></span><button type="button" class="btn primary" id="co-tryown">Open it in the editor</button></div>`;
  if (l.try && l.try.length) h += `<p class="co-trynote">Now change the program: pick a <b>Try</b> version above the code and run it again.</p>`;
  if (next2) h += `<button type="button" class="btn-primary co-next-btn" id="co-next-end">Next lesson: ${esc6(next2.l.title)}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
  return h;
}
function coBindEnd() {
  document.querySelectorAll("#co-endcard [data-check]").forEach((b) => b.onclick = () => {
    co.check = +b.dataset.check;
    coCaption(co.k, coAskAt());
  });
  document.querySelectorAll("#co-endcard [data-pprob]").forEach((b) => b.onclick = () => tryOpen({ prob: b.dataset.pprob }));
  const ow = $5("#co-tryown");
  if (ow) {
    const { l } = coLesson();
    ow.onclick = () => tryOpen({ code: l.code.replace(/^\n/, ""), title: "Lesson: " + l.title, py: true });
  }
  const nb = $5("#co-next-end");
  if (nb) {
    const { l, lg } = coLesson(), all = coAll(lg), i = all.findIndex((x) => x.l.id === l.id);
    nb.onclick = () => coOpen(all[i + 1].l.id);
  }
}
var CO_KW = {
  py: "False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|self|print",
  java: "abstract|boolean|break|byte|case|catch|char|class|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|new|null|package|private|protected|public|record|return|short|static|super|switch|this|throw|throws|try|void|while|var|true|false"
};
function coHl(src, lg) {
  const re = new RegExp(`(${lg === "java" ? "\\/\\/.*$" : "#.*$"})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|\\b(${CO_KW[lg]})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Z][A-Za-z0-9_]*)\\b`, "gm");
  let out = "", last = 0, m;
  while (m = re.exec(src)) {
    out += esc6(src.slice(last, m.index));
    const cls = m[1] ? "tok-com" : m[2] ? "tok-str" : m[3] ? "tok-kw" : m[4] ? "tok-num" : "tok-type";
    out += `<span class="${cls}">${esc6(m[0])}</span>`;
    last = re.lastIndex;
  }
  return out + esc6(src.slice(last));
}
function coFlow() {
  const { l } = coLesson();
  return co.tryIdx >= 0 ? l.try[co.tryIdx].flow : l.flow;
}
function coRenderCode(k) {
  const { l, lg } = coLesson(), T2 = coTrace(), st = k ? T2[k - 1] : null;
  const lines = coCode().replace(/\n$/, "").split("\n"), pseudo = l.pseudo || [];
  const ran = st ? st.line : 0, nxt = st ? st.next : T2[0] ? T2[0].line : 1, live = co.k < T2.length;
  const calling = st && st.ev === "call";
  const view = co.codeView || store2.get("lr.course.view") || "code";
  document.querySelectorAll(".co-views [data-view]").forEach((b) => b.setAttribute("aria-selected", b.dataset.view === view));
  const box = $5("#co-code");
  box.dataset.view = view;
  if (view === "flow") {
    box.innerHTML = `<div class="fl-wrap">${flChart(coFlow(), lg, { ran, next: live ? nxt : -1 })}</div><p class="fl-key"><span class="k-ran"></span>just ran <span class="k-next"></span>runs next. Diamonds are questions: follow <b>${lg === "java" ? "true" : "True"}</b> or <b>${lg === "java" ? "false" : "False"}</b>.</p>`;
    const r = box.querySelector(".fl-box.ran, .fl-q.ran");
    if (r && innerWidth > 760) {
      const bb = box.getBoundingClientRect(), rb = r.getBoundingClientRect();
      if (rb.top < bb.top || rb.bottom > bb.bottom) box.scrollTop += rb.top - bb.top - bb.height / 3;
    }
  } else {
    box.innerHTML = `<pre class="co-pre${view === "both" ? " both" : ""}" style="--cw:${Math.max(...lines.map((t) => t.length))}" aria-label="${coLangName(lg)} program">${lines.map((t, i) => {
      const n = i + 1, cls = (n === ran ? calling ? " is-call" : st.ev === "error" ? " is-err" : " is-ran" : "") + (n === nxt && live ? " is-next" : "");
      const tag = n === ran ? `<span class="co-tag">${calling ? "calling" : st.ev === "error" ? "error" : "just ran"}</span>` : n === nxt && live ? '<span class="co-tag nx">next</span>' : "<span></span>";
      const en = view === "both" ? `<span class="co-en">${t.trim() && pseudo[i] ? coFmt(pseudo[i]) : ""}</span>` : "";
      return `<div class="co-ln${cls}"><span class="n">${n}</span><span class="t">${coHl(t, lg) || " "}</span>${en}${tag}</div>`;
    }).join("")}</pre>`;
    const r = box.querySelector(".is-ran, .is-call, .is-err");
    if (r && innerWidth > 760) {
      const bb = box.getBoundingClientRect(), rb = r.getBoundingClientRect();
      if (rb.top < bb.top || rb.bottom > bb.bottom) box.scrollTop += rb.top - bb.top - bb.height / 3;
    }
  }
  document.querySelectorAll(".co-tries [data-try]").forEach((b) => b.setAttribute("aria-selected", +b.dataset.try === co.tryIdx));
}
function coBlockEnd(src, h) {
  const ind = (t) => t.length - t.trimStart().length, base = ind(src[h - 1] || "");
  let e = h;
  for (let i = h; i < src.length; i++) {
    const t = src[i];
    if (!t.trim()) {
      continue;
    }
    if (ind(t) > base) e = i + 1;
    else {
      if (/^\s*\}/.test(t) && ind(t) === base) e = i + 1;
      break;
    }
  }
  return e;
}
function coLookup(st, name) {
  const top = st.frames[st.frames.length - 1], g = st.frames[0];
  const v = top && top.vars.find(([n]) => n === name) || g && g !== top && g.vars.find(([n]) => n === name);
  return v ? v[1] : null;
}
var CO_FOR = [/^for\s+([A-Za-z_]\w*)\s+in\s+([A-Za-z_][\w.]*)\s*:$/, /^for\s*\(\s*(?:final\s+)?[\w<>\[\], ?]+?\s+([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*\)\s*\{?$/];
function coForAt(src, line) {
  const s = (src[line - 1] || "").trim().replace(/^\}\s*/, "");
  for (const re of CO_FOR) {
    const m = s.match(re);
    if (m) return m;
  }
  return null;
}
function coLoopAt(k) {
  const T2 = coTrace(), st = T2[k - 1];
  if (!st || st.ev !== "line" && st.ev !== "end") return null;
  const src = coCode().split("\n"), m = coForAt(src, st.line);
  if (!m) return null;
  const ref = coLookup(st, m[2]), r = ref && "r" in ref && st.heap[ref.r] && st.heap[ref.r].items && st.heap[ref.r].t !== "set" ? String(ref.r) : null;
  if (!r) return null;
  const depth = st.frames.length, end = coBlockEnd(src, st.line);
  let n = 0;
  for (let j = k - 1; j >= 0; j--) {
    const t = T2[j];
    if (t.frames.length > depth || t.ev !== "line" && t.ev !== "end") continue;
    if (t.frames.length < depth) break;
    if (t.line === st.line) n++;
    else if (t.line < st.line || t.line > end) break;
  }
  const items = st.heap[r].items, ind = (x) => (x || "").length - (x || "").trimStart().length;
  const inside = st.ev === "line" && st.next > st.line && st.next <= end && ind(src[st.next - 1]) > ind(src[st.line - 1]);
  const v = coLookup(st, m[1]);
  if (inside && n >= 1 && n <= items.length && v && JSON.stringify(items[n - 1]) === JSON.stringify(v)) return { r, idx: n - 1, len: items.length, v: m[1], coll: m[2], line: st.line };
  if (!inside && n === items.length + 1) return { r, idx: items.length, len: items.length, v: m[1], coll: m[2], line: st.line, end: true };
  return null;
}
var CO_RANGE_NAMES = ["lo", "hi", "low", "high", "left", "right", "start", "end"];
function coPtrNames() {
  const code = coCode().replace(/#.*$|\/\/.*$/gm, ""), set = /* @__PURE__ */ new Set(), re = /[A-Za-z_]\w*\s*\[\s*([A-Za-z_]\w*)\s*\]/g;
  let m;
  while (m = re.exec(code)) set.add(m[1]);
  if (set.size) CO_RANGE_NAMES.forEach((n) => {
    if (new RegExp("\\b" + n + "\\b").test(code)) set.add(n);
  });
  return set;
}
function coPointsAt(st, who) {
  if (!who || !coLayout || !coLayout.ptr.has(who)) return "";
  const top = st.frames[st.frames.length - 1], v = top && top.vars.find(([n]) => n === who);
  if (!v || !("p" in v[1]) || !/^-?\d+$/.test(v[1].p)) return "";
  const i = +v[1].p, seq = top.vars.find(([, x]) => "r" in x && st.heap[x.r] && st.heap[x.r].items && st.heap[x.r].t !== "set");
  if (!seq) return "";
  const items = st.heap[seq[1].r].items;
  if (i >= 0 && i < items.length) return ` On the stage, <code>${esc6(who)}</code> now points at slot ${i} of <code>${esc6(seq[0])}</code>, which holds <code>${esc6(coText(items[i], st))}</code>.`;
  if (i === items.length || i === -1) return ` That is just past the edge of <code>${esc6(seq[0])}</code>, so it no longer picks out a slot.`;
  return "";
}
function coPointers(st, r, len) {
  const top = st.frames[st.frames.length - 1];
  if (!top || !coLayout || !coLayout.ptr.size) return [];
  if (!top.vars.some(([, v]) => "r" in v && String(v.r) === r)) return [];
  const at = {};
  top.vars.forEach(([n, v]) => {
    if (!coLayout.ptr.has(n) || !("p" in v) || !/^-?\d+$/.test(v.p)) return;
    const i = +v.p;
    if (i < 0 || i > len) return;
    (at[i] = at[i] || []).push(n);
  });
  return Object.keys(at).map((i) => ({ i: +i, names: at[i] }));
}
function coSameItem(a, b, lp) {
  const v = coLookup(b, lp.v), o = b.heap[lp.r];
  return v && o && o.items && JSON.stringify(o.items[lp.idx]) === JSON.stringify(v);
}
function coFocus(k) {
  const T2 = coTrace(), st = k ? T2[k - 1] : null, out = { loop: null, reads: [] };
  if (!st || st.ev !== "line" && st.ev !== "end") return out;
  const src = coCode().split("\n"), raw = src[st.line - 1] || "";
  out.loop = coLoopAt(k);
  if (!out.loop) {
    let h = 0;
    for (let i = 1; i < st.line; i++) if (coForAt(src, i) && coBlockEnd(src, i) >= st.line) h = i;
    if (h) {
      const depth = st.frames.length, end = coBlockEnd(src, h);
      for (let j = k - 2; j >= 0; j--) {
        const t = T2[j];
        if (t.frames.length > depth || t.ev !== "line") continue;
        if (t.frames.length < depth || t.line < h || t.line > end) break;
        if (t.line === h) {
          const lp = coLoopAt(j + 1);
          if (lp && !lp.end && coSameItem(T2[j], st, lp)) out.loop = lp;
          break;
        }
      }
    }
  }
  const re = /(^|[^\w.\]])([A-Za-z_]\w*)\s*\[\s*([A-Za-z_]\w*|-?\d+|'[^']*'|"[^"]*")\s*\]/g;
  const code = raw.replace(/#.*$|\/\/.*$/, "");
  let x;
  while (x = re.exec(code)) {
    const ref = coLookup(st, x[2]);
    if (!ref || !("r" in ref)) continue;
    const o = st.heap[ref.r], key = x[3];
    if (!o) continue;
    let val = null;
    if (/^-?\d+$/.test(key)) val = +key;
    else if (/^['"]/.test(key)) val = key.slice(1, -1);
    else {
      const kv = coLookup(st, key);
      if (!kv || !("p" in kv)) continue;
      val = /^-?\d+$/.test(kv.p) ? +kv.p : kv.p.replace(/^['"]|['"]$/g, "");
    }
    if (o.items && o.t !== "set" && typeof val === "number") {
      const i = val < 0 && coLesson().lg === "py" ? o.items.length + val : val;
      if (i >= 0 && i < o.items.length) out.reads.push({ r: String(ref.r), idx: i, text: x[2] + "[" + key + "]", lit: /^-?\d+$/.test(key), val: coText(o.items[i], st) });
    } else if (o.entries) {
      const i = o.entries.findIndex(([kk]) => "p" in kk && kk.p.replace(/^['"]|['"]$/g, "") === String(val));
      if (i >= 0) out.reads.push({ r: String(ref.r), entry: i, text: x[2] + "[" + key + "]", val: coText(o.entries[i][1], st) });
    }
  }
  return out;
}
var coLayout = null;
var CO_CW = 46;
var CO_ROW = 32;
var CO_FW = 232;
var GAP = 44;
function coObjSize(o) {
  if (!o) return { w: 120, h: 40 };
  if (o.t === "list" || o.t === "tuple" || o.t === "array" || o.t === "set") return { w: Math.max(1, o.items.length) * CO_CW + 16, h: 84 };
  if (o.t === "dict") return { w: 196, h: 34 + Math.max(1, o.entries.length) * CO_ROW };
  if (o.t === "obj" || o.t === "func" && o.fields) return { w: 210, h: 34 + Math.max(1, o.fields.length) * CO_ROW };
  if (o.t === "class") return { w: 200, h: Math.max(66, 34 + o.methods.length * 26 + o.fields.length * CO_ROW + 6) };
  return { w: 140, h: 40 };
}
function coBuildLayout() {
  const T2 = coTrace(), size = {}, level = {}, parent = {}, order = [], ptr = coPtrNames();
  T2.forEach((st, si) => {
    const seen = /* @__PURE__ */ new Set();
    const visit = (v, lv, par) => {
      if (!v || !("r" in v)) return;
      const r = String(v.r), o = st.heap[r];
      if (!o) return;
      if (seen.has(r)) return;
      seen.add(r);
      if (!(r in level)) {
        level[r] = lv;
        parent[r] = par;
        order.push(r);
      } else if (lv < level[r]) {
        level[r] = lv;
        parent[r] = par;
      }
      const s = coObjSize(o);
      if (ptr.size && o.items && o.t !== "set") s.h += 22;
      size[r] = { w: Math.max(size[r] ? size[r].w : 0, s.w), h: Math.max(size[r] ? size[r].h : 0, s.h) };
      coKids(o).forEach((c) => visit(c, lv + 1, r));
    };
    if (coLesson().lg === "java") Object.keys(st.heap).forEach((r) => {
      if (st.heap[r].t === "class") visit({ r }, 0, null);
    });
    st.frames.forEach((f) => {
      f.vars.forEach(([, v]) => visit(v, 0, null));
      if (f.ret) visit(f.ret, 0, null);
    });
  });
  const cols = {};
  order.forEach((r) => {
    (cols[level[r]] = cols[level[r]] || []).push(r);
  });
  const pos = {};
  let x = CO_FW + 72, maxY = 0;
  Object.keys(cols).sort((a, b) => a - b).forEach((lv) => {
    let y = 40, w = 0;
    cols[lv].forEach((r) => {
      const p = parent[r];
      if (p && pos[p]) y = Math.max(y, pos[p].y);
      pos[r] = { x, y };
      y += size[r].h + 34;
      w = Math.max(w, size[r].w);
    });
    maxY = Math.max(maxY, y);
    x += w + 70;
  });
  let fh = 40;
  T2.forEach((st) => {
    let y = 40;
    st.frames.forEach((f) => {
      y += 40 + Math.max(1, f.vars.length) * CO_ROW + 16 + 18;
    });
    fh = Math.max(fh, y);
  });
  return { pos, size, ptr, W: Math.max(760, x - 40), H: Math.max(320, maxY + 10, fh + 10) };
}
function coKids(o) {
  if (!o) return [];
  if (o.items) return o.items;
  if (o.entries) return [].concat(...o.entries);
  if (o.fields) return o.fields.map((f) => f[1]);
  return [];
}
function coDraw(k, animate) {
  const T2 = coTrace(), st = k ? T2[k - 1] : { frames: [], heap: {}, out: "" }, pv = k > 1 ? T2[k - 2] : { frames: [], heap: {}, out: "" };
  const { lg } = coLesson();
  if (!coLayout) coLayout = coBuildLayout();
  const L2 = coLayout, svg = $5("#co-svg");
  svg.setAttribute("viewBox", `0 0 ${L2.W} ${L2.H}`);
  coRenderCode(k);
  const anchors = {}, wires = [], F = coFocus(k);
  let h = `<defs><marker id="co-ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="co-ah"/></marker></defs>`;
  h += `<text class="co-area" x="16" y="22">${lg === "java" ? "Stack" : "Names"}</text><text class="co-area" x="${CO_FW + 72}" y="22">${lg === "java" ? "Heap" : "Objects"}</text>`;
  h += `<line class="co-divider" x1="${CO_FW + 40}" y1="10" x2="${CO_FW + 40}" y2="${L2.H - 10}"/>`;
  let y = 40;
  const pvTop = pv.frames.length;
  st.frames.forEach((f, i) => {
    const rows = Math.max(1, f.vars.length), fhh = 40 + rows * CO_ROW + 10, x = 16 + i * 6;
    const active = i === st.frames.length - 1, fresh = animate && i >= pvTop;
    const pf = pv.frames[i] && pv.frames[i].name === f.name ? pv.frames[i] : null;
    const prevVars = new Map((pf ? pf.vars : []).map(([n, v]) => [n, JSON.stringify(v)]));
    h += `<g class="co-frame${active ? " on" : ""}${fresh ? " born" : ""}" data-key="f${i}">`;
    h += `<rect class="co-side" x="${x + 5}" y="${y + 6}" width="${CO_FW - 6 * i}" height="${fhh}" rx="10"/><rect class="co-face" x="${x}" y="${y}" width="${CO_FW - 6 * i}" height="${fhh}" rx="10"/>`;
    h += `<text class="co-fname" x="${x + 14}" y="${y + 24}">${esc6(coFrameTitle(f, lg))}</text>`;
    if (!f.vars.length) h += `<text class="co-empty" x="${x + 14}" y="${y + 56}">no variables yet</text>`;
    f.vars.forEach(([n, v], j) => {
      const ry = y + 36 + j * CO_ROW, sx2 = x + CO_FW - 6 * i - 96, changed = animate && prevVars.has(n) && prevVars.get(n) !== JSON.stringify(v), isNew = animate && !prevVars.has(n) && !fresh;
      h += `<g class="co-var${changed ? " chg" : ""}${isNew ? " born" : ""}"><text class="co-vname" x="${x + 14}" y="${ry + 20}">${esc6(n)}</text>`;
      h += coSlot(sx2, ry + 3, 84, 26, v, st, changed || isNew);
      h += `</g>`;
      anchors["v:" + i + ":" + n] = { x: sx2 + 42, y: ry + 3, h: 26, right: sx2 + 84 };
      if ("r" in v) wires.push({ x1: sx2 + 42, y1: ry + 16, r: String(v.r), key: "v" + i + n, fresh: changed || isNew || fresh });
    });
    if (f.ret) {
      h += `<g class="co-ret born"><rect x="${x + CO_FW - 6 * i - 112}" y="${y + fhh - 4}" width="104" height="24" rx="12"/><text x="${x + CO_FW - 6 * i - 60}" y="${y + fhh + 12}" text-anchor="middle">returns ${esc6(f.ret.p || coText(f.ret, st))}</text></g>`;
    }
    anchors["f:" + i] = { x: x + 60, y, h: fhh, w: CO_FW - 6 * i };
    h += `</g>`;
    y += fhh + 18;
  });
  if (!st.frames.length) h += `<text class="co-empty" x="20" y="70">Nothing has run yet.</text>`;
  if (F.loop && !F.loop.end && L2.pos[F.loop.r]) {
    const fi = st.frames.length - 1, a = anchors["v:" + fi + ":" + F.loop.v] || anchors["v:0:" + F.loop.v], v = coLookup(st, F.loop.v);
    if (a && v && "p" in v) {
      const p = L2.pos[F.loop.r], sx2 = p.x + 8 + F.loop.idx * CO_CW + (CO_CW - 6) / 2, sy = p.y + 62, ex = a.right + 2, ey = a.y + 13;
      h += `<path class="co-take${animate ? " draw" : ""}" d="M${sx2} ${sy}C${sx2} ${sy + 40} ${ex + 60} ${ey} ${ex} ${ey}" pathLength="1"/>`;
    }
  }
  Object.keys(st.heap).forEach((r) => {
    const o = st.heap[r], p = L2.pos[r];
    if (!o || !p) return;
    const s = L2.size[r], before = pv.heap[r], isNew = animate && !before;
    h += coObj(r, o, before, p.x, p.y, s, st, isNew, animate, wires, F);
    anchors["o:" + r] = { x: p.x + 50, y: p.y, h: s.h };
  });
  const wireSvg = wires.map((w) => {
    const p = L2.pos[w.r];
    if (!p) return "";
    const x2 = p.x - 2, y2 = p.y + 17;
    const dx = Math.max(40, (x2 - w.x1) / 2);
    const d = x2 > w.x1 ? `M${w.x1} ${w.y1}C${w.x1 + dx} ${w.y1} ${x2 - dx} ${y2} ${x2} ${y2}` : `M${w.x1} ${w.y1}C${w.x1 + 60} ${w.y1 + 50} ${x2 - 60} ${y2 - 40} ${x2} ${y2}`;
    return `<path class="co-wire${w.fresh && animate ? " draw" : ""}" d="${d}" pathLength="1" marker-end="url(#co-ah)"/><circle class="co-wdot" cx="${w.x1}" cy="${w.y1}" r="4"/>`;
  }).join("");
  svg.innerHTML = h + `<g class="co-wires">${wireSvg}</g>`;
  const out = $5("#co-out"), old = pv.out || "", now = st.out || "";
  out.innerHTML = now.startsWith(old) && animate ? esc6(old) + (now.length > old.length ? `<mark>${esc6(now.slice(old.length))}</mark>` : "") : esc6(now);
  if (!now) out.innerHTML = '<span class="co-out-empty">Nothing printed yet</span>';
  coBubble(k, anchors, st);
}
function coFrameTitle(f, lg) {
  if (f.name === "global") return "Global names";
  if (lg === "java" && f.name === "main") return "main";
  return f.name + "()";
}
function coSlot(x, y, w, h, v, st, flash) {
  if ("r" in v) return `<rect class="co-slot ref${flash ? " flash" : ""}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`;
  const t = v.p.length > 11 ? v.p.slice(0, 10) + "…" : v.p;
  return `<rect class="co-slot${flash ? " flash" : ""}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><text class="co-val${/^['"]/.test(v.p) ? " s" : ""}" x="${x + w / 2}" y="${y + h / 2 + 5}" text-anchor="middle">${esc6(t)}</text>`;
}
function coObj(r, o, before, x, y, s, st, isNew, animate, wires, F) {
  const kind = o.t === "obj" || o.t === "func" && o.fields ? "obj" : o.t === "class" ? "cls" : o.t === "dict" ? "dict" : o.t === "func" || o.t === "other" || o.t === "gen" || o.t === "enum" ? "misc" : "seq";
  let h = `<g class="co-o k-${kind}${isNew ? " born" : ""}" data-key="o${r}">`;
  const w = s.w, hh = s.h;
  const title = o.cls === "iterator" ? "iterator" : o.t === "obj" ? `${o.cls} object` : o.t === "class" ? `class ${o.name}${o.base ? "(" + o.base + ")" : ""}` : o.t === "func" ? `function ${o.name}` : o.t === "gen" ? `generator ${o.name}` : o.t === "array" ? o.cls : o.cls ? o.cls : o.t;
  h += `<rect class="co-oside" x="${x + 6}" y="${y + 7}" width="${w}" height="${hh}" rx="10"/><rect class="co-oface" x="${x}" y="${y}" width="${w}" height="${hh}" rx="10"/>`;
  h += `<text class="co-otitle" x="${x + 12}" y="${y + 21}">${esc6(title)}</text>`;
  const changedAt = (i, v) => animate && before && JSON.stringify(coKids(before)[i]) !== JSON.stringify(v);
  if (kind === "seq") {
    const items = o.items, PT = coPointers(st, r, items.length), at = (n) => {
      const p = PT.find((q) => q.names.includes(n));
      return p ? p.i : null;
    };
    let lo = null, hi = null;
    [["lo", "hi"], ["low", "high"], ["left", "right"]].forEach(([a, b]) => {
      if (lo === null && at(a) !== null && at(b) !== null) {
        lo = at(a);
        hi = at(b);
      }
    });
    if (!items.length) h += `<text class="co-empty" x="${x + 12}" y="${y + 56}">empty</text>`;
    items.forEach((v, i) => {
      const cx = x + 8 + i * CO_CW;
      const fl = animate && (!before || !before.items || i >= before.items.length || JSON.stringify(before.items[i]) !== JSON.stringify(v));
      const out = lo !== null && (i < lo || i > hi);
      if (out) h += `<g class="co-gone">`;
      h += coSlot(cx, y + 32, CO_CW - 6, 30, v, st, fl && !isNew);
      if (out) h += `</g>`;
      if (o.t !== "set") h += `<text class="co-idx" x="${cx + (CO_CW - 6) / 2}" y="${y + 77}" text-anchor="middle">${i}</text>`;
      if ("r" in v) wires.push({ x1: cx + (CO_CW - 6) / 2, y1: y + 47, r: String(v.r), key: "o" + r + "i" + i, fresh: fl });
      const lp = F && F.loop && F.loop.r === r && F.loop.idx === i, rd = F && F.reads.find((q) => q.r === r && q.idx === i);
      if (lp || rd) h += `<rect class="co-cur${lp ? " loop" : ""}" x="${cx - 3}" y="${y + 29}" width="${CO_CW}" height="36" rx="8"/>`;
    });
    PT.forEach((pt) => {
      const px = x + 8 + pt.i * CO_CW + (CO_CW - 6) / 2;
      h += `<g class="co-ptr"><path d="M${px - 5} ${y + 87}L${px} ${y + 81}L${px + 5} ${y + 87}z"/><text x="${px}" y="${y + 100}" text-anchor="middle">${esc6(pt.names.join(" "))}</text></g>`;
    });
    const L0 = F && F.loop && F.loop.r === r ? F.loop : null, RD = F ? F.reads.filter((q) => q.r === r && "idx" in q) : [];
    if (L0 && L0.end) {
      const gx = x + w + 12;
      h += `<rect class="co-cur end" x="${gx}" y="${y + 32}" width="${CO_CW - 6}" height="30" rx="6"/><text class="co-idx" x="${gx + (CO_CW - 6) / 2}" y="${y + 51}" text-anchor="middle">end</text>`;
    }
    let tag = L0 ? L0.end ? `${L0.coll}: no items left, so the loop ends` : `${L0.v} = item ${L0.idx} · round ${L0.idx + 1} of ${L0.len}` : RD.length ? "this line reads " + RD.map((q) => q.lit ? `${q.text} = ${q.val}` : `${q.text}, slot ${q.idx} = ${q.val}`).join("; ") : "";
    if (lo !== null && !tag && (lo > 0 || hi < items.length - 1)) tag = lo > hi ? "lo passed hi: nothing left to search" : `still in play: slots ${lo} to ${hi}`;
    if (tag) h += `<text class="co-tag${L0 ? " loop" : ""}" x="${x + 4}" y="${y + hh + 19}">${esc6(tag)}</text>`;
  } else if (kind === "dict") {
    o.entries.forEach(([kk, v], i) => {
      const ry = y + 30 + i * CO_ROW;
      const bi = before && before.entries ? before.entries.findIndex((e) => JSON.stringify(e[0]) === JSON.stringify(kk)) : -1;
      const fl = animate && !isNew && (bi < 0 || JSON.stringify(before.entries[bi][1]) !== JSON.stringify(v));
      h += coSlot(x + 8, ry, 86, 26, kk, st, false) + coSlot(x + 100, ry, 86, 26, v, st, fl);
      if ("r" in v) wires.push({ x1: x + 143, y1: ry + 13, r: String(v.r), key: "o" + r + "e" + i, fresh: fl });
      if (F && F.reads.some((q) => q.r === r && q.entry === i)) h += `<rect class="co-cur" x="${x + 5}" y="${ry - 3}" width="${w - 10}" height="32" rx="8"/>`;
    });
    const RE = F ? F.reads.filter((q) => q.r === r && "entry" in q) : [];
    if (RE.length) h += `<text class="co-tag" x="${x + 4}" y="${y + hh + 19}">${esc6("this line reads " + RE.map((q) => q.text + " = " + q.val).join("; "))}</text>`;
    if (!o.entries.length) h += `<text class="co-empty" x="${x + 12}" y="${y + 52}">empty</text>`;
  } else if (kind === "obj") {
    o.fields.forEach(([n, v], i) => {
      const ry = y + 30 + i * CO_ROW;
      const bi = before && before.fields ? before.fields.findIndex((e) => e[0] === n) : -1;
      const fl = animate && !isNew && (bi < 0 || JSON.stringify(before.fields[bi][1]) !== JSON.stringify(v));
      h += `<text class="co-fld" x="${x + 12}" y="${ry + 18}">${esc6(n)}</text>` + coSlot(x + w - 100, ry, 90, 26, v, st, fl);
      if ("r" in v) wires.push({ x1: x + w - 55, y1: ry + 13, r: String(v.r), key: "o" + r + "f" + n, fresh: fl });
    });
    if (!o.fields.length) h += `<text class="co-empty" x="${x + 12}" y="${y + 54}">no fields yet</text>`;
  } else if (kind === "cls") {
    let ry = y + 30;
    o.fields.forEach(([n, v]) => {
      const bf = before && before.fields ? before.fields.find((e) => e[0] === n) : null;
      const fl = animate && !isNew && (!bf || JSON.stringify(bf[1]) !== JSON.stringify(v));
      h += `<text class="co-fld" x="${x + 12}" y="${ry + 18}">${esc6(n)}</text>` + coSlot(x + w - 100, ry, 90, 26, v, st, fl);
      ry += CO_ROW;
    });
    o.methods.forEach((m) => {
      h += `<g class="co-meth"><rect x="${x + 10}" y="${ry + 2}" width="${w - 20}" height="22" rx="11"/><text x="${x + 22}" y="${ry + 17}">${esc6(m)}()</text></g>`;
      ry += 26;
    });
  }
  return h + "</g>";
}
function coBubble(k, anchors, st) {
  const b = $5("#co-bubble");
  if (!b) return;
  if (!k || co.pending) {
    b.hidden = true;
    return;
  }
  const note = coNote(k) || {}, auto = coAuto(k), talk = note.talk || auto.talk;
  const fi = st.frames.length - 1, top = st.frames[fi];
  let a = null, label = note.who ? coWhoLabel(note.who) : auto.label;
  const who = note.who || (st.ev === "call" || st.ev === "return" ? null : (coChanges(k > 1 ? coTrace()[k - 2] : { frames: [], heap: {} }, st)[0] || {}).who);
  const autoObj = !note.who && (coChanges(k > 1 ? coTrace()[k - 2] : { frames: [], heap: {} }, st)[0] || {}).obj;
  if (who === "out" || !who && !autoObj && st.ev === "line" && st.out !== (k > 1 ? coTrace()[k - 2].out : "")) {
    a = "out";
    label = "Output";
  } else if (who) {
    for (let i = fi; i >= 0 && !a; i--) {
      const v = st.frames[i].vars.find(([n]) => n === who);
      if (v) {
        a = note.who && "r" in v[1] && anchors["o:" + v[1].r] ? anchors["o:" + v[1].r] : anchors["v:" + i + ":" + who];
      }
    }
  } else if (autoObj) {
    a = anchors["o:" + autoObj];
  }
  if (!a && top) a = anchors["f:" + fi];
  if (!a) {
    b.hidden = true;
    return;
  }
  b.innerHTML = `<b>${esc6(label)}</b>${coFmt(talk)}`;
  coBubbleAt = null;
  b.hidden = false;
  b.classList.remove("pop");
  void b.offsetWidth;
  b.classList.add("pop");
  coPlaceBubble(b, a, st, anchors);
  coBubbleAt = () => {
    if (!b.hidden) coPlaceBubble(b, a, st, anchors);
  };
}
var coBubbleAt = null;
function coPlaceBubble(b, a, st, anchors) {
  const stage = $5("#co-stage"), svg = $5("#co-svg");
  if (!stage || !svg) return;
  if (a === "out") {
    b.dataset.side = "above";
    b.style.left = "16px";
    b.style.top = "";
    b.style.bottom = "12px";
    b.style.setProperty("--tail", "40px");
    b.style.maxWidth = "340px";
    return;
  }
  const box = svg.getBoundingClientRect(), sb = stage.getBoundingClientRect(), vb = svg.viewBox.baseVal, sc = Math.min(box.width / vb.width, box.height / vb.height);
  const ox = box.left - sb.left + (box.width - vb.width * sc) / 2, oy = box.top - sb.top + (box.height - vb.height * sc) / 2, px = ox + a.x * sc, py = oy + a.y * sc;
  b.style.bottom = "";
  b.style.maxWidth = Math.min(300, sb.width - 24) + "px";
  const bw = b.offsetWidth, bh = b.offsetHeight;
  const L2 = coLayout, boxes = Object.keys(st.heap).filter((r) => L2.pos[r]).map((r) => ({ x: ox + L2.pos[r].x * sc, y: oy + L2.pos[r].y * sc, w: (L2.size[r].w + 8) * sc, h: (L2.size[r].h + 30) * sc })).concat(st.frames.map((f, i) => anchors["f:" + i]).filter(Boolean).map((f) => ({ x: ox + (f.x - 60) * sc, y: oy + f.y * sc, w: f.w * sc, h: f.h * sc })));
  const G = 8, hides = (x, y) => boxes.reduce((t, o) => t + Math.max(0, Math.min(x + bw, o.x + o.w + G) - Math.max(x, o.x - G)) * Math.max(0, Math.min(y + bh, o.y + o.h + G) - Math.max(y, o.y - G)), 0) + (x < 4 || x + bw > sb.width - 4 || y < 4 || y + bh > sb.height - 4 ? 1e7 : 0);
  const cands = [];
  if (a.right) {
    const rx = ox + a.right * sc + 16, cy = py + a.h * sc / 2, tt = Math.max(6, cy - bh / 2);
    cands.push({ side: "right", x: rx, y: tt, tailY: cy - tt });
  }
  const left = Math.max(8, Math.min(sb.width - bw - 8, px - 30));
  cands.push({ side: "above", x: left, y: py - bh - 14 });
  cands.push({ side: "below", x: left, y: py + (a.h || 30) * sc + 14 });
  let best = cands[0], bs = Infinity;
  cands.forEach((c) => {
    const v = hides(c.x, c.y);
    if (v < bs) {
      bs = v;
      best = c;
    }
  });
  if (bs > 0) {
    let near = Infinity;
    for (let y = 8; y + bh < sb.height - 4; y += 16) for (let x = 8; x + bw < sb.width - 4; x += 16) {
      if (hides(x, y)) continue;
      const d = Math.hypot(x + bw / 2 - px, y + bh / 2 - py);
      if (d < near) {
        near = d;
        best = { side: "none", x, y };
      }
    }
  }
  b.dataset.side = best.side;
  b.style.left = best.x + "px";
  b.style.top = best.y + "px";
  if (best.side === "right") b.style.setProperty("--tail-y", best.tailY + "px");
  else b.style.setProperty("--tail", Math.max(14, Math.min(bw - 14, px - best.x)) + "px");
}
document.addEventListener("keydown", (e) => {
  if (typeof mode === "undefined" || mode !== "lesson" || co.view !== "lesson" || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || "")) return;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    coStop();
    coSyncPlay();
    if (!co.pending) coGo(co.k + 1, true);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    coStop();
    coSyncPlay();
    if (co.pending) {
      co.pending = 0;
      coGo(co.k, false);
    } else coGo(co.k - 1, false);
  }
});
var coResizeT = 0;
window.addEventListener("resize", () => {
  clearTimeout(coResizeT);
  coResizeT = setTimeout(() => {
    if (typeof mode !== "undefined" && mode === "lesson" && co.view === "lesson" && co.id && !co.pending) coDraw(co.k, false);
  }, 120);
});
window.LR_COURSE = { map: (lg) => {
  if (mode !== "lesson") setMode("lesson");
  if (lang3 !== lg) setLang(lg);
  co.view = "map";
  renderCourse();
}, open: coOpen, go: (k) => coGo(k, false), state: () => ({ ...co }), trace: () => coTrace(), focus: (k) => coFocus(k), code: () => coCode(), lessons: (lg) => coAll(lg).map((x) => x.l) };

// src/js/09-home.js
function practiceKeys(e) {
  if (e.target.closest && e.target.closest("textarea, input")) return;
  if (!pr.trace || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "ArrowRight") {
    e.preventDefault();
    prGo(pr.i + 1);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    prGo(pr.i - 1);
  }
}
function lessonKeys(e) {
  if (e.target.closest && e.target.closest("#views, #vtabs, input, textarea, select")) return;
  if (e.altKey || e.ctrlKey || e.metaKey) return;
  if (lessonId !== "alias") {
    if (!tl.trace) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      tlNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      tlGo(tl.k - 1);
    } else if (e.key === "r" || e.key === "R") renderTL();
    return;
  }
  if (e.key === "ArrowRight") {
    e.preventDefault();
    next();
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    back();
  } else if (e.key === "r" || e.key === "R") {
    replay();
  } else if (e.key === "p" || e.key === "P") {
    togglePause();
  }
}
function coChapterNext(c) {
  return (c.lessons.find((l) => !coDone2(l.id)) || c.lessons[0]).id;
}
var OLD_LESSON = { alias: "py-alias" };
function goLesson(id) {
  id = OLD_LESSON[id] || id;
  if (/^dsa:/.test(id) && LR_META.dsa[id.slice(4)]) return dsOpen(id.slice(4), "story");
  if (coFind(id)) return coOpen(id);
  co.view = "map";
  setMode2("lesson");
}
function courseMap(lg) {
  window.LR_COURSE.map(lg);
}

// src/js/07-practice.js
import { Auth as Auth2 } from "lr-shell";
import { setLang as setLang2 } from "lr-shell";

// src/js/25-workspace.js
import { $ as $6, lrOn, store as store3 } from "lr-shell";
import { mode as mode2, setMode as setMode3 } from "lr-shell";
import { sx } from "lr-shell";
var ws = { focus: false, notes: store3.get("lr.notes.open") === "1" };
function wsNoteKey() {
  const s = curSel();
  if (!s) return null;
  if (s.kind === "problem") return "lr.notes." + s.id;
  if (s.kind === "blank") return "lr.notes.blank";
  return s.id ? "lr.notes.ex." + s.id : null;
}
var wsSavedT = 0;
function wsSaved() {
  const el = $6("#pr-saved");
  if (!el) return;
  clearTimeout(wsSavedT);
  el.textContent = "Saving…";
  wsSavedT = setTimeout(() => {
    el.textContent = "Saved";
    wsSavedT = setTimeout(() => {
      el.textContent = "";
    }, 1800);
  }, 350);
}
function wsSync() {
  const k = wsNoteKey(), box = $6("#pr-notes"), t = $6("#pr-notes-t");
  $6("#ws-notes").hidden = !k;
  box.hidden = !(ws.notes && k);
  $6("#ws-notes").setAttribute("aria-pressed", String(!box.hidden));
  if (k) {
    t.value = store3.get(k) || "";
    t.dataset.key = k;
    const s = curSel();
    $6("#pr-notes-l").textContent = s.kind === "problem" ? "Your notes on " + s.title : "Your notes";
  }
  $6("#ws-focus").setAttribute("aria-pressed", String(ws.focus));
  $6("#ws-focus").textContent = ws.focus ? "Exit focus" : "Focus";
}
function wsSetFocus(on) {
  ws.focus = !!on && mode2 === "practice" && pr.view !== "list";
  $6("#app").classList.toggle("ws-focus", ws.focus);
  wsSync();
  if (ws.focus) $6("#pr-code").focus();
}
function wsToggleNotes() {
  if (!wsNoteKey()) return;
  ws.notes = $6("#pr-notes").hidden;
  store3.set("lr.notes.open", ws.notes ? "1" : "0");
  wsSync();
  if (ws.notes) $6("#pr-notes-t").focus();
}
$6("#pr-notes-t").addEventListener("input", (e) => {
  const k = e.target.dataset.key;
  if (!k) return;
  const v = e.target.value;
  v.trim() ? store3.set(k, v) : store3.set(k, "");
  wsSaved();
});
$6("#ws-notes").onclick = wsToggleNotes;
$6("#ws-focus").onclick = () => wsSetFocus(!ws.focus);
$6("#ws-keys").onclick = () => wsKeys(true);
lrOn("render:practice", () => {
  if ((pr.view === "list" || pr.view === "hub") && ws.focus) wsSetFocus(false);
  else wsSync();
});
lrOn("mode:leave", (m) => {
  if (m !== "practice" && ws.focus) wsSetFocus(false);
});
var WS_KEYS = [
  ["Everywhere", [["/", "Search lessons, problems and labs"], ["Ctrl K", "Search from anywhere, even while typing"], ["?", "Show this list"], ["Esc", "Close a dialog, or leave focus mode"]]],
  ["Code editor", [["Ctrl Enter", "Run the examples, or run your code"], ["Tab", "Indent four spaces"], ["Alt F", "Focus mode on or off"], ["Alt N", "Show or hide your notes"]]],
  ["Stepping through code", [["← →", "Step back and forward"]]],
  ["Lessons", [["← →", "Previous and next step"]]],
  ["Algorithm visualizers", [["Space", "Play or pause"], ["← →", "Step back and forward"]]],
  ["Architecture playground", [["Ctrl Z", "Undo"], ["Ctrl Shift Z", "Redo (Ctrl Y works too)"], ["C", "Connect the selected part: arrows choose, Enter connects"], ["Ctrl D", "Duplicate the selected part"], ["Delete", "Remove the selected part or wire"], ["Alt ←↑→↓", "Move the selected part"], ["Shift F10", "Actions for the focused part or wire"], ["Esc", "Cancel a connection, or clear the selection"]]]
];
function wsKeys(open) {
  let d = $6("#ws-keysbox");
  if (!open) {
    if (d) {
      d.remove();
      const b = $6("#ws-keys");
      if (b && b.offsetParent) b.focus();
    }
    return;
  }
  if (d) return;
  d = document.createElement("div");
  d.id = "ws-keysbox";
  d.className = "ws-keys";
  d.innerHTML = `<div class="ws-keys-card" role="dialog" aria-modal="true" aria-labelledby="ws-keys-h"><div class="ws-keys-top"><h2 id="ws-keys-h">Keyboard shortcuts</h2><button type="button" class="ghost" id="ws-keys-x" aria-label="Close">✕</button></div>` + WS_KEYS.map(([g, L2]) => `<h3>${g}</h3><dl>${L2.map(([k, v]) => `<div><dt>${k.split(" ").map((x) => `<kbd>${x}</kbd>`).join(" ")}</dt><dd>${v}</dd></div>`).join("")}</dl>`).join("") + `<p class="ws-keys-foot">On a Mac, Ctrl can be Cmd and Alt is Option.</p></div>`;
  document.body.append(d);
  d.onclick = (e) => {
    if (e.target === d) wsKeys(false);
  };
  $6("#ws-keys-x").onclick = () => wsKeys(false);
  $6("#ws-keys-x").focus();
}
document.addEventListener("keydown", (e) => {
  const typing = e.target.closest && e.target.closest("input, textarea, select, [contenteditable]");
  if (e.key === "Escape") {
    if ($6("#ws-keysbox")) {
      e.preventDefault();
      wsKeys(false);
      return;
    }
    if (ws.focus && !(typeof sx !== "undefined" && sx.open)) {
      wsSetFocus(false);
      return;
    }
  }
  if (e.key === "?" && !typing && !e.ctrlKey && !e.metaKey && mode2 !== "auth") {
    e.preventDefault();
    wsKeys(!$6("#ws-keysbox"));
    return;
  }
  if (mode2 === "practice" && e.altKey && !e.ctrlKey && !e.metaKey && pr.view !== "list") {
    if (e.code === "KeyF") {
      e.preventDefault();
      wsSetFocus(!ws.focus);
    } else if (e.code === "KeyN") {
      e.preventDefault();
      wsToggleNotes();
    }
  }
});
window.LR_WS = { ws, setFocus: wsSetFocus, toggleNotes: wsToggleNotes, keys: wsKeys, open: openProblem, blank: openBlankEditor, go: (m) => setMode3(m), problems: () => ALL_PROBLEMS.map((p) => p.id) };

// src/js/07-practice.js
function renderPracticeCode() {
  const T2 = pr.trace, v = $7("#pr-view");
  if (!T2) return;
  const cur = T2.steps[pr.i];
  const p = curProblem(), exAt = p && !isOutProb(p) ? T2.src.lastIndexOf("# example") : -1;
  v.innerHTML = `<pre class="code">` + (pr.pre ? `<div class="demo-head">Example 1's input, set by the site. Not part of your answer.</div>` : "") + T2.src.map((t, k) => {
    if (k === exAt) return `<div class="demo-head">Added by the site to try your function on example 1. Not part of your answer.</div>`;
    const here = cur.line === k + 1;
    const cls = (here ? cur.error ? " err" : " active" : "") + (exAt >= 0 && k > exAt || k < pr.pre ? " demo" : "");
    return `<div class="ln${cls}"${here ? ' aria-current="true"' : ""}><span class="n">${k + 1}</span><span class="here">${here ? cur.error ? "!" : "▶" : ""}</span><span>${hl3(t) || " "}</span></div>`;
  }).join("") + `</pre>`;
  const a = v.querySelector(".ln.active, .ln.err");
  if (a) a.scrollIntoView({ block: "nearest" });
}
function renderDbg() {
  const T2 = pr.trace, box = $7("#pr-dbg");
  const cur = T2.steps[pr.i], n = T2.steps.length;
  const ex = explainStep(T2, pr.i);
  let h = `<div class="meta"><span>Step ${pr.i + 1} of ${n}</span><span class="phase">${cur.frames.length > 1 ? "inside " + esc7(cur.frames[cur.frames.length - 1].name) : "top level"}</span></div>`;
  const noStart = cur.error && n === 1;
  h += `<h2 class="step-title">${noStart ? "Python could not run this code" : pr.i === 0 ? "Ready to run" : "Line " + ex.ran + " ran"}</h2>`;
  if (pr.i > 0) h += `<div class="nextline" style="border-style:solid">${code$(ex.ranTxt)}</div>`;
  if (!noStart) h += `<ul class="happen">` + ex.items.filter((it) => it.k !== "err").map((it) => `<li class="k-${it.k}"><span>${it.h}</span></li>`).join("") + `</ul>`;
  const todo = unfinishedFns(T2.src.join("\n"));
  if (todo.length && !cur.error) h += `<div class="errbox warn"><b>Not written yet.</b> ${esc7(todo[0])}() still has only pass inside, so it gives back None. Write its body, then step through again.</div>`;
  if (cur.error) {
    const help = explainError(cur.errorType, cur.error, T2.src.join("\n"));
    h += `<div class="errbox"><b>${esc7(cur.errorType || "Error")}</b> on line ${cur.line}. ${help ? esc7(help) : "Read the highlighted line: the error happened while Python was running it."}</div>`;
  } else if (cur.done) h += `<div class="nextline"><b>Finished.</b> The program reached the end. Step back to review any line, or edit the code and run it again.</div>`;
  else h += `<div class="nextline"><b>Next:</b> line ${cur.line} ${code$(T2.src[cur.line - 1] || "")}</div>`;
  h += `<input type="range" class="scrub" id="pr-scrub" min="0" max="${n - 1}" value="${pr.i}" aria-label="Jump to step">`;
  const atEnd = pr.i >= n - 1;
  h += `<div class="dctl">
    <button class="btn" id="pr-back" ${pr.i === 0 ? "disabled" : ""} title="Back one step (←)">← Back</button>
    <button class="btn primary" id="pr-step" ${atEnd ? "disabled" : ""} title="Next step (→)">Step →</button>
    <button class="btn" id="pr-over" ${atEnd ? "disabled" : ""} title="Run the whole line, including any function it calls">Step over</button>
    <button class="btn" id="pr-out-btn" ${atEnd || cur.frames.length < 2 ? "disabled" : ""} title="Finish the current function">Step out</button>
    <button class="btn" id="pr-end" ${atEnd ? "disabled" : ""}>Run to end</button>
  </div>`;
  box.innerHTML = h;
  box.querySelector("#pr-back").onclick = () => prGo(pr.i - 1);
  box.querySelector("#pr-step").onclick = () => prGo(pr.i + 1);
  box.querySelector("#pr-over").onclick = () => {
    const d = cur.frames.length;
    let j = pr.i + 1;
    while (j < n - 1 && T2.steps[j].frames.length > d) j++;
    prGo(j);
  };
  box.querySelector("#pr-out-btn").onclick = () => {
    const d = cur.frames.length;
    let j = pr.i + 1;
    while (j < n - 1 && T2.steps[j].frames.length >= d) j++;
    prGo(j);
  };
  box.querySelector("#pr-end").onclick = () => prGo(n - 1);
  box.querySelector("#pr-scrub").oninput = (e) => prGo(+e.target.value, true);
}
function renderOut() {
  const T2 = pr.trace, o = $7("#pr-out");
  if (!T2) {
    o.textContent = "";
    $7("#pr-outcount").textContent = "";
    return;
  }
  const cur = T2.steps[pr.i], prev = T2.steps[pr.i - 1];
  const old = prev ? prev.out : "";
  const same = cur.out.startsWith(old);
  o.innerHTML = same ? esc7(old) + (cur.out.length > old.length ? `<span class="new">${esc7(cur.out.slice(old.length))}</span>` : "") : esc7(cur.out);
  if (cur.error) o.innerHTML += `
<span style="color:var(--bad)">${esc7(cur.error)}</span>`;
  o.scrollTop = o.scrollHeight;
}
function prGo(i, fromScrub) {
  if (!pr.trace) return;
  pr.i = Math.max(0, Math.min(pr.trace.steps.length - 1, i));
  renderPracticeCode();
  renderMem();
  renderOut();
  if (fromScrub) {
    const keep = document.activeElement && document.activeElement.id === "pr-scrub";
    renderDbg();
    if (keep) {
      const s = $7("#pr-scrub");
      s && s.focus();
    }
  } else {
    renderDbg();
  }
}
var PROB_ALGO = [
  [/\bbst\b|binary tree|traversal/, "tree"],
  [/binary search|bisect/, "binary-search"],
  [/two sum/, "two-sum"],
  [/merge two sorted|two pointers?/, "two-pointers"],
  [/sliding window|window/, "sliding-window"],
  [/bubble sort|insertion sort|insert into a sorted/, "insertion-sort"],
  [/fibonacci|recurs/, "recursion"],
  [/linked/, "linked-list"],
  [/graph|bfs|breadth/, "graph-bfs"],
  [/coin|dynamic programming/, "dp-coins"],
  [/bracket|parenthes|balanced|stack/, "stack"]
];
function probAlgo(p) {
  const t = (p.title + " " + (p.keywords || "")).toLowerCase();
  const m = PROB_ALGO.find(([re]) => re.test(t));
  return m && typeof lrMaybe("dsa").alFind === "function" ? lrMod("dsa").alFind(m[1]) : null;
}
var ALL_PROBLEMS = [];
var PROB_BY_ID = {};
var PROB_BY_LESSON = {};
var PROB_BY_REVIEW = {};
inTopicOrder(PROBLEMS).forEach((ps, k) => ps.forEach((p) => {
  const q = Object.assign({ topic: Object.keys(PROBLEMS).sort()[k] }, p);
  ALL_PROBLEMS.push(q);
  PROB_BY_ID[p.id] = q;
  PROB_BY_LESSON[p.lesson] = q;
  (PROB_BY_REVIEW[p.review] = PROB_BY_REVIEW[p.review] || []).push(q);
}));
function probLessonTitle(id) {
  if (/^dsa:/.test(id)) {
    const L2 = typeof lrMaybe("dsa").DS_LES !== "undefined" && lrMod("dsa").DS_LES[id.slice(4)];
    return L2 ? L2.title : "";
  }
  const f = typeof coFind === "function" && coFind(id);
  return f ? f.l.title : "";
}
var draftKey = (id) => "cs.draft.py." + id;
var isOutProb = (p) => p && p.kind === "output";
var normOut = (t) => String(t || "").split("\n").map((l) => l.replace(/\s+$/, "")).join("\n").replace(/^\n+|\n+$/g, "");
function problemCount(n) {
  return (PROBLEMS[n] || []).length;
}
function solvedCount(n) {
  return (PROBLEMS[n] || []).filter((p) => isSolved(p.id)).length;
}
Object.assign(pr, { view: "list", tab: "desc", hints: {}, solShown: /* @__PURE__ */ new Set(), filter: { level: "all", status: "all" }, pre: 0 });
function curSel() {
  return pr.sel[lang4];
}
function curProblem() {
  const s = curSel();
  return pr.view !== "play" && s && s.kind === "problem" ? PROB_BY_ID[s.id] : null;
}
function prSetView(v) {
  pr.view = v;
  document.body.dataset.prview = v;
  const el = $7("#practice");
  ["list", "solve", "debug", "play"].forEach((k) => el.classList.toggle("view-" + k, k === v));
}
function renderList() {
  const box = $7("#pr-list");
  if (lang4 === "java") {
    box.innerHTML = `<div class="pset-in"><h1>Problems</h1><p class="pset-sub">These problems are in Python, because Python runs right here in your browser. Learners Room does not run Java. To write some, use the <button type="button" class="link-btn inline" id="pset-blank">blank editor</button> and run it on your own computer.</p></div>`;
    $7("#pset-blank").onclick = () => openBlankEditor();
    return;
  }
  const F = pr.filter, total = ALL_PROBLEMS.length, done = ALL_PROBLEMS.filter((p) => isSolved(p.id)).length;
  let h = `<div class="pset-in"><a class="ph-back" href="#/practice" data-ph-hub><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>All subjects</a><div class="pset-top"><div><h1>Python problems</h1><p class="pset-sub">One problem for every lesson. Read it, try it, open a hint when you are stuck, and step through the solution line by line to see how it works.</p></div>
    <div class="pset-prog"><span><b>${done}</b> of ${total} solved</span><span class="bar"><i style="width:${total ? done / total * 100 : 0}%"></i></span></div></div>
    <div class="pset-filters" role="group" aria-label="Filter problems">` + ["all", "Easy", "Medium", "Hard"].map((l) => `<button type="button" class="chip" data-flevel="${l}" aria-pressed="${F.level === l}">${l === "all" ? "All levels" : l}</button>`).join("") + `<span class="sep" aria-hidden="true"></span>` + [["all", "All"], ["todo", "Not solved"], ["done", "Solved"]].map(([k, l]) => `<button type="button" class="chip" data-fstatus="${k}" aria-pressed="${F.status === k}">${l}</button>`).join("") + `</div>`;
  let lastLevel = "", shown = 0;
  CURRICULUM.py.forEach((t) => {
    const ps = (PROBLEMS[t.n] || []).map((p) => PROB_BY_ID[p.id]).filter((p) => (F.level === "all" || p.level === F.level) && (F.status === "all" || F.status === "done" === isSolved(p.id)));
    if (!ps.length) return;
    shown += ps.length;
    if (t.level !== lastLevel) {
      lastLevel = t.level;
      h += `<h2 class="pset-level">${esc7(t.level)}</h2>`;
    }
    const sc = solvedCount(t.n), all = problemCount(t.n);
    h += `<section class="pset-topic"><div class="pset-th"><span class="tnum">${t.n}</span><h3>${esc7(t.t)}</h3><span class="lib-cnt${sc === all ? " full" : ""}">${sc}/${all}</span></div><ol class="pset-rows">` + ps.map((p) => {
      const ok = isSolved(p.id);
      return `<li><button type="button" class="pset-row" data-prob="${p.id}"><span class="st${ok ? " ok" : ""}" aria-label="${ok ? "Solved" : "Not solved"}">${ok ? "✓" : ""}</span><span class="pt">${esc7(p.title)}</span><span class="ps">${esc7(probLessonTitle(p.review))}</span><span class="lvl lvl-${p.level.toLowerCase()}">${p.level}</span></button></li>`;
    }).join("") + `</ol></section>`;
  });
  if (!shown) h += `<p class="pset-empty">No problems match these filters.</p>`;
  box.innerHTML = h + `</div>`;
  box.querySelectorAll("[data-flevel]").forEach((b) => b.onclick = () => {
    pr.filter.level = b.dataset.flevel;
    renderList();
  });
  box.querySelectorAll("[data-fstatus]").forEach((b) => b.onclick = () => {
    pr.filter.status = b.dataset.fstatus;
    renderList();
  });
  box.querySelectorAll("[data-prob]").forEach((b) => b.onclick = () => openProblem(b.dataset.prob));
}
var exIn = (p, t) => isOutProb(p) ? t.before ? t.before.trim() : "(no input)" : (t.setup ? t.setup.trim() + "\n" : "") + t.call;
var exOut = (p, t) => isOutProb(p) ? t.output.replace(/\n$/, "") : t.expect;
var codeBlock = (src) => `<pre class="code sol-code">` + src.replace(/\s+$/, "").split("\n").map((t, k) => `<div class="ln"><span class="n">${k + 1}</span><span>${hl3(t) || " "}</span></div>`).join("") + `</pre>`;
function renderDesc() {
  const p = curProblem(), box = $7("#pr-desc");
  if (!p) return;
  const t = CURRICULUM.py.find((x) => x.n === p.topic), i = ALL_PROBLEMS.indexOf(p), nHints = pr.hints[p.id] || 0;
  let h = `<div class="desc-nav"><button type="button" class="link-btn" id="pd-list">← All problems</button><span class="spacer"></span>
    <button type="button" class="ghost sm" id="pd-prev" ${i <= 0 ? "disabled" : ""} aria-label="Previous problem" title="Previous problem">‹</button>
    <button type="button" class="ghost sm" id="pd-next" ${i >= ALL_PROBLEMS.length - 1 ? "disabled" : ""} aria-label="Next problem" title="Next problem">›</button></div>
    <div class="desc-tabs" role="tablist" aria-label="Problem">` + [["desc", "Description"], ["hints", "Hints"], ["sol", "Solution"]].map(([k, l]) => `<button type="button" role="tab" data-dtab="${k}" aria-selected="${pr.tab === k}">${l}</button>`).join("") + `</div><div class="desc-body">`;
  if (pr.tab === "desc") {
    h += `<h1 class="desc-title">${i + 1}. ${esc7(p.title)}</h1>
      <div class="prob-meta"><span class="lvl lvl-${p.level.toLowerCase()}">${p.level}</span><span>${esc7(p.topic + " " + (t ? t.t : ""))}</span>${isSolved(p.id) ? '<span class="solved-pill">✓ Solved</span>' : ""}</div>
      <div class="desc-story">${p.story.split(/\n\n+/).map((x) => `<p>${esc7(x)}</p>`).join("")}</div>` + p.tests.slice(0, 2).map((x, k) => `<div class="ex"><div class="ex-h">Example ${k + 1}</div><div class="ex-k">Input</div><pre>${esc7(exIn(p, x))}</pre><div class="ex-k">${isOutProb(p) ? "Prints" : "Returns"}</div><pre>${esc7(exOut(p, x))}</pre></div>`).join("") + (p.tests.length > 2 ? `<p class="desc-note">Submit also checks ${p.tests.length === 3 ? "1 more test that is" : p.tests.length - 2 + " more tests that are"} not shown here.</p>` : "") + (isOutProb(p) && p.tests[0].before ? `<p class="desc-note">The site sets the input names before your code runs, so do not set them yourself.</p>` : "") + `<div class="desc-links"><button type="button" class="link-btn inline" id="pd-lesson">Review the lesson: ${esc7(probLessonTitle(p.review))}</button>
      ${probAlgo(p) ? `<button type="button" class="link-btn inline" id="pd-algo">Watch the pattern run: ${esc7(probAlgo(p).title)}</button>` : ""}</div>`;
  } else if (pr.tab === "hints") {
    h += `<h2 class="desc-h">Hints</h2><p class="desc-note">Open one hint at a time, and try again after each one.</p><ol class="hints">` + p.hints.slice(0, nHints).map((x, k) => `<li><b>Hint ${k + 1}</b><p>${esc7(x)}</p></li>`).join("") + `</ol>` + (nHints < p.hints.length ? `<button type="button" class="btn" id="pd-hint">${nHints ? "Show the next hint" : "Show hint 1"}</button>` : `<p class="desc-note">That is every hint. Still stuck? The Solution tab explains the idea and lets you step through it.</p>`);
  } else if (!pr.solShown.has(p.id)) {
    h += `<div class="sol-gate"><h2 class="desc-h">Solution</h2><p>Give it a real try first: you learn the most from the attempt, even a wrong one. When you are ready, open the solution and step through it one line at a time.</p><button type="button" class="btn primary" id="pd-showsol">Show the solution</button></div>`;
  } else {
    h += `<h2 class="desc-h">The idea</h2><p class="desc-approach">${esc7(p.approach)}</p><h2 class="desc-h">Code</h2>${codeBlock(p.solution)}
      <div class="sol-actions"><button type="button" class="btn primary" id="pd-debugsol">Step through the solution</button><button type="button" class="btn" id="pd-copysol">Copy into my editor</button></div>`;
  }
  box.innerHTML = h + `</div>`;
  box.querySelector("#pd-list").onclick = () => {
    prSetView("list");
    renderList();
  };
  box.querySelector("#pd-prev").onclick = () => openProblem(ALL_PROBLEMS[i - 1].id);
  box.querySelector("#pd-next").onclick = () => openProblem(ALL_PROBLEMS[i + 1].id);
  box.querySelectorAll("[data-dtab]").forEach((b) => b.onclick = () => {
    if (b.dataset.dtab !== "desc" && typeof lrMaybe("drills").ivLocked === "function" && lrMod("drills").ivLocked()) return;
    pr.tab = b.dataset.dtab;
    renderDesc();
  });
  if (typeof lrMaybe("drills").ivPaint === "function") lrMod("drills").ivPaint();
  const on = (id, f) => {
    const b = box.querySelector(id);
    if (b) b.onclick = f;
  };
  on("#pd-lesson", () => goLesson(p.review));
  on("#pd-algo", () => alOpen(probAlgo(p).id));
  on("#pd-hint", () => {
    pr.hints[p.id] = nHints + 1;
    renderDesc();
  });
  on("#pd-showsol", () => {
    pr.solShown.add(p.id);
    renderDesc();
  });
  on("#pd-debugsol", () => prStart(false, true));
  on("#pd-copysol", () => {
    $7("#pr-code").value = p.solution;
    $7("#pr-code").dispatchEvent(new Event("input"));
    pr.results = null;
    renderConsole();
    $7("#pr-code").focus();
  });
}
var libOpen = /* @__PURE__ */ new Set();
function renderLib() {
  const C = CURRICULUM[lang4], sel = curSel() || {};
  let h = `<div class="lib-topic"><div class="lib-sub">Quick examples</div><ul>` + EXAMPLES[lang4].map((e) => `<li><button class="lib-item${sel.kind === "example" && sel.id === e.id ? " active" : ""}" data-ex="${e.id}"><span class="lib-t">${esc7(e.t)}</span></button></li>`).join("") + `</ul></div>`;
  C.forEach((t) => {
    const ids = (BUILT[lang4][t.n] || []).filter((id) => id !== "alias" && TL_LESSONS[id]);
    if (!ids.length) return;
    const open = libOpen.has("L" + t.n);
    h += `<div class="lib-topic"><button class="lib-tbtn" data-ltopic="L${t.n}" aria-expanded="${open}"><span class="tnum">${t.n}</span><span>${esc7(t.t)}</span><span class="lib-cnt">${ids.length}</span></button><ul${open ? "" : " hidden"}>` + ids.map((id) => `<li><button class="lib-item${sel.kind === "lesson" && sel.id === id ? " active" : ""}" data-les="${id}"><span class="lib-t">${esc7(TL_LESSONS[id].title)}</span></button></li>`).join("") + `</ul></div>`;
  });
  $7("#lib-list").innerHTML = h;
  $7("#lib-list").querySelectorAll("[data-ltopic]").forEach((b) => b.onclick = () => {
    const k = b.dataset.ltopic;
    libOpen.has(k) ? libOpen.delete(k) : libOpen.add(k);
    renderLib();
  });
  $7("#lib-list").querySelectorAll("[data-les]").forEach((b) => b.onclick = () => {
    prOpenCode(TL_LESSONS[b.dataset.les].code, "Lesson: " + TL_LESSONS[b.dataset.les].title, { kind: "lesson", id: b.dataset.les }, true);
    closeLibIfNarrow();
  });
  $7("#lib-list").querySelectorAll("[data-ex]").forEach((b) => b.onclick = () => {
    const e = EXAMPLES[lang4].find((x) => x.id === b.dataset.ex);
    $7("#pr-input").value = e.inp || "";
    prOpenCode(e.c, e.t, { kind: "example", id: e.id }, true);
    closeLibIfNarrow();
  });
}
function setLibOpen(open) {
  $7("#practice").classList.toggle("lib-open", open);
  $7("#lib-toggle").setAttribute("aria-expanded", open);
}
function closeLibIfNarrow() {
  if (innerWidth <= 1440) setLibOpen(false);
}
$7("#lib-toggle").onclick = () => setLibOpen(!$7("#practice").classList.contains("lib-open"));
$7("#lib-scrim").onclick = () => setLibOpen(false);
$7("#lib-problems").onclick = () => {
  setLibOpen(false);
  pr.view = "list";
  renderPractice();
};
function prOpenCode(code, title, sel, stay) {
  pr.sel[lang4] = sel || { kind: "lesson", id: null, title };
  if (sel) pr.sel[lang4].title = title;
  pr.code[lang4] = code;
  pr.view = "play";
  if (stay && mode3 === "practice") renderPractice();
  else setMode4("practice");
}
function openProblem(id) {
  const p = PROB_BY_ID[id];
  if (!p) return;
  if (lang4 !== "py") setLang2("py");
  pr.sel.py = { kind: "problem", id, title: p.title };
  pr.code.py = store4.get(draftKey(id)) || p.starter;
  pr.results = null;
  pr.watching = false;
  pr.tab = "desc";
  pr.view = "solve";
  if (mode3 === "practice") renderPractice();
  else setMode4("practice");
  $7("#practice").scrollTop = 0;
  scrollTo(0, 0);
  const d = $7("#pr-desc .desc-body");
  if (d) d.scrollTop = 0;
}
function openTopicProblems(n) {
  const ps = PROBLEMS[n] || [];
  if (!ps.length) return;
  const p = ps.find((x) => !isSolved(x.id)) || ps[0];
  openProblem(p.id);
}
function testItem(p, t, r, k) {
  const st = !r ? "idle" : r.ok ? "ok" : "bad", ico = st === "ok" ? "✓" : st === "bad" ? "✗" : "○";
  if (st === "ok") return `<li class="t-ok t-short"><span class="t-ico">✓</span><div class="t-name">${k < 2 ? "Example " + (k + 1) : "Test " + (k + 1)}</div></li>`;
  const head = `<div class="t-name">${k < 2 ? "Example " + (k + 1) : "Test " + (k + 1)}</div><div class="ex-k">Input</div><pre class="t-setup">${esc7(exIn(p, t))}</pre><div class="ex-k">Expected</div><pre class="t-setup">${esc7(exOut(p, t))}</pre>`;
  let got = "";
  if (r && !r.ok) got = r.error ? `<div class="t-got">${esc7(r.error)}</div>` : `<div class="ex-k">Yours</div><pre class="t-setup t-yours">${esc7(isOutProb(p) ? r.got || "(nothing printed)" : r.got)}</pre>`;
  return `<li class="t-${st}"><span class="t-ico">${ico}</span><div>${head}${got}${r && r.help ? `<div class="t-help">${esc7(r.help)}</div>` : ""}</div></li>`;
}
function renderConsole() {
  const p = curProblem(), box = $7("#pr-console"), R = pr.results;
  if (!p || !R || !pr.editing) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }
  const all = R.pass === R.total;
  let h = `<div class="con-head ${all ? "ok" : "bad"}"><b>${R.kind === "submit" ? all ? "Accepted" : "Not accepted yet" : all ? "The examples pass" : "Not right yet"}</b><span>${R.pass} of ${R.total} ${R.kind === "submit" ? "tests" : "examples"} passed</span><span class="spacer"></span><button type="button" class="link-btn" id="con-close">Hide</button></div>`;
  if (all && R.kind === "submit") h += `<div class="win-box"><b>Solved.</b> Step through your code to watch it work, or move on to the next problem.</div><button type="button" class="btn primary" id="pr-next">Next problem →</button>`;
  h += `<ul class="tests">` + R.items.map((r, j) => testItem(p, p.tests[R.idx[j]], r, R.idx[j])).join("") + `</ul>`;
  if (all && R.kind === "run") h += `<p class="dbg-tip">Now press <b>Submit</b> to check the tests that are not shown too.</p>`;
  else if (!all) h += `<p class="dbg-tip">Press <b>Step through</b> to watch your code run on example 1 one line at a time, or open the <button type="button" class="link-btn inline" id="con-hints">Hints</button> tab.</p>`;
  box.innerHTML = h;
  box.hidden = false;
  box.querySelector("#con-close").onclick = () => {
    pr.results = null;
    renderConsole();
  };
  const nx = box.querySelector("#pr-next");
  if (nx) nx.onclick = () => {
    const i = ALL_PROBLEMS.indexOf(p);
    const nxt = ALL_PROBLEMS.slice(i + 1).find((x) => !isSolved(x.id)) || ALL_PROBLEMS[(i + 1) % ALL_PROBLEMS.length];
    openProblem(nxt.id);
  };
  const hb = box.querySelector("#con-hints");
  if (hb) hb.onclick = () => {
    pr.tab = "hints";
    renderDesc();
  };
}
function setEditing(on) {
  pr.editing = on;
  const prob = !!curProblem();
  $7("#pr-edit").hidden = !on;
  $7("#pr-view").hidden = on;
  $7("#pr-edit-btn").hidden = on;
  $7("#pr-edit-btn").textContent = prob ? "← Back to the problem" : "Edit code";
  $7("#pr-debug").hidden = !on;
  $7("#pr-run").hidden = !on || prob;
  $7("#pr-test").hidden = !on || !prob;
  $7("#pr-submit").hidden = !on || !prob;
  $7("#pr-reset").hidden = !on || !prob;
  $7("#pr-solbar").hidden = !pr.watching || on;
  if (on) {
    pr.watching = false;
    pr.trace = null;
    pr.pre = 0;
    $7("#pr-solbar").hidden = true;
    $7("#pr-canvas").innerHTML = `<div class="pv-empty">Press <b>Step through</b> to watch your program run one line at a time. Each name appears on the left, each object on the right, and an arrow shows which object a name refers to.</div>`;
    if (prob) {
      prSetView("solve");
      renderConsole();
    } else renderSideIdle();
  }
}
function renderSideIdle() {
  $7("#pr-dbg").innerHTML = `<div class="meta"><span>Editing</span></div><h2 class="step-title">What is happening</h2><p style="margin:0;color:var(--muted)">Press <b>Step through</b>. This panel will explain every line as it runs: which names changed, which objects were created or changed, and which way each condition went.</p>`;
}
function debugProgram(p, code) {
  if (!p) return { src: code, pre: 0 };
  const t = p.tests[0];
  if (isOutProb(p)) {
    const pre = (t.before || "").trim();
    return pre ? { src: pre + "\n" + code, pre: pre.split("\n").length } : { src: code, pre: 0 };
  }
  return { src: code.replace(/\s*$/, "\n") + "\n# example\n" + (t.setup ? t.setup.replace(/\s*$/, "\n") : "") + "print(" + t.call + ")\n", pre: 0 };
}
async function prStart(runAll, solution) {
  if (pr.busy || lang4 === "java") return;
  const p = curProblem();
  pr.busy = true;
  $7("#pr-status").textContent = pyIsReady() ? "Running…" : "Loading the Python runner…";
  const inputs = $7("#pr-input").value.split(",").map((s) => s.trim()).filter((s) => s.length);
  try {
    const prog = debugProgram(p, solution ? p.solution : $7("#pr-code").value);
    const t = await tracePy(prog.src, inputs);
    setEditing(false);
    pr.trace = t;
    pr.pre = prog.pre;
    pr.watching = !!solution;
    if (p) prSetView("debug");
    $7("#pr-solbar").hidden = !pr.watching;
    $7("#pr-status").textContent = "";
    prGo(runAll ? pr.trace.steps.length - 1 : 0);
    if (!runAll) {
      const s = $7("#pr-step");
      s && s.focus();
    }
  } catch (e) {
    $7("#pr-status").textContent = e.message || String(e);
  }
  pr.busy = false;
}
function outputHelp(got, want) {
  if (!got) return "Nothing was printed. Use print(...) to show the answer.";
  const g = got.split("\n"), w = want.split("\n");
  if (g.length !== w.length) return `Your program printed ${g.length} line${g.length > 1 ? "s" : ""}, but ${w.length} ${w.length > 1 ? "are" : "is"} expected. Each print(...) makes one line.`;
  const i = g.findIndex((l, k) => l !== w[k]);
  if (g[i].toLowerCase() === w[i].toLowerCase()) return `Line ${i + 1} is nearly right: check the capital letters.`;
  if (g[i].replace(/\s/g, "") === w[i].replace(/\s/g, "")) return `Line ${i + 1} is nearly right: check the spaces.`;
  return `Line ${i + 1} should be ${w[i]}, but your program printed ${g[i]}.`;
}
function wrongResultHelp(got, expect, code) {
  const todo = unfinishedFns(code);
  if (todo.length) return `${todo[0]}() still has only pass inside, so it gives back None. Replace pass with your own code.`;
  if (/\bNone\b/.test(got) && !/\bNone\b/.test(expect)) return /\bprint\(/.test(code) && !/\breturn\b/.test(code) ? "Your function prints the answer but does not return it. Use return so the caller gets the value." : "Your function gave back None. Check that every path through it ends with a return line.";
  if (/^['"]/.test(expect) && !/^['"]/.test(got)) return "The test expects text (a string). Your answer is a different type. Wrap it with str(), or return the text itself.";
  if (/^-?\d/.test(expect) && /^['"]/.test(got)) return "The test expects a number, but your answer is text in quotes. Return the number itself, or convert with int().";
  return "";
}
async function prJudge(p, code, kind) {
  code = code.replace(/\s*$/, "\n");
  const idx = p.tests.map((_, i) => i).filter((i) => kind === "submit" || i < 2);
  const items = [];
  for (const i of idx) {
    const t = p.tests[i];
    if (isOutProb(p)) {
      const r = await runPy((t.before ? t.before.replace(/\s*$/, "\n") : "") + code);
      const got = normOut(r.out), want = normOut(t.output);
      if (r.error) items.push({ ok: false, error: r.errorType + ": " + r.error.replace(/^\w+:\s*/, ""), help: explainError(r.errorType, r.error, code) });
      else items.push({ ok: got === want, got, help: got === want ? "" : outputHelp(got, want) });
    } else {
      const r = await runPy(code + "\n" + (t.setup || "") + '\nprint("@@R" + repr(' + t.call + "))\n");
      const m = (r.out || "").match(/@@R(.*)\n?$/);
      if (r.error) items.push({ ok: false, error: r.errorType + ": " + r.error.replace(/^\w+:\s*/, ""), help: explainError(r.errorType, r.error, code) });
      else if (!m) items.push({ ok: false, error: "No result came back." });
      else items.push({ ok: m[1] === t.expect, got: m[1], help: m[1] !== t.expect ? wrongResultHelp(m[1], t.expect, code) : "" });
    }
  }
  return { idx, items };
}
async function prRunTests(kind) {
  const p = curProblem();
  if (!p || pr.busy) return;
  kind = kind || "submit";
  pr.busy = true;
  const btns = [$7("#pr-test"), $7("#pr-submit")];
  btns.forEach((b) => b.disabled = true);
  $7("#pr-status").textContent = pyIsReady() ? kind === "run" ? "Running the examples…" : "Checking every test…" : "Loading the Python runner…";
  const code = $7("#pr-code").value;
  let J = { idx: [], items: [] };
  try {
    J = await prJudge(p, code, kind);
  } catch (e) {
    $7("#pr-status").textContent = e.message || String(e);
  }
  const idx = J.idx, items = J.items;
  const pass = items.filter((x) => x.ok).length;
  pr.results = { kind, idx, items, pass, total: idx.length };
  const wasSolved = isSolved(p.id);
  if (kind === "submit" && pass === p.tests.length && items.length === p.tests.length) {
    store4.set(solvedKey(p.id), "1");
    if (pr.interview && pr.interview.id === p.id && typeof lrMaybe("drills").ivEnd === "function") lrMod("drills").ivEnd(true);
    if (!wasSolved) {
      toast2("Solved: " + p.title);
      if (typeof Auth2 !== "undefined" && Auth2.save) Auth2.save();
    }
  }
  if ($7("#pr-status").textContent.startsWith(pyIsReady() ? kind === "run" ? "Running" : "Checking" : "Loading")) $7("#pr-status").textContent = "";
  btns.forEach((b) => b.disabled = false);
  pr.busy = false;
  renderConsole();
  renderDesc();
}
function gutter() {
  const n = $7("#pr-code").value.split("\n").length;
  $7("#pr-gutter").textContent = Array.from({ length: n }, (_, i) => i + 1).join("\n");
}
function renderPractice() {
  const r = practiceDraw();
  lrEmit2("render:practice");
  return r;
}
function practiceDraw() {
  const java = lang4 === "java";
  if (!pr.view) pr.view = "hub";
  if (pr.view === "hub") {
    prSetView("list");
    pr.view = document.body.dataset.prview = "hub";
    renderPracticeHub();
    return;
  }
  if (java && pr.view !== "play") pr.view = "list";
  if (pr.view === "list") {
    prSetView("list");
    renderList();
    return;
  }
  if (pr.view === "debug") pr.view = curSel() && curSel().kind === "problem" ? "solve" : "play";
  if (!pr.sel[lang4] || pr.view === "solve" && curSel().kind !== "problem") {
    prSetView("list");
    renderList();
    return;
  }
  if (pr.view === "play" && curSel().kind === "problem") {
    const e = EXAMPLES[lang4][0];
    pr.sel[lang4] = { kind: "example", id: e.id, title: e.t };
    pr.code[lang4] = e.c;
  }
  prSetView(pr.view);
  const sel = pr.sel[lang4];
  $7("#pr-title").textContent = sel.title || L[lang4].name + " practice";
  $7("#pr-code").value = pr.code[lang4] != null ? pr.code[lang4] : "";
  if (curProblem()) renderDesc();
  else renderLib();
  gutter();
  setEditing(true);
  $7("#pr-out").textContent = "";
  $7("#pr-debug").disabled = java;
  $7("#pr-run").disabled = java;
  const note = document.getElementById("pr-javanote");
  if (java && !note) {
    const d = document.createElement("div");
    d.className = "java-note";
    d.id = "pr-javanote";
    d.innerHTML = "<b>Java is not run here.</b> You can read and edit it, then copy it and run it on your own computer. The Java lessons show real recorded runs, step by step.";
    $7("#pr-edit").before(d);
  }
  if (!java && note) note.remove();
}
$7("#pr-code").addEventListener("input", () => {
  gutter();
  pr.code[lang4] = $7("#pr-code").value;
  const p = curProblem(), sl = curSel();
  if (p) store4.set(draftKey(p.id), $7("#pr-code").value);
  else if (sl && sl.kind === "blank") store4.set(draftKey("blank"), $7("#pr-code").value);
  if (p || sl && sl.kind === "blank") wsSaved();
});
$7("#pr-code").addEventListener("scroll", () => {
  $7("#pr-gutter").scrollTop = $7("#pr-code").scrollTop;
});
$7("#pr-code").addEventListener("keydown", (e) => {
  if (e.key === "Tab") {
    e.preventDefault();
    const t = e.target, s = t.selectionStart;
    t.setRangeText("    ", s, t.selectionEnd, "end");
    gutter();
    pr.code[lang4] = t.value;
  }
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
    e.preventDefault();
    curProblem() ? prRunTests("run") : prStart(false);
  }
});
$7("#pr-debug").onclick = () => prStart(false);
$7("#pr-run").onclick = () => prStart(true);
$7("#pr-test").onclick = () => prRunTests("run");
$7("#pr-submit").onclick = () => prRunTests("submit");
$7("#pr-edit-btn").onclick = () => {
  setEditing(true);
  $7("#pr-code").focus();
};
$7("#pr-solback").onclick = () => {
  setEditing(true);
  $7("#pr-code").focus();
};
$7("#pr-reset").onclick = () => {
  const p = curProblem();
  if (!p) return;
  pr.code.py = p.starter;
  store4.set(draftKey(p.id), p.starter);
  pr.results = null;
  renderPractice();
};
function openBlankEditor() {
  if (mode3 !== "practice") setMode4("practice");
  prOpenCode(store4.get(draftKey("blank")) || "", "Blank editor", { kind: "blank", id: null }, true);
  closeLibIfNarrow();
  $7("#pr-code").focus();
}

// src/js/10c-tryit.js
import { isSolved as isSolved2, solvedKey as solvedKey2 } from "lr-shell";
import { Auth as Auth3 } from "lr-shell";
import { setLang as setLang3 } from "lr-shell";
var ty = { open: false, prob: null, title: "", code: "", from: null, busy: false, res: null, out: null };
function tyEl() {
  let el = document.getElementById("tryit");
  if (el) return el;
  el = document.createElement("aside");
  el.id = "tryit";
  el.className = "tryit";
  el.hidden = true;
  el.setAttribute("role", "dialog");
  el.setAttribute("aria-labelledby", "ty-t");
  document.body.appendChild(el);
  return el;
}
function tryOpen(o) {
  const p = o.prob ? PROB_BY_ID[o.prob] : null;
  if (o.prob && !p) return;
  if (lang5 === "java" && !p && !o.py) {
    prOpenCode(o.code || "", o.title || "Lesson code", o.sel);
    return;
  }
  ty.from = document.activeElement;
  ty.prob = p;
  ty.title = p ? p.title : o.title || "Try it";
  ty.res = null;
  ty.out = null;
  ty.code = p ? store5.get(draftKey(p.id)) || p.starter : o.code || "";
  ty.sel = o.sel || null;
  ty.open = true;
  const el = tyEl();
  el.hidden = false;
  document.body.classList.add("tryit-open");
  tyRender();
  loadSkulpt().catch(() => {
  });
  requestAnimationFrame(() => {
    el.classList.add("in");
    const c = $8("#ty-code");
    if (c) c.focus({ preventScroll: true });
  });
}
function tryClose() {
  if (!ty.open) return;
  ty.open = false;
  const el = tyEl();
  el.classList.remove("in");
  el.hidden = true;
  el.innerHTML = "";
  document.body.classList.remove("tryit-open");
  if (ty.from && document.contains(ty.from)) ty.from.focus({ preventScroll: true });
}
var TY_ICON = {
  x: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  step: '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
};
function tyRender() {
  const el = tyEl(), p = ty.prob;
  const story = p ? p.story.split(/\n\n+/).map((x) => `<p>${esc8(x)}</p>`).join("") : "";
  const ex = p ? p.tests.slice(0, 2).map((x, k) => `<div class="ty-ex"><span class="ty-exh">Example ${k + 1}</span><pre>${esc8(exIn(p, x))}</pre><span class="ty-exh">${isOutProb(p) ? "Prints" : "Returns"}</span><pre>${esc8(exOut(p, x))}</pre></div>`).join("") : "";
  el.innerHTML = `<div class="ty-in">
    <header class="ty-h"><div class="ty-ht"><span class="ty-kick">${p ? `Practice it · <span class="lvl lvl-${p.level.toLowerCase()}">${p.level}</span>${isSolved2(p.id) ? ' · <span class="ty-done">Solved</span>' : ""}` : "Try it"}</span><h2 id="ty-t">${esc8(ty.title)}</h2></div>
      <button type="button" class="ty-x" id="ty-close" aria-label="Close the side editor" title="Close (Esc)">${TY_ICON.x}</button></header>
    <div class="ty-body">
      ${p ? `<div class="ty-story">${story}</div><div class="ty-exs">${ex}</div>` : `<p class="ty-note">Change anything and press Run. This copy is yours: the lesson stays as it is.</p>`}
      <div class="ty-ed"><pre class="ty-gut" id="ty-gut" aria-hidden="true"></pre><textarea id="ty-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your Python code">${esc8(ty.code)}</textarea></div>
      <div class="ty-acts">
        ${p ? `<button type="button" class="btn" id="ty-run">${TY_ICON.play}Run examples</button><button type="button" class="btn primary" id="ty-submit">Submit</button>` : `<button type="button" class="btn primary" id="ty-run">${TY_ICON.play}Run</button>`}
        <span class="ty-st" id="ty-st" role="status" aria-live="polite"></span>
        <span class="spacer"></span>
        <button type="button" class="link-btn" id="ty-full">Step through in Practice ${TY_ICON.step}</button>
      </div>
      <div class="ty-res" id="ty-res"></div>
    </div></div>`;
  const ta = $8("#ty-code");
  const gut = () => {
    $8("#ty-gut").textContent = Array.from({ length: ta.value.split("\n").length }, (_, i) => i + 1).join("\n");
  };
  gut();
  ta.addEventListener("input", () => {
    ty.code = ta.value;
    gut();
    if (p) store5.set(draftKey(p.id), ta.value);
  });
  ta.addEventListener("scroll", () => {
    $8("#ty-gut").scrollTop = ta.scrollTop;
  });
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end");
      ta.dispatchEvent(new Event("input"));
    }
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      p ? tyJudge("run") : tyRun();
    }
  });
  $8("#ty-close").onclick = tryClose;
  $8("#ty-run").onclick = () => p ? tyJudge("run") : tyRun();
  const sb = $8("#ty-submit");
  if (sb) sb.onclick = () => tyJudge("submit");
  $8("#ty-full").onclick = () => {
    const code = ty.code, sel = ty.sel, title = ty.title;
    tryClose();
    if (p) {
      openProblem(p.id);
    } else {
      if (lang5 !== "py") setLang3("py");
      prOpenCode(code, title, sel);
    }
  };
  tyPaintRes();
}
async function tyRun() {
  if (ty.busy) return;
  ty.busy = true;
  const st = $8("#ty-st");
  st.textContent = pyIsReady() ? "Running…" : "Loading the Python runner…";
  try {
    const r = await runPy(ty.code);
    ty.out = r;
  } catch (e) {
    ty.out = { out: "", error: e.message || String(e), errorType: "Error" };
  }
  ty.busy = false;
  if (!ty.open) return;
  st.textContent = "";
  tyPaintRes();
}
async function tyJudge(kind) {
  const p = ty.prob;
  if (!p || ty.busy) return;
  ty.busy = true;
  const st = $8("#ty-st"), btns = ["#ty-run", "#ty-submit"].map((s) => $8(s));
  btns.forEach((b) => b.disabled = true);
  st.textContent = pyIsReady() ? kind === "run" ? "Running the examples…" : "Checking every test…" : "Loading the Python runner…";
  let J = null;
  try {
    J = await prJudge(p, ty.code, kind);
  } catch (e) {
    st.textContent = e.message || String(e);
  }
  ty.busy = false;
  if (!ty.open) return;
  btns.forEach((b) => b.disabled = false);
  if (!J) return;
  const pass = J.items.filter((x) => x.ok).length;
  ty.res = { kind, idx: J.idx, items: J.items, pass, total: J.idx.length };
  st.textContent = "";
  if (kind === "submit" && pass === p.tests.length && J.items.length === p.tests.length && !isSolved2(p.id)) {
    store5.set(solvedKey2(p.id), "1");
    toast3("Solved: " + p.title);
    if (typeof Auth3 !== "undefined" && Auth3.save) Auth3.save();
    document.dispatchEvent(new CustomEvent("lr:solved", { detail: { kind: "py", id: p.id } }));
    const k = $8(".ty-kick");
    if (k && !k.querySelector(".ty-done")) k.insertAdjacentHTML("beforeend", ' · <span class="ty-done">Solved</span>');
  }
  tyPaintRes();
}
function tyPaintRes() {
  const box = $8("#ty-res");
  if (!box) return;
  const p = ty.prob;
  if (!p) {
    const r = ty.out;
    if (!r) {
      box.innerHTML = "";
      return;
    }
    const err = r.error ? `<div class="t-got">${esc8(r.errorType + ": " + r.error.replace(/^\w+:\s*/, ""))}${r.line ? ` (line ${r.line})` : ""}</div><div class="t-help">${esc8(explainError(r.errorType, r.error, ty.code) || "")}</div>` : "";
    box.innerHTML = `<div class="ty-outh">Output</div><pre class="ty-out">${esc8(r.out || (r.error ? "" : "(nothing printed)"))}</pre>${err}`;
    return;
  }
  const R = ty.res;
  if (!R) {
    box.innerHTML = "";
    return;
  }
  const all = R.pass === R.total;
  box.innerHTML = `<div class="con-head ${all ? "ok" : "bad"}"><b>${R.kind === "submit" ? all ? "Accepted" : "Not accepted yet" : all ? "The examples pass" : "Not right yet"}</b><span>${R.pass} of ${R.total} ${R.kind === "submit" ? "tests" : "examples"} passed</span></div>
    ${all && R.kind === "submit" ? `<div class="win-box"><b>Solved.</b> Carry on with the lesson, or step through your code in Practice to watch it work.</div>` : ""}
    <ul class="tests">${R.items.map((r, j) => testItem(p, p.tests[R.idx[j]], r, R.idx[j])).join("")}</ul>
    ${all && R.kind === "run" ? `<p class="dbg-tip">Now press <b>Submit</b> to check the tests that are not shown too.</p>` : ""}`;
}
lrOn2("mode:leave", () => tryClose());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && ty.open && !e.defaultPrevented) {
    e.preventDefault();
    tryClose();
  }
});
window.addEventListener("popstate", () => tryClose());

export {
  LESSON_ID,
  L,
  T,
  NX,
  AY,
  BY,
  LX,
  L1Y,
  L2Y,
  CW,
  CH,
  CON,
  sceneFor,
  STEPS,
  GUIDE,
  vtxt,
  objTxt,
  code$,
  explainStep,
  reach,
  _mctx,
  _mono,
  textW,
  fitText,
  renderMem,
  renderMemInto,
  ty,
  tyEl,
  tryOpen,
  tryClose,
  TY_ICON,
  tyRender,
  tyRun,
  tyJudge,
  tyPaintRes,
  co,
  CO_LEVELS,
  CO_BOOKS,
  CO_BOOKS_NOTE,
  coFmt,
  coAll,
  coFind,
  coStop,
  renderCourse,
  courseDraw,
  coChapterCard,
  coOpen,
  coLesson,
  coTrace,
  coCode,
  coRenderLesson,
  coSyncPlay,
  coAskAt,
  coNote,
  coGo,
  coNowLine,
  coButtons,
  coStepTitle,
  coCaption,
  coLegend,
  coWhoLabel,
  coWords,
  coNoteAt,
  coAuto,
  coKind,
  coQuiet,
  coVarText,
  coQuestion,
  coText,
  coObjName,
  coChanges,
  coAsk,
  coAskResult,
  coEnd,
  coBindEnd,
  CO_KW,
  coHl,
  coFlow,
  coRenderCode,
  coBlockEnd,
  coLookup,
  CO_FOR,
  coForAt,
  coLoopAt,
  CO_RANGE_NAMES,
  coPtrNames,
  coPointsAt,
  coPointers,
  coSameItem,
  coFocus,
  coLayout,
  CO_CW,
  CO_ROW,
  CO_FW,
  GAP,
  coObjSize,
  coBuildLayout,
  coKids,
  coDraw,
  coFrameTitle,
  coSlot,
  coObj,
  coBubble,
  coResizeT,
  practiceKeys,
  lessonKeys,
  coChapterNext,
  OLD_LESSON,
  goLesson,
  courseMap,
  ws,
  wsNoteKey,
  wsSavedT,
  wsSaved,
  wsSync,
  wsSetFocus,
  wsToggleNotes,
  WS_KEYS,
  wsKeys,
  TL_LESSONS,
  LISTS_ORDER,
  PY_TOPIC_LESSONS,
  CURRICULUM,
  PROBLEMS,
  renderPracticeCode,
  renderDbg,
  renderOut,
  prGo,
  PROB_ALGO,
  probAlgo,
  ALL_PROBLEMS,
  PROB_BY_ID,
  PROB_BY_LESSON,
  PROB_BY_REVIEW,
  probLessonTitle,
  draftKey,
  isOutProb,
  normOut,
  problemCount,
  solvedCount,
  curSel,
  curProblem,
  prSetView,
  renderList,
  exIn,
  exOut,
  codeBlock,
  renderDesc,
  libOpen,
  renderLib,
  setLibOpen,
  closeLibIfNarrow,
  prOpenCode,
  openProblem,
  openTopicProblems,
  testItem,
  renderConsole,
  setEditing,
  renderSideIdle,
  debugProgram,
  prStart,
  outputHelp,
  wrongResultHelp,
  prJudge,
  prRunTests,
  gutter,
  renderPractice,
  practiceDraw,
  openBlankEditor,
  BUILT,
  topicOf,
  tl,
  lessonId,
  setLessonId,
  tlCode,
  tlVariant,
  tlOrigLine,
  tlPredIdx,
  tlActual,
  tlOpts,
  tlTotal,
  openTL,
  tlRetrace,
  tlPredictHere,
  tlCanAdvance,
  renderTL,
  tlNextLabel,
  tlGo,
  tlNext,
  tlPseudo,
  renderTLCode,
  trophyKey,
  hasTrophy,
  inTopicOrder,
  ALL_LESSONS,
  lessonTitle,
  openTopics,
  renderOutline,
  setOutline,
  renderDots,
  maxSeen,
  render,
  go,
  next,
  back,
  replay,
  togglePause,
  finish,
  finishLesson,
  finishLabel,
  lessonOpened,
  openLesson,
  step,
  setStep,
  answers,
  logOpen,
  viewIdx,
  tileSVG,
  listSVG,
  connPath,
  renderScene,
  describe,
  renderOverlay,
  anim,
  bbox,
  playScene,
  ICON,
  pick,
  canAdvance,
  renderExplain,
  displayLine,
  renderCode,
  fbox,
  fdiamond,
  arrow,
  flowSVG,
  decSVG,
  setView,
  st_
};
