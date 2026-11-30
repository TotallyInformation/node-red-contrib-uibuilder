/* !
 * docsify-collapsible-headings (ES module)
 *
 * Wraps <h2>..<h5> headings, plus everything that follows them up to the next
 * heading of the same or a higher level, in a <details> element. The heading
 * itself becomes the <summary>.
 *
 * Usage (bundled, e.g. with esbuild):
 *
 *   import collapsibleHeadings from './docsify-collapsible-headings.js';
 *
 *   window.$docsify = window.$docsify || {};
 *   window.$docsify.plugins = [
 *     ...(window.$docsify.plugins || []),
 *     collapsibleHeadings({ open: false })
 *   ];
 *
 * Options can be given to the factory and/or in `window.$docsify.collapsible`
 * (the latter wins). All keys are optional; see DEFAULTS below.
 *
 * Wraps <h2>..<h5> headings, plus everything that follows them up to the next
 * heading of the same or a higher level, in a <details> element. The heading
 * itself becomes the <summary>.
 *
 * Optional config (all keys optional):
 *
 *   window.$docsify = {
 *     collapsible: {
 *       levels: [2, 3, 4, 5],     // heading levels to wrap
 *       open: false,              // start expanded?
 *       ignore: '.no-collapse',   // headings matching this selector are left alone
 *       className: 'collapsible', // class added to every generated <details>
 *       style: true               // inject the default CSS
 *     }
 *   };
 */

export const DEFAULTS = Object.freeze({
    levels: [2, 3, 4, 5], // heading levels to wrap
    open: true, // start expanded?
    ignore: '.no-collapse', // headings matching this selector are left alone
    className: 'collapsible', // class added to every generated <details>
    style: true, // inject the default CSS
})

const STYLE_ID = 'docsify-collapsible-headings-style'
const STATE_ATTR = 'data-collapsible'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Returns 1-6 for an <h1>-<h6> element, otherwise 0.
 * @param {HTMLHeadingElement} el Element
 * @return {number} The heading level
 */
function headingLevel(el) {
    const m = el && el.nodeType === 1 && /^H([1-6])$/.exec(el.tagName)
    return m ? +m[1] : 0
}

/** Extracts the ?id=... value from a docsify href such as "#/page?id=foo".
 * @param {string} href The current URL
 * @return {string} URL query parameters
 */
function idFromHref(href) {
    if (!href) return null
    const q = href.indexOf('?')
    if (q < 0) return null
    return new URLSearchParams(href.slice(q + 1)).get('id')
}

/** Inject styles
 * @param {*} cls ?
 */
function injectStyle(cls) {
    if (document.getElementById(STYLE_ID)) return

    const d = `.markdown-section details.${cls}`
    const css = [
        `${d} > summary {`,
        '  display: flex; align-items: center; gap: .5em;',
        '  cursor: pointer; list-style: none;',
        '}',
        `${d} > summary::-webkit-details-marker { display: none; }`,
        `${d} > summary::before {`,
        '  content: ""; flex: none; width: .45em; height: .45em;',
        '  border-right: 2px solid currentColor; border-bottom: 2px solid currentColor;',
        '  transform: rotate(-45deg); transition: transform .15s; opacity: .55;',
        '}',
        `${d} > summary:hover::before { opacity: 1; }`,
        `${d}[open] > summary::before { transform: rotate(45deg); }`,
        `${d} > summary > h2,`,
        `${d} > summary > h3,`,
        `${d} > summary > h4,`,
        `${d} > summary > h5 { flex: 1; margin: .5em 0; }`
    ].join('\n')

    const style = document.createElement('style')
    style.id = STYLE_ID
    style.textContent = css
    document.head.appendChild(style)
}

// ---------------------------------------------------------------------------
// ":open" / ":closed" keywords in Markdown headings
// Docsify strips ":word" tokens from heading text and throws them away, so
// they never reach the DOM. We therefore rewrite them in `beforeEach` into an
// empty marker <span> (no leading space, so the heading slug is unchanged),
// read the marker in `doneEach`, and then remove it.
// ---------------------------------------------------------------------------

const FENCE_RE = /^ {0,3}(`{3,}|~{3,})/
const HEADING_LINE_RE = /^( {0,3}#{1,6}[ \t]+)(.*\S)\s*$/
// Heading text followed by a trailing run of ":token" / ":key=value" items.
const TRAILING_TOKENS_RE = /^(.*?)((?:\s+:[\w-]+(?:=\S+)?)+)\s*$/ // eslint-disable-line security/detect-unsafe-regex
const KEYWORD_RE = /\s+:(open|closed)(?=\s|$)/i

/** Pulls an :open/:closed keyword out of heading text, or returns null.
 * @param {string} text ?
 * @return {*} ?
 */
export function extractKeyword(text) {
    const m = TRAILING_TOKENS_RE.exec(text)
    if (!m) return null
    const k = KEYWORD_RE.exec(m[2])
    if (!k) return null
    return { text: m[1] + m[2].replace(KEYWORD_RE, ''), state: k[1].toLowerCase(), }
}

/** Rewrites keyword headings (outside code fences) to carry a marker span.
 * @param {string} markdown ?
 * @return {string} ?
 */
export function preprocess(markdown) {
    if (typeof markdown !== 'string' || !/:(?:open|closed)\b/i.test(markdown)) {
        return markdown
    }

    let fence = null

    return markdown
        .split('\n')
        .map((raw) => {
            const cr = raw.endsWith('\r') ? '\r' : ''
            let line = cr ? raw.slice(0, -1) : raw

            const f = FENCE_RE.exec(line)
            if (fence) {
                const closes
                    = f
                        && f[1][0] === fence[0]
                        && f[1].length >= fence.length
                        && /^ {0,3}[`~]+\s*$/.test(line)
                if (closes) fence = null
                return line + cr
            }
            if (f) {
                fence = f[1]
                return line + cr
            }

            const h = HEADING_LINE_RE.exec(line)
            const kw = h && extractKeyword(h[2])
            if (kw) {
                line = `${h[1]}${kw.text}<span ${STATE_ATTR}="${kw.state}"></span>`
            }
            return line + cr
        })
        .join('\n')
}

// ---------------------------------------------------------------------------
// DOM transformation
// ---------------------------------------------------------------------------

/** Wraps every direct-child heading of `root` at `level` in a <details>,
 * pulling in following siblings until a heading of the same or higher level.
 * @param {HTMLElement} root Current root element
 * @param {number} level Heading level
 * @param {object} opts Options
 */
function wrapLevel(root, level, opts) {
    const tag = `H${level}`

    // Snapshot first: we mutate the DOM while iterating.
    const headings = Array.from(root.children).filter(
        el => el.tagName === tag && !(opts.ignore && el.matches(opts.ignore))
    )

    headings.forEach((heading) => {
        const details = document.createElement('details')
        const summary = document.createElement('summary')

        details.className = `${opts.className} ${opts.className}-h${level}`

        // A per-heading :open / :closed keyword beats the global `open` option.
        const marker = heading.querySelector(`[${STATE_ATTR}]`)
        const state = marker ? marker.getAttribute(STATE_ATTR) : null
        if (marker) marker.remove()
        details.open = state ? state === 'open' : !!opts.open

        heading.parentNode.insertBefore(details, heading)
        summary.appendChild(heading)
        details.appendChild(summary)

        let next = details.nextSibling
        while (next) {
            const l = headingLevel(next)
            if (l && l <= level) break
            const current = next
            next = next.nextSibling
            details.appendChild(current)
        }
    })
}

// ---------------------------------------------------------------------------
// Plugin
// ---------------------------------------------------------------------------

/** Creates the docsify plugin.
 * @param {Partial<typeof DEFAULTS>} [options] ?
 * @return {(hook: object, vm: object) => void} ?
 */
export function collapsibleHeadings(options = {}) {
    return function collapsibleHeadingsPlugin(hook, vm) {
        const opts = {
            ...DEFAULTS,
            ...options,
            ...((vm && vm.config && vm.config.collapsible) || {}),
        }
        const cls = opts.className
        const detailsSel = `details.${cls}`
        let lastHeadingClick = 0

        /** Opens every collapsible ancestor of the element. Returns true if any changed.
         * @param {HTMLElement} el Current element
         * @return {boolean} True if the element changed
         */
        const openAncestors = (el) => {
            let changed = false
            for (let p = el.parentElement; p; p = p.parentElement) {
                if (p.matches(detailsSel) && !p.open) {
                    p.open = true
                    changed = true
                }
            }
            return changed
        }

        /**
         * @param {string} id HTML ID to process
         * @return {boolean} True if found and opened
         */
        const revealId = (id) => {
            const el = id && document.getElementById(id)
            return el ? openAncestors(el) : false
        }

        /** Expands the sections containing the heading named in the current URL.
         * @param {*} scroll ?
         */
        const revealCurrent = (scroll) => {
            const id = idFromHref(window.location.hash)
            if (revealId(id) && scroll) {
                requestAnimationFrame(() => {
                    const el = document.getElementById(id)
                    if (el) el.scrollIntoView()
                })
            }
        }

        hook.beforeEach(preprocess)

        hook.doneEach(() => {
            const root = document.querySelector('.markdown-section')
            if (!root) return

            // if (opts.style) injectStyle(cls);

            // Deepest level first, so an outer section can swallow already-wrapped inner ones.
            [...opts.levels]
                .sort((a, b) => b - a)
                .forEach(level => wrapLevel(root, level, opts))

            // Markers on headings that weren't wrapped (other levels, ignored) are removed too.
            root.querySelectorAll(`[${STATE_ATTR}]`).forEach(el => el.remove())

            revealCurrent(true)
        })

        hook.mounted(() => {
            // Capture phase so sections are open before docsify scrolls to the target.
            document.addEventListener(
                'click',
                (e) => {
                    const a = e.target.closest && e.target.closest('a[href]')
                    if (!a) return

                    // Docsify heading titles are <a class="anchor"> links, and a link inside a
                    // <summary> swallows the native toggle, so toggle manually.
                    const summary = a.closest('summary')
                    const plainClick
                        = e.button === 0 && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
                    if (
                        summary
                        && a.classList.contains('anchor')
                        && summary.parentElement.matches(detailsSel)
                        && plainClick
                    ) {
                        lastHeadingClick = Date.now()
                        summary.parentElement.open = !summary.parentElement.open
                        return
                    }

                    // Any other link (sidebar, TOC, in-page) that targets a heading: expand it.
                    revealId(idFromHref(a.getAttribute('href')))
                },
                true
            )

            window.addEventListener('hashchange', () => {
                // Don't instantly re-open a section the user just collapsed by clicking it.
                if (Date.now() - lastHeadingClick < 400) return
                revealCurrent(true)
            })

            // Make sure collapsed content isn't lost when printing.
            let closedBeforePrint = []
            window.addEventListener('beforeprint', () => {
                closedBeforePrint = Array.from(document.querySelectorAll(detailsSel)).filter(
                    d => !d.open
                )
                closedBeforePrint.forEach((d) => { d.open = true })
            })
            window.addEventListener('afterprint', () => {
                closedBeforePrint.forEach((d) => { d.open = false })
                closedBeforePrint = []
            })
        })
    }
}

export default collapsibleHeadings
