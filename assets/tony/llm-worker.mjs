/* Tony's on-device model runs in this worker so the page stays responsive while it thinks.
   It only hosts WebLLM's engine handler; src/js/35-tony-llm.js talks to it through CreateWebWorkerMLCEngine. */
import { WebWorkerMLCEngineHandler } from '../vendor/web-llm-0.2.89.mjs';
const handler = new WebWorkerMLCEngineHandler();
self.onmessage = msg => handler.onmessage(msg);
