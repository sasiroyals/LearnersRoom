# Crawl of the frozen build (1440x900, local copy of d0f4f8b) -- data/crawl_all.json
- 4,072 routes visited (hash navigation in one page session per worker). 2 navigation errors (see below), 2 routes with a console 404.
- 0 routes with horizontal overflow at 1440 px. document.title is "Learners Room" on every route (4,070/4,070) => title never changes.
- 4 legacy addresses redirect: #/coach->#/tony, #/ml->#/ai, #/llm->#/ai, #/algorithms->#/dsa.
- 100 SQL problem pages have more than one visible h1; 15 routes have no visible h1 (SQL playground x5, plan views x4, practice editors x2, drill, plan).
- Slowest first paint of a route in the crawl: SQL (PGlite start) 11-24 s under 6 parallel workers on 2 cores (re-measure alone).
- Routes by type: Interview Q 743, DSA chapter 393, NoSQL chapter 340, LLM chapter 308, ML chapter 292, I150 4x150, Python lessons 136, DSA lessons 131, practice 119x2, Java lessons 100, SQL problems 100, NoSQL lessons 85, SQL lessons 78, LLM 77, ML 73, SD concepts 67, challenges 66, NoSQL problems 60, SD problems 32, AI SD concepts 28, ML practice 26, AI SD problems 12 ...
