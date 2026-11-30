// Recreates the globals that docsify's CDN build puts on `window`. The npm
// "module" build doesn't, but classic plugins expect them at load time:
//   window.Docsify  -> e.g. docsify-plugin-flexible-alerts reads Docsify.version
//   window.Prism    -> prismjs/components/prism-*.js attach languages to it
//   window.marked / window.DocsifyCompiler -> used by a number of plugins
//
// Importing this also makes sure docsify itself is evaluated first.
import { Compiler, dom, get, marked, prism, slugify, util, version } from 'docsify'

window.Docsify = { util, dom, get, slugify, version, }
window.DocsifyCompiler = Compiler
window.marked = marked
window.Prism = window.Prism || prism // prism core has already set the real instance
