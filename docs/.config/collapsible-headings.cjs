/* !
 * docsify-collapsible-headings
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
(function () {
    'use strict'

    const DEFAULTS = {
        levels: [2, 3, 4, 5],
        open: true,
        ignore: '.no-collapse',
        className: 'collapsible',
        style: true,
    }

    const STYLE_ID = 'docsify-collapsible-headings-style'

    /** Returns 1-6 for an <h1>-<h6> element, otherwise 0.
     * @param {HTMLHeadingElement} el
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

    /**
     *
     * @param cls
     */
    function injectStyle(cls) {
        if (document.getElementById(STYLE_ID)) return

        const d = '.markdown-section details.' + cls
        const css = [
            d + ' > summary {',
            '  display: flex; align-items: center; gap: .5em;',
            '  cursor: pointer; list-style: none;',
            '}',
            d + ' > summary::-webkit-details-marker { display: none; }',
            d + ' > summary::before {',
            '  content: ""; flex: none; width: .45em; height: .45em;',
            '  border-right: 2px solid currentColor; border-bottom: 2px solid currentColor;',
            '  transform: rotate(-45deg); transition: transform .15s; opacity: .55;',
            '}',
            d + ' > summary:hover::before { opacity: 1; }',
            d + '[open] > summary::before { transform: rotate(45deg); }',
            d + ' > summary > h2,',
            d + ' > summary > h3,',
            d + ' > summary > h4,',
            d + ' > summary > h5 { flex: 1; margin: .5em 0; }'
        ].join('\n')

        const style = document.createElement('style')
        style.id = STYLE_ID
        style.textContent = css
        document.head.appendChild(style)
    }

    /** Wraps every direct-child heading of `root` at `level` in a <details>,
     * pulling in following siblings until a heading of the same or higher level.
     * @param {HTMLElement} root Current root element
     * @param {number} level Heading level
     * @param {object} opts Options
     */
    function wrapLevel(root, level, opts) {
        const tag = 'H' + level

        // Snapshot first: we mutate the DOM while iterating.
        const headings = Array.prototype.filter.call(root.children, function (el) {
            return el.tagName === tag && !(opts.ignore && el.matches(opts.ignore))
        })

        headings.forEach(function (heading) {
            const details = document.createElement('details')
            const summary = document.createElement('summary')

            details.className = opts.className + ' ' + opts.className + '-h' + level
            if (opts.open) details.open = true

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

    /** The plugin itself
     * @param hook
     * @param vm
     */
    function plugin(hook, vm) {
        const opts = Object.assign({}, DEFAULTS, (vm.config && vm.config.collapsible) || {})
        const cls = opts.className
        const detailsSel = 'details.' + cls
        let lastHeadingClick = 0

        /** Opens every collapsible ancestor of the element. Returns true if any changed.
         * @param {HTMLElement} el Current element
         * @return {boolean} True if the element changed
         */
        function openAncestors(el) {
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
        function revealId(id) {
            const el = id && document.getElementById(id)
            return el ? openAncestors(el) : false
        }

        /** Expands the sections containing the heading named in the current URL.
         * @param {*} scroll ?
         */
        function revealCurrent(scroll) {
            const id = idFromHref(window.location.hash)
            if (revealId(id) && scroll) {
                requestAnimationFrame(function () {
                    const el = document.getElementById(id)
                    if (el) el.scrollIntoView()
                })
            }
        }

        hook.doneEach(function () {
            const root = document.querySelector('.markdown-section')
            if (!root) return

            // if (opts.style) injectStyle(cls)

            // Deepest level first, so an outer section can swallow already-wrapped inner ones.
            opts.levels
                .slice()
                .sort(function (a, b) { return b - a })
                .forEach(function (level) { wrapLevel(root, level, opts) })

            revealCurrent(true)
        })

        hook.mounted(function () {
            // Capture phase so sections are open before docsify scrolls to the target.
            document.addEventListener('click', function (e) {
                const a = e.target.closest && e.target.closest('a[href]')
                if (!a) return

                // Docsify heading titles are <a class="anchor"> links, and a link inside a
                // <summary> swallows the native toggle, so toggle manually.
                const summary = a.closest('summary')
                const plainClick = e.button === 0 && !(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey)
                if (summary && a.classList.contains('anchor')
                    && summary.parentElement.matches(detailsSel) && plainClick) {
                    lastHeadingClick = Date.now()
                    summary.parentElement.open = !summary.parentElement.open
                    return
                }

                // Any other link (sidebar, TOC, in-page) that targets a heading: expand it.
                revealId(idFromHref(a.getAttribute('href')))
            }, true)

            window.addEventListener('hashchange', function () {
                // Don't instantly re-open a section the user just collapsed by clicking it.
                if (Date.now() - lastHeadingClick < 400) return
                revealCurrent(true)
            })

            // Make sure collapsed content isn't lost when printing.
            let closedBeforePrint = []
            window.addEventListener('beforeprint', function () {
                closedBeforePrint = Array.prototype.filter.call(
                    document.querySelectorAll(detailsSel),
                    function (d) { return !d.open }
                )
                closedBeforePrint.forEach(function (d) { d.open = true })
            })
            window.addEventListener('afterprint', function () {
                closedBeforePrint.forEach(function (d) { d.open = false })
                closedBeforePrint = []
            })
        })
    }

    window.$docsify = window.$docsify || {}
    window.$docsify.plugins = [].concat(plugin, window.$docsify.plugins || [])
})()
