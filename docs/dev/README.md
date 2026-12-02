---
title: Developer Documentation
description: |
  Deep dives into the internals of UIBUILDER. This is where to go if you need to understand how things work. These documents may lag behind the actual code however, so it is always worth also referencing the current codebase.
created: 2019-06-16 16:16:00
updated: 2026-12-02 17:25:23
---

> [!NOTE]
> You can learn more about how UIBUILDER for Node-RED works by visiting the [DeepWiki](https://deepwiki.com/TotallyInformation/node-red-contrib-uibuilder) entry.
>
> DeepWiki is an AI-powered knowledge base that can help you find answers to your questions about UIBUILDER.

## Processes

* [Processes](processes/README.md)

## Dependencies

### Client library dependencies

Check `src/components/` and `src/front-end-module/` folders for the client library dependencies. Noting that the client library is built using ESBuild (using `bin/build.mjs`) and bundles most dependencies into the final output file. All client dependencies are provided as minimised ESM and script (IIFE) files. Built output files are in the `front-end` folder.

* [Socket.IO Client](https://www.npmjs.com/package/socket.io-client) - **This is built into the client library** (you do not need to load it yourself) and kept in step with the Socket.IO server library. It is required to manage secure communications between the client and Node-RED server.

* [Built-in web components](client-docs/custom-components) - these are uibuilder client-specific web components that are built into the client library. They are not separate dependencies. They are in the `src/components/` folder. They use the `ti-base-component.mjs` library from [Totally Information's Web Components](https://wc.totallyinformation.net) as a base class.

  * `apply-template` - Applies HTML templates to the DOM. Useful for repeating structures.
  * `uib-control` - Allows users to manage uibuilder's default styling.
  * `uib-meta` - Displays metadata about the current web page (created/updated dates, size).
  * `uib-var` - Allows users to display variables from uibuilder's data model with the display automatically updating when the variable changes.

### Server dependencies

These are required to run UIBUILDER, they are installed automatically when you install uibuilder via npm or the Node-RED palette manager.

* [**ExpressJS**](https://www.npmjs.com/package/express) - Node.js standard web server. Also used by Node-RED.
* [**jsdom**](https://www.npmjs.com/package/jsdom) - Industry standard Node.js module to simulate the browser DOM on the server. Used for the `uib-html` node to hydrate uibuilder's low-code JSON to HTML.
* [**Socket.IO**](https://www.npmjs.com/package/socket.io) - Enhanced websockets. Required for real-time communications between the client and Node-RED server.

Additionally, the following are provided by workspace private packages - these are updated and bundled when UIBUILDER is updated.

* `uib-md-utils` (`packages/uib-md-utils/`) - A private utility package for UIBUILDER that bundles libraries for Markdown processing.
  * [**Markdown-IT**](https://www.npmjs.com/package/markdown-it). Used to convert Markdown to HTML in the `markweb` node.
  * [**front-matter**](https://www.npmjs.com/package/front-matter) - A library to parse YAML front-matter from text files. Used in the `markweb` node to extract metadata from Markdown files.
  * [**highlight.js**](https://www.npmjs.com/package/highlight.js) - Highlights code-blocks with support for many languages.
  * [**markdown-it-anchor**](https://www.npmjs.com/package/markdown-it-anchor) - Auto-creates anchor links on paragraph headings.
  * [**markdown-it-attrs**](https://github.com/arve0/markdown-it-attrs) - Adds classes, identifiers and attributes to markdown with `{}` curly brackets, similar to pandoc's header attributes.
  * [**markdown-it-github-alerts**](https://github.com/antfu/markdown-it-github-alerts) - Allows GitHub Flavored Markdown (GFM) style callouts/alert blocks.
  * [**mermaid**](https://mermaid.ai/open-source/) - Creates visual diagrams based on text configurations.
  * Several other Markdown-IT plugins have been created by me:
    * **Task lists** - GFM-style task lists (with tickboxes instead of bullets).
    * **Directives** - `%%....%%` named directives. Used in Markweb's HTML templates.
    * **Front-matter variables** - `{{....}}` named variables. Used in Markdown pages, they are dynamically replaced by their front-matter values on display.
    * **Details/Summary** - Wraps `Hn` headings in details/summary HTML tags allowing text to be folded for easier reading.
* `uib-fs-utils` (`packages/uib-fs-utils/`) - A private utility package for UIBUILDER that bundles specialist libraries for server filing system handling.
  * **Chokidar** - used for watching for and reacting to changes to folders and files. Used in both the core uibuilder and Markweb nodes.
  * **fast-glob** - Used to help include/exclude lists of folders and files for further processing. Used in `libs/fs.js` only. **TO BE REMOVED IN THE FUTURE** - when node.js v24+ is baseline for Node-RED, since node.js will have a native library.
* `uib-degit` - Degit is now ESM-only, this re-packages it for use with UIBUILDER.
  * [**degit**](https://www.npmjs.com/package/degit) - Used to enable external uibuilder templates to be utilised from Git repositories - notably GitHub or GitLab.
* `uib-docsify` - Docsify is used to present the UIBUILDER documentation both in Node-RED and online.
  * **docsify/front-matter** - built-in plugin to support front-matter YAML blocks
  * **docsify/search** - built-in plugin providing site search
  * **docsify-copy-code** - plugin allowing code blocks to be copied with a click.
  * **docsify-darklight-theme** - Dark theme.
  * **docsify-pagination** - plugin to allow Wordpress style pagination.
  * **docsify-plugin-flexible-alerts** - pluging providing GitHub style alerts (aka callouts).
  * **docsify-themeable** - Dark theme
  * **esbuild** - to do JavaScript builds
  * **lightningcss** - to do CSS builds
  * **mermaid** - Supporting Mermaid diagrams
  * **PrismJS** - Supporting highlighting of code blocks
  * Several of my own plugins are also provided: 
    * `mermaidPlugin` - Mermaid code blocks
    * `collapsibleHeadings` - Makes main text collapsible around headings
    * `uibTips` - rotating callout blocks containing short UIBUILDER hints and tips
    * `sidebarEnhancements` - Collapsible headings, page table-of-contents, shortTitle's
    * `uibEnhancements` - Custom footer, fm description at top of content, fm status/since display box, override document title (support for fm shortTitle), save collapsed state of navigation menu.

   As you can see, the number of dependencies for Docsify is significant. The plan is to replace this with a front-end build of Markdown-IT, plugins and some custom code. Markdown-IT is already used for Markweb, so aligning Markweb and the documentation should simplify things a lot.



These are optional peer dependencies

* [**ejs**](https://www.npmjs.com/package/ejs) - Embedded JavaScript Templates - an option in uibuilder that allows server-side templating. You should install it using the uibuilder library manager.

In addition, these are required for developing UIBUILDER, they are not required to run it

* [**ESbuild**]() - Used to build runtime IIFE & ESM versions of client libraries and control node.js/browser level support.
* [**LightningCSS**]() - Used to build CSS to older browser standards.
* [**ESLint**]() - Used to validate and standardise code. Various extensions are used.
* [**StyleLint**]() - Used to validate and standardise CSS.


## Client Libraries

* [Client Libraries](dev/client-libs/README.md) - Information on each of the front-end client libraries.

  These libraries support client (browser) HTML interactions with Node-RED. The source versions are in the `src/front-end-module` folder.

  * [`uibrouter.mjs`](client-docs/fe-router) - The front-end router library for Single Page Apps (SPA's).
  * [`uibuilder.module.mjs`](dev/client-libs/uibuilder-module) - The main front-end client library source file.
  * [`ui.mjs`](dev/client-libs/ui) - Client and server low-code to HTML conversion. This is built into the main client library.
  * `markweb.mjs` - The front-end library for the Markweb features. Currently lives in the `front-end/utils` folder.
  
## uibuilder front-end client library

For details, see the Client Libraries list above.

* `front-end/uibuilder.iife.min.js` & `front-end/uibuilder.esm.min.js` Modern library builds

  These are generated by a `gulp` script that uses `esbuild` from `src/front-end-module/uibuilder.module.js` and other built-in libraries and components.

* `front-end/ui.iife.min.js` & `front-end/ui.esm.min.js` Low-code to HTML library builds

  This is normally used via the built-in version in the main uibuilder client library. It is provided separately in case you want to use it standalone.

* `front-end/utils/uibrouter.iife.min.js` & `front-end/utils/uibrouter.esm.min.js` Front-end router library builds. Provides Single Page App (SPA) routing capabilities.

## UIBUILDER front-end client globals

A number of globals are exported to `window` by the uibuilder client library.

* `uibuilder` (alias `uib`) - this is the main library runtime containing all of the client code and data.
* `$` and `$$` - these are shortcuts to `document.querySelector()` and `document.querySelectorAll()` respectively.
* `pageData` - this object is obtained by a special header early in the client library load process. It may later then be updated with additional data. The UIBUILDER server runtime will add some data to this including the site title and description specified on the Advanced tab of the uibuilder node. The data is used in the standard templates to override the page title and description.
* `$ui` - a reference to the ui client library which is used by the main uibuilder library. It may be used directly by user code if desired. Its methods manage UIBUILDER's low-code outputs.
* Web components - these are exported to the browser components library and their classes are also exported as globals (UibVar, UibMeta, ApplyTemplate).
* `__uibHeaders` - loaded early to obtain otherwise hard to get server data including pageData and the Socket.IO scope name.

## Runtime Server Libraries (`nodes/libs` folder)

[Server Libraries](dev/server-libs/README.md) - Information on each of the custom server libraries. They are used by some or all of the uibuilder nodes. They contain the bulk of the runtime custom code.

* [`admin-api-v3.cjs`](dev/server-libs/admin-api-v3) - Newer server admin API's. Called from the Node-RED Editor.
* [`fs.cjs`](dev/server-libs/fs) - Server filing system handling. All filing system access is being moved into this library.
* `low-code.cjs` - Library to generate low-code configurations. Not yet in use.
* [`package-mgt.cjs`](dev/server-libs/package-mgt) - npm package handling.
* [`socket.cjs`](dev/server-libs/socket) - Socket.IO (websocket) server handling.
* [`tilib.cjs`](dev/server-libs/tilib) - Various non-uibuilder-specific server functions.
* [`ui.cjs`](dev/client-libs/ui) - A version of the front-end UI library that converts (hydrates) low-code configurations into HTML. Generated automatically via Gulp and ESbuild from the front-end `ui.js` library.
* `uibGlobalConfig.cjs` - UIBUILDER global configuration. Consumed by all uibuilder nodes and libraries.
* [`uiblib.cjs`](dev/server-libs/uiblib) - Generic uibuilder functions.
* `user-apis.cjs` - User-facing (as opposed to admin-facing) API's. Not currently in use.
* [`web.cjs`](dev/server-libs/web) - ExpressJS web server handling.

## Node-RED Editor Libraries

These libraries provide common Node-RED Editor data, functions and styling for all UIBUILDER nodes, they are loaded to the Editor via a plugin (`nodes/uib-editor-plugin.html`). Editor plugins _should_ be loaded before nodes, however a bug in Node-RED v5 can sometimes load them in the wrong order, the plugin has a workaround for this.

* [`/resources/editor-common.js`](dev/editor-libs/editor-common) - Common JavaScript library for the Editor.
* [`/resources/editor-common.css`](dev/editor-libs/editor-common-css) - Common style sheet library for the Editor.

## Runtime Plugin

Provides the common setup functions for the UIBUILDER package. Runtime plugins are loaded _before_ nodes.

UIBUILDER's runtime libraries are classes that initialise themselves as singletons on first load. This means that subsequent request/import statements get the same, already initialised class instance.

## Nodes

* uibuilder node
  * [`nodes/uibuilder.js`](dev/uibuilder-js.md) - Main node definition.
  * [`nodes/uibuilder.html`](dev/uibuilder-html.md) - Node-RED Editor configuration panel for the main node.
  * [Instance setup](processes/instance-setup) - How uibuilder creates a new  instance.
  * [Template handling](dev/instance-template.md) - How uibuilder instance templates are created and managed.
* [`uib-cache` node](nodes/uib-cache) - TBC
* [`uib-element` node](nodes/uib-element) - TBC
* [`uib-file-list` node](nodes/uib-file-list) - TBC
* [`uib-html` node](nodes/uib-html) - TBC
* [`markweb` node](nodes/markweb) - TBC
* [`uib-save` node](nodes/uib-save) - TBC
* [`uib-sender node`](nodes/uib-sender) - TBC
* [`uib-sidebar` node](nodes/uib-sidebar) - TBC
* [`uib-tag` node](nodes/uib-tag) - TBC
* [`uib-update node`](nodes/uib-update) - TBC

## Build steps

There are build steps for core code and for each of the workspace packages. All use ESBUILD (and LightningCSS if CSS builds are needed) via custom scripts.

* [Using ESBUILD to control output formats](processes/build-steps.md).

## Deployment steps

* [How to release a new version of UIBUILDER](processes/release-steps.md).

## Testing

Some information on testing uibuilder. Unfortunately, I have no real clue about automated testing and TLD, if you would like to contribute something, please do!

* [Regression Tests](processes/regression-tests.md).
* For Markweb, the `[DEMO]` site is effectively the test site.
* For other nodes, there are example flows in the Node-RED library that excercise them.

## Node edit panel global variable

The Editor plugin creates a `uibuilder` global holding lots of valuable data and functions used across UIBUIDER.

* [uibuilder.html#Editor common global variable](dev/uibuilder-html#editor-common-global-variable)

## uibuilder runtime globals

See `typedefs.js` for details of the runtime global and other object schemas used by uibuilder.

The `uibGlobalConfig.cjs` library holds the runtime global data, it is a single exported variable usually imported as `uib` in the runtime nodes and plugin.
