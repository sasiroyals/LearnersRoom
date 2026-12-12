import {
  DB_CHAPTER,
  nqBars,
  nqDwell,
  nqEsc,
  nqFmt,
  nqPackets,
  nqPara,
  nqPlayer,
  nqTry
} from "./c.TBPN7QVX.js";
import {
  DB_MACHINES,
  DB_RIGS,
  dbBump,
  dbHero,
  dbHome,
  dbMachine,
  dbMorph,
  dbStreak,
  dbThumb
} from "./c.QAXUBL3Y.js";
import "./c.RWPEW3MO.js";

// src/js/gen/css.nosql.js
lrStyle("nosql", `/* nosql.css: the NoSQL and Distributed Databases module (#/nosql). Extends the DSA lesson desk; existing tokens only. */

/* ---------- the model badge: what computes this simulation, said plainly ---------- */
.nq-model{position:relative;display:inline-flex;align-items:center;gap:6px;height:26px;padding:0 10px;border:1px solid var(--line);border-radius:999px;font-size:12px;font-weight:600;color:var(--ink-2);background:var(--raised);cursor:help;white-space:nowrap}
.nq-model::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--ref)}
.nq-model-tip{position:absolute;left:0;top:calc(100% + 8px);z-index:30;width:min(360px,80vw);padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);box-shadow:var(--shadow-md);font-weight:400;font-size:12.5px;line-height:1.5;color:var(--ink-2);white-space:normal;opacity:0;visibility:hidden;transform:translateY(-4px);transition:opacity .15s var(--ease),transform .15s var(--ease),visibility .15s}
.nq-model:hover .nq-model-tip,.nq-model:focus .nq-model-tip,.nq-model:focus-within .nq-model-tip{opacity:1;visibility:visible;transform:none}

/* ---------- inputs ---------- */
.nq-ctls{display:flex;flex-wrap:wrap;gap:12px 22px;padding:12px 16px;border-bottom:1px solid var(--line);background:var(--canvas)}
.nq-c{display:grid;gap:6px;min-width:0}
.nq-cl{font-size:12.5px;color:var(--muted);font-weight:500}.nq-cl b{color:var(--ink);margin-left:4px}
.nq-cr input{width:min(220px,60vw);accent-color:var(--ref)}
.nq-c select{height:32px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);padding:0 8px;font:inherit;font-size:13px}
.nq-ct{flex:1 1 420px}
.nq-ti{display:flex;gap:8px}
.nq-ti input{flex:1;min-width:0;height:34px;border:1px solid var(--line);border-radius:8px;background:var(--surface);color:var(--ink);padding:0 10px;font:13px var(--f-mono)}
.nq-ti input:focus-visible,.nq-c select:focus-visible{outline:2px solid var(--ref);outline-offset:1px}
.nosql .nq-seg button[aria-checked="true"]{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-sm),0 0 0 1px var(--line)}

/* ---------- the stage: machines placed in stage units, scaled with the canvas width ---------- */
.nq-canvas{container-type:inline-size;position:relative;overflow-x:auto;background:var(--canvas);background-image:radial-gradient(var(--dot) 1px,transparent 1px);background-size:22px 22px}
.nq-sc{position:relative;width:100%;min-width:560px;aspect-ratio:var(--W)/var(--H);font-size:clamp(11px,1.9cqw,15px)}
.nq-wires{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.nq-wires line{stroke:var(--line-2);stroke-width:2;vector-effect:non-scaling-stroke;transition:stroke .3s var(--ease),opacity .3s var(--ease)}
.nq-wires line.on{stroke:var(--ink-2);opacity:.55}
.nq-wires line.long{stroke:var(--line-2);stroke-dasharray:6 5}
.nq-wires line.bad{stroke:var(--bad)}
.nq-wires line.cut{stroke:var(--bad);stroke-dasharray:3 7;opacity:.7}
.nq-wires line.dim{opacity:.35}
.nq-m{position:absolute;transform:translate(-50%,-50%);width:max-content;min-width:calc(9em*var(--mw,1));max-width:calc(16em*var(--mw,1));padding:.55em .7em;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-sm);transition:border-color .3s var(--ease),box-shadow .3s var(--ease),opacity .3s var(--ease),background-color .3s var(--ease);z-index:1}
.nq-mh{display:flex;flex-wrap:wrap;align-items:center;gap:.1em .45em;min-width:0}
.nq-mh b{flex:1;min-width:0;font-size:1em;font-weight:600;color:var(--ink);line-height:1.25;white-space:nowrap}
.nq-mh em{flex-basis:100%;padding-left:1.75em;font-style:normal;font-size:.8em;color:var(--muted)}
.nq-mi{flex:none;width:1.3em;height:1.3em;color:var(--ink-2)}
.nq-mi svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.nq-mb{margin-top:.4em;display:grid;gap:.3em}
.nq-ms{margin-top:.3em;font-size:.82em;color:var(--muted)}
.nq-m.k-client,.nq-m.k-app,.nq-m.k-coord{min-width:0;background:var(--raised)}
.nq-m.st-ok{border-color:color-mix(in srgb,var(--good) 45%,var(--line))}
.nq-m.st-hot{border-color:var(--warn);box-shadow:0 0 0 3px var(--warn-soft)}
.nq-m.st-bad{border-color:var(--bad);box-shadow:0 0 0 3px var(--bad-soft)}
.nq-m.st-cur{border-color:var(--ref);box-shadow:0 0 0 3px var(--ref-soft)}
.nq-m.st-down{opacity:.45;border-style:dashed}
.nq-m.st-down .nq-mh b{text-decoration:line-through}
.nq-m.st-dim{opacity:.5}
.nq-big{font:600 1.15em var(--f-mono);color:var(--ink)}
.nq-unit{font-size:.8em;color:var(--muted)}
.nq-v{font:600 .95em var(--f-mono)}
.nq-gauge{height:.5em;border-radius:99px;background:var(--raised);overflow:hidden}
.nq-gauge i{display:block;height:100%;background:var(--good);border-radius:inherit;transition:width .5s var(--ease),background-color .3s}
.nq-gauge.hot i{background:var(--warn)}.nq-gauge.over i{background:var(--bad)}
.nq-cap{position:absolute;left:50%;bottom:4%;transform:translateX(-50%);margin:0;padding:.35em .8em;border-radius:999px;font-size:13px;font-weight:600;background:var(--surface);border:1px solid var(--line)}
.nq-cap.t-bad{color:var(--bad);border-color:var(--bad);background:var(--bad-soft)}
.nq-split{position:absolute;left:52%;top:8%;bottom:8%;width:0;border-left:2px dashed var(--bad);opacity:.8}
.nq-split::after{content:"network split";position:absolute;top:-4px;left:8px;font-size:12px;color:var(--bad);white-space:nowrap}

/* ---------- messages travelling between machines ---------- */
.nq-pk{position:absolute;z-index:5;pointer-events:none;display:flex;align-items:center;justify-content:center;min-width:12px;height:12px;border-radius:99px;background:var(--sig);box-shadow:0 0 0 3px var(--ref-soft)}
.nq-pk span{padding:0 6px;font:600 11px var(--f-mono);color:var(--on-ref);white-space:nowrap}
.nq-pk:has(span){height:18px}
.nq-pk.k-ack,.nq-pk.k-reply{background:var(--good);box-shadow:0 0 0 3px var(--good-soft)}
.nq-pk.k-read{background:var(--ink-2);box-shadow:0 0 0 3px var(--raised)}
.nq-pk.k-lost{background:var(--bad);box-shadow:0 0 0 3px var(--bad-soft)}
.nq-pk.k-repair,.nq-pk.k-hint{background:var(--warn);box-shadow:0 0 0 3px var(--warn-soft)}

/* ---------- documents ---------- */
.nq-docs{display:flex;flex-wrap:wrap;gap:14px;justify-content:center;align-items:flex-start;padding:4px}
.nq-doc{min-width:190px;max-width:300px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-sm);font:12.5px/1.5 var(--f-mono);transition:opacity .3s var(--ease),border-color .3s var(--ease),box-shadow .3s var(--ease)}
.nq-doc.dim{opacity:.4}
.nq-doc.match{border-color:var(--ref);box-shadow:0 0 0 3px var(--ref-soft)}
.nq-doc.fresh{border-color:var(--good);box-shadow:0 0 0 3px var(--good-soft);animation:nq-in .5s var(--ease)}
.nq-doc.warn{border-color:var(--warn)}
.nq-doc.rejected{border-color:var(--bad);border-style:dashed;background:var(--bad-soft)}
.nq-doc-t{margin-bottom:4px;font:600 12px var(--f-body);color:var(--bad)}
.nq-fld{display:flex;gap:8px;align-items:baseline;padding:1px 4px;border-radius:5px;transition:background-color .3s}
.nq-fld.hi{background:var(--hl)}
.nq-fld.new{background:var(--good-soft)}
.nq-k{color:var(--ink-2);flex:none}.nq-k::after{content:":"}
.nq-sub{flex-basis:100%;margin-left:10px;padding-left:8px;border-left:1px solid var(--line)}
.nq-fld:has(>.nq-sub){flex-wrap:wrap}
.nq-str{color:var(--str)}.nq-num,.nq-bool{color:var(--num)}.nq-null{color:var(--muted);font-style:italic}
.nq-oid,.nq-date{color:var(--kw)}.nq-arr{color:var(--ink)}
.nq-empty-c{display:grid;place-items:center;min-height:200px;color:var(--muted);font-size:14px}
@keyframes nq-in{from{transform:translateY(8px) scale(.97);opacity:0}}

/* ---------- tables ---------- */
.nq-tables{display:flex;flex-wrap:wrap;gap:16px;justify-content:center;align-items:flex-start}
.nq-tbox{border:1px solid var(--line);border-radius:12px;background:var(--surface);overflow:hidden;box-shadow:var(--shadow-sm)}
.nq-tname{padding:6px 12px;border-bottom:1px solid var(--line);font-size:12.5px;font-weight:600;color:var(--ink-2);background:var(--raised)}
.nq-tab{border-collapse:collapse;font:12.5px var(--f-mono)}
.nq-tab th{padding:5px 10px;text-align:left;font:600 11.5px var(--f-body);color:var(--muted);border-bottom:1px solid var(--line)}
.nq-tab td{padding:4px 10px;border-bottom:1px solid var(--line);white-space:nowrap;transition:background-color .3s}
.nq-tab tr:last-child td{border-bottom:0}
.nq-tab tr.hi td{background:var(--hl)}
.nq-tab .nq-empty{color:var(--muted);text-align:center}

/* ---------- key-value buckets ---------- */
.nq-buckets{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.nq-bk{min-height:92px;padding:8px;border:1px solid var(--line);border-radius:12px;background:var(--surface);display:flex;flex-direction:column;gap:6px;transition:border-color .3s var(--ease),box-shadow .3s var(--ease),background-color .3s}
.nq-bkn{font-size:11.5px;color:var(--muted)}
.nq-bk.hit{border-color:var(--good);box-shadow:0 0 0 3px var(--good-soft)}
.nq-bk.miss{border-color:var(--warn);box-shadow:0 0 0 3px var(--warn-soft)}
.nq-bk.scan{border-color:var(--ref);background:var(--ref-soft)}
.nq-kv{display:flex;justify-content:space-between;gap:8px;padding:4px 8px;border-radius:7px;background:var(--raised);font:12px var(--f-mono);min-width:0}
.nq-kv b{font-weight:600;color:var(--ink)}.nq-kv span{color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}

/* ---------- partitions (wide-column, DynamoDB) ---------- */
.nq-part{border:1px solid var(--line);border-radius:8px;padding:.3em;display:flex;flex-wrap:wrap;gap:.2em;transition:border-color .3s,background-color .3s}
.nq-part.on{border-color:var(--ref);background:var(--ref-soft)}
.nq-ph{flex-basis:100%;font:600 .8em var(--f-body);color:var(--ink-2)}
.nq-cell{display:inline-flex;gap:.25em;padding:.05em .3em;border-radius:4px;font:.8em var(--f-mono);background:var(--raised);color:var(--ink-2)}
.nq-cell em{font-style:normal;color:var(--num)}
.nq-cell.hi{background:var(--hl);color:var(--ink)}
.nq-parts{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.nq-pcol{display:flex;flex-direction:column;gap:5px;padding:8px;border:1px solid var(--line);border-radius:12px;background:var(--surface);min-height:160px}
.nq-pcol .nq-ph{font-size:12px;margin-bottom:2px}
.nq-item{display:flex;justify-content:space-between;gap:6px;padding:3px 8px;border-radius:6px;background:var(--raised);font:11.5px var(--f-mono);transition:background-color .3s,box-shadow .3s}
.nq-item em{font-style:normal;color:var(--muted)}
.nq-item.hi{background:var(--hl);box-shadow:0 0 0 1px var(--val-stroke)}

/* ---------- graph ---------- */
.nq-graph,.nq-plane{position:relative;width:100%;min-width:520px}
.nq-graph{aspect-ratio:1000/470}.nq-plane{aspect-ratio:1000/460}
.nq-graph svg,.nq-plane svg{position:absolute;inset:0;width:100%;height:100%}
.nq-graph line{stroke:var(--line-2);stroke-width:2;transition:stroke .3s}
.nq-graph line.on{stroke:var(--ref)}
.nq-gn{position:absolute;transform:translate(-50%,-50%);padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:var(--surface);font-size:13px;font-weight:600;transition:background-color .35s var(--ease),border-color .35s,color .35s}
.nq-gn em{margin-left:6px;font:600 11px var(--f-mono);font-style:normal;color:var(--muted)}
.nq-gn.me{background:var(--ink);color:var(--surface);border-color:var(--ink)}
.nq-gn.h1{background:var(--ref);border-color:var(--ref);color:var(--on-ref)}.nq-gn.h1 em{color:inherit;opacity:.8}
.nq-gn.h2{background:var(--ref-soft);border-color:var(--ref)}
.nq-gn.h3,.nq-gn.h4{border-color:var(--ref);border-style:dashed}

/* ---------- time series ---------- */
.nq-ts svg{width:100%;height:auto;display:block}
.nq-chunk{fill:var(--raised);stroke:var(--line);transition:fill .4s,opacity .4s}
.nq-chunk.sealed{fill:var(--surface);stroke:var(--ink-2);stroke-dasharray:4 3}
.nq-chunk.gone{opacity:.15}
.nq-chl{font:20px var(--f-body);fill:var(--muted)}
.nq-raw{fill:none;stroke:var(--ink-2);stroke-width:1.2}
.nq-down{fill:none;stroke:var(--ref);stroke-width:2.5}
.nq-dp{fill:var(--ref)}
.nq-ts .lx-key i.on{background:var(--ref);height:3px}

/* ---------- vector plane ---------- */
.nq-ax{stroke:var(--line-2);stroke-width:1.5}
.nq-axl{font:20px var(--f-body);fill:var(--muted)}
.nq-near{stroke:var(--ref);stroke-width:2;stroke-dasharray:5 4}
.nq-pt{position:absolute;transform:translate(-6px,-50%);display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink-2);white-space:nowrap;transition:color .3s}
.nq-pt i{width:12px;height:12px;border-radius:50%;background:var(--surface);border:2px solid var(--ink-2);flex:none;transition:background-color .3s,border-color .3s}
.nq-pt em{font:11px var(--f-mono);font-style:normal;color:var(--muted)}
.nq-pt.top{color:var(--ink);font-weight:600}.nq-pt.top i{background:var(--ref);border-color:var(--ref)}
.nq-pt.q{color:var(--ink);font-weight:600}.nq-pt.q i{background:var(--ink);border-color:var(--ink);box-shadow:0 0 0 4px var(--ref-soft)}

/* ---------- quorum overlap ---------- */
.nq-overlap{position:absolute;left:2%;bottom:4%;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 10px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font:12.5px var(--f-mono)}
.nq-overlap span{padding:1px 8px;border-radius:6px;background:var(--raised)}
.nq-overlap b{font:600 12.5px var(--f-body)}.nq-overlap b.ok{color:var(--good)}.nq-overlap b.bad{color:var(--bad)}

/* ---------- right column: commands, numbers, depth ---------- */
.nq-log{max-height:300px;overflow:auto;padding:8px 10px;display:grid;gap:6px}
.nq-ll{display:grid;gap:3px;opacity:.6;transition:opacity .3s}
.nq-ll.now{opacity:1}
.nq-cmd{display:block;font:12px/1.45 var(--f-mono);color:var(--ink);white-space:pre-wrap;word-break:break-word}
.nq-cmd::before{content:"> ";color:var(--ref)}
.nq-out{margin:0;padding:4px 8px;border-radius:6px;background:var(--code-bg);font:11.5px/1.45 var(--f-mono);color:var(--ink-2);white-space:pre-wrap;word-break:break-word;max-height:160px;overflow:auto}
.nq-out.t-bad{color:var(--bad);background:var(--bad-soft)}
.nq-out.t-ok{color:var(--good)}
.nq-met>div.t-bad dd{color:var(--bad)}.nq-met>div.t-ok dd{color:var(--good)}.nq-met>div.t-warn dd{color:var(--warn)}
.nq-met dd{text-align:right;max-width:60%}
.nq-none{margin:0;padding:10px 14px;font-size:13px;color:var(--muted)}
.nq-deep{border-top:1px solid var(--line)}
.nq-deep p{margin:0;padding:10px 14px 14px;font-size:13px;line-height:1.55;color:var(--ink-2)}
.nq-err{margin:40px auto;max-width:520px;padding:12px 14px;border:1px solid var(--bad);border-radius:10px;background:var(--bad-soft);color:var(--bad);font:13px var(--f-mono)}

/* ---------- guide chapters ---------- */
.nq-tries{margin:8px 0 0;padding-left:20px;display:grid;gap:14px}
.nq-tries li p{margin:0 0 6px}
.nq-see{font-size:13px;color:var(--ink-2)}
.nq-code{margin:8px 0 4px;padding:10px 12px;border-radius:10px;background:var(--code-bg);border:1px solid var(--line);font:12px/1.55 var(--f-mono);overflow:auto;white-space:pre}
.nq-lang{margin:0;font-size:12px;color:var(--muted)}
.nq-ivl{margin:6px 0 0;padding-left:18px;display:grid;gap:6px}

/* ---------- narrow screens ---------- */
@media (max-width:720px){
  .nq-buckets,.nq-parts{grid-template-columns:repeat(2,minmax(0,1fr))}
  .nq-ctls{padding:10px 12px}
  .nq-cr input{width:100%}
  .nq-c{flex:1 1 100%}
}
@media (prefers-reduced-motion: reduce){
  .nq-doc.fresh{animation:none}
  .nq-m,.nq-doc,.nq-gn,.nq-gauge i,.nq-wires line,.nq-fld,.nq-bk,.nq-item,.nq-chunk,.nq-pt,.nq-pt i,.nq-model-tip{transition:none}
}

/* ---------- MongoDB track (41-nosql-2-mongo.js): the flow, index and shard pictures ---------- */
.mg-flow{display:flex;align-items:flex-start;justify-content:center;gap:14px;padding:18px 16px 22px;min-width:560px}
.mg-flow.piles{flex-wrap:wrap}
.mg-col{flex:1 1 0;min-width:0;max-width:440px;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-sm);transition:box-shadow .3s var(--ease)}
.mg-col>header,.mg-ixl>header,.mg-grid>header,.mg-shard>header,.mg-router>header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line);font-size:13px}
.mg-col>header small,.mg-ixl>header small,.mg-grid>header small,.mg-shard>header small,.mg-router>header small{font:400 11px var(--f-mono);color:var(--muted)}
.mg-col-b{display:grid;gap:6px;padding:10px}
.mg-col-b>.nq-doc{max-width:none;min-width:0}
.mg-col.mg-inline>.mg-col-b{display:flex;flex-wrap:wrap;align-content:flex-start}.mg-col.mg-inline>.mg-col-b>.nq-doc{flex:1 0 100%}   /* name-only chips side by side, the open document across */
.mg-gate{align-self:center;flex:none;margin-top:40px}
.mg-none{margin:4px 0;font:italic 12px var(--f-mono);color:var(--muted)}
.mg-chip{display:flex;flex-wrap:wrap;gap:2px 10px;padding:5px 9px;border:1px solid var(--line);border-radius:8px;background:var(--canvas);font:12px/1.5 var(--f-mono);transition:opacity .3s var(--ease),background-color .3s var(--ease),border-color .3s var(--ease)}
.mg-f{white-space:nowrap}.mg-f i{font-style:normal;color:var(--muted);margin-right:4px}
.ds-stage.lr-fit .mg-f{white-space:normal;min-width:0}   /* a long list in a chip wraps rather than widening the picture (LR2-VIS-001) */
.ds-stage.lr-fit .mg-flow>.mg-gate{grid-auto-flow:row;flex:0 1 auto;max-width:150px}.ds-stage.lr-fit .mg-flow>.mg-gate span{text-align:center;border-radius:10px}   /* a long gate label wraps under its arrow */
/* an index beside its collection: the sorted list scrolls inside its own box and the storage cells are a little
   smaller, so both fit a laptop screen at once (LR2-VIS-001) */
.ds-stage.lr-fit .mg-ix{grid-template-columns:minmax(190px,240px) minmax(0,1fr);gap:12px;padding:8px;min-width:0}
.ds-stage.lr-fit .mg-ixl ol{max-height:calc(100cqh - 76px)}
.ds-stage.lr-fit .mg-grid>div{grid-template-columns:repeat(auto-fill,minmax(25px,1fr));gap:3px;padding:8px}
.ds-stage.lr-fit .mg-cell{height:19px;font-size:10px}
.mg-f.hi{background:var(--hl);border-radius:4px;padding:0 3px}
.mg-f.new{background:var(--good-soft);color:var(--good);border-radius:4px;padding:0 3px}
.mg-chip.cur,.nq-doc.cur{border-color:var(--ref);box-shadow:0 0 0 3px var(--ref-soft)}
.mg-chip.new,.nq-doc.new{border-color:var(--good);background:var(--good-soft)}
.mg-chip.fresh{border-color:var(--good);box-shadow:0 0 0 3px var(--good-soft)}
.mg-chip.fail.cur,.nq-doc.fail.cur{border-color:var(--bad);background:var(--bad-soft);box-shadow:none}
.mg-chip.dim,.nq-doc.dim{opacity:.4}
/* embed or reference */
.mg-model{display:flex;align-items:flex-start;justify-content:center;gap:22px;padding:22px 16px;min-width:560px}
.mg-big{flex:0 1 360px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-sm);font:12.5px/1.6 var(--f-mono);display:grid;gap:4px}
.mg-big>header{font:500 13px var(--f-body);margin-bottom:4px}.mg-big>header b{font-weight:600}
.mg-big.cur{border-color:var(--ref);box-shadow:0 0 0 3px var(--ref-soft)}
.mg-big.fail.cur{border-color:var(--bad);background:var(--bad-soft)}
.mg-nest{display:grid;gap:5px;margin-left:12px;padding-left:10px;border-left:2px solid var(--line)}
.mg-model .mg-gate{margin-top:30px}
.mg-model .mg-col{flex:0 1 320px}
.mg-gauge{flex:0 0 200px;display:grid;gap:6px;align-self:center;font-size:13px;color:var(--muted)}
.mg-gauge b{font:600 22px var(--f-mono);color:var(--ink)}
.mg-gauge i{display:block;height:10px;border-radius:5px;background:var(--raised);overflow:hidden}
.mg-gauge em{display:block;height:100%;background:var(--good);transition:width .5s var(--ease)}
.mg-gauge i.warn em{background:var(--warn)}.mg-gauge i.bad em{background:var(--bad)}
/* index pictures */
.mg-ix{display:grid;grid-template-columns:minmax(220px,300px) minmax(0,1fr);gap:16px;padding:16px;min-width:560px;align-items:start}
.mg-ixl,.mg-grid{border:1px solid var(--line);border-radius:12px;background:var(--surface)}
.mg-ixl ol{list-style:none;margin:0;padding:6px;max-height:330px;overflow:auto;font:11.5px/1.45 var(--f-mono)}
.mg-ixl li{display:flex;justify-content:space-between;gap:8px;padding:1px 6px;border-radius:4px;transition:background-color .3s var(--ease)}
.mg-ixl li i{font-style:normal;color:var(--muted)}
.mg-ixl li.on{background:var(--ref-soft);color:var(--ink);box-shadow:inset 3px 0 0 var(--ref)}
.mg-ixl.none p{padding:10px 12px}
.mg-grid>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(30px,1fr));gap:4px;padding:10px}
.mg-cell{height:24px;display:grid;place-items:center;border-radius:5px;background:var(--raised);font:10.5px var(--f-mono);color:var(--muted);transition:background-color .35s var(--ease),color .35s var(--ease),transform .35s var(--ease)}
.mg-cell.look{background:color-mix(in srgb,var(--warn) 22%,var(--raised));color:var(--ink)}
.mg-cell.hit{background:var(--good);color:var(--on-ref);transform:scale(1.08)}
/* shards */
.mg-shards{display:grid;grid-template-columns:150px repeat(3,minmax(0,1fr));gap:12px;padding:16px;min-width:620px;align-items:start}
.mg-router,.mg-shard{border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-sm);transition:border-color .3s var(--ease),box-shadow .3s var(--ease)}
.mg-router>div,.mg-shard>div{display:flex;flex-wrap:wrap;gap:4px;padding:10px;min-height:44px}
.mg-shard>footer{padding:6px 12px;border-top:1px solid var(--line);font:11px var(--f-mono);color:var(--muted)}
.mg-shard.hot{border-color:var(--bad);box-shadow:0 0 0 3px var(--bad-soft)}
.mg-shard.asked{border-color:var(--ref);box-shadow:0 0 0 3px var(--ref-soft)}
.mg-dot{padding:1px 6px;border-radius:999px;background:var(--raised);font:10.5px/1.6 var(--f-mono);color:var(--ink-2)}
.mg-dot.new{background:var(--ref);color:var(--on-ref)}
@media (prefers-reduced-motion:reduce){.mg-chip,.mg-cell,.mg-ixl li,.mg-shard,.mg-gauge em{transition:none}}

/* ---------- DynamoDB track (41-nosql-3-dynamo.js) ---------- */
.mg-col.cur{border-color:var(--ref);box-shadow:0 0 0 3px var(--ref-soft)}
.mg-col.dim{opacity:.45}
.mg-col.dd-ix{border-style:dashed}
.mg-col.dd-out{border-color:var(--good)}
.mg-chip.look{border-color:var(--warn);background:color-mix(in srgb,var(--warn) 14%,var(--canvas))}
.dd-units .dd-us{display:flex;flex-wrap:wrap;gap:4px;min-height:18px}
.dd-u{width:14px;height:14px;border-radius:4px;background:var(--ref);transition:transform .3s var(--ease)}
.dd-u.w{background:var(--warn)}.dd-u.r{background:var(--good)}
.dd-u.half{clip-path:inset(0 50% 0 0)}
.dd-c.done{background:color-mix(in srgb,var(--warn) 10%,var(--raised))}
.dd-scan{grid-template-columns:minmax(0,1fr)}
.dd-hot{grid-template-columns:repeat(4,minmax(0,1fr))}
.dd-bar{position:relative;display:block;height:8px;margin-bottom:4px;border-radius:4px;background:var(--raised);overflow:hidden}
.dd-bar em{display:block;height:100%;background:var(--good);transition:width .5s var(--ease)}
.dd-bar em.bad{background:var(--bad)}
.dd-bar b{position:absolute;top:0;bottom:0;width:2px;background:var(--ink-2)}
@media (prefers-reduced-motion:reduce){.dd-u,.dd-bar em{transition:none}}
.mg-chip.mg-t{flex-wrap:nowrap;gap:6px;padding:4px 6px;font-size:10.5px;white-space:nowrap}
.mg-t .dd-v{color:var(--ink-2)}.mg-t .dd-v.k{color:var(--ink);font-weight:600}
.dd-legend{margin:10px 16px 0;font:11.5px var(--f-mono);color:var(--muted);text-align:center}
.dd-flow{gap:12px 8px;padding-left:8px;padding-right:8px;flex-wrap:wrap;min-width:0}
.dd-flow>.mg-col{flex:0 1 auto;min-width:max-content;max-width:none}
.dd-flow.dd-p3>.mg-col:not(.dd-out){flex:1 1 30%}
.dd-flow.dd-p2>.mg-col:not(.dd-out){flex:1 1 calc(50% - 10px)}
.dd-flow .mg-gate{margin-top:0}
.dd-flow .mg-col-b{padding:8px}
.dd-flow.dd-row{flex-wrap:nowrap}
.dd-flow.dd-row>.mg-col{min-width:0;flex:0 1 auto}.dd-flow.dd-row .mg-gate{flex:0 1 auto;min-width:0}

/* Redis track: keyspace cards (model) */
.rd-space{display:flex;flex-direction:column;gap:10px;padding:16px}
.rd-client{align-self:flex-start;padding:5px 10px;border:1px dashed var(--line);border-radius:8px;font:12px var(--f-mono);color:var(--muted)}
.rd-keys{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;align-items:start}
.rd-key{border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-sm);overflow:hidden;transition:border-color .3s var(--ease),box-shadow .3s var(--ease),opacity .3s var(--ease)}
.rd-key>header{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;padding:7px 10px;border-bottom:1px solid var(--line);font-size:13px}
.rd-key>header b{flex:1 1 auto;font:600 12.5px var(--f-mono);word-break:break-all}
.rd-key>header .rd-ttl{flex-basis:100%}
.rd-key>div,.rd-key>.rd-str,.rd-key>ol{margin:0;padding:8px 10px}
.rd-key.cur{border-color:var(--ref);box-shadow:0 0 0 3px var(--ref-soft)}
.rd-key.fresh{border-color:var(--good);box-shadow:0 0 0 3px var(--good-soft)}
.rd-key.fail.cur,.rd-key.fail{border-color:var(--bad);background:var(--bad-soft);box-shadow:none}
.rd-key.dim{opacity:.4}
.rd-type{flex:none;padding:1px 7px;border-radius:999px;font:600 10px var(--f-mono);letter-spacing:.03em;text-transform:uppercase;background:var(--raised);color:var(--muted);border:1px solid var(--line)}
.rd-type.t-string{color:var(--ref);border-color:color-mix(in srgb,var(--ref) 40%,transparent);background:var(--ref-soft)}
.rd-type.t-list{color:var(--good);border-color:color-mix(in srgb,var(--good) 40%,transparent);background:var(--good-soft)}
.rd-type.t-hash{color:var(--warn);border-color:color-mix(in srgb,var(--warn) 40%,transparent);background:var(--warn-soft)}
.rd-type.t-zset{color:var(--bad);border-color:color-mix(in srgb,var(--bad) 35%,transparent);background:var(--bad-soft)}
.rd-ttl{flex:none;font:11px var(--f-mono);color:var(--muted)}
.rd-ttl::before{content:'⏱ '}
.rd-ttl.low{color:var(--bad);font-weight:600}
.rd-str{display:block;font:13px/1.5 var(--f-mono);color:var(--ink);word-break:break-all}
.rd-list,.rd-set,.rd-hash{display:flex;flex-wrap:wrap;gap:4px}
.rd-cell,.rd-set>.rd-mem,.rd-f,.rd-more{display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border:1px solid var(--line);border-radius:6px;background:var(--canvas);font:12px/1.4 var(--f-mono);transition:background-color .3s var(--ease),border-color .3s var(--ease)}
.rd-list .rd-cell{border-radius:4px}
.rd-list .rd-cell+.rd-cell{margin-left:-1px}
.rd-set>.rd-mem{border-radius:999px}
.rd-f i{font-style:normal;color:var(--muted)}
.rd-f i::after{content:':'}
.rd-more{color:var(--muted);border-style:dashed}
.rd-z{list-style:none;display:flex;flex-direction:column;gap:3px}
.rd-z li{display:grid;grid-template-columns:18px minmax(0,1fr) auto auto;align-items:center;gap:8px;font:12px/1.5 var(--f-mono)}
.rd-z li b{color:var(--muted);font-weight:600;text-align:right}
.rd-z li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rd-z li i{display:block;height:8px;border-radius:4px;background:var(--ref);opacity:.75;transition:width .4s var(--ease)}
.rd-z li em{font-style:normal;color:var(--muted);min-width:34px;text-align:right}
.rd-cap{margin:0;font-size:12.5px;color:var(--muted)}
.rd-cache{display:flex;flex-direction:column;align-items:stretch;gap:8px;padding:16px}
.rd-cache .rd-space{padding:10px}
.rd-cache .rd-keys{display:flex;flex-wrap:wrap}.rd-cache .rd-key{flex:1 1 200px}
.rd-box{border:1px solid var(--line);border-radius:12px;background:var(--surface);box-shadow:var(--shadow-sm)}
.rd-box>header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:8px 12px;border-bottom:1px solid var(--line);font-size:13px}
.rd-box>header small{font:11px var(--f-mono);color:var(--muted)}
.rd-box>div{display:flex;flex-wrap:wrap;gap:6px;padding:10px;min-height:44px}
.rd-cache>.mg-gate{align-self:center}
.rd-cache>.mg-gate svg{transform:rotate(90deg)}
.rd-membar{display:flex;align-items:center;gap:10px;margin:0 16px 16px;font-size:12.5px}
.rd-membar>span{color:var(--muted)}
.rd-membar>i{flex:1;height:10px;border-radius:5px;background:var(--raised);border:1px solid var(--line);overflow:hidden}
.rd-membar em{display:block;height:100%;background:var(--warn);transition:width .4s var(--ease)}
.rd-membar small{font:11px var(--f-mono);color:var(--muted)}
@media (prefers-reduced-motion:reduce){.rd-key,.rd-cell,.rd-z li i,.rd-membar em{transition:none}}

/* Cassandra track: node colours, token ring, node columns, LSM tree, partition bars */
.cs-ringw .c0,.cs-flow .c0{--c:var(--ref)}.cs-ringw .c1,.cs-flow .c1{--c:var(--good)}.cs-ringw .c2,.cs-flow .c2{--c:var(--kw)}
.cs-ringw .c3,.cs-flow .c3{--c:var(--val-stroke)}.cs-ringw .c4,.cs-flow .c4{--c:var(--bad)}.cs-ringw .c5,.cs-flow .c5{--c:var(--ink-2)}
.cs-ringw{display:flex;align-items:center;justify-content:center;gap:18px;padding:12px 16px;flex-wrap:wrap}
.cs-ring{width:min(100%,400px);height:auto;flex:0 1 400px;overflow:visible}
.cs-track{fill:none;stroke:var(--line);stroke-width:16}
.cs-arc{fill:none;stroke:var(--c);stroke-width:16;opacity:.8;transition:opacity .3s var(--ease)}
.cs-arc.dim{opacity:.25}
.cs-tok{fill:var(--surface);stroke:var(--c);stroke-width:3}
.cs-walk{fill:none;stroke:var(--ink);stroke-width:2.5;stroke-dasharray:5 4;animation:cs-walk 1s linear infinite}
@keyframes cs-walk{to{stroke-dashoffset:-18}}
.cs-key circle{fill:var(--ink-2);stroke:var(--surface);stroke-width:2}
.cs-key line{stroke:var(--line);stroke-width:1}
.cs-key text{font:11px var(--f-mono);fill:var(--ink-2)}
.cs-key.on circle{fill:var(--ref);r:7}
.cs-key.on text{fill:var(--ink);font-weight:600}
.cs-top{font:10px var(--f-mono);fill:var(--muted)}
.cs-leg{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:4px 8px;flex:1 1 170px;max-width:330px;font-size:12.5px}
.cs-leg li{display:grid;grid-template-columns:12px 1fr auto;align-items:center;gap:4px 8px;padding:4px 8px;border-radius:8px;border:1px solid transparent;transition:border-color .3s var(--ease),background-color .3s var(--ease)}
.cs-leg li.h{display:block;grid-column:1/-1;padding:0 8px;color:var(--muted);font-size:11.5px}
.cs-leg li.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 10%,transparent)}
.cs-leg i{width:12px;height:12px;border-radius:3px;background:var(--c)}
.cs-leg span{font:12px var(--f-mono);color:var(--ink-2)}
.cs-leg em{grid-column:2/4;font:normal 11px var(--f-mono);color:var(--muted)}
.cs-flow>.mg-col>header,.cs-lsm>.mg-col>header{flex-wrap:wrap;gap:2px 8px}
.cs-lsm>.mg-col>header b{white-space:nowrap}
.cs-flow>.mg-col>header b{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}
.cs-flow>.mg-col[class*=" c"]>header b::before{content:'';width:10px;height:10px;border-radius:3px;background:var(--c)}
.cs-flow.cs-n3>.mg-col{flex:1 1 30%;min-width:0}
.cs-flow.cs-n4>.mg-col{flex:1 1 22%;min-width:0}
.cs-flow.cs-n5>.mg-col,.cs-flow.cs-n6>.mg-col{flex:1 1 17%;min-width:0}
.cs-flow .mg-chip.mg-t{white-space:normal;flex-wrap:wrap;gap:2px 6px}
.cs-flow .mg-col>header small{white-space:nowrap}
.mg-chip.dead{border-style:dashed;border-color:var(--bad);color:var(--bad)}
.mg-chip.dead .dd-v{color:var(--bad)}
.cs-tables{display:flex;flex-direction:column;gap:6px;padding:8px 0}
.cs-tab h4{margin:6px 16px 0;font-size:13px;font-weight:600}
.cs-tab h4 small{font:400 11px var(--f-mono);color:var(--muted);margin-left:6px}
.cs-tab .mg-flow{padding-top:10px;padding-bottom:10px}
.cs-lsmw{display:flex;flex-direction:column;gap:4px;padding-top:6px}
.cs-logw{display:flex;justify-content:center;padding:10px 16px 0}
.cs-log{flex:0 1 auto;max-width:none}
.cs-log .mg-col-b{display:flex;flex-wrap:wrap;gap:4px}
.cs-lsm>.mg-col{flex:1 1 18%;min-width:0;max-width:220px}
.cs-lsm .mg-chip.mg-t{white-space:normal;flex-wrap:wrap;gap:2px 6px}
.cs-lsm>.mg-col.cs-mem{border-style:dashed;border-color:var(--ref)}
.cs-lsm>.mg-col.cs-mem.dim{border-color:var(--line)}
.mg-col.cs-fp{border-color:var(--warn);box-shadow:0 0 0 3px var(--warn-soft)}
.cs-blooms{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 14px;padding:0 16px 14px}
.cs-bl{display:flex;flex-direction:column;gap:4px;font:11px var(--f-mono);color:var(--muted);transition:opacity .3s var(--ease)}
.cs-bl.dim{opacity:.5}
.cs-bits{display:flex;flex-wrap:wrap;gap:2px;max-width:300px}
.cs-bits i{width:7px;height:12px;border-radius:2px;background:var(--raised);border:1px solid var(--line)}
.cs-bits i.on{background:var(--ink-2);border-color:var(--ink-2)}
.cs-bits i.p{outline:2px solid var(--ref);outline-offset:1px}
.cs-bits i.p:not(.on){background:var(--bad-soft);border-color:var(--bad)}
.cs-parts{display:flex;flex-direction:column;gap:10px;padding:18px 24px}
.cs-pb{display:grid;grid-template-columns:150px 1fr 170px;align-items:center;gap:12px;font-size:12.5px}
.cs-pb>span{font:12px var(--f-mono)}
.cs-pb>small{font:11px var(--f-mono);color:var(--muted);text-align:right}
.cs-pb .dd-bar{height:12px;margin:0}
.cs-lim{margin:4px 0 0;font-size:12px;color:var(--muted)}
@media (max-width:640px){.cs-pb{grid-template-columns:1fr}.cs-pb>small{text-align:left}}
@media (prefers-reduced-motion:reduce){.cs-walk{animation:none}.cs-arc,.cs-bl{transition:none}}

/* Vector track: planes, arrows, layers, charts, quantized vectors, chunks */
.vx-fig{margin:0;padding:14px 16px;display:flex;flex-direction:column;gap:6px;align-items:center}
.vx-fig figcaption{font:12px var(--f-mono);color:var(--muted)}
.vx-pl{width:100%;max-width:640px;height:auto;display:block}
.vx-bg{fill:var(--surface);stroke:var(--line)}
.vx-p{fill:var(--ink-2);opacity:.75;transition:opacity .3s var(--ease)}
.vx-p.k0{fill:var(--ref)}.vx-p.k1{fill:var(--good)}.vx-p.k2{fill:var(--kw)}.vx-p.k3{fill:var(--val-stroke)}.vx-p.k4{fill:var(--bad)}.vx-p.k5{fill:var(--ink-2)}.vx-p.k6{fill:var(--num)}.vx-p.k7{fill:var(--str)}
.vx-p.dim{opacity:.18}
.vx-p.seen{fill:var(--warn);opacity:1}
.vx-p.cat{fill:var(--ref);opacity:.9}
.vx-p.bad{fill:var(--bad);opacity:1}
.vx-p.top{fill:var(--good);opacity:1;stroke:var(--surface);stroke-width:1.5}
.vx-l{stroke:var(--line);stroke-width:1}
.vx-l.on{stroke:var(--warn);stroke-width:1.1;opacity:.7}
.vx-l.new{stroke:var(--good);stroke-width:2}
.vx-path{fill:none;stroke:var(--ref);stroke-width:2.5;stroke-dasharray:6 4;animation:cs-walk 1s linear infinite}
.vx-ring{fill:none;stroke:var(--bad);stroke-width:2}
.vx-q circle{fill:var(--ink);stroke:var(--surface);stroke-width:2}
.vx-q text,.vx-cent text,.vx-t{font:11px var(--f-mono);fill:var(--ink)}
.vx-cent rect{fill:var(--surface);stroke:var(--ink-2);stroke-width:2.5;transition:opacity .3s var(--ease)}
.vx-cent.k0 rect{stroke:var(--ref)}.vx-cent.k1 rect{stroke:var(--good)}.vx-cent.k2 rect{stroke:var(--kw)}.vx-cent.k3 rect{stroke:var(--val-stroke)}.vx-cent.k4 rect{stroke:var(--bad)}.vx-cent.k6 rect{stroke:var(--num)}.vx-cent.k7 rect{stroke:var(--str)}
.vx-cent.on rect{stroke-width:4}
.vx-cent.off{opacity:.35}
.vx-ax{font:11px var(--f-mono);fill:var(--muted)}
.vx-grid{stroke:var(--line);stroke-dasharray:2 4}
.vx-row{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:4px;padding:4px 8px}
.vx-row .vx-fig{padding:8px 4px}
.vx-split{display:flex;flex-direction:column;align-items:stretch;gap:4px;padding:0 16px 14px}
.vx-split .vx-rank{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:6px}
.vx-arw line{stroke:var(--ink-2);stroke-width:2}
.vx-arw circle{fill:var(--ink-2)}
.vx-arw text{font:13px var(--f-mono);fill:var(--ink-2)}
.vx-arw.q line{stroke:var(--ink);stroke-width:3}.vx-arw.q circle{fill:var(--ink)}.vx-arw.q text{fill:var(--ink);font-weight:600}
.vx-arw.top line{stroke:var(--good);stroke-width:3}.vx-arw.top circle{fill:var(--good)}.vx-arw.top text{fill:var(--good);font-weight:600}
.vx-rank{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
.vx-rank li{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:8px;align-items:center;padding:5px 8px;border:1px solid var(--line);border-radius:8px;background:var(--canvas);font:12px var(--f-mono)}
.vx-rank li b{color:var(--muted)}.vx-rank li em{font-style:normal;color:var(--num)}
.vx-rank li.top{border-color:var(--good);background:var(--good-soft)}
.vx-curve{fill:none;stroke-width:2.5}
.vx-curve.hnsw{stroke:var(--ref)}.vx-curve.ivf{stroke:var(--kw)}
.vx-dot circle{stroke:var(--surface);stroke-width:2}.vx-dot.hnsw circle{fill:var(--ref)}.vx-dot.ivf circle{fill:var(--kw)}
.vx-dot text{font:10.5px var(--f-mono);fill:var(--ink-2)}
.vx-leg{display:flex;gap:16px}
.vx-leg span{display:inline-flex;align-items:center;gap:6px}
.vx-leg i{width:12px;height:3px;border-radius:2px}
.vx-leg .hnsw i{background:var(--ref)}.vx-leg .ivf i{background:var(--kw)}
.vx-qz{display:flex;flex-direction:column;gap:14px;padding:20px 24px}
.vx-qrow{display:flex;flex-direction:column;gap:6px}
.vx-qrow>b{font-size:12.5px;font-weight:600}
.vx-vec{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px}
.vx-vec span{display:flex;flex-direction:column;justify-content:flex-end;height:90px;border:1px solid var(--line);border-radius:8px;background:var(--canvas);overflow:hidden;position:relative}
.vx-vec i{display:block;height:var(--h);background:color-mix(in srgb,var(--ref) 55%,transparent);transition:height .5s var(--ease)}
.vx-vec.z i{background:color-mix(in srgb,var(--kw) 55%,transparent)}
.vx-vec em{position:absolute;top:4px;left:0;right:0;text-align:center;font:normal 11px var(--f-mono);color:var(--ink)}
.vx-meter{display:grid;grid-template-columns:140px 1fr 120px;gap:12px;align-items:center;font-size:12.5px}
.vx-meter .dd-bar{height:12px;margin:0}
.vx-meter small{font:11px var(--f-mono);color:var(--muted);text-align:right}
.vx-hy>.mg-col{flex:1 1 30%;min-width:0}
.vx-hy .mg-chip.mg-t,.vx-ck .mg-chip.mg-t{white-space:normal;flex-wrap:wrap}
.vx-ck>.mg-col{flex:1 1 45%;min-width:0;max-width:none}
.vx-ct{flex-basis:100%;font:11.5px/1.45 var(--f-sans, inherit);color:var(--ink-2);white-space:normal}
@media (max-width:640px){.vx-split{grid-template-columns:1fr;padding:0 12px 12px}.vx-meter{grid-template-columns:1fr}.vx-vec span{height:60px}}
@media (prefers-reduced-motion:reduce){.vx-path{animation:none}.vx-vec i,.vx-p{transition:none}}

/* graph databases track (41-nosql-7-graph.js) */
.gr-wrap{display:flex;flex-direction:column;gap:8px;padding:12px 16px 14px}
.gr-g{position:relative;width:100%;min-width:520px}
.gr-g svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.gr-e path{fill:none;stroke:var(--line-2);stroke-width:2;transition:stroke .3s,opacity .3s}
.gr-e polygon{fill:var(--line-2);transition:fill .3s}
.gr-e text{font:16px var(--f-mono);fill:var(--muted);paint-order:stroke;stroke:var(--surface);stroke-width:5px;stroke-linejoin:round}
.gr-e.t-DIRECTED path,.gr-e.t-FOLLOWS path{stroke-dasharray:7 5}
.gr-e.t-DIRECTED path{stroke:color-mix(in srgb,var(--kw) 55%,var(--line-2))}.gr-e.t-DIRECTED polygon{fill:color-mix(in srgb,var(--kw) 55%,var(--line-2))}
.gr-e.dim{opacity:.22}
.gr-e.on path{stroke:var(--ref);stroke-width:3}.gr-e.on polygon{fill:var(--ref)}.gr-e.on text{fill:var(--ref);font-weight:600}
.gr-e.path path{stroke:var(--good);stroke-width:4;stroke-dasharray:10 6;animation:cs-walk 1s linear infinite}.gr-e.path polygon{fill:var(--good)}.gr-e.path text{fill:var(--good);font-weight:600}
.gr-e.cut path{stroke:var(--bad);stroke-dasharray:5 4}
.gr-e.cut.on path{stroke-width:3.5;animation:cs-walk 1s linear infinite}
.gr-e.farm path{stroke:color-mix(in srgb,var(--bad) 45%,var(--line-2))}.gr-e.farm polygon{fill:color-mix(in srgb,var(--bad) 45%,var(--line-2))}
.gr-e.g0 path{stroke:var(--ref);stroke-width:3}.gr-e.g1 path{stroke:var(--kw);stroke-width:3}.gr-e.g2 path{stroke:var(--num);stroke-width:3}.gr-e.g3 path{stroke:var(--good);stroke-width:3}
.gr-e.g0 polygon{fill:var(--ref)}.gr-e.g1 polygon{fill:var(--kw)}.gr-e.g2 polygon{fill:var(--num)}.gr-e.g3 polygon{fill:var(--good)}
.gr-n{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;padding:5px 11px;border:1.5px solid var(--line-2);border-radius:999px;background:var(--surface);color:var(--ink);font-size:13px;font-weight:600;line-height:1.2;transition:background-color .35s var(--ease),border-color .35s,color .35s,opacity .35s,font-size .5s var(--ease),left .5s var(--ease),top .5s var(--ease)}
.gr-n em{margin-left:6px;font:600 11px var(--f-mono);font-style:normal;color:var(--muted)}
.gr-n.k-movie,.gr-n.k-prod,.gr-n.k-id,.gr-n.k-page{border-radius:7px}
.gr-n.k-movie{border-color:color-mix(in srgb,var(--kw) 50%,var(--line-2));background:color-mix(in srgb,var(--kw) 9%,var(--surface))}
.gr-n.k-prod{border-color:color-mix(in srgb,var(--num) 50%,var(--line-2))}
.gr-n.k-id{font:600 11.5px var(--f-mono);border-style:dashed}
.gr-n.k-acct{font:600 11.5px var(--f-mono)}
.gr-n.k-place{font-size:12.5px}
.gr-n.k-star{border-width:2.5px;border-color:var(--warn);font-size:14px}
.gr-n.k-page{font-size:calc(8.5px + 4.5px*var(--s,1));padding:calc(2px + 3px*var(--s,1)) calc(5px + 5px*var(--s,1))}
.gr-n.k-page.farm{border-color:color-mix(in srgb,var(--bad) 50%,var(--line-2))}
.gr-n.dim{opacity:.35}
.gr-n.me{background:var(--ink);color:var(--surface);border-color:var(--ink)}.gr-n.me em{color:inherit;opacity:.75}
.gr-n.h1{background:var(--ref);border-color:var(--ref);color:var(--on-ref)}.gr-n.h1 em{color:inherit;opacity:.8}
.gr-n.h2{background:var(--ref-soft);border-color:var(--ref)}
.gr-n.h3{background:var(--warn-soft);border-color:var(--warn)}
.gr-n.front{background:var(--warn-soft);border-color:var(--warn)}
.gr-n.goal{border-color:var(--good);border-width:2.5px}
.gr-n.top{background:var(--good);border-color:var(--good);color:var(--surface)}.gr-n.top em{color:inherit;opacity:.85}
.gr-n.g0{border-color:var(--ref);border-width:2.5px}.gr-n.g1{border-color:var(--kw);border-width:2.5px}.gr-n.g2{border-color:var(--num);border-width:2.5px}.gr-n.g3{border-color:var(--good);border-width:2.5px}
.gr-n.flag{background:var(--bad-soft)}
.gr-n.capped{border-style:dashed;opacity:.7}
.gr-n.m0{background:color-mix(in srgb,var(--ref) 16%,var(--surface));border-color:var(--ref)}
.gr-n.m1{background:color-mix(in srgb,var(--kw) 16%,var(--surface));border-color:var(--kw)}
.gr-n.m0.me,.gr-n.m1.me{background:var(--ink);color:var(--surface)}
.gr-n.m0.h1,.gr-n.m1.h1,.gr-n.m0.h2,.gr-n.m1.h2{box-shadow:0 0 0 3px color-mix(in srgb,var(--warn) 45%,transparent)}
.gr-m0,.gr-m1{fill:none;stroke:var(--line);stroke-dasharray:3 5}
.gr-cap{font:16px var(--f-mono);fill:var(--muted)}
.gr-fan{fill:var(--line-2);transition:fill .4s}
.gr-fan.on{fill:var(--bad)}
.gr-leg{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:12px;color:var(--ink-2)}
.gr-leg span{display:inline-flex;align-items:center;gap:6px}
.gr-leg i{display:inline-block;width:14px;height:10px;border-radius:999px;border:1.5px solid var(--line-2);background:var(--surface)}
.gr-leg .l-movie i{border-radius:3px;border-color:var(--kw)}
.gr-leg .l-acted i,.gr-leg .l-directed i,.gr-leg .l-follows i,.gr-leg .l-path i,.gr-leg .l-cut i{height:0;border:0;border-top:2.5px solid var(--line-2);border-radius:0;background:none}
.gr-leg .l-directed i{border-top:2.5px dashed var(--kw)}.gr-leg .l-follows i{border-top-style:dashed}
.gr-leg .l-path i{border-top-color:var(--good)}.gr-leg .l-cut i{border-top:2.5px dashed var(--bad)}
.gr-leg .l-me i{background:var(--ink);border-color:var(--ink)}.gr-leg .l-h1 i{background:var(--ref);border-color:var(--ref)}.gr-leg .l-h2 i{background:var(--ref-soft);border-color:var(--ref)}.gr-leg .l-front i{background:var(--warn-soft);border-color:var(--warn)}
.gr-leg .l-m0 i{background:color-mix(in srgb,var(--ref) 16%,var(--surface));border-color:var(--ref)}.gr-leg .l-m1 i{background:color-mix(in srgb,var(--kw) 16%,var(--surface));border-color:var(--kw)}
.gr-rows{display:flex;flex-direction:column;gap:6px}
.gr-rows>b{font-size:12.5px;font-weight:600}
.gr-rows ol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:6px}
.gr-rows li{display:flex;align-items:center;gap:8px;padding:5px 9px;border:1px solid var(--line);border-radius:8px;background:var(--canvas);font:12px var(--f-mono)}
.gr-rows li em{margin-left:auto;font-style:normal;color:var(--num)}
.gr-rows li small{color:var(--muted)}
.gr-rows li.top{border-color:var(--good);background:var(--good-soft)}
.gr-rows li.bad{border-color:var(--bad);background:var(--bad-soft)}
.gr-leg .l-id i{border-radius:3px;border-style:dashed}.gr-leg .l-flag i{background:var(--bad-soft);border-color:var(--bad)}
.gr-fanl{stroke:var(--line);stroke-width:1;transition:stroke .4s}
.gr-fanl.on{stroke:color-mix(in srgb,var(--bad) 35%,transparent)}

/* NoSQL Playground (42a-nosql-play.js) */
.np{display:flex;flex-direction:column;gap:14px}
.np-eng{align-self:flex-start;grid-template-columns:repeat(3,auto)}
.np-eng button{padding:8px 18px}
.np-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:18px;align-items:start}
.np-main{min-width:0;display:flex;flex-direction:column;gap:10px}
.np-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.np-bar .spacer{flex:1}
.np-ex{display:flex;flex-wrap:wrap;gap:6px}
.np-help{margin:0;font-size:12.5px;line-height:1.55;color:var(--ink-2)}
.np-help .nq-model{margin-right:8px;vertical-align:middle}
.spacer~.nq-model .nq-model-tip{left:auto;right:0}
.np-ed{min-height:170px}
.np-out{display:flex;flex-direction:column;gap:10px}
.np-res{border:1px solid var(--line);border-radius:10px;background:var(--surface);overflow:hidden}
.np-res.bad{border-color:var(--bad)}
.np-cmd,.np-reply{margin:0;padding:8px 12px;font:12.5px/1.55 var(--f-mono);white-space:pre-wrap;word-break:break-word}
.np-cmd{background:var(--code-bg);color:var(--ink);border-bottom:1px solid var(--line)}
.np-cmd span{color:var(--muted)}
.np-reply{color:var(--ink-2);max-height:320px;overflow:auto}
.np-res.bad .np-reply{color:var(--bad)}
.np-say{margin:0;padding:8px 12px;font-size:13px;line-height:1.5;color:var(--ink);border-top:1px solid var(--line)}
.np-met{margin:0;padding:6px 12px 10px;display:flex;flex-wrap:wrap;gap:6px}
.np-met span{display:inline-flex;gap:6px;align-items:baseline;padding:3px 9px;border:1px solid var(--line);border-radius:999px;font:12px var(--f-mono);background:var(--canvas)}
.np-met i{font-style:normal;color:var(--muted)}
.np-met .ok{border-color:var(--good);color:var(--good)}
.np-empty,.np-stop{margin:0;font-size:13px;color:var(--muted)}
.np-side{min-width:0;border:1px solid var(--line);border-radius:12px;background:var(--surface);position:sticky;top:64px;max-height:calc(100vh - 80px);overflow:auto}
.np-side>header{display:flex;align-items:baseline;gap:10px;padding:10px 14px;border-bottom:1px solid var(--line)}
.np-side>header b{font-size:13.5px}.np-side>header small{font-size:12px;color:var(--muted)}
.np-state{padding:10px;overflow-x:auto}
.np-flow{flex-wrap:wrap;min-width:0}
.np-flow>.mg-col{flex:1 1 220px;min-width:0;max-width:none}
.np-key{display:flex;flex-wrap:wrap;gap:12px;margin:8px 4px 0;font-size:12px;color:var(--ink-2)}
.np-key span::before{content:'';display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px;border:1.5px solid var(--line-2)}
.np-key .cur::before{border-color:var(--ref);background:var(--ref-soft)}
.np-key .look::before{border-color:var(--warn);background:var(--warn-soft)}
.np-key .fresh::before{border-color:var(--good);background:var(--good-soft)}
@media (max-width:980px){.np-grid{grid-template-columns:1fr}.np-side{position:static;max-height:none}}

/* NoSQL practice (42b-nosql-practice.js) */
.nqp{display:flex;flex-direction:column;gap:16px}
.nqp-lede{margin:0;font-size:14px;line-height:1.55;color:var(--ink-2);max-width:760px}
.nqp-filters{display:flex;flex-wrap:wrap;align-items:center;gap:10px 16px}
.nqp-seg{grid-template-columns:none;grid-auto-flow:column}
.nqp-seg button{padding:6px 12px}
.nqp-seg button[aria-checked="true"]{background:var(--surface);color:var(--ink);box-shadow:var(--shadow-sm),0 0 0 1px var(--line)}
.nqp-only{display:inline-flex;gap:6px;align-items:center;font-size:13px;color:var(--ink-2)}
.nqp-g h2{margin:6px 0 8px;font-size:16px}.nqp-g h2 small{font-weight:400;font-size:12.5px;color:var(--muted);margin-left:6px}
.nqp-list{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:8px}
.nqp-item{width:100%;display:grid;grid-template-columns:30px minmax(0,1fr) auto auto;gap:10px;align-items:center;text-align:left;padding:10px 12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);color:var(--ink);font-size:13.5px}
.nqp-item:hover{border-color:var(--line-2)}
.nqp-item .n{color:var(--muted);font-size:12px}
.nqp-item .s{font-size:12px;color:var(--good)}
.nqp-item.done{border-color:color-mix(in srgb,var(--good) 45%,var(--line))}
.e{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:600;border:1px solid var(--line);color:var(--ink-2)}
.e.e-mongo{border-color:color-mix(in srgb,var(--good) 50%,var(--line))}.e.e-redis{border-color:color-mix(in srgb,var(--bad) 50%,var(--line))}.e.e-ddb{border-color:color-mix(in srgb,var(--kw) 50%,var(--line))}
.nqp-none{color:var(--muted)}
.nqp-page{display:grid;grid-template-columns:minmax(280px,360px) minmax(0,1fr);gap:22px;align-items:start;padding-top:16px}
.nqp-brief{display:flex;flex-direction:column;gap:12px;position:sticky;top:64px;max-height:calc(100vh - 80px);overflow:auto;padding-right:4px}
.nqp-brief h1{margin:0;font-size:22px;line-height:1.25}
.nqp-meta{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:0;font-size:12.5px;color:var(--muted)}
.nqp-meta .lv{text-transform:capitalize;font-weight:600}.nqp-meta .lv-easy{color:var(--good)}.nqp-meta .lv-medium{color:var(--warn)}.nqp-meta .lv-hard{color:var(--bad)}
.nqp-meta .ok{color:var(--good);font-weight:600}
.nqp-prompt{margin:0;font-size:14.5px;line-height:1.6;color:var(--ink)}
.nqp-rule{margin:0;padding:8px 10px;border-left:3px solid var(--warn);background:var(--warn-soft);font-size:13px;border-radius:4px}
.nqp-how{margin:0;font-size:12.5px;line-height:1.5;color:var(--muted)}
.nqp-hints{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.nqp-hints p{margin:0;font-size:13px;line-height:1.5}
.nqp-ans{font-size:13px;line-height:1.5}.nqp-ans p{margin:6px 0 0}
.nqp-les ul{margin:4px 0 0;padding-left:18px;font-size:13px}
.nqp-work{min-width:0;display:flex;flex-direction:column;gap:10px}
.nqp-note{margin:0;font-size:12px;color:var(--muted)}
.nqp-v{padding:10px 12px;border-radius:10px;border:1px solid var(--line);font-size:13.5px;line-height:1.5}
.nqp-v.ok{border-color:var(--good);background:var(--good-soft)}
.nqp-v.bad{border-color:var(--bad);background:var(--bad-soft)}
.nqp-v details{margin-top:8px}.nqp-v summary{cursor:pointer;font-size:13px}
.nqp-cmp{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px}
.nqp-cmp pre{margin:4px 0 0;padding:8px;border-radius:8px;background:var(--surface);font:12px/1.5 var(--f-mono);white-space:pre-wrap;max-height:260px;overflow:auto}
.nqp-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}
.nqp-side{position:static;max-height:none}
@media (max-width:1100px){.nqp-split{grid-template-columns:1fr}}
@media (max-width:900px){.nqp-page{grid-template-columns:1fr}.nqp-brief{position:static;max-height:none}.nqp-cmp{grid-template-columns:1fr}}
`);
export {
  DB_CHAPTER,
  DB_MACHINES,
  DB_RIGS,
  dbBump,
  dbHero,
  dbHome,
  dbMachine,
  dbMorph,
  dbStreak,
  dbThumb,
  nqBars,
  nqDwell,
  nqEsc,
  nqFmt,
  nqPackets,
  nqPara,
  nqPlayer,
  nqTry
};
