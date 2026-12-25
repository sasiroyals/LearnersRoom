import {
  SD_LIVE,
  kAt,
  kBars,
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
  kRand,
  kRow,
  kStats
} from "./c.3Y4KLDJP.js";
import "./c.FO75J3R7.js";
import "./c.3MQN5EK5.js";
import {
  SD_PROBLEMS
} from "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.heavy.14.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "leaderboard": { "walk": { "req": { "intro": "Ranking is easy for a few thousand players and slow for millions if you sort on every read. The key move is to keep the board sorted as it is written, in memory, and to treat that memory as a copy that can be rebuilt.", "questions": [{ "q": "Whose score goes on the board: every match or each player's best?", "a": "Each player's best score this season." }, { "q": "How many players, and how busy?", "a": "5 million active this season. At the evening peak about 6,000 scores a second and 20,000 board reads a second." }, { "q": "Must ranks be exact?", "a": "Yes for the top 100 and the player's own rank; a second of delay is fine." }, { "q": "Are there friends-only or regional boards?", "a": "Later. Start with one global board per season." }, { "q": "What happens at the end of a season?", "a": "The board is frozen and kept, and a new empty one starts." }], "functional": ["Players post a score after a match; the board keeps each player's best.", "Anyone can see the top 100 for the season.", "Each player can see their exact rank."], "nfr": [{ "need": "Freshness", "target": "A new score shows within 1 second", "drives": "Write the sorted set directly on each score; no batch ranking jobs." }, { "need": "Read latency", "target": "p95 under 80 ms end to end", "drives": "Ranks from an in-memory sorted set on a replica, a few microseconds each." }, { "need": "Durability", "target": "No accepted score is ever lost", "drives": "Every score is also written to a durable queue; the board can be rebuilt from it." }, { "need": "Availability", "target": "99.9%; a crashed board recovers in under a minute", "drives": "A replica that can be promoted, plus replay of recent events." }, { "need": "Fairness", "target": "Only real match results count", "drives": "The score service checks each result against the game server's record." }], "out": ["Friends-only and regional boards (they reuse the same design per board).", "Anti-cheat beyond checking the game server's record."], "capacity": [{ "q": "How much memory does the board need?", "calc": "5,000,000 players × about 80 bytes per sorted-set entry (id, score, skip-list pointers)\n= 400,000,000 bytes ≈ 400 MB.", "result": "Under half a gigabyte. One Redis instance holds the whole board comfortably." }, { "q": "How many writes and reads at peak?", "calc": "Writes: 6,000 scores a second.\nReads: 20,000 board screens a second, each 2 commands (top 100 + my rank) = 40,000 commands.", "result": "About 46,000 commands a second. One Redis node does 100,000+ simple commands, so one primary and one or two replicas." }, { "q": "How fast is a rank lookup?", "calc": "A sorted set is a skip list: about log2(n) levels.\nlog2(5,000,000) ≈ 22.", "result": "A few dozen steps: microseconds, even for the last player." }, { "q": "How big is the score history?", "calc": "6,000 a second at peak, about 150 million a day on average.\n150 million × 60 bytes ≈ 9 GB a day.", "result": "About 3 TB a season-year: a job for a database built for big append-only tables, not for Redis." }], "numbers": ["The whole board fits in 400 MB: the problem is speed and safety, not size.", "Reads are three times writes, so reads go to replicas.", "The queue, not Redis, is the source of truth."] }, "entities": [{ "name": "Board", "why": "One Redis sorted set per season.", "field": [{ "name": "key", "type": "string", "note": "For example `lb:season12`." }, { "name": "member", "type": "player id", "note": "One entry per player." }, { "name": "score", "type": "double", "note": "The player's best score this season." }] }, { "name": "Score event", "why": "The durable record of every accepted result.", "field": [{ "name": "event_id", "type": "uuid", "note": "Lets consumers ignore a duplicate." }, { "name": "player_id", "type": "bigint", "note": "" }, { "name": "match_id", "type": "bigint", "note": "Checked against the game server." }, { "name": "score", "type": "int", "note": "" }, { "name": "at", "type": "timestamp", "note": "When the match ended." }] }], "store": { "pick": "Redis sorted sets for the live board; Kafka plus a big append-only table for history", "why": "Sorted sets do inserts and rank lookups in log n time and fit easily in memory. Memory can be lost, so every score is also in a durable log that can rebuild the board.", "code": 'ZADD lb:season12 GT 8420 "mia"          -- keep the best\nZREVRANGE lb:season12 0 99 WITHSCORES     -- top 100\nZREVRANK lb:season12 "mia"                -- 0-based rank, highest first' }, "api": [{ "method": "POST", "path": "/v1/seasons/12/scores", "auth": "Signed-in player; at most one post per match.", "body": '{ "match_id": 7781, "score": 8420 }', "returns": "201 Created", "response": '{ "best": 8420, "rank": 41207 }', "errors": [{ "code": "403", "when": "The match record does not show this player with this score." }, { "code": "429", "when": "Too many posts from this player." }], "note": "Posting returns the new rank, so the game can celebrate straight away." }, { "method": "GET", "path": "/v1/seasons/12/board?around=me", "auth": "Signed-in player.", "returns": "200 OK", "response": '{\n  "top": [ { "player": "kai", "score": 19850 } ],\n  "me": { "rank": 41207, "score": 8420 }\n}', "note": "Top 100 plus the caller's own place." }], "hld": [{ "title": "Keep the board sorted as you write", "text": ["The **score service** checks each result and writes it into a **sorted set** with `ZADD GT`. The board is always in order, so nothing is ever re-sorted."], "sim": "post" }, { "title": "Read from a replica", "text": ["Top-100 and rank reads go to a **replica**, so readers can never slow down scoring."], "sim": "read" }, { "title": "Make memory safe to lose", "text": ["Write every accepted score to a durable **queue** too. A **history writer** stores it, and the board can be rebuilt by replay."], "sim": "fail" }], "deep": [{ "q": "How do you compute ranks for millions of players?", "option": [{ "grade": "Weak", "name": "ORDER BY score in SQL on every read", "text": "Correct but slow: ranking means counting everyone above you, which scans millions of rows per request." }, { "grade": "Good", "name": "A ranking job every few minutes", "text": "Cheap to read, but ranks are minutes old, which feels broken right after a big match." }, { "grade": "Strong", "name": "An in-memory sorted set updated on every score", "text": "Inserts and rank lookups in log n. Fresh, fast and small enough to fit in one instance.", "sim": "read" }] }, { "q": "What if the board's machine dies?", "option": [{ "grade": "Weak", "name": "Rebuild from the database by sorting everything", "text": "Works, but takes minutes during which there is no board at all." }, { "grade": "Strong", "name": "Promote the replica, then replay recent events", "text": "The replica takes over in seconds. Replaying the last few seconds of the queue fills any gap, and `ZADD GT` makes replays harmless.", "sim": "fail" }] }, { "q": "One board gets too busy for one machine. Now what?", "option": [{ "grade": "Good", "name": "More read replicas", "text": "Reads are the bulk of the load and any replica can answer them. This takes you a long way." }, { "grade": "Strong", "name": "Split by score range for writes, keep exact top lists separately", "text": "If writes alone outgrow one machine, split the board into score bands on different machines; a player's rank is the count in higher bands plus their rank within their band." }] }], "tradeoffs": [{ "choice": "Where ranks live", "pick": "In-memory sorted set", "over": "SQL with an index", "why": "Ranking is counting; a skip list counts in log n while SQL scans. The price is that memory must be backed by a durable log." }, { "choice": "Reads", "pick": "From a replica", "over": "From the primary", "why": "Readers can never slow scoring. The price is a millisecond or two of lag, which nobody can see." }, { "choice": "Source of truth", "pick": "The score events queue", "over": "Redis persistence alone", "why": "Snapshots can lose the last seconds; the queue keeps every accepted score and can rebuild the board." }], "say": { "lines": ["The whole board is about 400 MB, so the question is speed and safety, not size.", "A sorted set keeps the board in order as it is written, so a rank costs about 22 steps for 5 million players.", "Redis is a fast copy; the score events queue is the truth."], "traps": ["Sorting in SQL on every read.", "Treating Redis as the only copy of the scores.", "Letting readers hit the primary.", "Trusting the score the phone sends."], "follow": [{ "q": "How would you add a friends-only board?", "a": "Fetch the friend list (usually under 500) and look their scores up with one ZMSCORE call, then sort that small list in the service." }, { "q": "How do ties work?", "a": "Equal scores are ordered by member name in Redis. To reward whoever got there first, store score × 10^10 + (max_time − time) as the sort value." }], "strong": [{ "weak": "We use Redis for the leaderboard.", "strong": "A Redis sorted set keeps 5 million best scores in about 400 MB; ZADD GT and ZREVRANK are log n, so ranks are exact and fresh." }, { "weak": "We back it up.", "strong": "Every accepted score also goes to Kafka. If the primary dies, the replica is promoted and the last 30 seconds are replayed; ZADD GT makes the replay idempotent." }] } }, "sim": [{ "id": "live", "title": "Leaderboard, live", "live": "leaderboard", "intro": "After every match a player wants to know one thing: what is my rank now? It sounds like a small question. Watch what it costs with 20,000 players, and then with ten million.", "outro": "A board that is always in order, copies that answer, a log that forgets nothing, and score ranges for the largest nights. Now operate it.", "step": [{ "from": "player", "to": "gw", "msg": "Count them", "kind": "how it works", "t": "Count everybody above me", "say": "Mira finishes a match. Her score is saved in a table. To find her rank, the database counts all players with a higher score. With 20,000 players that takes a millisecond.", "idea": "A rank is not stored anywhere. It depends on everybody else.", "set": { "n": 2e4 }, "panel": "count" }, { "from": "player", "to": "gw", "msg": "Ten million", "kind": "problem", "t": "Ten million players to count", "say": "The game is a hit. Now the database must count about **five million** rows for a single rank, and that takes half a second. 600 times a second it is asked to do that. It cannot.", "idea": "A question about everybody gets slower with everybody who joins.", "set": { "n": 1e7 }, "panel": "grow" }, { "from": "player", "to": "gw", "msg": "Every 5 minutes", "kind": "trade-off", "t": "Work out all ranks in advance", "say": "A job sorts everybody every five minutes and stores the ranks. Asking is quick again, even 40,000 times a second. But Mira wins, looks, and sees her **old rank**. That is not fun.", "idea": "Answers made in advance are fast and old. Sometimes that is fine. Not here.", "set": { "how": "job", "w": 6e3, "rps": 4e4 }, "panel": "old" }, { "from": "player", "to": "gw", "msg": "Always in order", "kind": "solution", "t": "Keep them in order all the time", "say": "A **sorted set** in memory never needs sorting: each new score is put in the right place at once. To find a rank it jumps along fast lanes and counts what it skips. About twenty steps instead of five million rows.", "idea": "Do a little work with every change, and there is almost none left when someone asks.", "set": { "how": "set" }, "panel": "jump" }, { "from": "player", "to": "gw", "msg": "It is gone", "kind": "problem", "t": "The machine with the board dies", "say": "Everything was in memory, in one machine. It loses power, and the board is **gone**. Sorting ten million players again takes minutes, and all that time nobody has a rank.", "idea": "Fast because it is in memory. Fragile because it is only in memory.", "set": { "dead": 1 }, "panel": "lost" }, { "from": "player", "to": "gw", "msg": "A copy and a log", "kind": "solution", "t": "A copy to answer, a log to remember", "say": "Every score also goes to a **log** on disk, and a second machine keeps a **copy** of the board. The copy takes over in seconds, and the log fills in what it missed.", "idea": "Two different fears need two different answers: being away, and forgetting.", "set": { "rep": 1, "log": 1 }, "panel": "lost" }, { "from": "player", "to": "gw", "msg": "The final", "kind": "problem", "t": "Everybody looks at once", "say": "It is the night of the final, and **250,000** players a second look at their rank. All of them ask the copy, and one machine can answer 100,000.", "idea": "Success comes in one evening. Know which part it will hit.", "set": { "dead": 0, "rps": 25e4 }, "panel": "load" }, { "from": "player", "to": "gw", "msg": "More copies", "kind": "solution", "t": "Four copies share the questions", "say": "Any copy can answer any question, so add three more. Each gets a quarter of the questions. They follow the main board by about a millisecond, which nobody can see.", "idea": "Copies are the simplest way to answer more questions.", "set": { "rep": 4 }, "panel": "load" }, { "from": "player", "to": "gw", "msg": "Scores rush in", "kind": "problem", "t": "Now the scores are too many", "say": "A quick mode sends **120,000** scores a second. The main board must store each one, and so must **every** copy. More copies would not help at all.", "idea": "Copies share the reading. Nobody shares the writing.", "set": { "w": 12e4 }, "panel": "load" }, { "from": "player", "to": "gw", "msg": "Score ranges", "kind": "solution", "t": "One board for each range of scores", "say": "Split the players by score into four boards. Your rank is everybody in the higher boards, plus your place in your own. The top 100 are all in the highest one, so that list stays a single question.", "idea": "Split so that the most common question still has one place to go.", "set": { "split": 4 }, "panel": "split" }, { "from": "player", "to": "gw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Scores go to the board of their range and into the log. Copies answer the questions, and one of them takes over when a main board dies. A rank is twenty steps and a millisecond old.", "idea": "Know the question that will be asked most, and keep the data in its shape.", "panel": "sum" }] }, { "id": "post", "title": "Post a score", "intro": "Mia finishes a match with 8,420 points. Her best so far was 7,900. Follow the result into the board and see why her rank is ready the moment it is written.", "outro": "The board kept Mia's best score in sorted order as it wrote it, so no ranking job ever has to run. The event in the queue is the safe copy.", "data": { "board": "season 12 · 5.1 million players", "replica": "season 12 · 5.1 million players" }, "step": [{ "from": "player", "to": "gw", "msg": "POST /scores 8420", "talk": "Match over! I scored 8,420.", "say": "The phone sends the score with the match id. The gateway checks the session and that this player is not posting too often." }, { "from": "gw", "to": "score", "msg": "route", "talk": "A score for the score service.", "say": "Any copy of the **score service** can take it." }, { "from": "score", "to": "score", "msg": "verify match 7781", "talk": "Match 7781 really ended with 8,420 for Mia.", "say": "The service checks the result against what the game server recorded, so a modified phone cannot invent a score." }, { "from": "score", "to": "board", "msg": "ZADD board GT 8420 mia", "talk": "Keep 8,420 for Mia if it beats her best.", "say": "`ZADD … GT` only updates if the new score is greater, so her best score stays her score. Redis places her in sorted order straight away.", "code": 'ZADD lb:season12 GT 8420 "mia"', "ask": { "q": "Mia later scores 6,000. What happens to her board entry?", "options": ["It drops to 6,000", "It stays at 8,420", "Both scores are kept"], "answer": 1, "why": "GT means only update when the new score is greater, which is what 'best score' boards want." } }, { "from": "board", "to": "score", "msg": "updated", "talk": "Done. She moved up.", "say": "The write takes microseconds.", "data": { "board": "season 12 · mia 8,420" } }, { "from": "board", "to": "replica", "msg": "replicate", "talk": "Copying the change.", "say": "The primary streams the change to its **replica**, usually within a millisecond or two.", "data": { "replica": "season 12 · mia 8,420" } }, { "from": "score", "to": "events", "msg": "score event", "talk": "Recording it for good.", "say": "The score also goes onto the **score events** queue. If the board is ever lost, it can be rebuilt by replaying these." }, { "from": "score", "to": "gw", "msg": "201", "talk": "Saved.", "say": "Mia's phone gets its answer." }, { "from": "gw", "to": "player", "msg": "new best!", "talk": "New personal best!", "say": "The game celebrates; the board already has her new place." }] }, { "id": "read", "title": "Show the top 100 and my rank", "intro": "Mia opens the leaderboard screen. It needs two answers: who is in the top 100, and where Mia stands among 5.1 million players.", "outro": "Both answers came from the replica in under a millisecond each. Reads never touch the primary, so a burst of readers cannot slow down scoring.", "data": { "replica": "season 12 · 5.1 million players · mia 8,420" }, "step": [{ "from": "player", "to": "gw", "msg": "GET /board?me=mia", "talk": "Show me the board.", "say": "One request asks for the top of the board and Mia's own position." }, { "from": "gw", "to": "score", "msg": "route", "talk": "Score service.", "say": "Routed as usual." }, { "from": "score", "to": "replica", "msg": "ZREVRANGE 0 99", "talk": "Top 100, highest first, please.", "say": "`ZREVRANGE` reads the first 100 entries from the high end. The sorted set does not sort anything now: it is already in order.", "code": "ZREVRANGE lb:season12 0 99 WITHSCORES" }, { "from": "replica", "to": "score", "msg": "100 players", "talk": "Here are the leaders.", "say": "Microseconds of work." }, { "from": "score", "to": "replica", "msg": "ZREVRANK mia", "talk": "And where is Mia?", "say": "`ZREVRANK` counts how many players are above Mia by walking the skip list, about log n steps.", "ask": { "q": "With 5 million players, roughly how many steps does a rank lookup take?", "options": ["About 5 million", "About 25", "About 5,000"], "answer": 1, "why": "A sorted set is a skip list: log2(5,000,000) ≈ 22 levels, so a few dozen steps." } }, { "from": "replica", "to": "score", "msg": "rank 41,207", "talk": "Mia is 41,207th.", "say": "An exact rank among millions." }, { "from": "score", "to": "gw", "msg": "200", "talk": "Board and rank.", "say": "One response with both answers." }, { "from": "gw", "to": "player", "msg": "top 100 + #41,207", "talk": "You're 41,207th. Keep going!", "say": "The screen draws." }] }, { "id": "fail", "title": "The primary board crashes", "intro": "The machine holding the primary leaderboard dies in the middle of the evening peak. Watch how scores keep flowing and how the board is made whole again.", "outro": "The replica took over in seconds, and the few scores written in the last instant before the crash were replayed from the score events. The board was never wrong for long and never lost a result.", "data": { "board": "season 12 · 5.1 million players", "replica": "season 12 · 2 ms behind", "events": "offset 9,120,551" }, "step": [{ "from": "board", "to": "board", "msg": "crash", "talk": "…", "say": "The primary stops. The last couple of milliseconds of writes may not have reached the replica.", "down": ["board"], "ms": 0, "took": "instant" }, { "from": "score", "to": "board", "msg": "ZADD (timeout)", "talk": "Board? Hello?", "say": "Score writes start timing out. The score service keeps writing every accepted score to the queue, so nothing accepted is lost.", "ask": { "q": "Scores are accepted while the primary is down. Where are they safe?", "options": ["Only in the phone", "In the score events queue", "Nowhere until the board is back"], "answer": 1, "why": "Every accepted score is written to the queue, which is the durable record." } }, { "from": "replica", "to": "replica", "msg": "promoted to primary", "talk": "Sentinel promoted me. I take writes now.", "say": "A watchdog (Redis Sentinel, or the managed service) promotes the **replica** to primary within seconds.", "data": { "replica": "now the primary" } }, { "from": "score", "to": "replica", "msg": "ZADD …", "talk": "Writing to the new primary.", "say": "The score service follows the new primary and writes resume." }, { "from": "events", "to": "score", "msg": "last 30 s of scores", "talk": "Here are the last 30 seconds of scores again.", "say": "To cover writes that never reached the replica, the score service reads recent events back from the queue.", "ms": 20, "took": "reading a few thousand events" }, { "from": "score", "to": "replica", "msg": "replay ZADD GT …", "talk": "Applying them to the new primary.", "say": "It applies each one again. Because `ZADD GT` keeps the best score, replaying a score twice changes nothing.", "ms": 120, "took": "replaying a few thousand events", "ask": { "q": "Why is replaying the same score twice safe here?", "options": ["Redis ignores repeated commands", "ZADD GT keeps the higher score, so a repeat leaves the board the same", "The queue removes duplicates"], "answer": 1, "why": "The update is idempotent: applying it once or ten times gives the same board." } }, { "from": "board", "to": "replica", "msg": "rejoin as replica", "talk": "I'm back, and I'll follow you now.", "say": "The old primary restarts as a replica of the new one, so we have two copies again.", "up": ["board"], "data": { "board": "now a replica" } }] }], "arch": { "solves": "The **score service** writes each verified result straight into a sorted **leaderboard**, so ranks are always ready; readers use the **replica**; and every score is also on the **score events** queue, which makes the in-memory board safe to lose and quick to rebuild.", "takeaways": ["Keep it sorted on write: sorted sets make ranks a log n lookup.", "Read from replicas so readers never slow down writers.", "Memory is a copy; the event log is the truth.", "Idempotent updates (keep the best) make replays and retries safe."], "risk": [{ "node": "replica", "kind": "bottleneck", "what": "Board reads grow fastest and all land on the replica.", "then": "Add more read replicas; any of them can answer rank and top-100 reads." }, { "node": "board", "kind": "bottleneck", "what": "Only one primary can take writes for a board.", "then": "It handles about 100,000 writes a second, far above 6,000. Past that, split the board by score bands." }, { "node": "board", "kind": "failure", "what": "The primary crashes at peak.", "then": "The replica is promoted in seconds and recent events are replayed; ZADD GT keeps replays harmless." }, { "node": "writer", "kind": "failure", "what": "The history writer falls behind or stops.", "then": "Events wait safely in the queue and the board is unaffected; the writer catches up when it returns." }] }, "play": { "intro": "You run the leaderboard during the evening peak. Reads outnumber writes about three to one. Push the traffic, see which part gives first, and remember there is only one primary board: you can add replicas, not primaries.", "rps": 5e3, "flow": [{ "name": "Read the board and my rank", "share": 0.7, "path": ["player", "gw", "score", "replica"] }, { "name": "Post a score", "share": 0.25, "path": ["player", "gw", "score", "board"] }, { "name": "Store score history", "share": 0.05, "path": ["score", "events", "writer", "history"] }], "node": [{ "id": "gw", "n": 1 }, { "id": "score", "n": 2, "cap": 8e3 }, { "id": "board", "n": 1, "cap": 8e4, "max": 1 }, { "id": "replica", "n": 1, "cap": 8e4 }, { "id": "events", "n": 1 }, { "id": "writer", "n": 1, "cap": 2e3 }, { "id": "history", "n": 1, "cap": 4e3 }], "goal": [{ "text": "Serve **30,000** requests a second with p95 under **80 ms**.", "rps": 3e4, "p95": 80, "err": 1, "win": "Score servers and gateways scale out; the sorted set barely notices." }, { "text": "Push the **leaderboard replica** past 100%.", "overload": "replica", "hold": 2, "win": "One copy cannot serve every reader. Add replicas: each one serves reads for the same board." }, { "text": "At **20,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e4, "killed": true, "err": 1, "win": "A spare score server means a crash costs nothing." }, { "text": "Serve **60,000** a second with under **1%** errors for under **$5,000** a month.", "rps": 6e4, "err": 1, "cost": 5e3 }] } } });

// src/js/14-leaderboard.js
{
  let run = function(c, n, seed, keep = true) {
    const L = load(c), z = keep ? thin(c) : 1, all = c.rps + c.w;
    let db, set, cp;
    return kPlay({
      n,
      rate: all / z,
      seed,
      keep,
      look: 7,
      setup(s) {
        db = s.st("db", DBW);
        set = s.st("set", 4);
        cp = s.st("cp", 4 * Math.max(1, c.rep));
        if (c.how === "job") for (let t = 300; t < 9e3; t += 900) s.at(t, () => s.side(function* () {
          yield ["go", "db", "set", 200, "up"];
        }));
      },
      *make(r, s) {
        const w = s.R() < c.w / all, cls = w ? "up" : "req";
        if (w) r.bg = 1;
        yield ["go", "u", "app", RTT / 2, cls];
        yield 0.5;
        if (w && (c.how !== "set" || c.log)) s.side(function* () {
          if (c.how === "set") {
            yield ["go", "app", "log", 1, "up"];
            yield 4;
            yield ["go", "log", "db", 1, "up"];
          } else yield ["go", "app", "db", 1, "up"];
        });
        if (w && c.how !== "set") {
          yield 1;
          yield ["back", "u", "app", RTT / 2];
          return;
        }
        if (lost(c)) {
          yield ["go", "app", "set", 0.5, cls];
          yield ["back", "app", "set", 0.5, "fail"];
          if (!w) r.bad = 1;
          yield ["back", "u", "app", RTT / 2, "fail"];
          return;
        }
        if (c.how === "sql") {
          yield ["go", "app", "db", 1, "ask"];
          yield ["in", db, s.exp(read(c)) * z, "app", "ask"];
          yield ["back", "app", "db", 1];
        } else {
          const S = c.rep && (!w || c.dead) ? cp : set, id = S === cp ? "cp" : "set";
          yield ["go", "app", id, 0.5, w ? "up" : "ask"];
          yield ["in", S, s.exp(4e3 / SET / c.split) * z, "app", w ? "up" : "ask"];
          yield ["back", "app", id, 0.5];
          if (w && c.rep && !c.dead) s.side(function* () {
            yield ["go", "set", "cp", 0.5, "cdc"];
          });
        }
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Players", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Scores" : "Score service", ...kAt(3.2, 0), { n: 3 }));
    E.push(["u", "app"]);
    if (c.how === "sql") {
      N.push(kPart("db", "sql", "All scores", ...kAt(6.8, 0), kLoad(M.db)));
      E.push(["app", "db"]);
      return { nodes: N, edges: E };
    }
    if (c.how === "job") {
      N.push(kPart("set", "cache", "Ready ranks", ...kAt(6.8, -1.2), { state: "warm", tag: "Up to 5 min old" }), kPart("db", "sql", "All scores", ...kAt(6.4, 1.5), { tag: "" }));
      E.push(["app", "set"], ["app", "db"], ["db", "set"]);
      return { nodes: N, edges: E };
    }
    const gone = c.dead, many = c.split > 1 ? ` ×${c.split}` : "";
    N.push(kPart("set", "cache", "Board" + many, ...kAt(6.6, c.rep ? -1.1 : 0), gone ? { state: "dead", tag: "Gone", down: c.split, n: c.split } : Object.assign({ n: c.split }, kLoad(M.main))));
    E.push(["app", "set"]);
    if (c.rep) {
      N.push(kPart("cp", "cache", c.rep > 1 ? `Copies ×${c.rep}` : "Copy", ...kAt(9.6, 0.2), Object.assign({ n: Math.min(4, c.rep) }, gone ? { state: "ok", tag: "Took over" } : kLoad(M.copy))));
      E.push(["app", "cp"], ["set", "cp"]);
    }
    if (c.log) {
      N.push(kPart("log", "kafka", "Log", ...kAt(3.4, 2.5), { small: 1, low: 1, tag: "" }), kPart("db", "sql", "History", ...kAt(0.6, 2.5), { small: 1, low: 1, tag: "" }));
      E.push(["app", "log"], ["log", "db"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, DBW = 8, SCAN = 1e7, SET = 1e5, SORT = 1e6, REPLAY = 1e5, EVERY = 300;
  const base = { n: 2e4, w: 60, rps: 600, how: "sql", rep: 0, log: 0, dead: 0, split: 1 };
  const lanes = kKeep(({ n }) => {
    const R = kRand(3), m = Math.min(n, 2e5), lv = new Uint8Array(m);
    for (let i = 0; i < m; i++) {
      let l = 0;
      while (R() < 0.25 && l < 14) l++;
      lv[i] = l;
    }
    let steps = 0;
    const top = Math.ceil(Math.log(m) / Math.log(4));
    for (let k = 0; k < 400; k++) {
      const goal = Math.floor(R() * m);
      let at = -1, l = top;
      while (l >= 0) {
        let j = at + 1;
        while (j < goal && lv[j] < l) j++;
        if (j < goal && lv[j] >= l) {
          at = j;
          steps++;
        } else {
          l--;
          steps++;
        }
      }
    }
    return steps / 400 * (Math.log(n) / Math.log(m));
  });
  const read = (c) => c.n / 2 / SCAN * 1e3;
  const load = (c) => {
    if (c.how === "sql") return { rank: read(c), db: c.rps * read(c) / 1e3 / DBW, set: 0, old: 0, main: 0 };
    if (c.how === "job") return { rank: 0.2, db: c.n / SORT / EVERY, set: (c.rps + 0) / SET, old: EVERY / 2, main: c.rps / SET };
    const main = (c.w + (c.rep ? 0 : c.rps)) / c.split / SET, copy = c.rep ? (c.w + c.rps / (c.dead ? Math.max(1, c.rep - 1) : c.rep)) / c.split / SET : 0;
    return { rank: lanes({ n: c.n / c.split }) * 4e-4, db: 0, set: Math.max(main, copy), main, copy, old: 0 };
  };
  const lost = (c) => c.how === "set" && c.dead && !c.rep, back = (c) => !c.log ? c.n / SORT * 20 : 2 + c.w * 3 / REPLAY;
  const thin = (c) => Math.max(1, Math.round((c.rps + c.w) / 2e3));
  const solve = kKeep((c) => {
    const L = load(c), gone = lost(c), busy = gone ? 0 : Math.max(L.db, L.set), o = Object.assign(L, { busy, at: L.db >= L.set ? "db" : "set", steps: c.how === "set" ? lanes({ n: c.n / c.split }) : 0, back: gone ? back(c) : 0 });
    if (busy >= 1) return Object.assign(o, { stuck: true, out: (o.at === "db" ? c.rps : busy * SET) / busy, come: o.at === "db" ? c.rps : busy * SET, bad: 0 });
    return Object.assign(kStats(run(c, 24e3, 7, false), c.rps), o, { bad: gone ? 1 : 0 });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), HOW = { sql: "counting rows", job: "ready every 5 minutes", set: "a sorted set" };
  const long = (v) => v >= 60 ? Math.round(v / 60) + " min" : v.toFixed(v < 10 ? 1 : 0) + " s";
  const PANELS = {
    count: (c, M) => ["How to find one rank", kRow("Players", kN(c.n)) + kRow("Rows to count", "≈ " + kN(c.n / 2), c.n > 1e6 ? "bad" : "") + kRow("Time for that", kMs(read(c)), read(c) > 50 ? "bad" : "good") + kRow("Asked", kN(c.rps) + "/s") + kRow("Database busy", kPct(M.db), M.db >= 1 ? "bad" : "good")],
    grow: (c, M) => [M.at === "db" ? "The table, if it stays like this" : "The board, if it stays like this", kGrow(M.come, M.out)],
    old: (c, M) => ["How old is a rank?", kBars([["Counted now", 0, "right", "good", c.how === "sql"], ["Every 5 minutes", 150, "≈ 2.5 min", "bad", c.how === "job"], ["Sorted set", 0, "right", "good", c.how === "set"]]) + kRow("Scores meanwhile", kN(c.w * EVERY / 2), "bad") + kRow("Rank found in", kMs(M.rank))],
    jump: (c, M) => ["Finding one player", kBars([["Count rows", c.n / 2, kN(c.n / 2)], ["Jump in lanes", M.steps || lanes({ n: c.n }), kN(M.steps || lanes({ n: c.n })) + " steps", "good", true]]) + kRow("In the next lane", "1 in 4 players") + kRow("Lanes", Math.ceil(Math.log(c.n) / Math.log(4))) + kRow("Each jump", "counts who it skips") + kRow("In memory", "≈ 100 bytes each")],
    lost: (c, M) => ["The board was only in memory", kRow("Sort it all again", "≈ " + long(c.n / SORT * 20), c.log ? "" : "bad") + kRow("Take the copy", "≈ 2 s", c.rep ? "good" : "") + kRow("Copy was behind by", "≈ 1 ms") + kRow("The log knows", c.log ? "every score" : "there is none", c.log ? "good" : "bad") + kRow("Ranks shown now", M.bad ? "none" : "all", M.bad ? "bad" : "good")],
    load: (c, M) => ["Who does the work", kBars([["Main board", M.main, kPct(M.main), M.main >= 1 ? "bad" : ""], ["Each copy", c.rep ? M.copy : 0, c.rep ? kPct(M.copy) : "none", M.copy >= 1 ? "bad" : ""]]) + kRow("Scores", kN(c.w) + "/s") + kRow("Ranks", kN(c.rps) + "/s") + kRow("One can do", kN(SET) + "/s")],
    split: (c, M) => ["Split by score", kRow("Boards", c.split) + kRow("Each holds", "a range of scores") + kRow("Your rank", "higher boards + place") + kRow("Top 100", "in the highest board", "good") + kRow("Busiest", kPct(M.set), M.set >= 1 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Players", kN(c.n), "good") + kRow("Scores", kN(c.w) + "/s") + kRow("Ranks", kN(c.rps) + "/s") + kRow("A rank takes", kN(M.steps) + " steps", "good") + kRow("How old", "a millisecond") + kRow("May break", "the main board", "good")]
  };
  SD_LIVE.leaderboard = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: (c) => c.how === "sql" ? 40 : 30,
    thin,
    legend: [["up", "a new score"], ["ask", "finds a rank"], ["cdc", "to the copy"]],
    warm: () => 300,
    cards: (c, M) => [{ k: "p50", t: "Rank shown after", v: M.stuck || M.bad ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.bad ? "nothing" : "no limit", tone: M.stuck || M.bad ? "bad" : "" }, { k: "n", t: "Players", v: c.n, fmt: kN, tone: "" }, { k: "old", t: "Rank is old by", v: M.old, fmt: (v) => v ? long(v) : "nothing", tone: M.old ? "bad" : "good" }, { k: "busy", t: M.at === "db" ? "Table busy" : "Board busy", v: M.busy, fmt: kPct, tone: M.busy >= 1 ? "bad" : M.busy > 0.8 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["n", "Players", kN], ["w", "New scores", (v) => kN(v) + "/s"], ["rps", "Ranks asked", (v) => kN(v) + "/s"], ["how", "A rank comes from", (v) => HOW[v]], ["rep", "Copies of the board"], ["log", "Scores also go to a log", (v) => v ? "yes" : "no"], ["dead", "Main board", (v) => v ? "gone" : "works"], ["split", "Score ranges"]], [["Busiest part", (M) => M.busy, kPct, true], ["A rank is old by", (M) => M.old, (v) => v ? long(v) : "nothing", true], ["No rank shown", (M) => M.bad, kPct, true], kP99]),
    operate: {
      start: { n: 1e7, w: 6e3, rps: 4e4, how: "job" },
      rps: [1e3, 4e5],
      rate: "Ranks asked",
      counts: [{ k: "rep", t: "Copies", most: 5, least: 0, when: (S) => S.how === "set" }, { k: "split", t: "Score ranges", most: 6, when: (S) => S.how === "set" }],
      panels: [["jump", "Finding a rank"], ["load", "Work"], ["old", "How old"], ["lost", "If it is lost"]],
      segs: [{ k: "how", t: "A rank comes from", o: [["sql", "Counting rows"], ["job", "A job, every 5 min"], ["set", "A sorted set"]] }, { k: "n", t: "Players", o: [[2e4, "20,000"], [1e6, "1 million"], [1e7, "10 million"]] }, { k: "w", t: "New scores", o: [[6e3, "6,000/s"], [12e4, "120,000/s"]] }, { k: "log", t: "Scores also go to", when: (S) => S.how === "set", o: [[0, "Nowhere"], [1, "A log"]] }, { k: "dead", t: "Main board", when: (S) => S.how === "set", o: [[0, "Works"], [1, "Gone"]] }],
      why(c, M) {
        if (M.bad) return `The only board was in memory and is gone, so nobody has a rank. ${c.log ? "All scores are in the log, but a new board has to be filled first." : `Sorting ${kN(c.n)} players again takes about **${long(c.n / SORT * 20)}**.`} A copy would answer within seconds.`;
        if (M.stuck && c.how === "sql") return `To know one rank, the table counts everybody above: about **${kN(c.n / 2)}** rows and ${kMs(read(c))}. ${kN(c.rps)} times a second that is hopeless.`;
        if (M.stuck) return `${M.main >= 1 ? `The main board gets ${kN(M.main * SET)} commands a second` : `Each copy gets ${kN(M.copy * SET)} commands a second`} and can do **${kN(SET)}**. ${c.w >= SET * 0.9 * c.split ? "Every copy must also store every score, so copies cannot help here. Split the scores into ranges." : "Let more copies answer the questions."}`;
        if (c.how === "job") return `The answer is ready, so it is fast. But it is up to 5 minutes old, and in the meantime **${kN(c.w * EVERY)}** new scores have changed the order.`;
        if (c.how === "sql") return `With ${kN(c.n)} players, counting the ones above takes ${kMs(read(c))}. That is fine, and it will not stay fine.`;
        return `The board is always in order. A rank takes about **${kN(M.steps)}** steps instead of ${kN(c.n / 2)}, and it is right to the millisecond. The busiest part is ${kPct(M.busy)} busy.`;
      },
      goals: [
        { text: "Show **right** ranks to 10 million players, not old ones.", test: (c, M) => c.n === 1e7 && !M.stuck && !M.bad && M.old === 0, win: "Keep it in order all the time, and a rank is a few jumps away." },
        { text: "Lose the main board and keep **showing ranks**, with every score safe in a log.", test: (c, M) => c.how === "set" && c.dead && c.log && !M.bad && !M.stuck, win: "The copy answers, and the log fills the last gap." },
        { text: "Take **120,000** scores a second without overloading anything.", test: (c, M) => c.w === 12e4 && c.how === "set" && !M.stuck && !M.bad, win: "Copies share the questions. Only splitting shares the scores." }
      ]
    }
  };
}
