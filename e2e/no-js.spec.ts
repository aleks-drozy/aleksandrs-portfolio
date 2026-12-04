import { contentWithoutScripts } from './helpers/without-scripts'

// R-04 (a): with JavaScript disabled, every text block on every checked route
// is visible once in view and every number is in the HTML. The checks are in
// helpers/without-scripts.ts, shared with blocked-chunks.spec.ts.
contentWithoutScripts('no-js')
