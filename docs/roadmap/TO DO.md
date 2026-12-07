# TO DO

## Docs build

- 🛑 - Search not working

## ALL nodes

- Replace tips classes with class="info"

## uib

- update example
- Update external templates with pageData
- Finish migrating /src/editor
- Add siteSubtitle to uibuilder node

## uib-element

- Edit panel too wide
- Add "replace" as a position option

## uib-tag

- Add passthrough msg option to allow cascades

## markweb

- Add link to open page.
- Add info box with source details.
- Add site title and description.

## Examples

- Check and update all the examples

## UIB Templates

- Add ?logLevel=1 to template script load
- Add pageData vars (siteTitle/sideDescription) & defaults
- Router external template

## Build

- Package builds should run their own npm build script
- Package watches should run their own npm watches

## Docs

- styling: --callout-border-color, new classes
- <fm-var> gone from markweb, replaced with <uib-var>
- Custom Markweb page templates may need changing.
- NOTES:
  - If processing an input, before/after doesn't apply
  - no more checked/value top-level, use the payload or primative
  - pageData on uibuilder nodes: title & description from node
  - <uib-var>
        - now supports attribute etc changes but note that they live on the element, not children
        - no longer supports empty var/topic to allow filter-only outputs.
        - defaults to HTML output instead of plain text
        - Now supports `data-default`
        - Data can be an array
        - if data is an object with no data.payload, it is shifted down to payload
        ✔️ **BREAKING** type attribute to output
  - `uib-var`/`uib-topic`:
    - Now supports `data-default`, `data-before`, `data-after`, `report`, `undefined`, `output`, `filter`
    - Data can be an array
    - if data is an object with no data.payload, it is shifted down to payload
  - Markweb
    - fm-error class no longer used
    - %%pagetitle%% and %%pagedescription%%
  - filter on an input tag must return true/false
  - Can only use one of uib-if/uib-var/uib-topic attributes
  - uib-if can only use a variable
  - Set var to undefined to get original slot content
  - If uninstalling uibuilder completely, the uibRoot folder is NOT deleted.
  - msg._uibcacheTs - cache age and whether a msg is live or cached.

================

## FUTURE

### All nodes

- Replace `'xxx' in yyy` with `object.hasOwn(yyy, 'xxx')`
- Replace `Object.prototype.hasOwnProperty.call(yyy, 'xxx')` with `object.hasOwn(yyy, 'xxx')`

### Brand CSS

- Future: header/footer to match markweb

### Markweb

- Add rotating tip (from docs)
- Split main code so that it can be called from places other than markweb
- Once split, create a node that outputs a markweb to HTML
- Create front-end builds of Markdown-IT and plugins
- After that, replace docsify with it

### uib-cache

- Add automatic aging of the cache
  - Setting + msg prop
  - Check before send
  - Background timer process to age off records

### Other builds

- Future: Mirror docs build process

### CSS

- Move to a package
- Publish package so that it can be used in my web components

### UIBUILDER

- Auto-index? Future
  - Index pages.
  - Optional sidebar with nav & toc

### Docs build

- Future: allow `:style="..."` overrides
- Future: auto update text in config.mjs and .app-name-link::after css to match first part of uib version
- Future: Replace Docsify with own tool using markdown-it and matching styling of Markweb - could maybe use VitePress, see docs/dev/docsify-to-vitepress.md

### Docs

- Future: Split front-end functions to multiple pages.


========================
npm warn deprecated source-map-url@0.4.1: See https://github.com/lydell/source-map-url#deprecated
npm warn deprecated urix@0.1.0: Please see https://github.com/lydell/urix#deprecated
npm warn deprecated path-dirname@1.0.2: Package no longer supported. Contact Support at https://www.npmjs.com/support for more info.
npm warn deprecated resolve-url@0.2.1: https://github.com/lydell/resolve-url#deprecated
npm warn deprecated source-map-resolve@0.5.3: See https://github.com/lydell/source-map-resolve#deprecated
npm warn deprecated inflight@1.0.6: This module is not supported, and leaks memory. Do not use it. Check out lru-cache if you want a good and tested way to coalesce async requests by a key value, which is much more comprehensive and powerful.
npm warn deprecated glob@7.2.3: Old versions of glob are not supported, and contain widely publicized security vulnerabilities, which have been fixed in the current version. Please update. Support for old versions may be purchased (at exorbitant rates) by contacting i@izs.me
npm warn deprecated node-domexception@1.0.0: Use your platform's native DOMException instead


<span class="uib-name"><span class="uib-red">UI</span>BUILDER</span>
