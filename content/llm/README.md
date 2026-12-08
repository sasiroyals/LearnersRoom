# content/llm: the LLMs and AI Engineering module

- `curriculum.toml`: tracks in teaching order. A track is listed only when all its lessons exist and are verified.
- `lessons/*.toml`: one `[[lesson]]` per lesson; the fields are listed at the top of `lessons/1-text.toml`. Each
  lesson names a simulation (`sim`) from `LM_SIMS` in `src/js/60-llm-*.js`.
- `corpus.txt`: the 111 sentences the teaching model learned from, written by `tools/llm/make_corpus.py`.
- `tiny-model.json`: the teaching model (one-layer decoder-only transformer, 7,764 weights), written by
  `tools/llm/train_tiny.py`. Never edit it by hand; retrain instead, then run `python build.py`.
- `tokenizer-text.txt`: the short bakery text the in-browser BPE tokenizer is trained on.

The teaching model is not a chatbot and is never presented as one. It runs in the learner's browser; nothing is sent
to any server, and no API key or paid service is involved.

After changing anything here: `python build.py`, `python tools/llm_checklist.py`, `python -m pytest tests/test_llm.py`
and `node tests/e2e/check_llm.cjs`. "See" lines in tries must quote numbers the simulation really shows; the test
checks every number.
