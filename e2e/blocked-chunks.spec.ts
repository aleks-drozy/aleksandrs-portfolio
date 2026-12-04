import { contentWithoutScripts } from './helpers/without-scripts'

// R-04 (b): with JavaScript on but every /_next/static/chunks/*.js request
// aborted, so a failed hydration hides nothing. The checks are in
// helpers/without-scripts.ts, shared with no-js.spec.ts.
contentWithoutScripts('blocked-chunks')
