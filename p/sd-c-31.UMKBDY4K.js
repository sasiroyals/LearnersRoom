import "./c.N4CWPI3L.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kCards,
  kDiff,
  kDots,
  kGrow,
  kKeep,
  kLoad,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.31.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "indexing": { "learn": { "idea": ["A table's rows are stored in no useful order. To find rows that match a condition, a database without an index must read every row: a **full table scan**. That is fine for a few thousand rows and hopeless for millions.", "An **index** keeps the values of one or more columns in sorted order, as a **B-tree** with hundreds of keys per page, plus a pointer to each row. A lookup walks from the root to a leaf: about **3 to 4 page reads** for a billion rows. Sorted order also makes ranges (`created_at > yesterday`) and `ORDER BY` cheap.", "Indexes are not free. Every insert, update and delete must also change every index on the table, and each index uses disk and memory. So index the columns your important queries filter, join or sort on, and use **EXPLAIN** to check the database actually uses them."], "flow_title": "How an indexed lookup works", "flow": [{ "t": "Plan", "d": "the query planner sees an index on the column" }, { "t": "Root", "d": "pick the child whose range holds the key" }, { "t": "Branches", "d": "each level narrows by about 200×" }, { "t": "Leaf", "d": "the key and a pointer to the row" }, { "t": "Row", "d": "read just that row" }], "key": [{ "term": "Full table scan", "means": "Reading every row to find matches. Cost grows with the table size." }, { "term": "Index", "means": "A sorted copy of some columns, pointing back to the rows." }, { "term": "B-tree", "means": "The usual index shape: a shallow, wide, sorted tree." }, { "term": "Composite index", "means": "An index on several columns in order, such as (user_id, created_at)." }, { "term": "Selectivity", "means": "How few rows a value matches. Email is very selective; country is not." }, { "term": "EXPLAIN", "means": "A command that shows how the database will run a query, including which indexes it uses." }], "numbers": ["A B-tree over **1 billion** rows is about **4 levels** deep; the top levels stay in memory.", "Indexed lookup: about **1 to 5 ms**. Full scan of 200 GB: **minutes**.", "Each extra index adds roughly **10 to 30%** to the cost of a write."], "how_intro": "The three chapters, plus the rules for indexes that actually help.", "how": [{ "title": "A scan reads everything", "text": ["With no index on the column, the database cannot know where matches are, so it reads every row. Time grows in step with the table."], "sim": "live" }, { "title": "A B-tree finds a row in a few steps", "text": ["The tree is sorted and very wide, so each level divides the search by hundreds. A billion rows needs about four levels, and the top levels sit in memory."], "sim": "live" }, { "title": "Indexes slow writes", "text": ["Every write must update every index. Too many indexes make inserts slow and eat disk. Keep the ones your queries use."], "sim": "live" }, { "title": "Indexes that help", "text": ["Index columns used in WHERE, JOIN and ORDER BY. For a query like `WHERE user_id = ? ORDER BY created_at`, one composite index on (user_id, created_at) serves both.", "A B-tree can use a prefix (`LIKE 'sam%'`) but not a suffix (`LIKE '%son'`): the start of the value decides where it is sorted. Full-text search needs a different kind of index."] }], "choose": [{ "q": "The orders page runs `SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC LIMIT 20` and takes 4 seconds. What do you add?", "option": [{ "name": "An index on created_at", "grade": "Weak", "text": "The database would walk all orders by date and filter for the user. Still slow for most users." }, { "name": "A composite index on (user_id, created_at)", "grade": "Strong", "text": "It jumps to the user's orders, which are already sorted by date, and reads the first 20. A few milliseconds.", "sim": "live" }, { "name": "Separate indexes on user_id and on created_at", "grade": "Good", "text": "The user_id index helps a lot, but the database must still sort that user's orders." }] }, { "q": "A table gets 20,000 inserts a second and has 9 indexes. Inserts are slow. What do you do?", "option": [{ "name": "Add a bigger disk", "grade": "Weak", "text": "More space does not reduce the work of updating nine trees per insert." }, { "name": "Find which indexes queries actually use, and drop the rest", "grade": "Strong", "text": "Each dropped index removes work from every insert and frees disk and memory.", "sim": "live" }, { "name": "Remove all indexes", "grade": "Weak", "text": "Inserts get fast and every read becomes a full scan." }] }], "tradeoffs": [{ "choice": "Adding an index", "pick": "faster reads on that column", "over": "faster writes and less disk", "why": "Worth it for columns that real, frequent queries filter or sort by." }, { "choice": "Low-selectivity column (such as status with 3 values)", "pick": "no index, or a composite one", "over": "an index on that column alone", "why": "When a value matches a third of the table, reading the index then the rows is often slower than a scan." }], "related": ["url-shortener", "product-search", "local-reviews"], "interview": { "intro": "Whenever you write a query in a design, name the index that makes it fast. It shows you know where time goes.", "when": ["When you sketch the tables: say which columns are indexed and why.", "When a query filters by a user and sorts by time: composite index.", "When writes are heavy: say you keep indexes few."], "say": [{ "weak": "We'll add indexes to make it fast.", "strong": "Lookups by short code use the primary key; the user's links page uses a composite index on (user_id, created_at), so it is one range read of 20 rows." }, { "weak": "Index every column.", "strong": "The events table takes 50,000 inserts a second, so it gets only the (device_id, time) index the dashboard needs." }], "traps": ["Forgetting that every index slows writes.", "Expecting a B-tree to help with `LIKE '%word%'`; that needs full-text search.", "Indexing columns separately when the query needs a composite index."] }, "check": [{ "q": "What does a database do without an index on the filtered column?", "options": ["Returns an error", "Reads every row: a full table scan", "Guesses"], "answer": 1, "why": "It cannot know where matches are, so it reads everything." }, { "q": "About how many levels deep is a B-tree over a billion rows?", "options": ["About 4", "About 30", "About 1,000"], "answer": 0, "why": "Each page holds hundreds of keys, so each level divides by hundreds." }, { "q": "What is the main cost of an index?", "options": ["Slower reads", "Slower writes and extra disk", "It hides rows"], "answer": 1, "why": "Every write must update every index too." }, { "q": "Can a B-tree index on name speed up `WHERE name LIKE '%son'`?", "options": ["Yes", "No: the match is at the end, not the start, of the sorted value"], "answer": 1, "why": "Sorted order only helps when the start of the value is known." }, { "q": "Which index serves `WHERE user_id = ? ORDER BY created_at`?", "options": ["(created_at)", "(user_id, created_at)", "(created_at, user_id)"], "answer": 1, "why": "Equality column first, then the sort column." }] }, "sim": [{ "id": "live", "title": "Indexes, live", "live": "indexing", "intro": "A library keeps its catalogue in a database. Readers type a title and want to know where the book stands. A database reads its disk in pages, with 100 books on each. Every time in this chapter comes from counting how many pages are read.", "outro": "You read a whole catalogue, then four pages, grew it to 100 million books, and saw indexes slow down the lending desk. Now choose the indexes yourself.", "step": [{ "from": "client", "to": "svc", "msg": "Read it all", "kind": "how it works", "t": "A small catalogue", "say": "10,000 books are 100 pages. Nobody told the database how to find a title, so it reads all of them, one after another. That takes one millisecond. No problem at all.", "idea": "Without help, it looks at every row.", "panel": "read" }, { "from": "client", "to": "svc", "msg": "A million books", "kind": "problem", "t": "The catalogue grows", "say": "Now there are a million books on 10,000 pages, and it still reads every one for every reader. One query takes 100 ms, and the database is overloaded by questions with a tiny answer.", "idea": "The work grows with the table, not with the answer.", "set": { "rows": 1e6 }, "panel": "read" }, { "from": "client", "to": "svc", "msg": "An index", "kind": "solution", "t": "A sorted list of titles", "say": "An **index** is a second, sorted list: each title, and where its book is. It is kept as a tree with few levels. The database starts at the top, goes down, and then reads one book. Four pages instead of 10,000.", "idea": "Sorted things can be found without reading them all.", "set": { "ix": "title" }, "panel": "tree" }, { "from": "client", "to": "svc", "msg": "A hundred times more", "kind": "insight", "t": "Even with 100 million books", "say": "Each page of the tree points to 300 others, so one more level is enough for 300 times as many books. Reading everything would now mean a million pages. The tree needs five.", "idea": "The table grows fast. The tree hardly does.", "set": { "rows": 1e8 }, "panel": "grow" }, { "from": "client", "to": "svc", "msg": "By author", "kind": "problem", "t": "The wrong order", "say": "The index is now sorted by **author, then title**, like a phone book. Somebody looks for a title and does not know the author. The index cannot help, so the database reads everything again.", "idea": "An index helps from its first column on.", "set": { "rows": 1e6, "ix": "who" }, "panel": "order" }, { "from": "client", "to": "svc", "msg": "The right question", "kind": "solution", "t": "Ask what it is sorted for", "say": "Readers now look for an author. The index leads straight to the twenty books, side by side in the list. Which questions are asked decides which index is needed.", "idea": "Look at the questions first, then make the index.", "set": { "q": "who" }, "panel": "order" }, { "from": "client", "to": "svc", "msg": "All in the index", "kind": "improvement", "t": "Do not even open the books", "say": "For each author, 20 books were read from 20 different pages, only to show where they stand. If the index holds the shelf as well, the books are not needed at all. This is a **covering** index.", "idea": "If the answer is in the index, you are done.", "set": { "cover": 1 }, "panel": "read" }, { "from": "client", "to": "svc", "msg": "Too many", "kind": "problem", "t": "An index for everything", "say": "Somebody added seven more, just in case. But books are lent and returned 5,000 times a second, and each change now has to be written into eight lists. The database is overloaded by its own indexes.", "idea": "Reading gets faster, every write gets slower.", "set": { "extra": 7, "w": 5e3 }, "panel": "write" }, { "from": "client", "to": "svc", "msg": "Yes or no", "kind": "trade-off", "t": "Some indexes never help", "say": "One of the seven was for “is it lent?”. There are only two answers, and half the books fit. Reading half a million books one by one is slower than reading them all in a row. The database ignores such an index.", "idea": "Index what has many different values.", "set": { "extra": 0 }, "panel": "few" }, { "from": "client", "to": "svc", "msg": "The whole design", "kind": "complete design", "t": "One index, for the question that is asked", "say": "The useless ones are gone. One index is left, in the right order, with the answer inside. A query reads three pages, and the lending desk is quick again.", "idea": "As many indexes as needed, and not one more.", "panel": "sum" }] }], "play": { "intro": "Logins look a user up by email. Most requests read; sign-ups write the row and update the index too. Push the traffic and watch the table.", "rps": 2e3, "flow": [{ "name": "Log in (find by email)", "share": 0.9, "path": ["client", "svc", "db"] }, { "name": "Sign up (write row and index)", "share": 0.1, "path": ["client", "svc", "db", "idx"] }], "node": [{ "id": "svc", "n": 2, "cap": 3e3 }, { "id": "db", "cap": 3e3 }, { "id": "idx", "cap": 4e3, "ms": 2 }], "goal": [{ "text": "Push traffic until the **users table** goes past 100%.", "overload": "db", "hold": 2, "win": "With an index each login is a quick lookup, but every lookup still lands on the database." }, { "text": "Serve **20,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 2e4, "p95": 120, "err": 1 }, { "text": "At **8,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-indexing.js
{
  let run = function(c, n, seed, keep = true) {
    let D = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      setup(s) {
        D = s.st("db", W);
        if (c.w) {
          const go = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "desk", "db", 4, "up"];
              yield ["in", D, change(c), "desk", "up"];
              if (many(c)) yield ["go", "db", "ix", 3, "up"];
            });
            s.at(s.t + s.exp(1e3 / c.w), go);
          };
          go();
        }
      },
      *make(r, s) {
        yield ["go", "u", "db", RTT / 2];
        const h = helps(c), t = cost(c);
        if (h) yield ["go", "db", "ix", 0.01, "ask", 4];
        yield ["in", D, t * (0.7 + 0.6 * s.R()), "u", h ? "req" : "slow"];
        if (h) yield ["back", "db", "ix", 0.01, "res", 4];
        yield ["back", "u", "db", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Readers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("db", "sql", c.rows >= 1e6 ? tight ? "Books" : big(c.rows) + " books" : tight ? "Books" : kN(c.rows) + " books", 3.8, 0, kLoad(M.busy)));
    E.push(["u", "db"]);
    if (M.many) {
      N.push(kPart("ix", "registry", tight ? "Index" : M.many > 1 ? "Indexes ×" + M.many : c.ix === "who" ? "Index: author, title" : "Index: title", 6.8, -1.3, { n: Math.min(6, M.many), tag: tight || !c.ix ? "" : helps(c) ? "used" : "no help", state: "ok" }));
      E.push(["db", "ix"]);
    }
    if (c.w) {
      N.push(kPart("desk", "worker", tight ? "Desk" : "Lending desk", 1.9, 3.5, { small: 1 }));
      E.push(["desk", "db"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 20, W = 8, PER = 100, FAN = 300, SEQ = 0.01, RAND = 0.1, NOTE = 0.1, SAME = 20;
  const base = { rps: 120, rows: 1e4, ix: 0, q: "title", extra: 0, w: 0, cover: 0 };
  const depth = (rows) => Math.max(2, Math.ceil(Math.log(rows) / Math.log(FAN)));
  const helps = (c) => c.ix && (c.ix === "title" && c.q === "title" || c.ix === "who" && c.q === "who");
  const pages = (c) => helps(c) ? depth(c.rows) + (c.q === "who" ? c.cover ? 0 : SAME : c.cover ? 0 : 1) : c.rows / PER;
  const cost = (c) => helps(c) ? pages(c) * RAND : pages(c) * SEQ;
  const many = (c) => (c.ix ? 1 : 0) + c.extra;
  const change = (c) => 2 * NOTE + many(c) * (RAND + NOTE);
  const solve = kKeep((c) => {
    const q = c.rps * cost(c) / 1e3 / W, w = c.w * change(c) / 1e3 / W, o = { busy: q + w, qBusy: q, wBusy: w, pages: pages(c), cost: cost(c), change: change(c), many: many(c) };
    o.cap = q ? c.rps * Math.max(0, 1 - w) / q : 0;
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: Math.max(1, o.cap), bad: 0 });
    return Object.assign(kStats(run(c, Math.max(1200, Math.min(9e3, Math.round(6e4 * c.rps / (c.w + c.rps)))), 7, false), c.rps), o);
  });
  const big = (v) => v >= 1e6 ? v / 1e6 + " million" : kN(v);
  const like = (c, o) => solve(Object.assign({}, c, o)), ASK = { title: "a title", who: "an author", lent: "what is not lent" }, IX = { 0: "none", title: "title", who: "author, then title" };
  const PANELS = {
    read: (c, M) => ["To find a book", kRow("Books", big(c.rows)) + kRow("Pages in the table", kN(c.rows / PER)) + kRow("Pages it reads", kN(M.pages), M.pages > 1e3 ? "bad" : "good") + kRow("That takes", kMs(M.cost), M.cost > 20 ? "bad" : "good") + (M.stuck ? kGrow(c.rps, M.out).split("</div>").slice(2).join("</div>") : "")],
    tree: (c, M) => {
      let n = c.rows / FAN;
      const L = [];
      while (n > 1) {
        L.unshift(Math.ceil(n));
        n /= FAN;
      }
      return ["Down the tree", kRow("Top", "1 page") + L.map((v, i) => kRow(i === L.length - 1 ? "Bottom, sorted" : "In between", kN(v) + " page" + (v > 1 ? "s" : ""))).join("") + kRow("Then the book itself", c.cover ? "not needed" : "1 page") + kRow("Read in all", kN(M.pages), "good")];
    },
    grow: (c) => {
      const R = [1e4, 1e5, 1e6, 1e7, 1e8];
      return ["Pages read, as books are added", R.map((r) => kRow(big(r) + " books", `${kN(r / PER)} → ${depth(r) + 1}`, r === c.rows ? "me" : "")).join("")];
    },
    order: (c) => ["Index: author, then title", kBars([["By author", "who"], ["By title", "title"]].map(([t, q]) => {
      const X = like(c, { q, ix: "who" });
      return [t, X.pages, kN(X.pages) + " pages", X.pages > 1e3 ? "bad" : "good", q === c.q];
    })) + kRow("Sorted like", "a phone book") + kRow("By last name", "quick", "good") + kRow("By first name", "read it all", "bad")],
    write: (c, M) => ["One book is lent", kBars([0, 1, 4, 8].map((k) => {
      const v = change(Object.assign({}, c, { ix: 0, extra: k }));
      return [k ? `${k} index${k > 1 ? "es" : ""}` : "No index", v, kMs(v), "", k === M.many];
    })) + kRow("Changes", kN(c.w) + "/s") + kRow("They keep it busy", kPct(M.wBusy), M.wBusy > 0.5 ? "bad" : "good")],
    few: (c, M) => ["Which books are not lent?", kRow("Different values", "yes, no") + kRow("Books that fit", "about half") + kRow("By index, pages", kN(c.rows / 2), "bad") + kRow("Reading it all, pages", kN(c.rows / PER)) + kRow("The database", "ignores the index")],
    sum: (c, M) => ["The whole design", kRow("Books", big(c.rows)) + kRow("Indexes", M.many) + kRow("Pages for one query", kN(M.pages), "good") + kRow("One change costs", kMs(M.change)) + kRow("Database busy", kPct(M.busy), "good")]
  };
  SD_LIVE.indexing = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "looks in the index"], ["up", "a change"]],
    slow: 14,
    cards: (c, M) => kCards(M, [{ k: "pages", t: "Pages for a query", v: M.pages, fmt: kN, tone: M.pages > 1e3 ? "bad" : M.pages > 90 ? "warm" : "good" }, kBusyCard(M.busy, "Database busy")]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rows", "Books", big], ["ix", "Index", (v) => IX[v]], ["q", "Readers look for", (v) => ASK[v]], ["extra", "Other indexes"], ["w", "Changes", (v) => v ? kN(v) + "/s" : "none"], ["cover", "The index holds", (v) => v ? "the answer too" : "where the book is"]], [["Pages for a query", (M) => M.pages, kN, true], ["Database busy", (M) => M.busy, kPct, true], kP99]),
    operate: {
      start: { rows: 1e6, rps: 60, w: 500 },
      rps: [10, 5e3],
      rate: "Queries",
      panels: [["read", "Reading"], ["write", "Writing"], ["order", "The order"]],
      segs: [{ k: "ix", t: "Index on", o: [[0, "None"], ["title", "Title"], ["who", "Author, title"]] }, { k: "q", t: "Readers look for", o: [["title", "A title"], ["who", "An author"], ["lent", "Not lent"]] }, { k: "rows", t: "Books", o: [[1e4, "10,000"], [1e6, "1 million"], [1e8, "100 million"]] }, { k: "extra", t: "Other indexes", o: [[0, "None"], [3, "3"], [7, "7"]] }, { k: "w", t: "Changes", o: [[0, "None"], [500, "500/s"], [5e3, "5,000/s"]] }],
      why(c, M) {
        const h = helps(c);
        if (M.stuck && M.wBusy > M.qBusy) return `Each change touches the table and **${M.many}** indexes. ${kN(c.w)} changes a second alone keep the database **${kPct(M.wBusy)}** busy.`;
        const first = h ? `The query reads **${kN(M.pages)}** pages: down the tree, then the books.` : c.ix ? c.q === "lent" ? "Half of the books fit, so the index would not save anything. It reads the whole table." : "The index is sorted by something else first, so it cannot be used. It reads the whole table." : `Without an index it reads all **${kN(M.pages)}** pages of the table.`;
        return M.stuck ? first + ` That takes ${kMs(M.cost)}, and ${kN(c.rps)} such queries a second do not fit.` : first + ` The database is **${kPct(M.busy)}** busy, ${kPct(M.wBusy)} of it with changes.`;
      },
      goals: [
        { text: "Find a title in **1 million** books and stay under **10%** busy.", test: (c, M) => c.rows >= 1e6 && c.q === "title" && M.busy < 0.1, win: "10,000 pages became four." },
        { text: "Serve **2,000** queries a second.", test: (c, M) => c.rps >= 2e3 && c.rows >= 1e6 && !M.stuck, win: "Same machine. It just stopped reading books nobody asked for." },
        { text: "Have an index that is **no help**.", test: (c, M) => !!c.ix && !helps(c), win: "An index helps only the questions it is sorted for." },
        { text: "**Overload** it with changes.", test: (c, M) => !!M.stuck && M.wBusy > M.qBusy && M.wBusy > 0.5, win: "Each index is a promise to keep one more list in order." }
      ]
    }
  };
}
