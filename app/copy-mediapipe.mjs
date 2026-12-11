// Copies the MediaPipe wasm runtime into public/ so the app does not depend on a CDN
// (needed for offline PWA use and the Capacitor Android build).
import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('public/mediapipe/wasm', { recursive: true });
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) {
  cpSync(`node_modules/@mediapipe/tasks-vision/wasm/${f}`, `public/mediapipe/wasm/${f}`);
}
console.log('MediaPipe wasm copied to public/mediapipe/wasm');
