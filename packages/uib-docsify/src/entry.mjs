/** Internal docsify build for uibuilder - bundles docsify and plugins */

// ORDER MATTERS. ES imports are evaluated top to bottom, *before* any code in
// this file's own body, and classic (script-tag style) plugins read
// window.$docsify / window.Docsify / window.Prism the moment they load.

import './config.mjs' // 1. defines window.$docsify (merges, never overwrites)
import './globals.mjs' // 2. defines window.Docsify / Prism / marked

// 3. Classic plugins and Prism languages go here, after steps 1 and 2.
import 'docsify/dist/plugins/front-matter.js'
import 'docsify/dist/plugins/search.js'
import 'prismjs/components/prism-markdown.js'
import 'prismjs/components/prism-json.js'
import 'prismjs/components/prism-nginx.js'
import 'docsify-pagination/dist/docsify-pagination.js'
import 'docsify-plugin-flexible-alerts/dist/docsify-plugin-flexible-alerts.js'
import 'docsify-copy-code/dist/docsify-copy-code.js'
// import 'docsify-mermaid/dist/docsify-mermaid.js'

import { Docsify, dom } from 'docsify'

// The npm "module" build of docsify doesn't start itself (the CDN build does),
// so start it once the DOM is ready. It picks up window.$docsify.
dom.documentReady(() => new Docsify())
// import 'docsify/dist/docsify.module.js'
