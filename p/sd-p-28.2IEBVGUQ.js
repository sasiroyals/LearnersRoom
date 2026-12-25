import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow
} from "./c.3Y4KLDJP.js";
import "./c.FO75J3R7.js";
import "./c.3MQN5EK5.js";
import {
  SD_PROBLEMS
} from "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.heavy.28.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "video-streaming": { "walk": { "req": { "intro": "This is a video platform where anyone can upload and anyone can watch. There are two very different systems: a slow, heavy pipeline that turns uploads into streamable files, and a fast, read-heavy path that serves them. Say that early.", "questions": [{ "q": "How big are uploads?", "a": "Up to tens of GB; average about 1 GB raw." }, { "q": "How fast must a video be ready after upload?", "a": "Minutes are fine; show `processing` meanwhile." }, { "q": "Which devices and connections?", "a": "Everything from phones on 3G to 4K TVs, so quality must adapt." }, { "q": "Live streaming?", "a": "Out of scope; uploaded videos only." }, { "q": "How many uploads and views?", "a": "About 1 million uploads and 5 billion views a day." }], "functional": ["Creators can upload videos.", "Viewers can watch (stream) videos.", "Viewers can see video details such as title and description."], "nfr": [{ "need": "Huge uploads", "target": "Tens of GB, resumable", "drives": "Multipart upload straight to object storage with presigned URLs." }, { "need": "Fast start", "target": "Playback starts in under 2 seconds", "drives": "Short segments (2 to 6 s) served from a CDN close to the viewer." }, { "need": "No stalling", "target": "Quality adapts to the connection", "drives": "Adaptive bitrate (HLS or DASH): each video in several qualities, and the player switches between them." }, { "need": "Availability", "target": "99.99% for watching; processing can lag", "drives": "Watching only needs the CDN and storage; the processing pipeline can fall behind without viewers noticing." }, { "need": "Cost", "target": "Serving bandwidth is the biggest bill", "drives": "CDN caching, efficient codecs, and fewer qualities for rarely watched videos." }], "out": ["Live streaming.", "Recommendations and comments.", "Copyright detection, beyond a mention."], "capacity": [{ "q": "How much raw video arrives a day?", "calc": "1,000,000 uploads × 1 GB = 1 PB (petabyte) a day.", "result": "About 1 PB of raw uploads a day." }, { "q": "How much after transcoding?", "calc": "About 6 qualities (240p to 4K). Together they are roughly 1.5 times the raw size.\n1 PB × 1.5 = 1.5 PB a day.", "result": "About 1.5 PB a day of segments: object storage, with old raw files moved to cheaper storage." }, { "q": "How much bandwidth do viewers use?", "calc": "17 million people watching at once (worked out below) × 3 Mbit/s average quality.\n17,000,000 × 3 Mbit/s = 51 million Mbit/s = about 51 Tbit/s.", "result": "Around 50 terabits a second. Only a large CDN can serve that." }, { "q": "How many segment requests per second?", "calc": "5 billion views × 5 minutes = 25 billion minutes watched a day.\n25 B ÷ 1,440 minutes in a day ≈ 17 million people watching at any moment.\nEach fetches a 4-second segment every 4 seconds: 17 M ÷ 4 ≈ 4 million requests a second.", "result": "Millions of segment requests a second, almost all answered by the CDN." }, { "q": "How many transcoding machines?", "calc": "1 M uploads × 10 minutes average = 10 M minutes of video a day.\nTranscoding all qualities takes about 2 CPU-minutes per video minute: 20 M CPU-minutes ÷ 1,440 ≈ 14,000 CPUs busy all day.", "result": "About 14,000 CPU cores, run as a pool of workers fed by a queue, each video split into chunks so they work in parallel." }], "numbers": ["Storage grows by over a petabyte a day and bandwidth is tens of terabits a second: this is a storage and CDN problem more than a server problem.", "Processing is heavy but can be slow; watching is light but must be fast. Keep them separate."] }, "entities": [{ "name": "Video", "field": [{ "name": "id", "type": "text, primary key", "note": "Short random ID used in URLs." }, { "name": "owner_id", "type": "bigint", "note": "" }, { "name": "title, description", "type": "text", "note": "" }, { "name": "status", "type": "enum: uploading, processing, ready, failed", "note": "Shown to the creator." }, { "name": "duration_s", "type": "int", "note": "" }, { "name": "manifest_url", "type": "text", "note": "The HLS/DASH master playlist on the CDN." }] }, { "name": "Segment", "why": "Not a database row in practice: files in object storage, listed in the manifest.", "field": [{ "name": "path", "type": "`/v/{id}/{quality}/{index}.m4s`", "note": "For example `/v/x7k/720p/0042.m4s`." }, { "name": "quality", "type": "enum: 240p … 2160p", "note": "Each with its own bitrate." }, { "name": "duration", "type": "2 to 6 s", "note": "Short segments let the player switch quality quickly." }] }, { "name": "Upload", "field": [{ "name": "video_id", "type": "text", "note": "" }, { "name": "upload_id", "type": "text", "note": "The object storage multipart upload ID." }, { "name": "parts_done", "type": "list of int", "note": "Lets the client resume after a drop." }] }], "store": { "pick": "Object storage (S3) for raw files and segments, a CDN in front, PostgreSQL or DynamoDB for metadata", "why": "Petabytes of immutable files belong in object storage; a CDN serves them from near the viewer. Metadata is small and read by video ID, cached heavily.", "code": "# master manifest (HLS), served from the CDN\n#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360\n360p/index.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720\n720p/index.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=5000000,RESOLUTION=1920x1080\n1080p/index.m3u8" }, "api": [{ "method": "POST", "path": "/v1/videos", "auth": "Signed-in creator.", "body": '{ "title": "Climbing in Wales", "size": 4294967296 }', "returns": "201 Created", "response": '{\n  "video_id": "x7k",\n  "upload": { "part_size": 104857600, "part_urls": ["https://s3…part=1&sig=…", "…"] }\n}', "errors": [{ "code": "413", "when": "Larger than the size limit." }, { "code": "429", "when": "Too many uploads today." }], "note": "Returns presigned URLs for each 100 MB part. The client uploads parts in parallel and can resume missing ones." }, { "method": "POST", "path": "/v1/videos/{id}/complete", "auth": "The creator.", "returns": "202 Accepted", "response": '{ "status": "processing" }', "note": "Finishes the multipart upload and queues the transcoding job." }, { "method": "GET", "path": "/v1/videos/{id}", "auth": "Anyone (or members, for private videos).", "returns": "200 OK", "response": '{\n  "id": "x7k", "title": "Climbing in Wales", "status": "ready",\n  "manifest_url": "https://cdn.example.com/v/x7k/master.m3u8"\n}', "errors": [{ "code": "404", "when": "No such video, or it is private." }], "note": "The player then fetches the manifest and segments from the CDN, not from our API." }], "hld": [{ "title": "Upload straight to storage", "text": ["The **video service** creates a record and returns presigned URLs. The client uploads parts directly to **raw storage**, which emits an event on completion."], "sim": "upload" }, { "title": "Process into segments and qualities", "text": ["A pipeline splits the video into short segments and transcodes each one at several qualities in parallel, then writes a **manifest**. Once done, the status becomes `ready`."], "sim": "transcode" }, { "title": "Stream through a CDN", "text": ["The player reads the manifest and fetches segments from a **CDN**, switching quality segment by segment. This is adaptive bitrate streaming (HLS or DASH)."], "sim": "watch" }], "deep": [{ "q": "How do you play smoothly on a bad connection?", "option": [{ "grade": "Weak", "name": "Download one MP4 file", "text": "The viewer must download at one fixed quality. On a slow network it stalls; seeking ahead means waiting for bytes in between." }, { "grade": "Strong", "name": "Adaptive bitrate streaming", "text": "Short segments at several qualities plus a manifest. The player measures throughput and picks the quality for each next segment, so it degrades gracefully instead of stalling. Seeking jumps straight to the right segment.", "sim": "watch" }] }, { "q": "How do you process a long video quickly?", "option": [{ "grade": "Weak", "name": "One machine transcodes the whole file", "text": "A two-hour film at five qualities takes hours, and if the machine dies the work starts again." }, { "grade": "Strong", "name": "Split, then transcode segments in parallel", "text": "Split at keyframes into segments, queue one job per segment per quality, and run them across many workers. A workflow engine (a DAG) tracks progress and retries failed jobs. A two-hour film is ready in minutes.", "sim": "transcode" }] }, { "q": "How do you handle uploads of tens of gigabytes?", "option": [{ "grade": "Good", "name": "Presigned URL for the whole file", "text": "Bytes skip our servers, but one failure means restarting a 50 GB upload." }, { "grade": "Strong", "name": "Multipart, resumable upload", "text": "Split the file into parts, upload them in parallel with presigned URLs, and track which parts are done. Resume after failures by sending only missing parts. Start transcoding the first parts before the last ones arrive to cut time to publish.", "sim": "upload" }] }, { "q": "How do you keep serving costs down?", "option": [{ "grade": "Strong", "name": "Cache hot, store cold cheaply", "text": "Popular videos live in CDN caches near viewers. Rarely watched videos can be served from fewer locations and even transcoded on demand for uncommon qualities, and old raw files move to cheaper archive storage." }] }], "tradeoffs": [{ "choice": "Delivery format", "pick": "Adaptive bitrate (HLS or DASH) in short segments", "over": "One MP4 file per video", "why": "The player picks the quality per segment, so playback adapts instead of stalling, and seeking is fast. The cost: many files per video and a transcoding step." }, { "choice": "Transcoding a long video", "pick": "Split into chunks, transcode in parallel, stitch the manifest", "over": "One worker per video", "why": "A 2-hour film is ready in minutes rather than hours. The cost: a coordinator to track the chunks." }, { "choice": "Which qualities to make", "pick": "All qualities for popular videos, fewer for the long tail", "over": "Every quality for every upload", "why": "Most uploads get few views; creating 4K for them wastes CPU and storage. Missing qualities can be made later if a video becomes popular." }], "say": { "lines": ["Uploads can be tens of gigabytes and must be resumable. Playback must start fast and adapt to the viewer's network, which points to segmented, adaptive streaming.", "After upload, a pipeline splits the video into segments and transcodes each at several qualities in parallel. The player streams segments from a CDN, choosing quality as it goes."], "traps": ["Uploading or streaming video through the application servers.", "Treating a video as one file instead of segments at multiple qualities.", "Leaving out the CDN, which carries almost all of the traffic.", "Spending the time on recommendations, which were out of scope."], "follow": [{ "q": "How would you show view counts?", "a": "Send view events to a stream and count them asynchronously, with an approximate count shown in the meantime. Never update a database row on every view." }, { "q": "What changes for live streaming?", "a": "Segments are produced in real time from an incoming stream, with a manifest that keeps growing. Latency now matters, so segments get shorter (one or two seconds) and the CDN fetches them as soon as they exist." }], "strong": [{ "weak": "Viewers download the video from our servers.", "strong": "Videos are cut into 4-second segments in about six qualities, listed in an HLS manifest. The player fetches segments from a CDN near the viewer and switches quality per segment based on its measured bandwidth." }, { "weak": "We transcode the video after upload.", "strong": "The upload lands in S3, an event queues a job, and the video is split into chunks that hundreds of workers transcode in parallel. That is about 14,000 CPU cores a day at our upload volume." }] } }, "sim": [{ "id": "live", "title": "Video streaming, live", "live": "video-streaming", "intro": "Lea uploads a film, and a million people want to see it on phones, trains and large screens. There are two problems here: getting the film ready, and getting it to them. Both have the same answer.", "outro": "Cut it into pieces. Machines share the pieces, players choose among them, and cities keep them. Now operate it.", "step": [{ "from": "creator", "to": "raw", "msg": "A short clip", "kind": "how it works", "t": "One machine makes four qualities", "say": "Lea uploads a clip of five minutes. A machine works through it once for each of **four qualities**, from a small picture for a weak line to a sharp one. After twenty minutes people can watch.", "idea": "One film goes in, several come out, so that everyone finds one that fits.", "set": { "min": 5 }, "panel": "one" }, { "from": "creator", "to": "raw", "msg": "A film", "kind": "problem", "t": "An hour of film takes four hours", "say": "Now she uploads a film of an hour. The machine needs an hour for each quality. Her film can be seen after **four hours**. More machines would hardly help, because there are only four jobs.", "idea": "A job that cannot be shared is as slow as one machine.", "set": { "min": 60 }, "panel": "cut" }, { "from": "creator", "to": "raw", "msg": "Cut it", "kind": "solution", "t": "Cut the film into pieces", "say": "Cut it into pieces of **ten seconds**. That makes 1,440 small jobs, and a hundred machines take one after the other. At the end the pieces are put in order. The film is ready in about three minutes.", "idea": "Make the work small enough to share, and time shrinks with every machine.", "set": { "split": 1, "wk": 100 }, "panel": "cut" }, { "from": "creator", "to": "raw", "msg": "One dies", "kind": "insight", "t": "A broken machine costs ten seconds", "say": "A machine dies while it works. Its piece goes back into the line and the next free machine takes it. A few seconds of work are lost. With a whole film it would have been the better part of an hour.", "idea": "Small pieces also make failures small.", "set": { "crash": 1 }, "panel": "crash" }, { "from": "creator", "to": "raw", "msg": "On a train", "kind": "problem", "t": "The picture stands still", "say": "Sam watches on a train and gets **one file** in the best quality. In a tunnel his line drops to a third of what the film needs. The player has shown all it had, and the picture freezes.", "idea": "A line changes all the time. A fixed quality fits only one moment.", "set": { "crash": 0, "play": "one", "train": 1, "rps": 100 }, "panel": "play" }, { "from": "creator", "to": "raw", "msg": "Pieces that fit", "kind": "solution", "t": "The player chooses, piece by piece", "say": "The pieces are there anyway, in four qualities. Before each one the player asks: how fast was the last one? In the tunnel it takes **smaller** ones and goes on playing. After the tunnel it is sharp again.", "idea": "Let the one who feels the line decide.", "set": { "play": "adapt" }, "panel": "play" }, { "from": "creator", "to": "raw", "msg": "How long?", "kind": "trade-off", "t": "Short or long pieces", "say": "With pieces of 2 seconds the film starts at once and the player reacts quickly, but it asks all the time. With 20 seconds it asks rarely, and is **too slow** when the tunnel comes. Six seconds are a good middle.", "idea": "Small pieces react faster and cost more questions. That is always so.", "panel": "seg" }, { "from": "creator", "to": "raw", "msg": "A million", "kind": "problem", "t": "A million people watch", "say": "The film is a success, and **a million** people watch it at the same moment. Together they need a few terabits every second. The line of your storage carries four hundred gigabits.", "idea": "You are not short of machines. You are short of road.", "set": { "train": 0, "rps": 1e6 }, "panel": "net" }, { "from": "creator", "to": "raw", "msg": "Close by", "kind": "solution", "t": "Keep the pieces in every city", "say": "A **CDN** keeps pieces in two hundred cities. Nearly all viewers find theirs there, and only a few pieces are fetched from you. Pieces are ordinary small files, so any CDN can do it.", "idea": "They all want the same thing. So put it where they are.", "set": { "cdn": 1 }, "panel": "net" }, { "from": "creator", "to": "raw", "msg": "Eight o’clock", "kind": "insight", "t": "A new episode at eight", "say": "At eight o'clock the new episode starts, and no city has it yet. Everybody asks at once. In each city the **first** question fetches the piece, and the others wait a moment for that answer.", "idea": "When everyone asks at once, ask once for everyone.", "panel": "wave" }, { "from": "creator", "to": "raw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "An upload is cut, a hundred machines make the pieces, storage keeps them, cities hold them, and players choose. If a machine dies or a tunnel comes, nobody notices.", "idea": "Pieces are the whole idea: shared, chosen, kept and replaced one by one.", "panel": "sum" }] }, { "id": "upload", "title": "Upload a video", "intro": "A creator uploads a 4 GB video. Watch how it goes straight to storage in parts.", "outro": "The creator's upload never touched our API servers. Our service only handed out URLs and recorded the video's status.", "step": [{ "from": "creator", "to": "gw", "msg": "POST /videos", "talk": "I want to upload `Kayak trip`, 4 GB.", "say": "The app sends the title, file size and a description. No video bytes yet.", "code": '{ "title": "Kayak trip", "size": 4294967296 }' }, { "from": "gw", "to": "video", "msg": "route", "talk": "New video. Video service.", "say": "The gateway passes the request to the video service." }, { "from": "video", "to": "db", "msg": "INSERT video (uploading)", "talk": "Recording video v9 as uploading.", "say": "A row is created with status `uploading`.", "data": { "db": "v9: uploading" } }, { "from": "video", "to": "gw", "msg": "multipart upload URLs", "talk": "Here are 40 upload links, one per 100 MB part.", "say": "The service starts a multipart upload in object storage and signs a URL for each 100 MB part." }, { "from": "gw", "to": "creator", "msg": "40 part URLs", "talk": "Send each part to its link.", "say": "The app now has somewhere to send each part." }, { "from": "creator", "to": "raw", "msg": "PUT parts 1-40", "talk": "Uploading 40 parts straight to storage.", "say": "Parts go directly to storage, a few at a time. If the connection drops, only unfinished parts are re-sent.", "data": { "raw": "v9.mp4 (4 GB)" }, "ask": { "q": "Where do the 4 GB go?", "options": ["Through our API servers", "Straight to object storage"], "answer": 1, "why": "Presigned part URLs let the app upload directly to storage, so our servers never carry video bytes." }, "wait": "a few minutes while 40 parts upload" }, { "from": "raw", "to": "queue", "msg": "upload complete: v9", "talk": "All 40 parts are here. Starting the processing jobs.", "say": "When the last part lands, storage emits an event, which creates processing jobs on the queue.", "data": { "queue": "job: split v9" } }] }, { "id": "transcode", "title": "Process the video", "intro": "The raw file is one big file in one format. Viewers need many small pieces at many qualities.", "outro": "The video is now a set of short segments at five qualities, plus a manifest that lists them. That is what makes adaptive streaming possible.", "data": { "raw": "v9.mp4 (4 GB)", "db": "v9: uploading" }, "step": [{ "from": "queue", "to": "workers", "msg": "job: split v9", "talk": "Splitting v9 into 4-second pieces.", "say": "The first job splits the raw video into 4-second segments at keyframes. Each segment can now be processed independently." }, { "from": "workers", "to": "queue", "msg": "900 segments x 5 qualities", "talk": "900 pieces times 5 qualities: 4,500 small jobs.", "say": "One job is queued for each segment at each output quality: 4,500 small jobs that thousands of machines can run in parallel.", "data": { "queue": "4,500 jobs waiting" }, "ask": { "q": "Why split the video into pieces before transcoding?", "options": ["So thousands of machines can work at once", "To save storage space"], "answer": 0, "why": "Each piece is an independent job, so a two-hour film is processed in parallel in minutes instead of hours on one machine." } }, { "from": "queue", "to": "workers", "msg": "job: segment 17 @ 720p", "talk": "Here is a job: piece 17 at 720p.", "say": "Workers pull jobs. This one turns segment 17 into 720p H.264." }, { "from": "workers", "to": "processed", "msg": "PUT v9/720p/seg17.ts", "talk": "Piece 17 at 720p is done.", "say": "The finished segment is stored. Others land alongside it at 240p, 480p, 1080p and 4K.", "data": { "processed": "v9/720p/seg17.ts …" } }, { "from": "workers", "to": "workers", "msg": "all segments done", "talk": "Every piece is done. Writing the playlists.", "say": "A coordinator tracks which jobs are complete, like a small workflow (a DAG). When all are done, it writes the manifests.", "wait": "a few minutes of transcoding in parallel" }, { "from": "workers", "to": "processed", "msg": "PUT manifest.m3u8", "talk": "Playlist saved: it lists every piece at every quality.", "say": "A manifest file lists every segment for every quality, so a player knows what to fetch.", "code": "#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=800000,RESOLUTION=640x360\n360p/index.m3u8\n#EXT-X-STREAM-INF:BANDWIDTH=2800000,RESOLUTION=1280x720\n720p/index.m3u8", "data": { "processed": "v9: 4,500 segments\n+ manifest.m3u8" } }, { "from": "workers", "to": "video", "msg": "v9 ready", "talk": "Video service, v9 is ready.", "say": "The workflow tells the video service the video is ready." }, { "from": "video", "to": "db", "msg": "status = ready", "talk": "v9 is ready to watch.", "say": "The video now shows up for viewers.", "data": { "db": "v9: ready" } }] }, { "id": "watch", "title": "Watch a video", "intro": "A viewer on a phone presses play.", "outro": "After the first two small requests, everything came from the CDN. The player kept choosing the best quality its connection could handle, so the video never stalled.", "data": { "viewer": "quality: —" }, "step": [{ "from": "viewer", "to": "gw", "msg": "GET /videos/v9", "talk": "Play v9, please.", "say": "The player asks for the video's details." }, { "from": "gw", "to": "video", "msg": "route", "talk": "Video service, someone wants v9.", "say": "To the video service." }, { "from": "video", "to": "db", "msg": "SELECT v9", "talk": "Details for v9?", "say": "Read the metadata (cached for popular videos)." }, { "from": "video", "to": "gw", "msg": "title + manifest URL", "talk": "Here is the title and the playlist link.", "say": "The response includes the CDN address of the manifest." }, { "from": "gw", "to": "viewer", "msg": "manifest URL", "talk": "Here is where to stream from.", "say": "The player has what it needs." }, { "from": "viewer", "to": "cdn", "msg": "GET manifest.m3u8", "talk": "Nearest CDN, give me the playlist.", "say": "It downloads the manifest from the nearest CDN server." }, { "from": "viewer", "to": "cdn", "msg": "GET 480p/seg1.ts", "talk": "Starting with piece 1 at 480p.", "say": "It starts with a medium quality so playback begins quickly.", "data": { "viewer": "quality: 480p" } }, { "from": "cdn", "to": "processed", "msg": "miss: fetch seg1", "talk": "I do not have piece 1 yet. Fetching it once and keeping it.", "say": "If this CDN server has never served this segment, it fetches it once from storage and keeps it. For a popular video this almost never happens.", "data": { "cdn": "v9/480p/seg1 cached" } }, { "from": "viewer", "to": "viewer", "msg": "fast network: switch to 1080p", "talk": "That arrived quickly. I can afford 1080p.", "say": "The player measures how fast segments arrive. Bandwidth is good, so the next segments are requested at 1080p.", "data": { "viewer": "quality: 1080p" }, "ask": { "q": "The network is fast. What does the player do?", "options": ["Keep 480p to be safe", "Switch up to 1080p for the next piece"], "answer": 1, "why": "Adaptive streaming picks a quality for every piece. Fast network, higher quality; tunnel, lower quality." } }, { "from": "viewer", "to": "cdn", "msg": "GET 1080p/seg2.ts", "talk": "Piece 2 at 1080p, please.", "say": "Higher quality from the next segment on. If the train enters a tunnel, it drops back down, segment by segment." }] }, { "id": "crash", "title": "A transcoder dies mid-video", "intro": "A transcoder is halfway through converting a two-hour film when its machine is reclaimed. Does the creator have to upload again?", "outro": "No. The raw upload was untouched in storage, the job reappeared in the queue, and the new worker skipped the segments already finished. The video went live a few minutes later than planned.", "data": { "queue": "job: film-88 (taken)", "processed": "film-88: 610 of 1,200 segments" }, "step": [{ "from": "workers", "to": "workers", "msg": "machine reclaimed", "talk": "…", "say": "The **transcoder** handling film-88 disappears mid-job.", "down": ["workers"] }, { "from": "queue", "to": "queue", "msg": "no heartbeat for 2 min → job visible again", "talk": "Nobody is working on film-88. Back in line.", "say": "The **job queue** gives the job back because its worker stopped checking in.", "data": { "queue": "job: film-88 (waiting)" } }, { "from": "queue", "to": "workers", "msg": "film-88", "talk": "Your turn.", "say": "Another transcoder takes it.", "up": ["workers"] }, { "from": "workers", "to": "processed", "msg": "which segments exist?", "talk": "What's already done?", "say": "It checks which segments are already in **video segments**.", "ask": { "q": "Why can the new worker skip finished segments?", "options": ["The video was cut into independent segments, and each finished one was saved", "It guesses", "It cannot"], "answer": 0, "why": "Splitting work into small, saved pieces turns a crash into lost minutes instead of lost hours." } }, { "from": "workers", "to": "raw", "msg": "read source from segment 611", "talk": "Start from segment 611.", "say": "The raw upload is still in **raw uploads**; nothing is needed from the creator." }, { "from": "workers", "to": "processed", "msg": "segments 611-1,200", "talk": "Writing the rest.", "say": "The remaining segments are produced.", "data": { "processed": "film-88: 1,200 of 1,200 segments" } }, { "from": "workers", "to": "video", "msg": "film-88 ready", "talk": "All renditions ready.", "say": "The **video service** marks the film as ready to watch." }] }], "arch": { "solves": "Creators upload straight to raw storage, a queue feeds **transcoders** that cut the video into short segments at several qualities, and viewers stream those segments from a **CDN**. Heavy processing happens once, offline, and playback never touches our servers.", "takeaways": ["Two very different paths: a **heavy upload-and-process pipeline** and a **light, cached playback path**.", "Adaptive bitrate streaming: short segments at several qualities, chosen by the player as the network changes.", "Upload directly to object storage with multipart uploads; never through app servers.", "The CDN carries almost all the traffic; storage and servers only handle misses and metadata."], "risk": [{ "node": "workers", "kind": "bottleneck", "what": "Transcoding a long video into many qualities takes far longer than uploading it.", "then": "Split the video into chunks and transcode them **in parallel** across many workers, then stitch the playlists." }, { "node": "cdn", "kind": "bottleneck", "what": "Viewers worldwide pull terabytes of video segments every second.", "then": "Serve segments from CDN edges close to viewers; only cache misses reach our storage." }, { "node": "workers", "kind": "failure", "what": "A transcoder crashes halfway through a video.", "then": "Each chunk is a separate job on the queue; the unfinished one is retried, and the video goes live only when every quality is ready." }, { "node": "cdn", "kind": "failure", "what": "A CDN edge has a problem in one region.", "then": "Players fall back to another edge or CDN provider; adaptive bitrate drops to a lower quality instead of stopping." }] }, "play": { "intro": "You run a video site. Nearly every request is a player fetching the next few seconds of video, which the CDN serves from near the viewer. A few are video pages and upload starts. Push the traffic, then switch the CDN off and see what reaches your storage.", "rps": 2e4, "flow": [{ "name": "Play the next segment", "share": 0.97, "path": ["viewer", "cdn", "processed"], "cache": "cdn", "hit": 0.98 }, { "name": "Open a video page", "share": 0.025, "path": ["viewer", "gw", "video", "db"] }, { "name": "Start an upload", "share": 5e-3, "path": ["creator", "gw", "video", "db"] }], "node": [{ "id": "cdn", "n": 1, "cap": 5e5, "ms": 5, "cost": 4e3 }, { "id": "processed", "n": 1, "cap": 2e4, "ms": 30, "cost": 500 }, { "id": "gw", "n": 1, "cap": 2e4 }, { "id": "video", "n": 1, "cap": 1200 }, { "id": "db", "n": 1, "cap": 6e3 }], "goal": [{ "text": "Serve **100,000** requests a second with p95 under **150 ms**.", "rps": 1e5, "p95": 150, "err": 1 }, { "text": "Switch the **CDN off** and push **video segments storage** past 100%.", "cache": false, "overload": "processed", "hold": 2, "win": "Without a CDN every viewer pulls from our storage in one region: slow for far-away viewers and very expensive. The CDN serves 98% from nearby." }, { "text": "A viral night: **180,000** a second with under **1%** errors.", "rps": 18e4, "err": 1 }, { "text": "At **100,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e5, "killed": true, "err": 1 }] } } });

// src/js/14-video-streaming.js
{
  let run = function(c, n, seed, keep = true) {
    const on = c.play && c.rps, rate = on ? Math.max(20, Math.min(90, c.rps / c.seg)) : 1, R = ready({ min: c.min, split: c.split, wk: c.wk, crash: c.crash }), L = load(c);
    return kPlay({
      n: on ? Math.min(n, 1200) : 14,
      rate,
      seed,
      keep,
      look: 60,
      setup(s) {
        const work = s.st("wk", Math.min(6, c.wk)), m = c.split ? 260 : 4;
        let k = 0;
        const more = () => {
          if (k++ >= m) return;
          s.side(function* () {
            if (k < 60 || k % 2) yield ["go", "a", "raw", 260, "up"];
            yield ["go", "raw", "q", 80, "up"];
            const bad = c.crash && k === (c.split ? 20 : 3);
            yield ["in", work, c.split ? 500 : 5e3, "q", bad ? "fail" : "up"];
            if (bad) yield ["in", work, c.split ? 500 : 5e3, "q", "up"];
            yield ["go", "wk", "out", 120, "cdc"];
          });
          s.at(s.t + (c.split ? 45 : 300), more);
        };
        more();
      },
      *make(r, s) {
        if (!on) {
          yield 10;
          return;
        }
        const by = c.cdn ? "cdn" : "out", far = s.R() > BIG;
        yield ["go", "u", by, 80, "req"];
        if (c.cdn && far) {
          yield ["go", "cdn", "out", 120, "ask"];
          yield ["back", "cdn", "out", 120, "cdc"];
        }
        yield Math.min(400, 20 + L.net * 60);
        yield ["back", "u", by, 140, "cdc"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("a", "client", "Lea", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), w = c.play && c.rps;
    N.push(kPart("raw", "blob", "Upload", ...kAt(2.6, 0), { tag: "", small: 1 }), kPart("q", "queue", c.split ? "Pieces to do" : "To do", ...kAt(4.8, 0), { tag: "", small: 1 }), kPart("wk", "worker", c.wk > 1 ? `Machines ×${c.wk}` : "One machine", ...kAt(7.2, 0), { n: Math.min(6, c.wk), down: c.crash ? 1 : 0, tag: c.crash ? "One died" : "Ready in " + long(M.ready), state: M.ready > 3600 ? "over" : "ok" }), kPart("out", "blob", "Film, 4 qualities", ...kAt(w ? 7.2 : 9.8, w ? 2.6 : 0), Object.assign({ low: w ? 1 : 0 }, w && !c.cdn ? kLoad(M.net) : { tag: "" })));
    E.push(["a", "raw"], ["raw", "q"], ["q", "wk"], ["wk", "out"]);
    if (w) {
      const bad = M.stall > 1;
      N.push(kPart("u", "client", c.rps > 1 ? "Viewers" : "A viewer", ...kAt(0.2, 2.6), { low: 1, tag: M.stuck ? "" : bad ? "Picture stands still" : c.train ? "On a train" : "", state: bad ? "over" : "ok" }));
      if (c.cdn) {
        N.push(kPart("cdn", "cdn", "CDN", ...kAt(3.7, 2.6), { low: 1, tag: tight ? "" : kPct(BIG) + " found", state: "ok" }));
        E.push(["u", "cdn"], ["cdn", "out"]);
      } else E.push(["u", "out"]);
    }
    return { nodes: N, edges: E };
  };
  const Q = [0.4, 1, 2.5, 5], LINE = 400, SPEED = 1, JOB = 1.5, BIG = 0.97;
  const base = { min: 5, split: 0, wk: 1, crash: 0, play: "", seg: 6, train: 0, rps: 0, cdn: 0 };
  const ready = kKeep(({ min, split, wk, crash }) => {
    const sec = min * 60, jobs = split ? Math.ceil(sec / 10) * 4 : 4, each = split ? 10 * SPEED + JOB : sec * SPEED, W = new Float64Array(wk);
    let end = 0, lost = 0;
    for (let j = 0; j < jobs; j++) {
      let k = 0;
      for (let i = 1; i < wk; i++) if (W[i] < W[k]) k = i;
      let t = W[k] + each;
      if (crash && j === (split ? Math.floor(jobs / 2) : jobs - 1)) {
        t += each * 0.8 + 5;
        lost = each * 0.8;
      }
      W[k] = t;
      end = Math.max(end, t);
    }
    return { ready: end + (split ? 4 : 0), jobs, each, lost };
  });
  const line = (t, train) => train && t >= 40 && t < 85 ? 1.6 : 9;
  const watch = kKeep(({ play, seg, train }) => {
    if (!play) return { stall: 0, start: 0, sharp: 0, log: [], gaps: [] };
    const L = play === "one" ? 2 : seg, log = [], gaps = [];
    let t = 0, buf = 0, on = false, stall = 0, start = 0, sum = 0, n = 0, seen = 4, first = true, q = play === "one" ? 3 : 1;
    while (t < 120) {
      if (buf > 24) {
        t += buf - 24;
        buf = 24;
        continue;
      }
      if (play === "adapt") {
        q = 0;
        Q.forEach((v, i) => {
          if (v < seen * 0.75) q = i;
        });
        if (buf < seg && q > 0 && !first) q--;
        if (first) q = 1;
      }
      let need = Q[q] * L, took = 0.1;
      t += 0.1;
      while (need > 0) {
        const v = line(t, train);
        const d = Math.min(0.1, need / v);
        need -= v * d;
        took += d;
        t += d;
        if (took > 60) break;
      }
      if (on) {
        const s = Math.max(0, took - buf);
        stall += s;
        if (s > 0.05) gaps.push([Math.min(120, t - s), Math.min(120, t)]);
        buf = Math.max(0, buf - took);
      }
      buf += L;
      if (!on) {
        on = true;
        start = t;
      }
      seen = Q[q] * L / Math.max(0.05, took - 0.1) * 0.6 + seen * 0.4;
      first = false;
      sum += Q[q] * L;
      n += L;
      log.push([Math.min(t, 120), q, buf]);
    }
    return { stall, start, sharp: sum / n, log, gaps };
  });
  const load = (c) => {
    const w = watch({ play: c.play, seg: c.seg, train: c.train }), all = c.rps * (w.sharp || 0) / 1e3, ours = all * (c.cdn ? 1 - BIG : 1);
    return { all, ours, net: ours / LINE };
  };
  const thin = (c) => Math.max(1, Math.round(c.rps / c.seg / 90));
  const solve = kKeep((c) => {
    const o = Object.assign({}, ready({ min: c.min, split: c.split, wk: c.wk, crash: c.crash }), watch({ play: c.play, seg: c.seg, train: c.train }), load(c), { bad: 0 });
    o.busy = o.net;
    return o.net >= 1 ? Object.assign(o, { stuck: true, out: LINE }) : o;
  });
  const long = (v) => v >= 5400 ? (v / 3600).toFixed(1) + " h" : v >= 120 ? Math.round(v / 60) + " min" : v >= 10 ? Math.round(v) + " s" : v.toFixed(1) + " s", gbit = (v) => v >= 1e3 ? (v / 1e3).toFixed(1) + " Tbit/s" : (v < 10 ? v.toFixed(1) : Math.round(v)) + " Gbit/s", sharp = (v) => v ? v.toFixed(1) + " Mbit/s" : "nobody yet";
  const strip = (M) => {
    const W = 210, H = 62, x = (t) => 4 + t / 120 * (W - 8);
    let d = "";
    M.log.forEach(([t, q], i) => {
      const a = i ? M.log[i - 1][0] : 0;
      d += `<rect x="${x(a).toFixed(1)}" y="${(H - 6 - (q + 1) * 12).toFixed(1)}" width="${Math.max(1, x(t) - x(a) - 0.6).toFixed(1)}" height="${(q + 1) * 12}" class="${q >= 2 ? "" : q ? "soft" : "warm"}"/>`;
    });
    M.gaps.forEach(([a, b]) => {
      d += `<rect x="${x(a).toFixed(1)}" y="4" width="${Math.max(2, x(b) - x(a)).toFixed(1)}" height="${H - 10}" class="bad"/>`;
    });
    return `<svg viewBox="0 0 ${W} ${H + 12}" class="st-plot st-strip"><path class="ax" d="M4 4V${H - 6}H${W - 4}"/>${d}<text x="4" y="${H + 9}">0 s</text><text x="${W - 4}" y="${H + 9}" text-anchor="end">2 minutes</text></svg>`;
  };
  const PANELS = {
    one: (c, M) => ["Getting it ready", kRow("The film", long(c.min * 60)) + kRow("Qualities to make", "4") + kRow("One hour takes", "≈ 1 hour each") + kRow("Machines", c.wk) + kRow("Ready after", long(M.ready), M.ready > 3600 ? "bad" : "good")],
    cut: (c, M) => ["The same film, cut into pieces", kBars([["Whole, 1 machine", ready({ min: c.min, split: 0, wk: 1, crash: 0 }).ready], ["Whole, 100", ready({ min: c.min, split: 0, wk: 100, crash: 0 }).ready], ["Pieces, 100", ready({ min: c.min, split: 1, wk: 100, crash: 0 }).ready]].map(([t, v], i) => [t, v, long(v), v > 3e3 ? "bad" : "good", i === 2 && !!c.split])) + kRow("Pieces of 10 s", kN(M.jobs)) + kRow("Put together again", "4 s")],
    crash: (c, M) => ["A machine dies while working", kRow("A piece takes", long(M.each)) + kRow("Work lost", long(M.lost), M.lost > 100 ? "bad" : "good") + kRow("Who does it again", "the next free one") + kRow("Ready after", long(M.ready), "good") + kRow("With whole films", long(ready({ min: c.min, split: 0, wk: 100, crash: 1 }).lost) + " lost", "bad")],
    play: (c, M) => ["What the player shows", strip(M) + kRow("Higher", "a sharper picture") + (M.gaps.length ? kRow("Red", "the picture stands still", "bad") : "") + kRow("Starts after", long(M.start)) + kRow("Stands still", M.stall > 0.05 ? long(M.stall) : "never", M.stall > 0.5 ? "bad" : "good") + kRow("On average", sharp(M.sharp))],
    seg: (c, M) => ["How long is a piece?", kBars([2, 6, 20].map((s) => {
      const w = watch({ play: "adapt", seg: s, train: c.train });
      return [`${s} seconds`, w.start + w.stall, `${w.start.toFixed(1)} s, ${w.stall > 0.05 ? long(w.stall) + " still" : "no stop"}`, w.stall > 0.5 ? "bad" : "", s === c.seg];
    })) + kRow("Shown", "start, and stops") + kRow("Questions per viewer", `1 every ${c.seg} s`)],
    net: (c, M) => ["Everybody watches", kRow("Watching", kN(c.rps)) + kRow("Each needs", sharp(M.sharp)) + kRow("Together", gbit(M.all)) + kRow("From our storage", gbit(M.ours), M.net >= 1 ? "bad" : "good") + kRow("Our line", gbit(LINE)) + (c.cdn ? kRow("Found close by", kPct(BIG), "good") : "")],
    wave: (c, M) => ["Eight o’clock, a new episode", kRow("Ask for piece 1", kN(c.rps) + " at once") + kRow("Cities with a CDN", "200") + kRow("Each asks storage", "once, the rest wait", "good") + kRow("So storage sends it", "200 times", "good") + kRow("Without waiting", kN(c.rps) + " times", "bad")],
    sum: (c, M) => ["The whole design", kRow("A film of an hour", "ready in " + long(ready({ min: 60, split: 1, wk: c.wk, crash: 0 }).ready), "good") + kRow("Starts after", long(M.start), "good") + kRow("Stands still", M.stall > 0.05 ? long(M.stall) : "never", "good") + kRow("Watching", kN(c.rps)) + kRow("From our storage", gbit(M.ours)) + kRow("May break", "any machine", "good")]
  };
  SD_LIVE["video-streaming"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "the film as it was"], ["cdc", "a piece, ready"], ["ask", "asks storage"]],
    warm: () => 1500,
    cards: (c, M) => [{ k: "ready", t: "Film is ready after", v: M.ready, fmt: long, tone: M.ready > 3600 ? "bad" : "good" }, { k: "start", t: "Starts after", v: M.start || NaN, fmt: (v) => isFinite(v) ? long(v) : "–", tone: "" }, { k: "stall", t: "Stands still", v: c.play ? M.stall : NaN, fmt: (v) => !isFinite(v) ? "–" : v > 0.05 ? long(v) : "never", tone: !c.play ? "" : M.stall > 0.5 ? "bad" : "good" }, { k: "net", t: "Our line", v: c.rps ? M.net : NaN, fmt: (v) => isFinite(v) ? kPct(v) + " full" : "–", tone: !c.rps ? "" : M.net >= 1 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["min", "The film lasts", (v) => long(v * 60)], ["split", "The film is", (v) => v ? "cut into pieces" : "one file"], ["wk", "Machines"], ["crash", "Machines that died", (v) => v || "none"], ["play", "The player gets", (v) => ({ "": "nothing yet", one: "one file, best quality", adapt: "pieces that fit its line" })[v]], [(c) => c.play === "adapt" ? c.seg : null, "A piece lasts", (v) => v + " s"], ["train", "The viewer sits", (v) => v ? "on a train" : "at home"], ["rps", "Watching", (v) => kN(v)], ["cdn", "Pieces close by", (v) => v ? "yes" : "no"]], [["Film is ready after", (M) => M.ready, long, true], ["Picture stands still", (M) => M.sharp ? M.stall : null, (v) => v > 0.05 ? long(v) : "never", true], ["Average picture", (M) => M.sharp || null, sharp], ["From our storage", (M) => M.ours || null, gbit, true]]),
    operate: {
      start: { min: 60, wk: 1, play: "one", train: 1, rps: 2e4 },
      rps: [100, 2e6],
      rate: "Watching",
      per: "",
      panels: [["play", "The player"], ["cut", "Getting ready"], ["net", "Our line"], ["seg", "Pieces"]],
      segs: [{ k: "split", t: "The film is", o: [[0, "One file"], [1, "Cut into pieces"]] }, { k: "wk", t: "Machines", o: [[1, "1"], [20, "20"], [100, "100"]] }, { k: "play", t: "The player gets", o: [["one", "One file, best quality"], ["adapt", "Pieces that fit"]] }, { k: "seg", t: "A piece lasts", when: (S) => S.play === "adapt", o: [[2, "2 s"], [6, "6 s"], [20, "20 s"]] }, { k: "train", t: "The viewer sits", o: [[0, "At home"], [1, "On a train"]] }, { k: "cdn", t: "Pieces close by", o: [[0, "No"], [1, "Yes"]] }],
      why(c, M) {
        if (M.stuck) return `${kN(c.rps)} people need **${gbit(M.ours)}** from your storage, and its line carries **${gbit(LINE)}**. They mostly watch the same films, so keep the pieces close to them.`;
        if (M.stall > 0.5) return `On the train the line gives 1.6 Mbit/s and the player keeps asking for ${c.play === "one" ? "5" : "more"}. Its buffer runs empty and the picture stands still for **${long(M.stall)}**.`;
        return `The film is ready after **${long(M.ready)}**. ${c.train ? "When the line gets bad, the player takes smaller pieces and goes on." : "At home the line is good enough for the best picture."} Your line is ${kPct(M.net)} full.`;
      },
      goals: [
        { text: "Get a film of an hour ready in **under 5 minutes**.", test: (c, M) => c.min === 60 && M.ready < 300, win: "Hundreds of small jobs can be shared. One large one cannot." },
        { text: "Watch it **on a train** without the picture standing still.", test: (c, M) => c.train && c.play && M.stall < 0.5, win: "A softer picture is better than a frozen one." },
        { text: "Let **a million** people watch.", test: (c, M) => c.rps >= 98e4 && !M.stuck && M.stall < 0.5, win: "They all watch the same pieces. Those wait in every city." }
      ]
    }
  };
}
