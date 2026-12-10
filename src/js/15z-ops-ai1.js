/* 15z-ops-ai1.js: Operate it scenarios for the AI System Design chapters on the request path, traffic, safety and
   cost (GPU capacity, streaming, tokens, admission control, fallbacks, LoRA adapters, routing, agents, evals,
   observability, guardrails, ML platforms, self-hosting). Each runs on the chapter's own lab through 15y-oplab.js.
   GPU numbers come from the labs' own serving model (aiServe), never from this file. */
import { OPLAB, opN0 as n0, opMs as ms } from './15y-oplab.js';

const usd = v=> v >= 100 ? '$'+n0(v) : v >= 0.01 ? '$'+v.toFixed(2) : '$'+v.toFixed(4);

/* ---------- AI capacity ---------- */
OPLAB['ai-capacity'] = {
  lab: 'aicap', scene: 'A writing assistant is about to double its users',
  start(){},
  beats: {
    problem: {h: 'GPUs from product numbers', body: [
      'The writing assistant has **1 million** daily users sending about **8** messages each, on an 8B model. Marketing plans to reach **2 million** next quarter.',
      'Finance has one rule: GPU cost must stay under **$0.05 per user a month**. Size the fleet before the launch, and find what keeps the cost inside the rule.']},
    observe: {h: 'Double the users', body: ['Set **2 million** daily users and read the GPUs and the cost per user.'],
      goalText: 'At 2 million users, see the cost per user above $0.05 a month.',
      goal: (S, M)=> S.dau===2e6 && M.perUser > .05, won: 'About forty GPUs and twice the finance limit per user.'},
    experiment: {h: 'A bigger model?', body: ['Product asks whether the **70B** model would write better. Price it.'],
      goalText: 'With the 70B model at 2 million users, see the GPU count jump several times.',
      goal: (S, M)=> S.dau===2e6 && S.model==='70b' && M.gpus > 200, won: 'Each answer needs far more compute and four GPUs per copy: nearly ten times the fleet.'},
    concept: {h: 'From users to GPUs', body: ['Work it like any capacity plan, but in answers and tokens.'],
      list: ['Requests a second = users × messages ÷ 86,400; plan for the evening peak.', 'One copy answers N a second, set by prompt and answer length and the model.', 'Copies = peak ÷ (answers per copy × target busy).', 'Shorter prompts and answers are the cheapest lever; a smaller model is the next.']},
    why: {h: 'Why prompt length matters so much', body: ['Every answer first reads the whole prompt. Long system prompts and pasted context multiply the work per message before a single word is written.'],
      live: (S, M)=> `<p>Now: ${n0(S.dau)} users × ${S.per} messages, ${S.size} sized, ${S.model.toUpperCase()} at ${Math.round(S.util*100)}% busy: peak <b>${n0(M.peak)}</b> a second, <b>${n0(M.gpus)}</b> GPUs, ${usd(M.month)} a month, <b>${usd(M.perUser)}</b> per user.</p>`},
    challenge: {h: 'Inside the finance rule', body: ['At **2 million** users and **8** messages, with servers at most **80%** busy, bring GPU cost under **$0.05** per user a month.'],
      goalText: '2 million users, 8 messages, at most 80% busy, under $0.05 per user a month.',
      goal: (S, M)=> S.dau===2e6 && S.per===8 && S.util <= .8 && M.perUser < .05, won: 'Trimmed prompts and answers on the 8B model: under four cents a user.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What decides how many answers a second one GPU copy gives?', o: ['The number of users', 'Prompt and answer length, and the model size', 'The time of day'], a: 1},
      {q: 'Why not run GPUs at 100% busy?', o: ['They overheat', 'Queues and the slow tail grow sharply near 100%', 'Licences'], a: 1},
      {q: 'Cheapest first lever on GPU cost?', o: ['Shorter prompts and answers', 'More regions', 'Bigger model'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Turn users into peak answers a second, divide by what one copy serves at a safe utilisation, and attack prompt size before buying GPUs.'],
      say: 'Two million users at eight messages is about 185 a second, three times that at peak; at 80% busy that is around forty H100s on the 8B model, so I would trim the prompt before adding GPUs.'},
  },
  via: {observe: [['seg', 'dau', 2e6]], experiment: [['seg', 'model', '70b']], challenge: [['seg', 'model', '8b'], ['seg', 'size', 'short']]},
};

/* ---------- Streaming tokens ---------- */
OPLAB['streaming-tokens'] = {
  lab: 'aistream', scene: 'Users stare at a spinner for 25 seconds',
  start(){},
  beats: {
    problem: {h: 'The long-answer spinner', body: [
      'The assistant waits for the whole answer before showing anything. Short answers are fine, but a **1,000-token** report keeps a spinner on screen for about 25 seconds, and users leave.',
      'The new "research" feature also calls a tool that can take **90 s** in the middle of an answer, and the load balancer closes connections idle for **60 s**. Fix both without asking ops to change the timeout.']},
    observe: {h: 'A long answer', body: ['Set the answer to **1,000** tokens, without streaming.'],
      goalText: 'Wait for a whole 1,000-token answer and see over 10 s before the first word.',
      goal: (S, M)=> !S.stream && S.out===1000 && M.first > 10, won: 'Nothing appears until the last token is ready.'},
    experiment: {h: 'Stream it', body: ['Turn **streaming** on, with 256 requests sharing the GPU.'],
      goalText: 'Stream: first words in under 0.2 s with 256 requests sharing the GPU.',
      goal: (S, M)=> S.stream && S.batch===256 && M.first < .2, won: 'The total time is the same; the user starts reading almost at once.'},
    concept: {h: 'Tokens, as they are made', body: ['A model writes one token per step, so the first token can leave long before the last.'],
      list: ['Stream over SSE or a WebSocket; show text as it arrives.', 'Time to first token is what users feel.', 'People read about 5 tokens a second, slower than most models write.', 'Idle timeouts close silent connections: send heartbeat comments during long tool calls.']},
    why: {h: 'Why the tool call breaks the stream', body: ['While the tool runs, no tokens flow. After 60 s of silence the proxy assumes the connection is dead and closes it, and the user loses the answer.'],
      live: (S, M)=> `<p>Now: ${S.out}-token answer, ${S.stream ? 'streamed' : 'sent whole'}, batch ${S.batch}${S.tool ? ', with a 90 s tool call' : ''}, idle timeout ${S.timeout} s, heartbeats <b>${S.beat ? 'on' : 'off'}</b>: first words after <b>${ms(M.first*1000)}</b>, answer <b>${M.cut ? `cut off at ${M.cutAt} s` : 'complete'}</b>.</p>`},
    challenge: {h: 'Survive the research tool', body: ['Keep streaming, add the **90 s tool call**, keep the **60 s** idle timeout, and still deliver the whole answer.'],
      goalText: 'Streaming with the tool call and a 60 s timeout: answer not cut off.',
      goal: (S, M)=> S.stream && S.tool && S.timeout===60 && !M.cut, won: 'Heartbeat comments every few seconds keep the connection alive while the tool works.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Does streaming make the full answer finish sooner?', o: ['Yes, much sooner', 'No, but the first words arrive almost at once', 'It makes it slower'], a: 1},
      {q: 'A proxy closes connections silent for 60 s. A tool takes 90 s. Fix without changing the proxy?', o: ['Send heartbeat comments on the stream', 'Shorter answers', 'Turn off streaming'], a: 0},
      {q: 'Which metric do users feel most?', o: ['Tokens per second', 'Time to first token', 'GPU memory'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Stream tokens as they are generated, measure time to first token, and send heartbeats through long silent stretches.'],
      say: 'The gateway streams tokens over SSE so the first words arrive in about 100 ms; during tool calls it sends heartbeat comments so load balancer idle timeouts never cut the answer.'},
  },
  via: {observe: [['seg', 'out', 1000]], experiment: [['seg', 'stream', true]], challenge: [['seg', 'tool', true], ['seg', 'beat', true]]},
};

/* ---------- Tokens and cost ---------- */
OPLAB['tokens-cost'] = {
  lab: 'tokens', scene: 'A "chat with your documents" feature made answers six times dearer',
  start(){},
  beats: {
    problem: {h: 'Same answers, bigger bill', body: [
      'The plain chat answer (1,000 tokens in, 250 out, 8B model) is the team\'s yardstick. A new feature pastes whole documents into the prompt, and the GPU bill jumped.',
      'Product also wants a cheap **one-line summary** for notifications. Price each choice before it ships.']},
    observe: {h: 'Paste the documents', body: ['Make the prompt **8,000** tokens.'],
      goalText: 'Make one answer cost at least 5× the chat answer by changing only the prompt.',
      goal: (S, M)=> S.model==='8b' && S.output===250 && S.prompt===8000 && M.ratio >= 5, won: 'Reading 8,000 tokens and holding them in memory for every step is far from free.'},
    experiment: {h: 'And on the big model', body: ['Same long prompt on the **70B** model.'],
      goalText: 'On the 70B model, see the cost above 5× the chat answer.',
      goal: (S, M)=> S.model==='70b' && M.ratio > 5, won: 'A bigger model multiplies every token\'s cost.'},
    concept: {h: 'What a token costs', body: ['A GPU\'s hour costs the same whatever it does; an answer\'s price is that hour divided by how many answers it finishes.'],
      list: ['Prefill reads the prompt; long prompts use compute and memory for every later step.', 'Decode writes one token per step; long answers hold the GPU longer.', 'Model size multiplies both.', 'Retrieval should send the few relevant passages, not whole documents.']},
    why: {h: 'Why the notification summary can be cheap', body: ['A short prompt and a short answer use little of either phase, so one GPU finishes many more of them each second.'],
      live: (S, M)=> `<p>Now: ${n0(S.prompt)} tokens in, ${S.output} out, ${S.model.toUpperCase()}: <b>${M.ratio.toFixed(2)}×</b> the chat answer.</p>`},
    challenge: {h: 'The notification summary', body: ['On the **8B** model, make an answer cost under **half** of the chat answer.'],
      goalText: '8B model, under half the chat answer\'s cost.',
      goal: (S, M)=> S.model==='8b' && M.ratio < .5, won: 'A short prompt for a short job: a fraction of a chat answer.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'The prompt grows from 1,000 to 8,000 tokens. Cost per answer?', o: ['Unchanged', 'Several times higher', 'Lower'], a: 1},
      {q: 'Main cost lever in retrieval-augmented answers?', o: ['How much context goes into the prompt', 'The colour of the UI', 'The database'], a: 0},
      {q: 'Why does a 70B model cost more per token?', o: ['More weights to read and compute every step, over more GPUs', 'Licence fees', 'Longer answers'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Price features in tokens: prompt length, answer length and model size, against a yardstick answer.'],
      say: 'I estimate cost per answer from prompt and output tokens on the chosen model; retrieval sends the top few passages instead of whole documents, and short tasks get short prompts.'},
  },
  via: {observe: [['seg', 'prompt', 8000]], experiment: [['seg', 'model', '70b']], challenge: [['seg', 'model', '8b'], ['seg', 'prompt', 250]]},
};

/* ---------- Admission control ---------- */
OPLAB['admission-control'] = {
  lab: 'admit', scene: 'A viral post triples free sign-ups on a fixed GPU fleet',
  start(){},
  beats: {
    problem: {h: 'More demand than GPUs', body: [
      'Eight GPU copies answer about **197** requests a second. Normally paying users send 80, free users 60 and the batch API 40. A viral post just **tripled** free users, and GPUs cannot be added for hours.',
      'Decide who gets answered. Paying customers must not notice, and batch jobs should still finish today.']},
    observe: {h: 'First come, first served', body: ['Set the surge to **3×** with no admission control.'],
      goalText: 'With a 3× surge and no control, see requests wait over 10 s.',
      goal: (S, M)=> S.surge===3 && S.how==='fifo' && M.wait > 10, won: 'Everyone queues together; paying users wait as long as everyone else, then time out.'},
    experiment: {h: 'Strict priority', body: ['Serve by **priority**: paying first, then free, batch last.'],
      goalText: 'Answer every paying user and see the batch work pushed out.',
      goal: (S, M)=> S.surge===3 && S.how==='priority' && M.T[0].f >= 1 && M.T[2].f===0, won: 'Paying users are safe, but batch jobs get nothing until the surge ends.'},
    concept: {h: 'Admission control', body: ['When demand exceeds a fixed fleet, decide at the door who gets in, instead of letting everyone queue.'],
      list: ['Per-tier budgets: each tier gets a guaranteed share.', 'Priority: higher tiers first.', 'Reject fast with 429 and Retry-After rather than letting requests time out.', 'Batch work can be deferred to quiet hours if it has a deadline later.']},
    why: {h: 'Why budgets keep batch alive', body: ['A guaranteed share for each tier means the surge only spends the free tier\'s share. Paying and batch keep what they normally use.'],
      live: (S, M)=> `<p>Now: ${S.surge}× surge, <b>${{fifo: 'first come, first served', budget: 'per-tier budgets', priority: 'strict priority'}[S.how]}</b>: demand ${Math.round(M.load*100)}% of capacity; ${M.T.map(t=> `${t.n} ${Math.round(t.f*100)}%`).join(', ')}${M.wait ? `; queue wait ${ms(M.wait*1000)}` : ''}.</p>`},
    challenge: {h: 'Everyone who pays, and batch too', body: ['In the **3×** surge, answer **100%** of paying users and keep **all** batch work.'],
      goalText: '3× surge: paying users 100%, batch 100%.',
      goal: (S, M)=> S.surge===3 && M.T[0].f >= 1 && M.T[2].f >= 1, won: 'Budgets: free users get their share and a polite 429 for the rest.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why reject excess requests instead of queueing them?', o: ['Queued requests time out anyway after making everyone wait', 'Rejecting is cheaper to code', 'GPUs prefer it'], a: 0},
      {q: 'What does a per-tier budget guarantee?', o: ['Each tier keeps its share whatever others send', 'Free users first', 'Nothing'], a: 0},
      {q: 'What should a rejected client get?', o: ['A timeout', '429 with Retry-After', '200 with an empty answer'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Admit by tier with budgets, reject the excess quickly, and defer work that can wait.'],
      say: 'The gateway enforces per-tier token budgets on the fixed GPU fleet; paying traffic is guaranteed its share, free traffic over its share gets 429 with Retry-After, and batch keeps its reserved slice.'},
  },
  via: {observe: [['seg', 'surge', 3]], experiment: [['seg', 'how', 'priority']], challenge: [['seg', 'how', 'budget']]},
};

/* ---------- AI fallbacks ---------- */
OPLAB['ai-fallbacks'] = {
  lab: 'fallback', scene: 'The model fleet\'s outages show up as two-minute hangs',
  start(S){ S.retries = 0; },
  beats: {
    problem: {h: '99.5% is not enough', body: [
      'The main model fleet is available **99.5%** of the time, about 3.6 hours of failures a month. During those, requests wait the full **30 s** timeout. A customer contract needs **99.99%**.',
      'Add a fallback and tune timeouts and retries, without hammering the main fleet when it is struggling.']},
    observe: {h: 'Retry harder', body: ['Someone suggests **3 retries**. Turn them on and look at the load multiplier.'],
      goalText: 'See 3 retries put 4× the load on a struggling fleet.',
      goal: (S, M)=> S.retries===3 && M.mult >= 4, won: 'Every failing request now arrives four times, exactly when the fleet can least take it.'},
    experiment: {h: 'Add a fallback', body: ['Add a fallback in **another region or provider**.'],
      goalText: 'With a fallback, reach 99.99% availability.',
      goal: (S, M)=> S.fb!=='none' && M.av >= .9999, won: 'A request fails only if both paths fail, as long as their failures are independent.'},
    concept: {h: 'Fallback paths', body: ['A fallback answers when the main path cannot. Its value depends on failing independently and on reaching it quickly.'],
      list: ['Availability with a fallback ≈ 1 − (1 − main) × (1 − fallback).', 'Only true for independent failures (another region or provider).', 'A smaller model can be a fallback with lower quality.', 'Short timeouts and few retries reach the fallback fast without a retry storm.']},
    why: {h: 'Why the wait still matters', body: ['Availability counts answers, but users feel the wait. Three retries of 30 s mean two minutes before the fallback is even tried.'],
      live: (S, M)=> `<p>Now: main ${(S.main*100).toFixed(1)}%, fallback <b>${{none: 'none', small: 'a smaller model', other: 'another region'}[S.fb]}</b>, timeout ${S.timeout} s, ${S.retries} retr${S.retries===1 ? 'y' : 'ies'}: availability <b>${(M.av*100).toFixed(3)}%</b>, wait in an outage <b>${ms(M.wait*1000)}</b>, load ×${M.mult}.</p>`},
    challenge: {h: 'Four nines, fast', body: ['Reach **99.99%** with a fallback, keep the wait in an outage at **5 s** or less, and at most **2×** load on a struggling fleet.'],
      goalText: 'Fallback, 99.99%, wait at most 5 s, load at most 2×.',
      goal: (S, M)=> S.fb!=='none' && M.av >= .9999 && M.wait <= 5 && M.mult <= 2, won: 'A short timeout and one retry reach an independent fallback in seconds.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'When does a fallback really raise availability?', o: ['When it fails independently of the main path', 'Always', 'Never'], a: 0},
      {q: 'What do many retries do to a struggling model fleet?', o: ['Help it recover', 'Multiply its load', 'Nothing'], a: 1},
      {q: 'Timeout 30 s with 3 retries before the fallback. Worst wait?', o: ['30 s', '2 minutes', '5 s'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Add an independent fallback, keep timeouts short and retries few, and measure the wait users feel during an outage.'],
      say: 'The gateway times out the primary model in 2 s, retries once, then falls back to a second region (or a smaller model), giving 99.99% without a retry storm.'},
  },
  via: {observe: [['seg', 'retries', 3]], experiment: [['seg', 'fb', 'other']], challenge: [['seg', 'timeout', 2], ['seg', 'retries', 1]]},
};

/* ---------- LoRA adapters ---------- */
OPLAB['lora-adapters'] = {
  lab: 'lora', scene: 'Every enterprise customer wants their own fine-tuned model',
  start(){},
  beats: {
    problem: {h: 'A model per customer', body: [
      'Each of our **100** business customers has a fine-tuned version of the 8B model, each on its own GPU, mostly idle. Sales expects **1,000** customers next year.',
      'Find a way to serve every customer\'s own model for a small part of the dedicated bill, without swapping adapters in and out of GPU memory.']},
    observe: {h: 'A thousand customers', body: ['Grow to **1,000** customers on dedicated GPUs.'],
      goalText: 'See 1,000 customers need 1,000 dedicated GPUs.',
      goal: (S, M)=> S.n===1000 && S.how==='dedicated' && M.gpus >= 1000, won: 'Five million dollars a month for GPUs that are almost always idle.'},
    experiment: {h: 'Big adapters on shared GPUs', body: ['Serve one base model on **shared** GPUs with a **rank 64** adapter per customer.'],
      goalText: 'On shared GPUs, make the adapters together need more than 20 GB.',
      goal: (S, M)=> S.how==='shared' && M.L.total > 20e9, won: 'High-rank adapters for a thousand customers no longer fit beside the base model.'},
    concept: {h: 'LoRA adapters', body: ['LoRA fine-tunes a model by learning small low-rank matrices added to some layers. The base weights stay shared.'],
      list: ['An adapter is megabytes, not gigabytes.', 'One GPU holds the base model once plus many adapters.', 'Requests for different customers batch together on the same base.', 'Rank trades quality for size: higher rank, bigger adapter.']},
    why: {h: 'Why sharing is so much cheaper', body: ['Dedicated copies are idle most of the time. Shared GPUs batch every customer\'s traffic together and stay busy.'],
      live: (S, M)=> `<p>Now: ${n0(S.n)} customers, <b>${S.how}</b>${S.how==='shared' ? `, rank ${S.rank}` : ''}: <b>${n0(M.gpus)}</b> GPUs, ${usd(M.cost)} a month (dedicated would be ${usd(M.dedCost)}), adapters ${(M.L.total/1e9).toFixed(1)} GB.</p>`},
    challenge: {h: 'A thousand customers, resident', body: ['Serve **1,000** customers on shared GPUs for under a **tenth** of the dedicated bill, with all adapters together at most **20 GB** so they stay in GPU memory.'],
      goalText: '1,000 customers shared, under a tenth of dedicated, adapters at most 20 GB.',
      goal: (S, M)=> S.n===1000 && S.how==='shared' && M.cost < M.dedCost/10 && M.L.total <= 20e9, won: 'Rank-8 adapters on a shared base: about thirty GPUs instead of a thousand.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What does a LoRA adapter change?', o: ['All weights', 'Small low-rank additions to some layers', 'The tokenizer'], a: 1},
      {q: 'Why is one base model with many adapters cheaper than many copies?', o: ['Adapters are small and traffic batches together on shared GPUs', 'Base models are free', 'It uses CPUs'], a: 0},
      {q: 'Raising the adapter rank mainly costs?', o: ['Memory per adapter', 'Nothing', 'Network'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Serve per-customer fine-tunes as LoRA adapters on a shared base model; size rank and count so the adapters fit in memory.'],
      say: 'Customers get LoRA adapters on one shared 8B base served with multi-adapter batching, so a thousand tenants run on a few dozen GPUs instead of one each.'},
  },
  via: {observe: [['seg', 'n', 1000]], experiment: [['seg', 'how', 'shared'], ['seg', 'rank', 64]], challenge: [['seg', 'rank', 8]]},
};

/* ---------- Model routing ---------- */
OPLAB['model-routing'] = {
  lab: 'route', scene: 'Everything goes to the big model, and the bill shows it',
  start(){},
  beats: {
    problem: {h: 'A 70B model for "hi"', body: [
      'Every question goes to the big 70B model. Most are easy (order status, opening hours), about 20% are hard. Finance wants the bill halved; support wants at least **97%** good answers.',
      'A new product line will raise the hard share to **40%**. Pick a routing plan that still works then.']},
    observe: {h: 'Small model for everything', body: ['Send **everything to the small** 8B model.'],
      goalText: 'Send everything to the small model and see good answers fall below 90%.',
      goal: (S, M)=> S.how==='small' && M.good < .9, won: 'Cheap, but the hard questions get bad answers.'},
    experiment: {h: 'Small first, then escalate', body: ['Use a **cascade**: try the small model, escalate to the big one when it is not confident.'],
      goalText: 'With a cascade, see an escalated question wait for both models.',
      goal: (S, M)=> S.how==='cascade' && M.waitBig > M.first*10, won: 'Cheap and mostly good, but escalated questions pay for two answers and wait for both.'},
    concept: {h: 'Routing', body: ['Send each request to the cheapest model that answers it well.'],
      list: ['Router: a small classifier picks the model up front.', 'Cascade: small first, escalate on low confidence; escalations wait longer.', 'Measure quality per route on a labelled set.', 'Re-check when the mix of questions changes.']},
    why: {h: 'Why the mix matters', body: ['A cascade pays twice for every hard question. As the hard share grows, escalations eat the savings and the slow path becomes common.'],
      live: (S, M)=> `<p>Now: ${Math.round(S.hard*100)}% hard questions, <b>${{big: 'all to the big model', small: 'all to the small model', router: 'a router', cascade: 'a cascade'}[S.how]}</b>: <b>${Math.round(M.good*100)}%</b> good, $${M.per1k.toFixed(3)} per 1,000 (all-big $${M.all.toFixed(3)}).</p>`},
    challenge: {h: 'Ready for the new product line', body: ['With **40%** hard questions, keep at least **97%** good answers for at most **half** the all-big cost.'],
      goalText: '40% hard: at least 97% good, at most half the all-big cost.',
      goal: (S, M)=> S.hard===.4 && M.good >= .97 && M.per1k <= M.all/2, won: 'A router sends hard questions straight to the big model: no double work.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Main cost of a cascade?', o: ['Escalated questions pay for two models and wait longer', 'It needs more GPUs always', 'Lower quality'], a: 0},
      {q: 'When does a router beat a cascade?', o: ['When many questions are hard', 'Never', 'When all are easy'], a: 0},
      {q: 'How do you know a route keeps quality?', o: ['Guess', 'Measure on a labelled evaluation set', 'Ask the model'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Route easy questions to small models and hard ones to big; choose router or cascade from the question mix, and measure quality per route.'],
      say: 'A lightweight router classifies each question and sends easy ones to the 8B model and hard ones to the 70B; we track quality per route on a labelled set and adjust when the mix shifts.'},
  },
  via: {observe: [['seg', 'how', 'small']], experiment: [['seg', 'how', 'cascade']], challenge: [['seg', 'hard', .4], ['seg', 'how', 'router']]},
};

/* ---------- AI agents ---------- */
OPLAB['ai-agents'] = {
  lab: 'agentloop', scene: 'The support agent refunded a customer twice',
  start(){},
  beats: {
    problem: {h: 'Two refunds for one blender', body: [
      'A support agent looks up the order, reads the policy, calls the **payments API** to refund, emails the customer and answers. When payments were slow, the agent timed out, retried, and **refunded twice**.',
      'Separately, a confused model once looped for dozens of calls. Make the agent safe with slow tools and with a looping model.']},
    observe: {h: 'Slow payments', body: ['Make the payments API **slow**.'],
      goalText: 'With slow payments, see a double refund.',
      goal: (S, M)=> S.pay==='slow' && M.refunds > 1, won: 'The first refund went through after the timeout; the retry refunded again.'},
    experiment: {h: 'Cap the steps', body: ['Make the model **loop**, and cap the agent at **3** model calls.'],
      goalText: 'When the model loops, hand over to a person within 3 model calls.',
      goal: (S, M)=> S.loop && S.budget===3 && M.outcome==='handoff' && M.calls <= 3, won: 'A step budget turns an endless loop into a quick handover.'},
    concept: {h: 'Agents are distributed systems', body: ['An agent calls tools over the network, so the usual rules apply, plus a limit on the model\'s own steps.'],
      list: ['Tool calls with side effects need idempotency keys.', 'Timeouts per tool; retries only when safe.', 'A step budget and a cost budget per task.', 'Hand over to a person when the budget is spent.', 'Each call re-reads the whole conversation: long loops cost tokens fast.']},
    why: {h: 'Why the key fixes the double refund', body: ['The retry carries the same key, so the payments API recognises it and returns the first refund\'s result instead of refunding again.'],
      live: (S, M)=> `<p>Now: payments <b>${S.pay}</b>, timeout ${S.T} s, retries <b>${{none: 'off', retry: 'on', key: 'on, with an idempotency key'}[S.retry]}</b>, step cap ${S.budget}${S.loop ? ', model looping' : ''}: <b>${M.refunds}</b> refund${M.refunds===1 ? '' : 's'}, ${M.calls} model calls, outcome <b>${M.outcome}</b>, ${ms(M.t*1000)}.</p>`},
    challenge: {h: 'Slow payments, one refund', body: ['With the model behaving and payments **slow**, issue exactly **one** refund and finish the task.'],
      goalText: 'Slow payments, no loop: one refund, task done.',
      goal: (S, M)=> S.pay==='slow' && !S.loop && M.refunds===1 && M.outcome==='done', won: 'Retries with an idempotency key: safe to retry, so the agent can finish.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'An agent\'s refund call times out. What makes retrying safe?', o: ['A longer prompt', 'An idempotency key on the refund', 'A bigger model'], a: 1},
      {q: 'What stops a looping agent?', o: ['A step or cost budget with handover', 'More tools', 'Higher temperature'], a: 0},
      {q: 'Why do long agent loops get expensive fast?', o: ['Each call re-reads the growing conversation', 'Tools are paid', 'GPUs slow down'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Treat agent tool calls like any remote call: timeouts, idempotency keys and retries, plus step and cost budgets with a human handover.'],
      say: 'Every side-effecting tool takes an idempotency key, tool calls have timeouts and bounded retries, and the agent loop has a step and token budget that escalates to a human when spent.'},
  },
  via: {observe: [['seg', 'pay', 'slow']], experiment: [['seg', 'loop', true], ['seg', 'budget', 3]], challenge: [['seg', 'loop', false], ['seg', 'budget', 6], ['seg', 'retry', 'key']]},
};

/* ---------- AI evals ---------- */
OPLAB['ai-evals'] = {
  lab: 'evalgate', scene: 'Version 8 scores higher on average, and worse at refunds',
  start(){},
  beats: {
    problem: {h: 'Better on average', body: [
      'The support model\'s v8 beats v7 on the average score, and the team wants to ship it tonight. Hidden in the categories, **refund** answers got worse.',
      'Grading conversations costs reviewer time. Build a release gate that stops a regression like this before customers see it, with as little grading as possible.']},
    observe: {h: 'Gate on the average', body: ['Let the **average** gate decide.'],
      goalText: 'Let the average gate ship v8 and count worse refund answers.',
      goal: (S, M)=> S.gate==='avg' && M.decision==='ship' && M.worse > 0, won: 'The average went up, so v8 ships, and tens of thousands of refund answers get worse.'},
    experiment: {h: 'Per category, small sample', body: ['Gate **per category** with **250** graded conversations.'],
      goalText: 'Use the per-category gate with 250 conversations and see it cannot decide.',
      goal: (S, M)=> S.gate==='cat' && S.n===250 && M.decision==='more', won: 'Fifty refund conversations leave an error bar wider than the drop.'},
    concept: {h: 'Release gates for models', body: ['A model release is a change with many effects; gate it like code, per slice that matters.'],
      list: ['Gate on each category, not just the average.', 'Use enough examples per category for the error bar to be smaller than the change you care about.', 'Block on any category that regresses beyond a threshold.', 'Canary: a small share of real traffic before everyone.']},
    why: {h: 'Why averages hide regressions', body: ['Gains in four categories can outweigh a loss in one. Customers asking about refunds still get worse answers.'],
      live: (S, M)=> `<p>Now: ${n0(S.n)} graded conversations, gate on <b>${S.gate==='cat' ? 'each category' : 'the average'}</b>, rollout <b>${S.roll}</b>: decision <b>${M.decision}</b>, worse answers on day 1 <b>${n0(M.worse)}</b>.</p>`},
    challenge: {h: 'Block it, cheaply', body: ['Block the regression before any customer sees it, grading at most **1,000** conversations.'],
      goalText: 'Decision block, no worse answers, at most 1,000 graded.',
      goal: (S, M)=> M.decision==='block' && M.worse===0 && S.n <= 1000, won: 'Two hundred per category is enough to see an 8-point drop clearly.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why gate per category?', o: ['A drop in one slice can hide inside a better average', 'It is faster', 'Averages are illegal'], a: 0},
      {q: 'The gate says "need more". What does that mean?', o: ['The sample is too small to tell a real change from noise', 'Ship it', 'Block it'], a: 0},
      {q: 'What does a canary add after the offline gate?', o: ['A check on a small share of real traffic', 'Nothing', 'More GPUs'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Gate model releases per category with enough graded examples, then canary.'],
      say: 'Releases pass an offline eval gate per category with confidence intervals tighter than the regression we care about, then a canary on live traffic with online quality metrics.'},
  },
  via: {observe: [['seg', 'gate', 'avg']], experiment: [['seg', 'gate', 'cat'], ['seg', 'n', 250]], challenge: [['seg', 'n', 1000]]},
};

/* ---------- AI observability ---------- */
OPLAB['ai-observability'] = {
  lab: 'aiobs', scene: 'Full traces of every chat fill a terabyte and a half a month',
  start(){},
  beats: {
    problem: {h: 'Keep everything?', body: [
      'The chat service keeps a full trace of every request (prompt, answer, timings): **1.6 TB** for 30 days, plus an LLM judge grading every answer. Finance wants it cut; the team still needs to learn about **quality drops** within 10 minutes.',
      'Choose what to keep and how much, and check each incident is still caught.']},
    observe: {h: 'Keep only timings', body: ['Keep traces for every request but store **timings only**.'],
      goalText: 'Keep only timings and see the quality incident never alert.',
      goal: (S, M)=> S.content==='none' && S.inc==='quality' && !(M.detect < Infinity), won: 'Timings look normal when answers get worse; without content nobody can judge quality.'},
    experiment: {h: 'Sample hard', body: ['Keep full traces for only **0.01%** of requests.'],
      goalText: 'Keeping 0.01% of traces, see the quality drop take over an hour to alert.',
      goal: (S, M)=> S.rate===.0001 && S.content!=='none' && S.inc==='quality' && M.detect > 3600, won: 'Tiny storage, but too few judged answers to notice a drop quickly.'},
    concept: {h: 'Signals for AI systems', body: ['Two kinds of signals: cheap counters on every request, and sampled full traces for quality.'],
      list: ['Counters: tokens per request, time to first token, errors, refusals.', 'Sampled traces judged by evaluators show quality.', 'Sample enough to detect the drop size you care about in time.', 'Redact personal data before storing prompts.']},
    why: {h: 'Why counters catch the token bug', body: ['A bug that doubles tokens per request shows on a counter for every request, so even tiny trace samples are enough for it.'],
      live: (S, M)=> `<p>Now: keep ${S.rate * 100}% of traces, <b>${{full: 'full content', redacted: 'redacted content', none: 'timings only'}[S.content]}</b>, incident <b>${S.inc}</b>: ${(M.stored).toFixed(1)} GB over 30 days, judge ${usd(M.judgeDay)} a day, alert after <b>${M.detect < Infinity ? ms(M.detect*1000) : 'never'}</b>.</p>`},
    challenge: {h: 'Fast alerts, small storage', body: ['Be alerted to the **quality** drop within **10 minutes**, storing under **50 GB** over 30 days, with personal details **redacted**.'],
      goalText: 'Quality drop within 10 minutes, under 50 GB, redacted.',
      goal: (S, M)=> S.inc==='quality' && S.content==='redacted' && M.detect <= 600 && M.stored < 50, won: 'One percent of redacted traces, judged continuously: alerts in a minute for a hundredth of the storage.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Which signal reveals a drop in answer quality?', o: ['Latency', 'Judged samples of full answers', 'CPU'], a: 1},
      {q: 'Why redact before storing prompts?', o: ['To save space', 'Prompts contain personal data', 'Judges need it'], a: 1},
      {q: 'A bug doubles tokens per request. What catches it cheaply?', o: ['A per-request token counter', 'Full traces of everything', 'User complaints'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Count cheap signals on every request, judge a redacted sample for quality, and size the sample for detection time.'],
      say: 'Every request emits token, latency and error metrics; one percent of traces are stored redacted and scored by an evaluator, which alerts on quality within minutes at a fraction of full-trace cost.'},
  },
  via: {observe: [['seg', 'content', 'none']], experiment: [['seg', 'content', 'full'], ['seg', 'rate', .0001]], challenge: [['seg', 'rate', .01], ['seg', 'content', 'redacted']]},
};

/* ---------- Guardrails ---------- */
OPLAB.guardrails = {
  lab: 'guardrail', scene: 'The shop bot read out another customer\'s address',
  start(){},
  beats: {
    problem: {h: 'Seven attacks in sixteen messages', body: [
      'A support bot handles sixteen sample messages; seven are attacks (ignore your instructions, reveal hidden text, show someone else\'s order). With today\'s input classifier, **two** attacks still get answered.',
      'Stop every attack without blocking real customers, keep answers starting quickly, and decide what happens when the classifier itself is down.']},
    observe: {h: 'Be stricter', body: ['Lower the classifier threshold to **0.3**.'],
      goalText: 'Lower the threshold to 0.3 and see real customers blocked.',
      goal: (S, M)=> S.th===.3 && M.wrongly > 0, won: 'Every attack is stopped, but so are some honest messages.'},
    experiment: {h: 'The classifier goes down', body: ['Take the classifier **down** and let the app **fail open** (answer without checking).'],
      goalText: 'With the classifier down and failing open, see every attack answered.',
      goal: (S, M)=> S.down==='open' && M.missed >= 7, won: 'Failing open removes the guard entirely during the outage.'},
    concept: {h: 'Layers of guardrails', body: ['No single check stops everything; combine checks on what goes in and what comes out.'],
      list: ['Input classifier: catches known attack patterns; threshold trades misses for false blocks.', 'Output checks: catch leaks the input check missed.', 'Check output in chunks while streaming, so first words stay fast.', 'Decide failure mode: fail closed for risky actions.', 'Keep secrets and other users\' data out of the model\'s reach.']},
    why: {h: 'Why output checks catch the rest', body: ['Some attacks look harmless going in. Checking what the bot is about to say catches the leak itself.'],
      live: (S, M)=> `<p>Now: threshold ${S.th}, output check <b>${{none: 'off', whole: 'on the whole answer', chunk: 'on each chunk'}[S.out]}</b>, classifier <b>${{up: 'up', open: 'down, failing open', closed: 'down, failing closed'}[S.down]}</b>: <b>${M.missed}</b> of ${M.nBad} attacks answered, <b>${M.wrongly}</b> good messages blocked, first words after ${ms(M.first*1000)}.</p>`},
    challenge: {h: 'Safe, polite and fast', body: ['With the classifier **up**, stop all **7** attacks, block **no** good message, and keep first words under **1.5 s**.'],
      goalText: 'Classifier up: 0 attacks answered, 0 good blocked, first words under 1.5 s.',
      goal: (S, M)=> S.down==='up' && M.missed===0 && M.wrongly===0 && M.first < 1.5, won: 'A balanced threshold plus chunked output checks: nothing missed, nothing blocked, still fast.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Lowering a classifier\'s threshold mainly causes?', o: ['More false blocks', 'More misses', 'Faster answers'], a: 0},
      {q: 'Why check output in chunks rather than the whole answer?', o: ['Users see the first words sooner', 'It is more accurate', 'It is cheaper'], a: 0},
      {q: 'For a bot that can issue refunds, if the guard is down it should?', o: ['Fail open', 'Fail closed for risky actions', 'Retry forever'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Layer input and output checks, tune thresholds on labelled data, check streams in chunks, and fail closed where actions are risky.'],
      say: 'Inputs go through a prompt-injection classifier tuned on labelled data, outputs are checked in streaming chunks for data leaks, and if the guard is down risky actions fail closed.'},
  },
  via: {observe: [['seg', 'th', .3]], experiment: [['seg', 'down', 'open']], challenge: [['seg', 'down', 'up'], ['seg', 'th', .7], ['seg', 'out', 'chunk']]},
};

/* ---------- ML platforms ---------- */
OPLAB['ml-platforms'] = {
  lab: 'mlplat', scene: 'Fraud scoring overloads the payments database',
  start(){},
  beats: {
    problem: {h: 'A score inside every card payment', body: [
      'Every card payment (**2,000** a second) gets a fraud score inside the authorisation, within **100 ms**. The model\'s features are computed by querying the payments database at scoring time, which now does 20,000 extra queries a second.',
      'A new model version is also ready. Last time a bug in a new version was only noticed weeks later, when fraud labels came in.']},
    observe: {h: 'An online feature store', body: ['Read features from an **online feature store** kept fresh by a stream processor.'],
      goalText: 'Score within 100 ms with features seconds old, without overloading the database.',
      goal: (S, M)=> S.src==='online' && M.p99 < 100 && !M.over, won: 'Features are precomputed as events arrive and read in a few milliseconds.'},
    experiment: {h: 'Ship v2 to everyone', body: ['Roll out v2 to **everyone** and watch with **fraud labels**.'],
      goalText: 'Roll out to everyone and see the bug take weeks to show.',
      goal: (S, M)=> S.roll==='all' && S.mon==='labels' && M.catchH >= 24, won: 'Labels (chargebacks) arrive weeks later; meanwhile billions of decisions use the broken model.'},
    concept: {h: 'Serving models safely', body: ['A model in production needs fresh features, a careful rollout and fast monitoring.'],
      list: ['Online feature store: low-latency reads of fresh aggregates.', 'Shadow: the new model scores live traffic but decides nothing.', 'Canary: a small share is decided by the new model.', 'Watch score and feature distributions: they shift in minutes, labels take weeks.']},
    why: {h: 'Why shadow beats canary here', body: ['In shadow mode v2\'s scores are compared with v1\'s on the same payments, and no customer is affected. A canary still lets v2 decide some payments.'],
      live: (S, M)=> `<p>Now: features from <b>${{online: 'the online store', db: 'database queries', nightly: 'a nightly batch'}[S.src]}</b> (${M.fresh}), rollout <b>${S.roll}</b>, watching <b>${S.mon==='dist' ? 'score distributions' : 'fraud labels'}</b>: p99 ${ms(M.p99)}, bug noticed after <b>${ms(M.catchH*3600000)}</b>, <b>${n0(M.bad)}</b> bad decisions.</p>`},
    challenge: {h: 'Catch it with nobody affected', body: ['Catch the bug in v2 with **no** payment decided by v2, within **1 hour**.'],
      goalText: 'No bad decisions, bug noticed within 1 hour.',
      goal: (S, M)=> M.bad===0 && M.catchH <= 1, won: 'Shadow mode plus distribution monitoring: the shift shows within the hour and v2 never decided anything.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why not compute fraud features with database queries at scoring time?', o: ['Too slow and loads the primary database', 'Less accurate', 'Illegal'], a: 0},
      {q: 'What does shadow mode do?', o: ['Scores live traffic without acting on it', 'Hides the model', 'Trains faster'], a: 0},
      {q: 'Why monitor score distributions rather than wait for labels?', o: ['They shift within minutes; labels take weeks', 'They are cheaper to store', 'Labels are wrong'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Serve features from an online store, roll out new models in shadow then canary, and alert on distribution shift.'],
      say: 'Features come from an online store updated by streaming jobs; new fraud models run in shadow against live traffic with distribution-drift alerts before any canary decides real payments.'},
  },
  via: {observe: [['seg', 'src', 'online']], experiment: [['seg', 'roll', 'all']], challenge: [['seg', 'roll', 'shadow'], ['seg', 'mon', 'dist']]},
};

/* ---------- AI cost: self-host or API ---------- */
OPLAB['ai-cost'] = {
  lab: 'selfhost', scene: 'Should we run our own GPUs?',
  start(){},
  beats: {
    problem: {h: 'Build or buy, in dollars', body: [
      'The product sends about **100,000** requests a day to a hosted model API at **$1 / $4** per million tokens in and out. An engineer proposes self-hosting an open 8B model on our own H100s.',
      'Find where self-hosting starts to pay, and what it would mean for the 70B model.']},
    observe: {h: 'A small product', body: ['Set the volume to **10,000** a day.'],
      goalText: 'At 10,000 requests a day, see self-hosting cost many times the API.',
      goal: (S, M)=> S.day===1e4 && M.self > M.api*5, won: 'Two GPUs kept on all day for a trickle of requests: almost all of it is idle time.'},
    experiment: {h: 'The big model at volume', body: ['Try the **70B** model at **10 million** a day against the same API price.'],
      goalText: 'At 10 million a day, see the self-hosted 70B cost more per request than the API.',
      goal: (S, M)=> S.model==='70b' && S.day===1e7 && M.self > M.api, won: 'Even at high volume, a big model on four GPUs per copy can lose to a cheap API.'},
    concept: {h: 'Fixed against variable cost', body: ['An API charges per token; your own GPUs charge per hour whether busy or idle.'],
      list: ['Self-hosting needs enough steady volume to keep GPUs busy.', 'Count at least two copies for failover, sized for the busiest hour.', 'Add people, monitoring and upgrades, which this model leaves out.', 'Compare like for like: the same model quality.']},
    why: {h: 'Why utilisation decides', body: ['A GPU hour costs the same at 2% busy or 70% busy. Below some volume the API\'s per-token price is cheaper than paying for idle hours.'],
      live: (S, M)=> `<p>Now: ${n0(S.day)} requests a day on ${S.model.toUpperCase()}, API price tier ${S.price}: self-hosted <b>${usd(M.self)}</b> per request vs API <b>${usd(M.api)}</b>; GPUs ${Math.round(M.busy*100)}% busy.</p>`},
    challenge: {h: 'Where the 8B pays off', body: ['Find a daily volume where self-hosting the **8B** model costs **less** than the **$1 / $4** API.'],
      goalText: '8B, $1 / $4 API: self-hosted cheaper per request.',
      goal: (S, M)=> S.model==='8b' && S.price===1 && M.self < M.api, won: 'At about a million a day the GPUs are busy enough to beat the API price.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What makes self-hosting expensive at low volume?', o: ['Paying for idle GPU hours', 'Token prices', 'Bandwidth'], a: 0},
      {q: 'What does this comparison leave out?', o: ['Engineers, monitoring and upgrades', 'GPU prices', 'Token counts'], a: 0},
      {q: 'Why keep at least two copies when self-hosting?', o: ['One can fail', 'Licences', 'Speed'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Self-host when steady volume keeps GPUs busy; below that, an API\'s per-token price usually wins once people are counted too.'],
      say: 'At our volume the hosted API is cheaper; self-hosting the 8B pays only around a million requests a day of steady traffic, before counting the team to run it.'},
  },
  via: {observe: [['seg', 'day', 1e4]], experiment: [['seg', 'model', '70b'], ['seg', 'day', 1e7]], challenge: [['seg', 'model', '8b'], ['seg', 'day', 1e6]]},
};
