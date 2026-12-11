# Tony on-device model prototype: frozen before the sealed set was opened

Owner choice 2026-12-11 01:56Z: "Prototype an on-device model" (local prototype only; shipping needs a separate yes).

Frozen 2026-12-11 ~02:25Z, before /mnt/project-files/final-audit/phase2b/eval-frozen-2/tony_eval2.json
(sha256 f091ba648862581edd866a010f35eb88f101ea0f048209cbec3a092cad811cc1, written by a blind worker from the library
catalogue only) was opened by anyone who has seen this code.

- Model: `python3 tools/tony_model/train.py --epochs 20 --D 96 --B 16384` (seed 1, lr 0.1 row-wise Adagrad,
  90 training questions per item from the item's own title and text, 15% word drop-out). Library: content/tony/index.json ver fvw54j, 1,903 items.
  Output is byte-for-byte reproducible: model.bin sha256 3c9d17f9f444a8db521e31321727ed71f9b4bd37053310b4b6aace6b71d179ce,
  model.json sha256 525b47ea4abc9bd474a43ade985fbbf7d3d87a8d4d050a4a71f128d0a1b38e17 (copies in project files final-audit/phase2b/tony-model/).
- Blend (encoder.js): reciprocal-rank fusion of today's search (top 40 items) and the model (top 40), equal weights, k 20.
  "Not covered" only when today's library check says none AND the model's top item has p < 0.6.
- Tuned only on tools/tony_model/dev_questions.json (54 + 25 questions written by the developer; not blind). Tried:
  D 64/96, B 32768/16384, 3/12/20 epochs, linear vs rank fusion, threshold 0.2-0.8. Dev: today 25/54 top-1, 72% top-3;
  prototype 26/54, 83% top-3; "not covered" on supported 19 -> 17, outside refused 21/25 both.
- Scored ONCE on the sealed set with `node tools/tony_model/eval.cjs <sealed> <model base> <out>`; no changes after.
