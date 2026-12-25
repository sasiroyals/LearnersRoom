import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRand,
  kRow,
  kStats
} from "./c.CYF6AAP6.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.26.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "geospatial": { "learn": { "idea": ["A normal database index sorts rows by one value, so it can find 'everything between A and B' quickly. A location is **two** values, latitude and longitude, and 'near me' means close in both at once, so a normal index cannot answer it without measuring the distance to every row.", "A **geohash** turns a point into a short string by halving the world again and again, alternating longitude and latitude. Each extra letter is a smaller cell: at the equator **5 letters** is about 5 km across, **6** about 1.2 km by 0.6 km, **7** about 150 m. Cells get narrower towards the poles. Points in the same cell share a prefix, so a normal sorted index on the geohash finds a whole cell in one range read.", "To find what is near a point, read the point's cell **and the 8 cells around it**, then measure the distance only to what you found. Choose a cell size at least as big as the search radius. Where density varies a lot, use cells that split when they get busy: a **quadtree**, or **H3** hexagons. Redis GEOSEARCH, PostGIS and Elasticsearch do all this for you."], "flow_title": "How a nearby search runs", "flow": [{ "t": "Encode", "d": "turn the point into its cell name" }, { "t": "Neighbours", "d": "add the 8 cells around it" }, { "t": "Read cells", "d": "one range read per cell in a sorted index" }, { "t": "Measure", "d": "exact distance to the few found" }, { "t": "Rank", "d": "keep those inside the radius, nearest first" }], "key": [{ "term": "Geohash", "means": "A string naming a rectangle on the map. Longer strings are smaller cells; a shared prefix means the same bigger cell." }, { "term": "Cell", "means": "One square or hexagon of the map. Items are stored under the cell they are in." }, { "term": "Neighbour cells", "means": "The 8 cells around a cell. Searching them too catches items just over an edge." }, { "term": "Quadtree", "means": "A tree of squares where a square splits into four when it holds too many items, so crowded places get small cells." }, { "term": "H3", "means": "Uber's open-source grid of hexagons at 16 sizes. Every neighbour of a hexagon is the same distance away." }, { "term": "Radius search", "means": "Find everything within a distance of a point, such as drivers within 2 km." }], "numbers": ["Geohash cell sizes at the equator: **5 letters** about 4.9 x 4.9 km, **6** about 1.2 x 0.6 km, **7** about 153 x 153 m. In New York a 6-letter cell is about 0.9 x 0.6 km.", "One Redis server does about **100,000** geo operations a second; a radius query over a few cells takes about **1 ms**.", "200,000 drivers sending a position every 4 seconds is **50,000** writes a second."], "how_intro": "The three chapters, then how to pick a cell size.", "how": [{ "title": "A normal table has to measure everyone", "text": ["A distance depends on two columns, so a B-tree index cannot narrow it. The database scans every row. An index on latitude only narrows to a band around the whole planet."], "sim": "live" }, { "title": "Cells turn nearby into a lookup", "text": ["Encode each position as a geohash and keep items sorted by it. A cell is then one range read, and a nearby search is the rider's cell plus its 8 neighbours. Only the items found are measured."], "sim": "live" }, { "title": "Edges and crowded cells", "text": ["Searching one cell misses close items over its edge; search the 8 neighbours, with cells at least as big as the radius. Crowded areas put too many items in one cell; a quadtree or H3 at a finer size splits them."], "sim": "live" }, { "title": "Choosing the cell size", "text": ["Start from the radius: the cell's shorter side should be at least the radius, so the 9 cells always cover it. Smaller cells mean fewer items to measure; too small and you miss items or need many cells.", "If drivers move, store only the latest position in memory with a short TTL, and keep the history elsewhere."] }], "choose": [{ "q": "Riders search for drivers within 1 km. 200,000 drivers update every 4 seconds. Where do you keep their live positions?", "option": [{ "name": "A column in the main SQL table, with a normal index", "grade": "Weak", "text": "Every search scans and 50,000 updates a second hammer the database that also stores trips and money.", "sim": "live" }, { "name": "An in-memory geo index such as Redis GEOADD, split by city", "grade": "Strong", "text": "Writes are cheap, searches read a few cells in about 1 ms, and losing it costs only a few seconds of positions.", "sim": "live" }, { "name": "PostGIS with a spatial index", "grade": "Good", "text": "Correct and powerful for shapes and history, but every update is a durable disk write. Good for places that rarely move, such as restaurants." }] }, { "q": "Your search reads only the rider's own geohash cell. Riders near edges see no cars while a car waits round the corner. The fix?", "option": [{ "name": "Use longer geohashes", "grade": "Weak", "text": "Smaller cells make the edge problem worse, not better.", "sim": "live" }, { "name": "Read the cell and its 8 neighbours, with cells at least as big as the radius", "grade": "Strong", "text": "Every point within the radius is guaranteed to be in one of the 9 cells.", "sim": "live" }, { "name": "Ask riders to move", "grade": "Weak", "text": "The data model is wrong, not the rider." }] }], "tradeoffs": [{ "choice": "Live driver positions", "pick": "in-memory geo index with a short TTL", "over": "the main database", "why": "50,000 small writes a second that can be lost safely, because drivers resend every few seconds." }, { "choice": "Grid shape", "pick": "H3 hexagons or a quadtree where density varies", "over": "fixed geohash squares", "why": "Cells adapt to crowds, and hexagon neighbours are all the same distance away." }], "related": ["ride-hailing", "warehouse-tracking", "local-reviews"], "interview": { "intro": "Any problem with 'near me' in it needs a geo index. Say how points are encoded, how a search runs and where the live positions live.", "when": ["Matching riders and drivers, couriers and orders, or people nearby.", "Searching places or restaurants within a distance.", "Many moving items sending frequent location updates."], "say": [{ "weak": "We store latitude and longitude and query by distance.", "strong": "Drivers' latest positions go into Redis with GEOADD, sharded by city; a search runs GEOSEARCH over the rider's geohash cell and its 8 neighbours, about 1 ms, and only trips go to Postgres." }, { "weak": "We use geohashes.", "strong": "For a 500 m search we pick 6-letter geohash cells, about 0.9 by 0.6 km in New York, so the 9 cells always cover the circle; downtown we switch to H3 at a finer size so no search reads thousands of drivers." }], "traps": ["Searching only one cell and missing items over its edge.", "Writing 50,000 location updates a second to the main transactional database.", "Using one cell size everywhere when a downtown cell holds thousands and a suburb's holds none."] }, "check": [{ "q": "Why can a normal B-tree index not answer 'drivers within 2 km'?", "options": ["It is too small", "It sorts by one value, but nearness depends on two at once", "It cannot store decimals"], "answer": 1, "why": "One sorted column narrows only one direction." }, { "q": "Two points have geohashes dr5ru6j and dr5ru6m. What do they share?", "options": ["Nothing", "The same 6-letter cell", "The same 7-letter cell"], "answer": 1, "why": "The first 6 letters match; the 7th differs." }, { "q": "Why does a nearby search read the 8 neighbouring cells?", "options": ["To find items just over the cell's edge", "To make it slower", "Because there are always 9 drivers"], "answer": 0, "why": "A close item can sit in the next cell." }, { "q": "Downtown cells hold thousands of drivers, suburban cells almost none. What helps?", "options": ["Cells that split when crowded, such as a quadtree or H3 at several sizes", "One very large cell", "Turning off the suburbs"], "answer": 0, "why": "Adaptive cells keep each search small everywhere." }] }, "sim": [{ "id": "live", "title": "Geospatial indexes, live", "live": "geospatial", "intro": "A rider opens a taxi app and wants the nearest drivers. The town on this board is 20 by 20 km, with up to 100,000 drivers, half of them near the centre. Every number of drivers read is counted on these points.", "outro": "You read the whole town, a strip, one cell, nine cells, and cells that divide where it is crowded, while every driver kept moving. Now find the nearest drivers yourself.", "step": [{ "from": "rider", "to": "match", "msg": "Everybody", "kind": "how it works", "t": "Measure the way to each one", "say": "The town has 2,000 drivers. For each rider the database works out the distance to all of them and keeps the nearest five. That takes 21 ms.", "idea": "With few drivers, simply ask all.", "panel": "map" }, { "from": "rider", "to": "match", "msg": "A big town", "kind": "problem", "t": "A hundred thousand drivers", "say": "Now there are 100,000 drivers. Each search still works out the distance to every one, though nearly all are miles away. One search takes a second, and 200 come each second.", "idea": "Most of the work is about drivers nobody wants.", "set": { "n": 1e5 }, "panel": "map" }, { "from": "rider", "to": "match", "msg": "Only a strip", "kind": "impact", "t": "A normal index does half the job", "say": "Sorted by latitude, the database quickly finds everybody just north and south of you. But that is a strip through the **whole town**, from west to east. Much less than all, and still too much.", "idea": "A normal index sorts by one thing. A place has two.", "set": { "how": "strip" }, "panel": "map" }, { "from": "rider", "to": "match", "msg": "Cells", "kind": "solution", "t": "Lay a grid over the town", "say": "The town is cut into cells of one kilometre, and each driver is kept under the name of a cell. You are in one cell, so read only this one. Such names are often a **geohash**.", "idea": "Two numbers become one name.", "set": { "how": "cell" }, "panel": "map" }, { "from": "rider", "to": "match", "msg": "Just across the line", "kind": "problem", "t": "The nearest is next door", "say": "You stand near the edge of your cell. The nearest driver is 50 metres away, in the **next** cell, and the app does not see them. That happens to many riders.", "idea": "Near you does not mean in your cell.", "panel": "edge" }, { "from": "rider", "to": "match", "msg": "Nine cells", "kind": "solution", "t": "Your cell and the eight around it", "say": "It now reads your cell and its eight neighbours, and then sorts by the real distance. Nobody close is missed any more.", "idea": "Read a little more, then measure.", "set": { "how": "nine" }, "panel": "edge" }, { "from": "rider", "to": "match", "msg": "The centre", "kind": "trade-off", "t": "Full cells, empty cells", "say": "In the centre nine cells hold thousands of drivers, in the suburbs a few hundred. Smaller cells would help the centre, but out there you would find nobody in them. One size does not fit.", "idea": "People do not spread out evenly.", "panel": "dense" }, { "from": "rider", "to": "match", "msg": "Cells that divide", "kind": "improvement", "t": "Small where it is crowded", "say": "A cell with more than 60 drivers divides into four, again and again. So the centre has tiny cells and the suburbs big ones, and each search reads about the same. This is a **quadtree**.", "idea": "Let the crowd decide the size.", "set": { "how": "split" }, "panel": "map" }, { "from": "rider", "to": "match", "msg": "They drive", "kind": "problem", "t": "Every position is new after 4 seconds", "say": "Drivers move. Each sends its position every four seconds: 25,000 changes a second, against 200 searches. Written to disk, they alone are more than the database can take.", "idea": "The work is in the writing now.", "set": { "live": "disk" }, "panel": "live" }, { "from": "rider", "to": "match", "msg": "In memory", "kind": "solution", "t": "Do not save what is soon old", "say": "The positions now live in memory only. A new one replaces the old one. If the machine breaks, all drivers have sent a new position four seconds later.", "idea": "What is old in seconds needs no disk.", "set": { "live": "mem" }, "panel": "live" }, { "from": "rider", "to": "match", "msg": "The whole design", "kind": "complete design", "t": "Near me", "say": "Cells that divide, positions in memory, real distance at the end. Shops and restaurants do not move, so for them a database with a geo index on disk is just right.", "idea": "Cut the town into cells, read the few around you, then measure.", "panel": "sum" }] }], "play": { "intro": "Drivers send positions all the time; riders search now and then. Most of the traffic is **writes** to the geo index. Push it up and find what breaks first.", "rps": 2e4, "flow": [{ "name": "Driver positions", "share": 0.8, "path": ["drivers", "loc", "geo"] }, { "name": "Rider searches", "share": 0.15, "path": ["rider", "match", "geo"] }, { "name": "Trips booked", "share": 0.05, "path": ["rider", "match", "trips"] }], "node": [{ "id": "loc", "n": 4, "cap": 5e3 }, { "id": "match", "n": 2 }, { "id": "geo", "n": 1, "cap": 1e5, "max": 8 }, { "id": "trips", "n": 1 }], "goal": [{ "text": "Push past **110,000** a second and overload the **geo index**.", "overload": "geo", "hold": 2, "win": "One Redis server handles about 100,000 operations a second. Split the index by city or region to add more." }, { "text": "Serve **150,000** a second with under **1%** errors.", "rps": 15e4, "err": 1, "win": "Two index shards, about 24 location servers and 10 matching servers. Writes dominate, so the location path is the big one." }, { "text": "At **50,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e4, "killed": true, "err": 1, "win": "Spare servers absorb a crash. A lost index shard loses only a few seconds of positions, because drivers resend every 4 seconds." }, { "text": "Serve **100,000** a second with p95 under **80 ms**.", "rps": 1e5, "p95": 80, "err": 1, "win": "Keep every part below about 80% busy and the queues stay short." }] } } });

// src/js/14-geospatial.js
{
  let reads = function(c, x, y) {
    if (c.how === "all") return null;
    if (c.how === "strip") {
      const I2 = [];
      for (let i = 0; i < c.n; i++) if (Math.abs(PT[2 * i + 1] - y) < 1) I2.push(i);
      return I2;
    }
    if (c.how === "split") {
      const T = tree({ n: c.n }), L = leaf(T, x, y);
      return touch(T, L.x - L.s * 0.6, L.y - L.s * 0.6, L.x + L.s * 1.6, L.y + L.s * 1.6, []).flatMap((t) => t.I);
    }
    const C = cells({ n: c.n }), a = Math.floor(x), b = Math.floor(y), r = c.how === "nine" ? 1 : 0, I = [];
    for (let j = b - r; j <= b + r; j++) for (let i = a - r; i <= a + r; i++) if (i >= 0 && j >= 0 && i < SIDE && j < SIDE) I.push(...C[j * SIDE + i]);
    return I;
  }, run = function(c, n, seed, keep = true) {
    let D;
    const Q = count({ n: c.n, how: c.how }).N, extra = c.live ? 6 : 0;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3.5,
      setup(s) {
        D = s.st("geo", W);
      },
      *make(r, s) {
        if (extra) for (let i = 0; i < 2; i++) s.side(function* () {
          yield s.R() * 8;
          yield ["go", "dr", "geo", 2, "up", 9];
          yield ["in", D, writes(c) * wms(c) / c.rps / 2, "dr", "up"];
        });
        yield ["go", "u", "app", RTT / 2];
        yield ["go", "app", "geo", 0.5, "ask"];
        yield ["in", D, BASE + Q[Math.floor(s.R() * ASK)] * EACH, "app", "ask"];
        yield ["back", "app", "geo", 0.5];
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Riders", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), mem = c.live === "mem";
    N.push(kPart("app", "app", tight ? "Taxi" : "Taxi app", 3.2, 0), kPart("geo", mem ? "cache" : "sql", tight ? "Drivers" : `${kN(c.n)} positions`, 6.9, 0, kLoad(M.busy)));
    E.push(["u", "app"], ["app", "geo"]);
    if (c.live) {
      N.push(kPart("dr", "client", tight ? "Cars" : "Drivers", ...kAt(4.2, 1.7), { small: 1, low: 1, tag: tight ? "" : kN(writes(c)) + "/s" }));
      E.push(["dr", "geo"]);
    }
    return { nodes: N, edges: E };
  }, map = function(c, far) {
    const w = 210, h = 112, X0 = 3, Y0 = 6.2, k = w / 14, [x, y] = far ? [4.4, 7.5] : [9.55, 9.72], n = c.n, step = Math.max(1, Math.floor(n / 1400)), px = (v) => ((v - X0) * k).toFixed(1), py = (v) => ((v - Y0) * k).toFixed(1), I = new Set(reads(c, x, y) || []);
    let s = "", b = "";
    const box = (a, d, e, f) => `<rect class="area" x="${px(a)}" y="${py(d)}" width="${(e * k).toFixed(1)}" height="${(f * k).toFixed(1)}"/>`;
    if (c.how === "strip") b = box(X0, y - 1, 14, 2);
    else if (c.how === "cell") b = box(Math.floor(x), Math.floor(y), 1, 1);
    else if (c.how === "nine") b = box(Math.floor(x) - 1, Math.floor(y) - 1, 3, 3);
    else if (c.how === "all") b = box(X0, Y0, 14, h / k);
    if (c.how === "cell" || c.how === "nine") {
      for (let i = X0; i <= X0 + 14; i++) s += `<path class="ax" d="M${px(i)} 0V${h}"/>`;
      for (let j = 7; j < Y0 + h / k; j++) s += `<path class="ax" d="M0 ${py(j)}H${w}"/>`;
    }
    if (c.how === "split") {
      const T = tree({ n }), L = leaf(T, x, y);
      touch(T, X0, Y0, X0 + 14, Y0 + h / k, []).forEach((t) => {
        if (t.s >= 0.3) s += `<rect class="cell" x="${px(t.x)}" y="${py(t.y)}" width="${(t.s * k).toFixed(1)}" height="${(t.s * k).toFixed(1)}"/>`;
      });
      b = box(L.x - L.s * 0.6, L.y - L.s * 0.6, L.s * 2.2, L.s * 2.2);
    }
    for (let i = 0; i < n; i += step) {
      const a = PT[2 * i], d = PT[2 * i + 1];
      if (a > X0 && a < X0 + 14 && d > Y0 && d < Y0 + h / k) s += `<circle class="${c.how === "all" || I.has(i) ? "in" : "dot"}" cx="${px(a)}" cy="${py(d)}" r="1.1"/>`;
    }
    return `<svg viewBox="0 0 ${w} ${h}" class="st-plot st-map">${b}${s}<circle class="me" cx="${px(x)}" cy="${py(y)}" r="4"/></svg>`;
  };
  const RTT = 40, W = 16, SIDE = 20, EACH = 0.01, BASE = 0.5, EVERY = 4, DISKW = 0.7, MEMW = 0.02, FULL = 60, ASK = 240;
  const base = { rps: 200, n: 2e3, how: "all", live: 0 };
  const PT = (() => {
    const R = kRand(5), g = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R()), P = new Float32Array(2e5 + ASK * 2), clip = (v) => Math.max(0, Math.min(SIDE - 1e-3, v));
    for (let i = 0; i < P.length; i += 2) {
      const c = R() < 0.5;
      P[i] = c ? clip(10 + 2.5 * g()) : R() * SIDE;
      P[i + 1] = c ? clip(10 + 2.5 * g()) : R() * SIDE;
    }
    return P;
  })();
  const rider = (i) => [PT[2e5 + i * 2], PT[200001 + i * 2]];
  const cells = kKeep(({ n }) => {
    const C = Array.from({ length: SIDE * SIDE }, () => []);
    for (let i = 0; i < n; i++) C[Math.floor(PT[2 * i + 1]) * SIDE + Math.floor(PT[2 * i])].push(i);
    return C;
  });
  const tree = kKeep(({ n }) => {
    const cut = (x, y, s, I) => {
      if (I.length <= FULL || s < 0.02) return { x, y, s, I };
      const h = s / 2, K = [[], [], [], []];
      I.forEach((i) => K[(PT[2 * i] >= x + h ? 1 : 0) + (PT[2 * i + 1] >= y + h ? 2 : 0)].push(i));
      return { x, y, s, kids: K.map((k, j) => cut(x + j % 2 * h, y + (j > 1 ? h : 0), h, k)) };
    };
    return cut(0, 0, SIDE, Array.from({ length: n }, (_, i) => i));
  });
  const leaf = (T, x, y) => {
    while (T.kids) T = T.kids[(x >= T.x + T.s / 2 ? 1 : 0) + (y >= T.y + T.s / 2 ? 2 : 0)];
    return T;
  };
  const touch = (T, a, b, c, d, out) => {
    if (T.x > c || T.y > d || T.x + T.s < a || T.y + T.s < b) return out;
    if (T.kids) T.kids.forEach((k) => touch(k, a, b, c, d, out));
    else out.push(T);
    return out;
  };
  const five = (I, x, y) => {
    const B = [], V = [];
    for (const i of I) {
      const d = (PT[2 * i] - x) ** 2 + (PT[2 * i + 1] - y) ** 2;
      if (V.length === 5 && d >= V[4]) continue;
      let k = V.length;
      while (k && V[k - 1] > d) k--;
      V.splice(k, 0, d);
      B.splice(k, 0, i);
      if (V.length > 5) {
        V.pop();
        B.pop();
      }
    }
    return B;
  };
  const count = kKeep(({ n, how }) => {
    const c = { n, how }, N = [];
    let wrong = 0, ask = 0;
    for (let i = 0; i < ASK; i++) {
      const [x, y] = rider(i), I = reads(c, x, y);
      N.push(I ? I.length : n);
      if (how === "cell" || how === "split") {
        ask++;
        const T = five(reads({ n, how: "nine" }, x, y), x, y), G = five(I, x, y);
        if (T.some((v, j) => v !== G[j])) wrong++;
      }
    }
    return { N, avg: N.reduce((a, b) => a + b, 0) / ASK, most: Math.max(...N), least: Math.min(...N), wrong: ask ? wrong / ask : 0 };
  });
  const writes = (c) => c.live ? c.n / EVERY : 0, wms = (c) => c.live === "mem" ? MEMW : DISKW;
  const solve = kKeep((c) => {
    const K = count({ n: c.n, how: c.how }), ms = BASE + K.avg * EACH, ask = c.rps * ms / 1e3 / W, wr = writes(c) * wms(c) / 1e3 / W, busy = ask + wr, o = { K, ms, ask, wr, busy, wrong: K.wrong, cap: (1 - wr) / (ms / 1e3 / W), bad: 0 };
    if (busy >= 1) return Object.assign(o, { stuck: true, out: c.rps / busy });
    return Object.assign(kStats(run(c, 9e3, 7, false).filter((r) => !r.bg), c.rps), o);
  });
  const WAY = { all: "Everybody", strip: "A strip", cell: "One cell", nine: "Nine cells", split: "Cells that divide" }, like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    map: (c, M) => [c.how === "all" ? "It reads everybody" : c.how === "strip" ? "Everybody between two latitudes" : c.how === "cell" ? "Only your cell" : c.how === "nine" ? "Your cell and the eight around it" : "Small cells where many are", map(c) + kRow("Drivers read", kN(M.K.avg), M.stuck ? "bad" : "good") + kRow("One search", kMs(M.ms), M.stuck ? "bad" : "good")],
    ways: (c) => ["Drivers read for one search", kBars(["all", "strip", "nine", "split"].map((h) => {
      const X = like(c, { how: h, live: 0 });
      return [WAY[h], X.K.avg, kN(X.K.avg), X.stuck ? "bad" : "good", h === c.how];
    })) + kRow("One takes", "0.01 ms")],
    edge: (c, M) => ["The five nearest", map(c) + kRow("Not all in your cell", kPct(count({ n: c.n, how: "cell" }).wrong), c.how === "cell" ? "bad" : "") + kRow("Wrong answers now", kPct(M.wrong), M.wrong > 0.01 ? "bad" : "good")],
    dense: (c, M) => ["Centre and suburb", kBars([["Most", M.K.most], ["On average", M.K.avg], ["Fewest", M.K.least]].map(([t, v]) => [t, v, kN(v), v > 6e3 ? "bad" : ""])) + kRow("Slowest search", kMs(BASE + M.K.most * EACH), M.K.most > 6e3 ? "bad" : "good") + kRow("Slowest 1% over", kMs(M.p99))],
    live: (c, M) => ["Every driver, every 4 seconds", kRow("New positions", kN(writes(c)) + "/s") + kRow("Searches", kN(c.rps) + "/s") + kRow("One position", wms(c) + " ms", c.live === "mem" ? "good" : "bad") + kRow("Busy with positions", kPct(M.wr), M.wr > 0.5 ? "bad" : "good") + kRow("Busy with searches", kPct(M.ask))],
    sum: (c, M) => ["The whole design", kRow("Drivers", kN(c.n)) + kRow("Read for one search", kN(M.K.avg), "good") + kRow("Positions", c.live === "mem" ? "in memory" : "on disk") + kRow("Busy", kPct(M.busy)) + kRow("Could answer", kN(M.cap) + "/s", "good")]
  };
  SD_LIVE.geospatial = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "who is near?"], ["up", "new positions"]],
    slow: 14,
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, { k: "read", t: "Drivers read", v: M.K.avg, fmt: kN, tone: M.stuck && !c.live ? "bad" : "" }, kBusyCard(M.busy, "Database busy"), { k: "wrong", t: "Nearest not found", v: M.wrong, fmt: kPct, tone: M.wrong > 0.01 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Searches", (v) => kN(v) + "/s"], ["n", "Drivers", (v) => kN(v)], ["how", "It reads", (v) => WAY[v].toLowerCase()], ["live", "New positions go", (v) => v === 0 ? "nowhere yet" : v === "mem" ? "into memory" : "to the disk"]], [["Drivers read", (M) => M.K.avg, kN, true], ["Busy", (M) => M.busy, kPct, true], ["Nearest not found", (M) => M.wrong, kPct, true], kP99]),
    operate: {
      start: { n: 1e5 },
      rps: [50, 5e3],
      rate: "Searches",
      panels: [["map", "The map"], ["dense", "Centre, suburb"], ["ways", "Compare"]],
      segs: [{ k: "n", t: "Drivers", o: [[2e3, "2,000"], [2e4, "20,000"], [1e5, "100,000"]] }, { k: "how", t: "It reads", o: [["all", "All"], ["strip", "A strip"], ["cell", "One cell"], ["nine", "Nine"], ["split", "Dividing"]] }, { k: "live", t: "New positions go", o: [[0, "Nowhere"], ["disk", "To the disk"], ["mem", "Into memory"]] }],
      why(c, M) {
        if (M.wr >= 0.5) return `${kN(writes(c))} positions a second are written to disk, ${kMs(wms(c))} each. That alone keeps the database **${kPct(M.wr)}** busy. A position is old after four seconds: it does not have to survive a crash.`;
        if (M.stuck) return `One search reads **${kN(M.K.avg)}** drivers on average, and that takes ${kMs(M.ms)}. ${c.how === "strip" ? "A strip is narrow, but it goes across the whole town." : c.how === "all" ? "Nearly all of them are far away." : "In the centre the cells are full."}`;
        if (M.wrong > 0.01) return `Riders near the edge of a cell have near drivers **just across the line**. ${kPct(M.wrong)} of searches do not get the true five nearest.`;
        return `One search reads **${kN(M.K.avg)}** drivers, ${kN(M.K.most)} at most, and the database is ${kPct(M.busy)} busy.`;
      },
      goals: [
        { text: "Serve 200 searches among 100,000 drivers, and always find the **nearest**.", test: (c, M) => c.n === 1e5 && c.rps >= 200 && !M.stuck && M.wrong < 1e-3, win: "Nine cells instead of the whole town." },
        { text: "Now let every driver send a **position every 4 seconds**.", test: (c, M) => c.n === 1e5 && c.live !== 0 && !M.stuck && M.busy < 0.8, win: "Memory takes what would drown a disk." },
        { text: "Serve **2,000** searches a second on top.", test: (c, M) => c.n === 1e5 && c.live !== 0 && c.rps >= 2e3 && !M.stuck, win: "Cells that divide keep every search small." }
      ]
    }
  };
}
