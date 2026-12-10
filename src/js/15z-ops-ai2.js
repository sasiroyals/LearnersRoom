/* 15z-ops-ai2.js: Operate it scenarios for the AI System Design chapters on cost, retrieval and GPUs (batch
   inference, prefix reuse, semantic caching, chunking, hybrid search, index freshness, the RAG path, vector stores,
   continuous batching, GPU autoscaling, GPU memory, KV paging, quantization). Each runs on the chapter's own lab
   through 15y-oplab.js; every number comes from the lab's own model. */
import { OPLAB, opN0 as n0, opMs as ms, opUsd as usd } from './15y-oplab.js';


/* ---------- Batch inference ---------- */
OPLAB['batch-inference'] = {
  lab: 'offline', scene: 'Summarising every support ticket overnight',
  start(){},
  beats: {
    problem: {h: 'Ten million summaries by morning', body: [
      'Support wants a summary of every ticket each morning: **10 million** documents a night. The first prototype sends them through the live chat API, which keeps small batches so chat users get fast tokens.',
      'Find a way that costs nothing extra, and know where it stops working as the archive grows to **100 million**.']},
    observe: {h: 'Through the live API', body: ['Set **10 million** documents through the **live API**.'],
      goalText: 'Push 10 million documents through the live API and see a four-figure GPU bill.',
      goal: (S, M)=> S.docs===1e7 && S.how==='live' && M.usd > 1000, won: 'Small live batches waste the GPUs\' throughput: this job pays for low latency it does not need.'},
    experiment: {h: 'The whole archive', body: ['Try **100 million** documents in the live fleet\'s **idle** night hours.'],
      goalText: 'Find a job too big for one night of idle capacity.',
      goal: (S, M)=> S.how==='idle' && !M.fits, won: 'The idle hours run out before the job does: it needs rented GPUs or more than one night.'},
    concept: {h: 'Offline inference', body: ['Batch jobs need throughput, not fast first tokens, so they should run at big batches on capacity nobody else is using.'],
      list: ['Live serving keeps batches small for per-user speed.', 'Offline jobs can use full batches: many more answers per GPU-hour.', 'Live fleets sit idle at night: use that capacity first.', 'Rent GPUs for jobs too big for the idle window.']},
    why: {h: 'Why idle capacity is free', body: ['The live fleet is sized for the evening peak and paid for all day. At night most of it is idle, so work done then costs no extra GPU hours.'],
      live: (S, M)=> `<p>Now: ${n0(S.docs)} documents via <b>${{live: 'the live API', own: 'rented full-batch GPUs', idle: 'idle night capacity'}[S.how]}</b>: extra cost <b>${usd(M.usd)}</b>, fits <b>${M.fits ? 'yes' : 'no'}</b>${M.hours ? `, about ${M.hours.toFixed(1)} h` : ''}.</p>`},
    challenge: {h: 'Tonight\'s job for free', body: ['Summarise **10 million** documents tonight for **$0** of extra GPUs.'],
      goalText: '10 million documents, $0 extra, fits tonight.',
      goal: (S, M)=> S.docs===1e7 && M.usd===0 && M.fits, won: 'Full batches in the live fleet\'s quiet hours: the GPUs were already paid for.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why is the live API a poor fit for a nightly batch job?', o: ['It keeps small batches for latency, wasting throughput', 'It is offline at night', 'It cannot summarise'], a: 0},
      {q: 'Cheapest capacity for overnight jobs?', o: ['The live fleet\'s idle hours', 'New GPUs', 'CPUs'], a: 0},
      {q: 'The job outgrows one night of idle capacity. Options?', o: ['Rent GPUs for the job or spread it over nights', 'Use smaller batches', 'Nothing'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Run offline inference at full batches on idle capacity, and rent extra only for what does not fit.'],
      say: 'Nightly summarisation runs as a batch job with full batches on the chat fleet\'s off-peak capacity; if it outgrows the window we rent spot GPUs for the remainder.'},
  },
  via: {observe: [['seg', 'docs', 1e7]], experiment: [['seg', 'docs', 1e8], ['seg', 'how', 'idle']], challenge: [['seg', 'docs', 1e7]]},
};

/* ---------- Prefix reuse ---------- */
OPLAB['prefix-reuse'] = {
  lab: 'prefix', scene: 'The system prompt doubled to 4,000 tokens',
  start(){},
  beats: {
    problem: {h: 'Every request reads the same 4,000 tokens', body: [
      'The assistant\'s system prompt (rules, tools, examples) just grew to **4,000** tokens and is identical in every request. First tokens got slower and the GPU bill went up.',
      'Use prefix caching to read it once for everyone, and make sure the prompt is built so the cache actually hits.']},
    observe: {h: 'The bigger prompt', body: ['Set the system prompt to **4,000** tokens with caching off.'],
      goalText: 'With a 4,000-token system prompt and no caching, see the first token take over 150 ms.',
      goal: (S, M)=> S.sys===4000 && !S.cache && M.G.ttft > .15, won: 'Every request prefills the same 4,000 tokens before its own words.'},
    experiment: {h: 'Cache, but user text first', body: ['Turn caching **on**, but build prompts with the **user text first**.'],
      goalText: 'With caching on and user text first, see it save nothing.',
      goal: (S, M)=> S.cache && S.order==='user' && M.each >= M.off*.99, won: 'A cache matches from the first token; with different text first, no two prompts share a prefix.'},
    concept: {h: 'Prefix caching', body: ['The KV cache of a shared prompt beginning can be computed once and reused by every request that starts the same way.'],
      list: ['Put the fixed part (system prompt, tools, examples) first.', 'Put the changing part (user text, retrieved passages) last.', 'Paged KV caches let many requests point at one copy.', 'Saves both prefill time (first token) and memory.']},
    why: {h: 'Why order decides', body: ['Caching works on the longest common beginning. One different token at the start makes everything after it different too.'],
      live: (S, M)=> `<p>Now: ${n0(S.sys)}-token system prompt, caching <b>${S.cache ? 'on' : 'off'}</b>, <b>${S.order==='fixed' ? 'fixed part first' : 'user text first'}</b>: first token <b>${ms(M.G.ttft*1000)}</b>, ${usd(M.each)} per answer (no cache: ${usd(M.off)}).</p>`},
    challenge: {h: 'Read it once', body: ['With the **4,000**-token prompt, make answers at least **5×** cheaper than without caching and the first token under **30 ms**.'],
      goalText: '4,000-token prompt: at least 5× cheaper, first token under 30 ms.',
      goal: (S, M)=> S.sys===4000 && S.cache && M.each <= M.off/5 && M.G.ttft < .03, won: 'Fixed part first, cached once: each request only reads its own few hundred tokens.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Where should the fixed system prompt go?', o: ['At the start', 'At the end', 'In the middle'], a: 0},
      {q: 'What does prefix caching save?', o: ['Prefill work and KV memory for the shared start', 'Output tokens', 'Network'], a: 0},
      {q: 'User text comes first. Why no cache hits?', o: ['The cache matches from the first token, and that differs', 'Caches are disabled', 'It is too long'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Order prompts fixed-first, enable prefix caching, and the shared part is paid for once.'],
      say: 'Prompts are assembled with the static system prompt and tool definitions first, so vLLM\'s prefix cache reuses their KV blocks across requests and only the user turn is prefilled.'},
  },
  via: {observe: [['seg', 'sys', 4000]], experiment: [['seg', 'cache', true], ['seg', 'order', 'user']], challenge: [['seg', 'order', 'fixed']]},
};

/* ---------- Semantic caching ---------- */
OPLAB['semantic-caching'] = {
  lab: 'semcache', scene: 'A cache answered "refund to Canada?" with the Mexico policy',
  start(){},
  beats: {
    problem: {h: 'Close is not the same', body: [
      'To save model calls, support answers come from a **semantic cache**: a new question close enough to a stored one gets its answer. At a 0.80 threshold, a customer asking about Canada got the answer written for Mexico.',
      'Keep the savings, lose the wrong answers.']},
    observe: {h: 'Exact text only', body: ['Switch to an **exact** text cache.'],
      goalText: 'See how few hits an exact text cache gets.',
      goal: (S, M)=> S.mode==='exact' && M.hits <= 2, won: 'People word the same question many ways; exact matching almost never hits.'},
    experiment: {h: 'Just raise the threshold?', body: ['Back to **semantic**, threshold **0.95**.'],
      goalText: 'At 0.95, see wrong answers remain.',
      goal: (S, M)=> S.mode==='semantic' && S.th >= .95 && M.wrong > 0, won: 'Some questions differ only in one important word, and they stay very similar.'},
    concept: {h: 'Semantic caches', body: ['A semantic cache matches by embedding similarity. Similar wording can hide different facts.'],
      list: ['Threshold: higher means fewer hits and fewer wrong ones.', 'Check key entities (country, product, account) match before reusing.', 'Never cache answers that depend on the user\'s own data.', 'Measure wrong hits on real traffic samples.']},
    why: {h: 'Why entities matter', body: ['"Refund to Canada" and "refund to Mexico" share almost every theme. The one difference is the fact that decides the answer.'],
      live: (S, M)=> `<p>Now: <b>${S.mode}</b>${S.mode==='semantic' ? ` at ${S.th}` : ''}, entity check <b>${S.ent ? 'on' : 'off'}</b>: ${M.hits} hits of ${M.n}, <b>${M.right}</b> right, <b>${M.wrong}</b> wrong.</p>`},
    challenge: {h: 'Savings without wrong answers', body: ['Get at least **6** right hits with **no** wrong answers.'],
      goalText: 'At least 6 right hits, 0 wrong.',
      goal: (S, M)=> M.right >= 6 && M.wrong===0, won: 'A high threshold plus an entity check: hits only when the facts match.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why does an exact cache hit so rarely?', o: ['People phrase the same question differently', 'It is slow', 'It expires'], a: 0},
      {q: 'What does an entity check add?', o: ['Reuse only when key facts like country or product match', 'More hits', 'Faster embeddings'], a: 0},
      {q: 'Which answers must never be cached across users?', o: ['Ones that depend on the user\'s own data', 'Opening hours', 'Return policy'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Use a high similarity threshold plus entity checks, and never share answers built from one user\'s data.'],
      say: 'The semantic cache matches on embedding similarity above 0.95 and also requires the extracted entities to match, so near-duplicates with a different country or product miss.'},
  },
  via: {observe: [['seg', 'mode', 'exact']], experiment: [['seg', 'mode', 'semantic'], ['seg', 'th', .95]], challenge: [['seg', 'ent', true]]},
};

/* ---------- Chunking and embeddings ---------- */
OPLAB['chunking-embeddings'] = {
  lab: 'chunking', scene: 'Indexing the company library for the policy assistant',
  start(){},
  beats: {
    problem: {h: 'Where to cut', body: [
      'The policy assistant answers from **5 million** documents. A test question about hotel limits fails because the answer sentence was split across two chunks.',
      'Choose chunk size and overlap so answers stay whole, and plan the embedding run to finish in under **2 hours** on the base encoder.']},
    observe: {h: 'Smaller chunks', body: ['Cut **200**-token chunks with no overlap.'],
      goalText: 'Cut the hotel answer in two with 200-token chunks.',
      goal: (S, M)=> S.size===200 && !M.whole, won: 'The answer straddles a boundary; neither half answers the question.'},
    experiment: {h: 'The whole library', body: ['Size the run for **5 million** documents on **1** GPU.'],
      goalText: 'See embedding 5 million documents on 1 GPU take over a day.',
      goal: (S, M)=> S.docs===5e6 && M.hours > 24, won: 'Billions of tokens through one encoder: far too slow for a re-index.'},
    concept: {h: 'Chunks and throughput', body: ['Chunks are what retrieval returns. Their size trades precision against keeping ideas whole; their count drives embedding time.'],
      list: ['Small chunks: precise matches, but ideas get split.', 'Overlap repeats text at boundaries: fewer splits, more chunks to embed.', 'Embedding time ≈ tokens ÷ (encoder throughput × GPUs).', 'Bigger encoders embed better and slower.']},
    why: {h: 'Why overlap costs time', body: ['Every overlapping token is embedded twice. A 25% overlap means about 25% more work for the same library.'],
      live: (S, M)=> `<p>Now: ${S.size}-token chunks, ${Math.round(S.ov*100)}% overlap, ${S.model} encoder on ${S.gpus} GPU${S.gpus===1 ? '' : 's'}, ${n0(S.docs)} documents: hotel answer <b>${M.whole ? 'whole' : 'split'}</b>, ${n0(M.chunks)} chunks, embedding <b>${ms(M.hours*3600000)}</b>, ${usd(M.usd)}.</p>`},
    challenge: {h: 'Whole answers, fast index', body: ['Embed **5 million** documents in under **2 hours** on the **base** encoder, with the hotel answer whole.'],
      goalText: '5 million documents, base encoder, under 2 hours, hotel answer whole.',
      goal: (S, M)=> S.docs===5e6 && S.model==='base' && M.hours < 2 && M.whole, won: '400-token chunks keep the answer whole without overlap, and 16 GPUs finish in under two hours.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Main risk of very small chunks?', o: ['An answer is split across chunks', 'Too few chunks', 'Slow search'], a: 0},
      {q: 'What does overlap cost?', o: ['More tokens to embed and store', 'Nothing', 'Worse precision'], a: 0},
      {q: 'Fastest way to shorten a re-embedding run?', o: ['More GPUs in parallel', 'Bigger chunks only', 'A bigger encoder'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Choose chunk size by testing real questions, add overlap only where needed, and size the embedding fleet from total tokens.'],
      say: 'I chunk at around 400 tokens on paragraph boundaries, test retrieval on real questions, and size the embedding job from total tokens divided by encoder throughput across a parallel GPU pool.'},
  },
  via: {observe: [['seg', 'size', 200]], experiment: [['seg', 'docs', 5e6]], challenge: [['seg', 'size', 400], ['seg', 'gpus', 16]]},
};

/* ---------- Hybrid search ---------- */
OPLAB['hybrid-search'] = {
  lab: 'hybrid', scene: 'Shop search misses products for half the test queries',
  start(S){ S.qi = 1; },
  beats: {
    problem: {h: 'Two kinds of misses', body: [
      'The shop has keyword search (BM25). The team is about to replace it with vector search because keyword search missed "something to keep coffee hot on a trip".',
      'Before switching, run all four test queries through both and see what each misses.']},
    observe: {h: 'Where keywords fail', body: ['With **keyword** search, try the fourth query.'],
      goalText: 'Find a query where keyword search misses a relevant product.',
      goal: (S, M)=> S.method==='keyword' && M.r < 1, won: 'The product never uses the query\'s words, so BM25 cannot find it.'},
    experiment: {h: 'Where vectors fail', body: ['Switch to **vector** search and try the second query.'],
      goalText: 'Find a query where vector search misses a relevant product.',
      goal: (S, M)=> S.method==='vector' && M.r < 1, won: 'A precise term (a model number, a brand) gets blurred into a general theme.'},
    concept: {h: 'Hybrid search', body: ['Run keyword and vector search together and merge the lists by rank (reciprocal rank fusion).'],
      list: ['Keyword (BM25): exact terms, names, codes.', 'Vectors: meaning, paraphrases, synonyms.', 'Reciprocal rank fusion: score = Σ 1 ÷ (k + rank) across lists.', 'Optionally rerank the merged top results.']},
    why: {h: 'Why merging works', body: ['The two methods fail on different queries. A product found high by either list ends up near the top of the merged one.'],
      live: (S, M)=> `<p>Now: <b>${S.method}</b> search on query ${S.qi + 1}: relevant products in the top 3 <b>${Math.round(M.r*100)}%</b>; across all four queries <b>${Math.round(M.all*100)}%</b>.</p>`},
    challenge: {h: 'All four queries', body: ['Find every relevant product in the top 3 for **all four** queries.'],
      goalText: 'All four queries at 100%.',
      goal: (S, M)=> M.all===1, won: 'Hybrid search keeps keyword precision and vector recall.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Which finds an exact product code best?', o: ['Keyword search', 'Vector search', 'Neither'], a: 0},
      {q: 'Which finds "keeps coffee hot" for "insulated flask"?', o: ['Keyword search', 'Vector search', 'Neither'], a: 1},
      {q: 'What does reciprocal rank fusion use?', o: ['Each result\'s rank in each list', 'Raw scores only', 'Click counts'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Do not replace keyword search with vectors; run both and fuse the rankings.'],
      say: 'Search runs BM25 and a vector index in parallel and merges with reciprocal rank fusion, then reranks the top 50, so exact terms and paraphrases both work.'},
  },
  via: {observe: [['seg', 'qi', 3]], experiment: [['seg', 'method', 'vector'], ['seg', 'qi', 1]], challenge: [['seg', 'method', 'hybrid']]},
};

/* ---------- Index freshness ---------- */
OPLAB['index-freshness'] = {
  lab: 'fresh', scene: 'The assistant quotes last week\'s prices',
  start(){},
  beats: {
    problem: {h: 'Stale for a day', body: [
      'The product assistant\'s vector index is rebuilt **nightly**, so a price change made at 9:00 stays wrong until tomorrow. The team also plans a switch to the **large** embedding model, and next month a partner sends a bulk import.',
      'Make changes searchable in seconds, and plan the upgrade and the import with the GPUs you have.']},
    observe: {h: 'Upgrade the encoder', body: ['Plan the **upgrade** to the **large** encoder on **1** GPU.'],
      goalText: 'See re-embedding everything with the large encoder on 1 GPU take over a day.',
      goal: (S, M)=> S.event==='upgrade' && S.model==='large' && M.reHours > 24, won: 'Five million documents through a bigger encoder: days on one GPU.'},
    experiment: {h: 'Stream the changes', body: ['Switch from nightly rebuilds to **streaming** changes.'],
      goalText: 'Make daily changes searchable in under a minute.',
      goal: (S, M)=> S.how==='stream' && M.lag!=null && M.lag < 60, won: 'Change capture feeds a queue; each change is embedded and upserted in seconds.'},
    concept: {h: 'Keeping an index fresh', body: ['A retrieval index is a copy of your data and goes stale like any other copy.'],
      list: ['Stream changes (CDC) into the index for second-level freshness.', 'Size embedding GPUs so normal changes keep utilisation low.', 'Bulk imports and model upgrades need temporary extra GPUs.', 'Re-embed into a new index and switch over when complete.']},
    why: {h: 'Why the import needs more GPUs', body: ['A bulk import is millions of documents at once. One GPU that easily keeps up with daily edits needs hours of extra work for it.'],
      live: (S, M)=> `<p>Now: <b>${S.how}</b>, ${n0(S.changes)} changes a day, ${S.gpus} GPU${S.gpus===1 ? '' : 's'}, ${S.model} encoder: staleness <b>${M.lag!=null ? ms(M.lag*1000) : 'up to 24 h'}</b>${S.event==='import' ? `, bulk import searchable after <b>${ms(M.imp*1000)}</b>` : ''}${S.event==='upgrade' ? `, re-embedding takes <b>${ms(M.reHours*3600000)}</b>` : ''}.</p>`},
    challenge: {h: 'The partner import', body: ['Keep streaming and make the **bulk import** searchable within **2 hours**. The import is one-off, so pick the encoder and GPU count it needs.'],
      goalText: 'Streaming, bulk import searchable within 2 hours.',
      goal: (S, M)=> S.how==='stream' && S.event==='import' && M.imp <= 7200, won: 'Four GPUs for the import window, then back to one for daily changes.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Nightly rebuilds mean a change can be wrong for?', o: ['Up to a day', 'A second', 'Never'], a: 0},
      {q: 'How do you switch to a new embedding model safely?', o: ['Re-embed into a new index, then switch', 'Edit vectors in place', 'Mix both models'], a: 0},
      {q: 'What keeps streamed updates fast?', o: ['Low GPU utilisation for normal traffic', 'Nightly jobs', 'Bigger chunks'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Stream changes into the index, keep embedding GPUs lightly loaded, and add temporary capacity for imports and re-embeddings.'],
      say: 'Product changes flow by CDC into an embedding queue and upsert into the vector store within seconds; imports and model upgrades run on a temporary GPU pool into a new index that we switch to atomically.'},
  },
  via: {observe: [['seg', 'event', 'upgrade'], ['seg', 'model', 'large']], experiment: [['seg', 'how', 'stream']], challenge: [['seg', 'event', 'import'], ['seg', 'model', 'base'], ['seg', 'gpus', 4]]},
};

/* ---------- The RAG path ---------- */
OPLAB['rag-path'] = {
  lab: 'ragpath', scene: '"Just add more context" tripled the cost per answer',
  start(){},
  beats: {
    problem: {h: 'More chunks, better answers?', body: [
      'The help assistant retrieves **5** chunks of 400 tokens, reranks them and answers with the 8B model. To improve answers, a teammate wants **20** chunks, another wants the 70B model.',
      'Price both ideas, then build the cheapest path that keeps the reranker and at least 3 chunks.']},
    observe: {h: 'Twenty chunks', body: ['Send **20** chunks into the prompt.'],
      goalText: 'Build a prompt of more than 8,000 tokens and see the cost per answer.',
      goal: (S, M)=> M.prompt > 8000, won: 'The prompt grows past 8,000 tokens: slower first token, about three times the cost.'},
    experiment: {h: 'The big model', body: ['Write the answer with the **70B** model.'],
      goalText: 'With the 70B model, see the cost per answer pass $0.001.',
      goal: (S, M)=> S.model==='70b' && M.each > .001, won: 'Every answer now costs several times more, whatever the retrieval.'},
    concept: {h: 'The RAG request path', body: ['A RAG answer is a chain: embed the question, search, rerank, build the prompt, generate.'],
      list: ['Search is cheap (milliseconds).', 'A reranker picks the few best chunks from many candidates.', 'Prompt size (chunks × size) drives prefill time and cost.', 'Better retrieval often beats a bigger model.']},
    why: {h: 'Why the reranker saves money', body: ['It lets you send three excellent chunks instead of twenty decent ones, so the expensive generator reads far less.'],
      live: (S, M)=> `<p>Now: ${S.k} chunks of ${S.size} tokens, reranker <b>${S.rerank ? 'on' : 'off'}</b>, ${S.model.toUpperCase()}: prompt ${n0(M.prompt)} tokens, first token <b>${ms(M.first)}</b>, <b>${usd(M.each)}</b> per answer.</p>`},
    challenge: {h: 'Lean and well-grounded', body: ['Keep the **reranker**, at least **3** chunks and the **8B** model, for under **$0.00013** an answer with the first token under **300 ms**.'],
      goalText: 'Reranker on, 3+ chunks, 8B, under $0.00013, first token under 300 ms.',
      goal: (S, M)=> S.rerank && S.k >= 3 && S.model==='8b' && M.each < .00013 && M.first < 300, won: 'Three short, well-chosen chunks: the cheapest prompt that still grounds the answer.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What mostly sets the cost of a RAG answer?', o: ['Search', 'Prompt size and model size', 'Embedding the question'], a: 1},
      {q: 'What does a reranker do?', o: ['Picks the best few chunks from many candidates', 'Writes the answer', 'Stores vectors'], a: 0},
      {q: 'Doubling chunks from 10 to 20 mainly does?', o: ['Raises prefill time and cost', 'Nothing', 'Lowers cost'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Retrieve wide, rerank, send few short chunks, and try better retrieval before a bigger model.'],
      say: 'We retrieve 50 candidates with hybrid search, rerank to the best three short chunks, and answer with the 8B model; that keeps prompts near 1,000 tokens and cost per answer low.'},
  },
  via: {observe: [['seg', 'k', 20]], experiment: [['seg', 'model', '70b']], challenge: [['seg', 'model', '8b'], ['seg', 'k', 3], ['seg', 'size', 200]]},
};

/* ---------- Vector stores ---------- */
OPLAB['vector-stores'] = {
  lab: 'vecsize', scene: 'Search traffic is about to grow 25 times',
  start(){},
  beats: {
    problem: {h: '100 million vectors, 50,000 searches a second', body: [
      'The recommendation search holds **100 million** 768-dimension vectors and answers 2,000 queries a second on a handful of memory machines. A new feature will send **50,000** a second.',
      'Size it for under **$15,000** a month without dropping to exact search.']},
    observe: {h: 'Exact search', body: ['A teammate asks why not search **exactly** for perfect results. Try it on **10 million** vectors.'],
      goalText: 'Try exact search on 10 million vectors and see seconds per query.',
      goal: (S, M)=> S.exact && S.n===1e7 && M.V.ms > 1000, won: 'Comparing against every vector takes seconds and thousands of machines at this rate.'},
    experiment: {h: 'A billion vectors', body: ['Back to approximate search, and try **1 billion** vectors.'],
      goalText: 'See 1 billion float32 vectors need 30 or more machines per copy.',
      goal: (S, M)=> !S.exact && S.n===1e9 && M.V.shards >= 30, won: 'Memory is the limit: each float32 vector plus its graph links takes over 3 KB.'},
    concept: {h: 'Sizing a vector store', body: ['An approximate index (HNSW) keeps vectors and graph links in memory and compares a query with a few thousand of them.'],
      list: ['Memory per vector ≈ dims × bytes + links + metadata.', 'int8 quantization cuts vector memory by 4×.', 'ef sets search effort: recall against CPU per query.', 'Shards for memory, copies for queries a second.']},
    why: {h: 'Why int8 helps both memory and speed', body: ['Smaller vectors fit more per machine, so fewer shards; each distance is cheaper, so each machine answers more queries.'],
      live: (S, M)=> `<p>Now: ${n0(S.n)} vectors × ${S.dims} dims at ${S.bits} bits, ef ${S.ef}${S.exact ? ', exact' : ''}, ${n0(S.qps)} queries a second: <b>${M.V.shards}</b> shards × ${M.copies} copies = <b>${n0(M.machines)}</b> machines, ${usd(M.usd)} a month, search ${ms(M.V.ms)}.</p>`},
    challenge: {h: 'The new feature, on budget', body: ['Serve **50,000** queries a second over **100 million** vectors with approximate search for under **$15,000** a month.'],
      goalText: '100 million vectors, 50,000 queries a second, approximate, under $15,000 a month.',
      goal: (S, M)=> S.n===1e8 && S.qps===5e4 && !S.exact && M.usd < 15000, won: 'int8 vectors: fewer shards, faster distances, a fraction of the float32 bill.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why not exact nearest-neighbour search at scale?', o: ['It compares the query with every vector', 'It is less accurate', 'It needs GPUs'], a: 0},
      {q: 'What does int8 quantization of vectors save?', o: ['About 4× vector memory', 'Nothing', 'Network'], a: 0},
      {q: 'More queries a second, same data: add?', o: ['More copies (replicas)', 'More shards only', 'Bigger vectors'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Size vector stores by memory per vector for shards and by queries a second for copies; quantize before buying machines.'],
      say: 'With 100 million 768-dim vectors I quantize to int8 in an HNSW index, shard by memory and replicate for 50,000 QPS, which fits a dozen memory-optimised instances.'},
  },
  via: {observe: [['seg', 'n', 1e7], ['seg', 'exact', true]], experiment: [['seg', 'exact', false], ['seg', 'n', 1e9]], challenge: [['seg', 'n', 1e8], ['seg', 'qps', 5e4], ['seg', 'bits', 8]]},
};

/* ---------- Continuous batching ---------- */
OPLAB['continuous-batching'] = {
  lab: 'batching', scene: 'One H100 serves under one answer a second',
  start(){},
  beats: {
    problem: {h: 'An expensive GPU, mostly waiting', body: [
      'A new team serves the 8B model on one H100 **one request at a time**. It manages well under one answer a second, and cost per million tokens is enormous.',
      'Get about **24** answers a second from the same GPU while every user still sees at least **90** tokens a second.']},
    observe: {h: 'Static batches', body: ['Run **static batches** of 32.'],
      goalText: 'Run static batches and see most of each batch sit empty.',
      goal: (S, M)=> S.how==='static' && M.useful < .5, won: 'A batch waits for its longest answer; finished slots idle until the whole batch ends.'},
    experiment: {h: 'Continuous, as big as possible', body: ['Switch to **continuous batching** with **256** slots.'],
      goalText: 'Reach about 24 answers a second and see each user\'s tokens a second fall under 90.',
      goal: (S, M)=> S.how==='cont' && M.rps >= 24 && M.perUser < 90, won: 'Full throughput, but every step now serves so many users that each sees slow text.'},
    concept: {h: 'Continuous batching', body: ['A decode step reads the weights once for everyone in the batch, so batching is almost free until compute runs out.'],
      list: ['One at a time: weights read per token per user; terrible throughput.', 'Static batches: idle slots after short answers finish.', 'Continuous: refill any free slot before every step.', 'Cap the batch to keep per-user speed above what people read.']},
    why: {h: 'Why the cap matters', body: ['Past some batch size, steps get longer as the arithmetic grows. Throughput stops rising while each user\'s tokens a second keeps falling.'],
      live: (S, M)=> `<p>Now: <b>${{one: 'one at a time', static: 'static batches', cont: 'continuous batching'}[S.how]}</b>${S.how!=='one' ? `, up to ${S.cap}` : ''}: <b>${M.rps.toFixed(1)}</b> answers a second, <b>${Math.round(M.perUser)}</b> tokens a second per user, ${Math.round(M.useful*100)}% of slots useful, $${M.perM.toFixed(2)} per million tokens.</p>`},
    challenge: {h: 'Throughput and speed', body: ['Keep about **24** answers a second while every user gets at least **90** tokens a second.'],
      goalText: 'At least 24 answers a second and 90 tokens a second per user.',
      goal: (S, M)=> M.rps >= 24 && M.perUser >= 90, won: 'A batch cap of 64: the GPU is saturated and text still flows fast.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why is one-at-a-time serving so wasteful?', o: ['Each step reads all the weights for a single token', 'The GPU overheats', 'It uses too much memory'], a: 0},
      {q: 'What does continuous batching fix over static batching?', o: ['Idle slots after short answers finish', 'Model accuracy', 'Network latency'], a: 0},
      {q: 'Why cap the batch?', o: ['To keep per-user token speed acceptable', 'To save memory only', 'Licences'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Serve with continuous batching and cap the batch where throughput stops growing and per-user speed is still comfortable.'],
      say: 'vLLM continuous batching with max_num_seqs around 64 on an H100 gives about 24 answers a second while each user still streams roughly 90 tokens a second.'},
  },
  via: {observe: [['seg', 'how', 'static']], experiment: [['seg', 'how', 'cont'], ['seg', 'cap', 256]], challenge: [['seg', 'cap', 64]]},
};

/* ---------- GPU autoscaling ---------- */
OPLAB['gpu-autoscaling'] = {
  lab: 'gpuscale', scene: 'A product launch at noon on the 70B model',
  start(){},
  beats: {
    problem: {h: 'GPUs take minutes to start', body: [
      'Chat traffic rises through the day, and at **noon** a product launch adds 600 requests a second within two minutes. Today the fleet is sized for the peak all day. Leadership wants the launch served on the **70B** model.',
      'Drop under **1%** of launch traffic while paying under **half** of the fixed fleet.']},
    observe: {h: 'Plain target tracking', body: ['Scale with **target tracking** on the 8B model.'],
      goalText: 'Meet the launch with target tracking and see over 1% dropped.',
      goal: (S, M)=> S.policy==='target' && M.launchDrop > .01, won: 'New GPU servers take minutes to start and load weights; the launch arrives faster.'},
    experiment: {h: 'Warm pool, big model', body: ['Use a **warm pool** with the **70B** model.'],
      goalText: 'With the 70B model and a warm pool, see over 1% still dropped.',
      goal: (S, M)=> S.model==='70b' && S.policy==='warm' && M.launchDrop > .01, won: 'A big model takes longer to load, and the warm pool is not deep enough for this jump.'},
    concept: {h: 'Scaling GPU fleets', body: ['GPU servers are slow to add: provisioning, pulling images and loading tens of gigabytes of weights.'],
      list: ['Cold start: minutes, longer for bigger models.', 'Warm pools: pre-started servers ready to load or already loaded.', 'Scheduled scaling for known events.', 'Scale down slowly: starting again is expensive.']},
    why: {h: 'Why a schedule fits a launch', body: ['The launch time is known. Scaling up before noon means the copies are loaded and ready when traffic arrives, instead of minutes later.'],
      live: (S, M)=> `<p>Now: ${S.p==='launch' ? 'launch day' : 'normal day'}, ${S.model.toUpperCase()}, <b>${{peak: 'fixed for the peak', target: 'target tracking', warm: 'warm pool', sched: 'scheduled + tracking'}[S.policy]}</b>: cold start ${ms(M.delay*60000)}, launch dropped <b>${(M.launchDrop*100).toFixed(1)}%</b>, ${usd(M.usd)} (fixed fleet ${usd(M.fixedUsd)}).</p>`},
    challenge: {h: 'Launch on the big model', body: ['Serve the launch on the **70B** model with under **1%** dropped and under **half** the fixed fleet\'s cost.'],
      goalText: '70B launch: under 1% dropped, under half the fixed cost.',
      goal: (S, M)=> S.model==='70b' && S.p==='launch' && M.launchDrop < .01 && M.usd < M.fixedUsd/2, won: 'Scale up before noon on schedule; target tracking handles the rest of the day.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why are GPU cold starts slow?', o: ['Provisioning and loading many gigabytes of weights', 'DNS', 'Small images'], a: 0},
      {q: 'Best tool for a launch at a known time?', o: ['Scheduled scaling', 'More retries', 'Smaller batches'], a: 0},
      {q: 'Why scale GPU fleets down slowly?', o: ['Restarting them is slow and costly', 'They overheat', 'Licences'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Expect minutes of cold start for GPUs; schedule known events, keep warm capacity for surprises, and scale down slowly.'],
      say: 'For the launch we pre-scale the 70B pool on a schedule before noon, keep a warm pool for surprises, and use target tracking on queue depth the rest of the day.'},
  },
  via: {observe: [['seg', 'policy', 'target']], experiment: [['seg', 'model', '70b'], ['seg', 'policy', 'warm']], challenge: [['seg', 'policy', 'sched']]},
};

/* ---------- GPU memory ---------- */
OPLAB['gpu-memory'] = {
  lab: 'gpumem', scene: 'Long documents and a bigger model on the same GPUs',
  start(){},
  beats: {
    problem: {h: 'What fits', body: [
      'The 8B model runs on one H100 with chat-sized prompts. Product wants **8,000-token** document prompts, and later the **70B** model.',
      'For each, find what is left for the KV cache, how many requests fit at once, and how few GPUs the 70B can run on with room for 100 requests.']},
    observe: {h: 'Long prompts', body: ['Give the 8B model **8,000**-token prompts.'],
      goalText: 'With 8,000-token prompts, see the batch fall below 60.',
      goal: (S, M)=> S.model==='8b' && S.prompt >= 8000 && M.batch < 60, won: 'Each request now holds eight times more KV cache, so far fewer fit at once.'},
    experiment: {h: 'The 70B model', body: ['Load the **70B** model in **16 bits** on **one** H100.'],
      goalText: 'Try to load the 70B model in 16 bits on one H100.',
      goal: (S, M)=> S.model==='70b' && S.bits===16 && S.tp===1 && !M.fits, won: '140 GB of weights in 72 GB of usable memory: it does not load at all.'},
    concept: {h: 'GPU memory budget', body: ['Usable memory = weights + KV cache for every request in flight.'],
      list: ['Weights = parameters × bits ÷ 8.', 'KV cache per token grows with layers and heads; per request with prompt length.', 'Tensor parallelism splits weights across GPUs.', 'Fewer bits for weights frees memory for requests.']},
    why: {h: 'Why the batch matters', body: ['Throughput comes from serving many requests per step. If memory only fits a handful, the GPU waits on weight reads and answers few a second.'],
      live: (S, M)=> `<p>Now: ${S.model.toUpperCase()} at ${S.bits} bits on ${S.tp} ${S.gpu.toUpperCase()}${S.tp===1 ? '' : 's'}, ${n0(S.prompt)}-token prompts: weights ${(M.weights/1e9).toFixed(1)} GB, ${M.fits ? `<b>${M.batch}</b> requests at once, ${M.rps.toFixed(1)} answers a second` : '<b>does not fit</b>'}.</p>`},
    challenge: {h: '70B on two GPUs', body: ['Run the **70B** model on at most **2** H100s with chat-sized prompts and room for at least **100** requests at once.'],
      goalText: '70B, at most 2 GPUs, 1,000-token prompts, at least 100 requests at once.',
      goal: (S, M)=> S.model==='70b' && S.tp <= 2 && S.prompt===1000 && M.fits && M.batch >= 100, won: '8-bit weights split over two GPUs leave plenty of room for the KV cache.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Memory for a 70B model\'s weights at 16 bits?', o: ['About 140 GB', 'About 14 GB', 'About 1.4 TB'], a: 0},
      {q: 'What shrinks the batch when prompts get longer?', o: ['KV cache per request grows', 'Weights grow', 'The GPU slows'], a: 0},
      {q: 'What does tensor parallelism do?', o: ['Splits the weights across GPUs', 'Copies the model', 'Compresses prompts'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Budget GPU memory as weights plus KV cache per request; use parallelism and weight quantization to leave room for a healthy batch.'],
      say: 'The 70B model at FP8 with tensor parallelism of two leaves enough HBM for over a hundred concurrent sequences; for 8k-token prompts on the 8B I would add GPUs or page the KV cache.'},
  },
  via: {observe: [['seg', 'prompt', 8000]], experiment: [['seg', 'model', '70b']], challenge: [['seg', 'prompt', 1000], ['seg', 'bits', 8], ['seg', 'tp', 2]]},
};

/* ---------- KV paging ---------- */
OPLAB['kv-paging'] = {
  lab: 'kvpage', scene: 'An L4 server fits only ten chats at once',
  start(){},
  beats: {
    problem: {h: 'Reserved for the worst case', body: [
      'A budget **L4** GPU serves the 8B model, reserving room for a full **4,096-token** window for every request even though most use about 1,100. Only **10** requests fit.',
      'Every request also starts with the same 500-token system prompt. Fit many more requests, then see what the same ideas do on an H100.']},
    observe: {h: 'Paged blocks', body: ['Switch the cache to **paged** blocks.'],
      goalText: 'On the L4, page the KV cache and fit over 30 requests.',
      goal: (S, M)=> S.gpu==='l4' && S.cache==='paged' && M.sv.batch > 30, won: 'Each request takes only the blocks it really uses.'},
    experiment: {h: 'Share the system prompt', body: ['Store the shared **500**-token system prompt **once**.'],
      goalText: 'Fit more than 60 requests on the L4.',
      goal: (S, M)=> S.gpu==='l4' && M.sv.batch > 60, won: 'With paged blocks, many requests can point at the same prefix blocks.'},
    concept: {h: 'Paged KV cache', body: ['Like virtual memory for the KV cache: fixed-size blocks handed out as tokens arrive, with a table per request.'],
      list: ['No reservation for unused window space.', 'Little fragmentation: blocks are small and equal.', 'Shared prefixes are stored once and referenced by many requests.', 'More requests in memory means bigger batches and more answers a second.']},
    why: {h: 'Why the H100 gains differently', body: ['An H100 has far more memory, so it was already fitting many requests; there the shared prefix mostly saves compute (the prefill), not space.'],
      live: (S, M)=> `<p>Now: ${S.gpu.toUpperCase()}, <b>${S.cache==='paged' ? 'paged' : 'reserved windows'}</b>, shared prefix <b>${S.shared ? 'stored once' : 'per request'}</b>: <b>${M.sv.batch}</b> requests at once, ${M.sv.rps.toFixed(1)} answers a second.</p>`},
    challenge: {h: 'The H100 at full speed', body: ['On an **H100**, serve more than **40** answers a second.'],
      goalText: 'H100: more than 40 answers a second.',
      goal: (S, M)=> S.gpu==='h100' && M.sv.rps > 40, won: 'Paged blocks and a shared prefix: the prompt is read once, so every step does more useful work.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What does reserving a full window per request waste?', o: ['Memory for tokens the request never uses', 'Compute', 'Network'], a: 0},
      {q: 'How does a paged cache share a system prompt?', o: ['Requests point at the same blocks', 'It deletes it', 'It compresses it'], a: 0},
      {q: 'Why do more requests in memory raise throughput?', o: ['Each step serves a bigger batch for the same weight read', 'GPUs get faster', 'Prompts get shorter'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Page the KV cache and share common prefixes; it multiplies how many requests a GPU can hold.'],
      say: 'With PagedAttention the KV cache is allocated in blocks as tokens arrive and shared system-prompt blocks are referenced, so an L4 holds six times more chats and an H100 skips most prefill.'},
  },
  via: {observe: [['seg', 'cache', 'paged']], experiment: [['seg', 'shared', 500]], challenge: [['seg', 'gpu', 'h100']]},
};

/* ---------- Quantization ---------- */
OPLAB.quantization = {
  lab: 'quant', scene: 'Cutting GPU cost without new hardware',
  start(){},
  beats: {
    problem: {h: 'Fewer bits per weight', body: [
      'The 8B model runs on budget **L4** GPUs; the 70B model needs **four** GPUs per copy. Finance asks whether 8-bit or 4-bit weights could cut the bill.',
      'Quality must be measured on our own tasks before anything ships; here, work out where quantization saves money and where it does not.']},
    observe: {h: '8 bits on the L4', body: ['Store the L4\'s weights in **8** bits.'],
      goalText: 'Cut the L4\'s cost per million tokens by more than 35%.',
      goal: (S, M)=> S.setup==='l4' && M.change < -.35, won: 'Smaller weights leave room for more requests and less to read each step: a big saving on a memory-tight GPU.'},
    experiment: {h: '4 bits on the H100', body: ['Now try **4** bits on the **H100**.'],
      goalText: 'On the H100, see that 4-bit weights save almost nothing.',
      goal: (S, M)=> S.setup==='h100' && S.bits===4 && Math.abs(M.change) < .05, won: 'The H100 already fits a full batch; with 16-bit arithmetic, fewer weight bytes barely change the step.'},
    concept: {h: 'Weight-only quantization', body: ['Store weights in fewer bits; compute still runs at 16 bits in this model.'],
      list: ['Memory for weights shrinks 2× (8-bit) or 4× (4-bit).', 'Frees memory for a bigger KV cache and batch.', 'Helps most where memory is the limit.', 'Quality can drop: measure on your own evaluation set.']},
    why: {h: 'Why savings depend on the GPU', body: ['Quantization pays when memory limits the batch. Where the batch is already full, the bottleneck is elsewhere and fewer bits change little.'],
      live: (S, M)=> `<p>Now: ${{l4: '8B on an L4', h100: '8B on an H100', big: '70B'}[S.setup]}${S.setup==='big' ? ` on ${S.tp} GPU${S.tp===1 ? '' : 's'}` : ''} at <b>${S.bits}</b> bits: <b>${M.sv.batch}</b> requests at once, cost change <b>${Math.round(M.change*100)}%</b>.</p>`},
    challenge: {h: '70B on one GPU', body: ['Run the **70B** model on **one** GPU with room for at least **50** requests at once.'],
      goalText: '70B on 1 GPU, at least 50 requests at once.',
      goal: (S, M)=> S.setup==='big' && S.tp===1 && M.sv.batch >= 50, won: '4-bit weights bring 140 GB down to about 35 GB, leaving room for a real batch.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Where does weight quantization save the most?', o: ['On memory-limited GPUs', 'Where the batch is already full', 'On CPUs only'], a: 0},
      {q: 'What must you check before shipping a quantized model?', o: ['Quality on your own tasks', 'Nothing', 'The colour scheme'], a: 0},
      {q: '70B weights at 4 bits take about?', o: ['35 GB', '140 GB', '4 GB'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Quantize weights where memory limits the batch, measure quality on your own evaluation set, and do not expect gains where the GPU is already saturated.'],
      say: 'On L4s we serve the 8B model with 8-bit weights for about 45% lower cost per token after checking our eval set; on H100s 16-bit stays, since the batch is already full.'},
  },
  via: {observe: [['seg', 'bits', 8]], experiment: [['seg', 'setup', 'h100'], ['seg', 'bits', 4]], challenge: [['seg', 'setup', 'big'], ['seg', 'tp', 1]]},
};
