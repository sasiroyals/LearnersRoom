/* 12-parts.js: the kinds of part a System Design board can hold: each kind's name, its picture (a rig glyph,
   17-rig.js) and, for the live-traffic playground (13-play.js), the requests a second one part serves, the time it
   adds and its monthly cost. The AI System Design files add their parts (GPU model server, vector store, ...) when they
   load (70-aisd-*.js), so the tables live here, below everything that reads or extends them. */
export const SD_KIND = {dns:'DNS server', client:'client', lb:'load balancer', gateway:'API gateway', service:'service', cache:'cache', db:'database', queue:'queue', store:'object storage', cdn:'CDN', worker:'worker', search:'search index', ext:'external', stream:'stream'};
/* Lesson canvases use the same flat parts as the home page's live system (17-rig.js): one rig glyph per kind,
   its name underneath. */
export const SD_RIG = {client:'client', dns:'dns', lb:'lb', gateway:'gateway', service:'app', worker:'worker', cache:'cache', db:'sql', queue:'queue', stream:'kafka', store:'blob', cdn:'cdn', search:'search', ext:'ext'};
export const PL_CAP = {client:1e9, ext:1e9, cdn:1e6, lb:50000, gateway:20000, service:3000, worker:1000, cache:80000, db:4000, queue:20000, stream:50000, store:5000, search:3000, dns:50000};
export const PL_MS  = {client:0, ext:60, cdn:1, lb:1, gateway:1, service:2, worker:5, cache:1, db:5, queue:3, stream:3, store:30, search:20, dns:2};
export const PL_COST = {client:0, ext:0, cdn:400, lb:200, gateway:150, service:120, worker:120, cache:300, db:900, queue:150, stream:400, store:100, search:600, dns:100};
