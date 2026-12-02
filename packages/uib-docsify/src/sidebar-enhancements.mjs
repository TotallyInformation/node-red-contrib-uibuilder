/** Sidebar enhancements: resizable divider + Navigation/TOC tab switching
 * @param {Partial<typeof DEFAULTS>} [options] ?
 * @return {(hook: object, vm: object) => void} ?
 */
export function sidebarEnhancements(options = {}) {
    return function sidebarEnhancementsPlugin(hook, vm) {
        const STORAGE_KEY_WIDTH = 'uib-docs-sidebar-width'
        const STORAGE_KEY_TAB = 'uib-docs-sidebar-tab'
        const SIDEBAR_MIN = 160
        const SIDEBAR_MAX = 640

        // #region ──── Resize Handle ─────────────────────────────────────────────

        /** Apply a sidebar width in pixels, optionally persisting it
         * @param {number} widthPx - Width in pixels
         * @param {boolean} [persist] - Whether to save to localStorage (Default: false)
         */
        const applySidebarWidth = (widthPx, persist = false) => {
            document.documentElement.style.setProperty('--sidebar-width', `${widthPx}px`)
            const resizeHandle = document.querySelector('.sidebar-resize-handle')
            if (resizeHandle) resizeHandle.setAttribute('aria-valuenow', String(Math.round(widthPx)))
            if (persist) localStorage.setItem(STORAGE_KEY_WIDTH, `${widthPx}px`) // eslint-disable-line n/no-unsupported-features/node-builtins
        }

        hook.mounted(() => {
            // Restore saved sidebar width
            const savedWidth = localStorage.getItem(STORAGE_KEY_WIDTH) // eslint-disable-line n/no-unsupported-features/node-builtins
            if (savedWidth) document.documentElement.style.setProperty('--sidebar-width', savedWidth)

            // Create the draggable resize handle between sidebar and content
            const handle = document.createElement('div')
            handle.className = 'sidebar-resize-handle'
            handle.setAttribute('role', 'separator')
            handle.setAttribute('tabindex', '0')
            handle.setAttribute('aria-label', 'Sidebar resize handle. Use left/right arrow keys or mouse to resize.')
            handle.setAttribute('title', 'Sidebar resize handle. Use left/right arrow keys or mouse to resize.')
            handle.setAttribute('aria-orientation', 'vertical')
            handle.setAttribute('aria-valuemin', String(SIDEBAR_MIN))
            handle.setAttribute('aria-valuemax', String(SIDEBAR_MAX))
            const initialWidth = savedWidth ? parseInt(savedWidth, 10) : SIDEBAR_MIN
            handle.setAttribute('aria-valuenow', String(initialWidth))
            document.body.appendChild(handle)

            let isDragging = false
            let dragStartX = 0
            let dragStartWidth = 0

            handle.addEventListener('pointerdown', (e) => {
                const sidebar = document.querySelector('.sidebar')
                if (!sidebar) return
                isDragging = true
                dragStartX = e.clientX
                dragStartWidth = sidebar.getBoundingClientRect().width
                handle.classList.add('is-dragging')
                handle.setPointerCapture(e.pointerId)
                e.preventDefault()
            })

            handle.addEventListener('pointermove', (e) => {
                if (!isDragging) return
                const newWidth = Math.max(SIDEBAR_MIN, Math.min(SIDEBAR_MAX, dragStartWidth + (e.clientX - dragStartX)))
                applySidebarWidth(newWidth)
            })

            handle.addEventListener('keydown', (e) => {
                const sidebar = document.querySelector('.sidebar')
                if (!sidebar) return
                const currentWidth = sidebar.getBoundingClientRect().width
                let newWidth = currentWidth
                if (e.key === 'ArrowRight') {
                    newWidth = Math.min(SIDEBAR_MAX, currentWidth + 10)
                } else if (e.key === 'ArrowLeft') {
                    newWidth = Math.max(SIDEBAR_MIN, currentWidth - 10)
                } else if (e.key === 'Home') {
                    newWidth = SIDEBAR_MIN
                } else if (e.key === 'End') {
                    newWidth = SIDEBAR_MAX
                } else {
                    return
                }
                e.preventDefault()
                applySidebarWidth(newWidth, true)
            })

            handle.addEventListener('pointerup', () => {
                if (!isDragging) return
                isDragging = false
                handle.classList.remove('is-dragging')
                const sidebar = document.querySelector('.sidebar')
                if (sidebar) applySidebarWidth(sidebar.getBoundingClientRect().width, true)
            })
        })

        // #endregion ─────────────────────────────────────────────────

        // ---- Sidebar Tabs (Navigation / Page TOC) ----

        /** Activate a sidebar tab and show/hide panels accordingly
         * @param {'nav'|'toc'} tab - Which tab to show
         */
        const activateTab = (tab) => {
            const navBtn = document.querySelector('.sidebar-tab-btn[data-tab="nav"]')
            const tocBtn = document.querySelector('.sidebar-tab-btn[data-tab="toc"]')
            const sidebarNav = document.querySelector('.sidebar .sidebar-nav')
            const tocPanel = document.querySelector('.sidebar-toc-panel')
            if (!navBtn || !tocBtn || !sidebarNav || !tocPanel) return

            const isNav = tab === 'nav'
            navBtn.classList.toggle('active', isNav)
            tocBtn.classList.toggle('active', !isNav)
            navBtn.setAttribute('aria-selected', String(isNav))
            tocBtn.setAttribute('aria-selected', String(!isNav))
            sidebarNav.setAttribute('aria-hidden', String(!isNav))
            tocPanel.setAttribute('aria-hidden', String(isNav))
        }

        /** Scroll to a heading by ID without triggering a Docsify page re-render.
         * Setting window.location.hash causes Docsify's router to re-render the
         * whole page. Instead we scroll directly and update the URL via history API.
         * @param {string} id - The heading element ID to scroll to
         */
        const scrollToHeading = (id) => {
            const target = document.getElementById(id)
            if (!target) return
            target.scrollIntoView({ behavior: 'smooth', block: 'start', })
            const pageBase = window.location.hash.split('?')[0] || '#/'
            history.pushState(null, '', `${pageBase}?id=${id}`)
        }

        /** Class added to the heading (or its visible stand-in) while its ToC link is hovered/focused */
        const TOC_HOVER_CLASS = 'toc-hover-highlight'

        /** Return the element that should be highlighted for a heading.
         * Normally that is the heading itself. But if the heading sits inside a collapsed
         * <details> (e.g. the collapsible-headings plugin), it is not rendered, so the
         * <summary> of the outermost collapsed ancestor is used instead - the part the
         * reader can actually see. A heading inside its own <summary> is always visible.
         * @param {HTMLElement} heading The heading element
         * @return {HTMLElement} The element to highlight
         */
        const getVisibleTarget = (heading) => {
            let target = heading

            // Walk outwards; the last collapsed ancestor found is the outermost one
            for (let el = heading.parentElement; el; el = el.parentElement) {
                if (el.tagName !== 'DETAILS' || el.open) continue

                const summary = el.querySelector(':scope > summary')
                if (!summary || summary.contains(heading)) continue

                target = summary
            }

            return target
        }

        /** Remove any ToC hover highlight from the page */
        const clearTocHighlight = () => {
            document.querySelectorAll(`.${TOC_HOVER_CLASS}`).forEach((el) => el.classList.remove(TOC_HOVER_CLASS))
        }

        /** Highlight the content heading with the given id (replacing any existing highlight)
         * @param {string|undefined} id Heading id
         */
        const highlightTocHeading = (id) => {
            clearTocHighlight()
            const heading = id ? document.getElementById(id) : null
            if (heading) getVisibleTarget(heading).classList.add(TOC_HOVER_CLASS)
        }

        /** Every <details> section in the page content (the ToC's own <details> live in the sidebar, so are excluded)
         * @return {HTMLDetailsElement[]} All details elements
         */
        const getContentDetails = () => Array.from(document.querySelectorAll('.markdown-section details'))

        /** Sync the "toggle all" button with the real open/closed state of the page's sections.
         * Shows "Collapse all" while every section is open, otherwise "Expand all".
         * The button is hidden when the page has no <details> sections at all.
         */
        const refreshToggleAll = () => {
            const btn = document.querySelector('.sidebar-toc-toggle-all')
            if (!Object.hasOwn(btn, '_uib')) {
                btn._uib = {}
                btn._uib.open = true
            }
            const sections = getContentDetails()
            // ▢▣▼▶⊕⊖⊞⊟
            btn.textContent = btn._uib.open ? '⊟' : '⊞'
            btn.title = btn._uib.open ? 'Collapse all sections on this page' : 'Expand all sections on this page'
        }

        let toggleAllRefreshQueued = false

        /** Refresh the toggle-all button once on the next frame (many sections can fire `toggle` together) */
        const queueToggleAllRefresh = () => {
            if (toggleAllRefreshQueued) return
            toggleAllRefreshQueued = true
            requestAnimationFrame(() => {
                toggleAllRefreshQueued = false
                refreshToggleAll()
            })
        }

        /** Click handler: toggle all-open/all-closed */
        const toggleAllSections = () => {
            const btn = document.querySelector('.sidebar-toc-toggle-all')
            btn._uib.open = !btn._uib.open
            const sections = getContentDetails()
            sections.forEach((d) => {
                d.open = btn._uib.open
            })
            refreshToggleAll()
        }

        let toggleAllListenerBound = false

        /** Rebuild the page TOC from headings in the rendered content.
         * Any heading level from H2 to H6 may be included (H1 is always excluded).
         * Headings that have child headings are wrapped in <details><summary> to match
         * the collapsible style of the Navigation panel. Nesting is arbitrarily deep
         * and copes with skipped levels (e.g. an H4 directly under an H2).
         * @param {number} [minLevel] Lowest heading level to include (2-6). Default 2.
         * @param {number} [maxLevel] Highest heading level to include (2-6). Default 4.
         */
        const buildToc = (minLevel = 2, maxLevel = 4) => {
            const tocPanel = document.querySelector('.sidebar-toc-panel')
            if (!tocPanel) return

            // The page content is being replaced, so drop any highlight left over from the last page
            clearTocHighlight()

            // Delegated hover/focus handlers: bound once, because the panel element is reused
            // between rebuilds (only its contents are replaced)
            if (!tocPanel.dataset.hoverBound) {
                tocPanel.dataset.hoverBound = 'true'

                /** Nearest target
                 * @param {Event} e Event
                 * @return {HTMLElement|null} The ToC link the event happened in
                 */
                const linkOf = e => (e.target instanceof Element ? e.target.closest('[data-toc-target]') : null)

                const onEnter = (e) => {
                    const link = linkOf(e)
                    if (link) highlightTocHeading(link.dataset.tocTarget)
                }
                const onLeave = (e) => {
                    const link = linkOf(e)
                    // Ignore moves between elements inside the same link
                    if (link && !link.contains(e.relatedTarget)) clearTocHighlight()
                }

                tocPanel.addEventListener('pointerover', onEnter)
                tocPanel.addEventListener('pointerout', onLeave)
                tocPanel.addEventListener('focusin', onEnter)
                tocPanel.addEventListener('focusout', onLeave)
            }

            /** Keep the toggle-all button in step when a reader opens/closes a single section.
             * `toggle` doesn't bubble, so listen in the capture phase. Bound once for the document.
             */
            if (!toggleAllListenerBound) {
                toggleAllListenerBound = true
                document.addEventListener('toggle', (e) => {
                    if (e.target instanceof Element && e.target.closest('.markdown-section')) queueToggleAllRefresh()
                }, true)
            }

            // Sanitise the level range: H1 is never included, H6 is the maximum
            const lo = Math.min(6, Math.max(2, Math.trunc(Number(minLevel)) || 2))
            const hi = Math.min(6, Math.max(lo, Math.trunc(Number(maxLevel)) || 4))

            const selector = Array.from({ length: hi - lo + 1, }, (_, i) => `h${lo + i}`).join(', ')
            const mainContent = document.querySelector('.markdown-section')
            const headings = mainContent ? Array.from(mainContent.querySelectorAll(selector)) : []
            const pname = vm.frontmatter?.title || vm.frontmatter?.shortTitle || vm.route.path
            const pinfo = `${vm.route.path}${vm.route?.query?.id ? `#${vm.route.query.id}` : ''}`
            const pageH1 = mainContent?.querySelector('h1') || ''
            // Also gives the H1 the hover/focus highlight, via the delegated handlers below
            tocPanel.insertAdjacentHTML('afterBegin', /* html */`
                <div id="toc-title-grid">
                    <i id="toc-title" title="${pinfo} role="link" tabindex="0" data-toc-target="${pageH1.id}">
                        ${pname}
                    </i>
                </div>
            `)
            const titlePanel = document.getElementById('toc-title-grid')
            const pageTitle = document.getElementById('toc-title')

            // Make the page title a link back to the top of the content: the page's H1 (which docsify
            // gives an id), or failing that the top of the content area
            if (pname && mainContent) {
                const goToTop = () => {
                    if (pageH1?.id) scrollToHeading(pageH1.id) // same path as every other ToC entry
                    else mainContent.scrollIntoView({ block: 'start', })
                }
                pageTitle.addEventListener('click', goToTop)
                pageTitle.addEventListener('keydown', (e) => {
                    if (e.key === 'Enter') {
                        e.preventDefault()
                        goToTop()
                    }
                })
            }

            const toggleAll = document.createElement('button')
            toggleAll.type = 'button'
            toggleAll.className = 'sidebar-toc-toggle-all'
            toggleAll.addEventListener('click', toggleAllSections)
            // tocPanel.appendChild(toggleAll)
            titlePanel.appendChild(toggleAll)
            refreshToggleAll()
            // The sections may be created after the ToC is built (depends on plugin order), so refresh again
            queueToggleAllRefresh()

            if (headings.length === 0) {
                const empty = document.createElement('p')
                empty.className = 'sidebar-toc-empty'
                empty.textContent = 'No headings on this page.'
                tocPanel.appendChild(empty)
                return
            }

            /** Build a tree of headings. A heading's parent is the nearest
             * preceding heading with a lower level number.
             * @typedef {{level: number, label: string, id: string, children: Array<object>}} TocNode
             */
            /** @type {TocNode[]} */
            const roots = []
            /** @type {TocNode[]} */
            const stack = []

            headings.forEach((heading) => {
                /** @type {TocNode} */
                const node = {
                    level: Number(heading.tagName.slice(1)),
                    // Strip trailing '#' link anchors added by docsify-themeable
                    label: heading.textContent.replace(/\s*#\s*$/, '').trim(),
                    id: heading.id,
                    children: [],
                }

                while (stack.length > 0 && stack[stack.length - 1].level >= node.level) stack.pop()

                if (stack.length > 0) stack[stack.length - 1].children.push(node)
                else roots.push(node)

                stack.push(node)
            })

            /** Render a list of TOC nodes (recursively) into a <ul>
             * @param {TocNode[]} nodes Nodes to render
             * @return {HTMLUListElement} The rendered list
             */
            const renderList = (nodes) => {
                const ul = document.createElement('ul')

                nodes.forEach((node) => {
                    const li = document.createElement('li')
                    const className = `sidebar-toc-link sidebar-toc-h${node.level}`

                    if (node.children.length > 0) {
                        // Wrap in <details><summary> to match Navigation panel style
                        const details = document.createElement('details')
                        details.open = false
                        const summary = document.createElement('summary')
                        summary.className = className
                        summary.textContent = node.label
                        if (node.id) {
                            summary.dataset.tocTarget = node.id
                            summary.addEventListener('click', () => scrollToHeading(node.id))
                        }
                        details.appendChild(summary)
                        details.appendChild(renderList(node.children))
                        li.appendChild(details)
                    } else {
                        const btn = document.createElement('button')
                        btn.type = 'button'
                        btn.className = className
                        btn.textContent = node.label
                        if (node.id) {
                            btn.dataset.tocTarget = node.id
                            btn.addEventListener('click', () => scrollToHeading(node.id))
                        }
                        li.appendChild(btn)
                    }

                    ul.appendChild(li)
                })

                return ul
            }

            tocPanel.appendChild(renderList(roots))
        }

        // Visual ordering is handled entirely by CSS flex `order` values on
        // .sidebar's children (see index.css). This means we can simply append
        // our elements to .sidebar without caring about insertion timing or
        // what other plugins do — CSS guarantees the correct visual sequence:
        //   .app-name → .search → .sidebar-tabs → .sidebar-toc-panel → .sidebar-nav
        hook.doneEach(() => {
            const sidebarEl = document.querySelector('.sidebar')
            if (!sidebarEl) return

            // Create and append elements once; reuse them on subsequent page loads.
            if (!sidebarEl.querySelector('.sidebar-tabs')) {
                const tabsContainer = document.createElement('div')
                tabsContainer.className = 'sidebar-tabs'
                tabsContainer.setAttribute('role', 'tablist')
                tabsContainer.setAttribute('aria-label', 'Sidebar view')

                const navBtn = document.createElement('button')
                navBtn.className = 'sidebar-tab-btn'
                navBtn.dataset.tab = 'nav'
                navBtn.textContent = 'Navigation'
                navBtn.setAttribute('role', 'tab')
                navBtn.setAttribute('type', 'button')

                const tocBtn = document.createElement('button')
                tocBtn.className = 'sidebar-tab-btn'
                tocBtn.dataset.tab = 'toc'
                tocBtn.textContent = 'Page TOC'
                tocBtn.setAttribute('role', 'tab')
                tocBtn.setAttribute('type', 'button')

                tabsContainer.appendChild(navBtn)
                tabsContainer.appendChild(tocBtn)
                sidebarEl.appendChild(tabsContainer)

                tabsContainer.addEventListener('click', (e) => {
                    const btn = e.target.closest('[data-tab]')
                    if (!btn) return
                    activateTab(btn.dataset.tab)
                    localStorage.setItem(STORAGE_KEY_TAB, btn.dataset.tab) // eslint-disable-line n/no-unsupported-features/node-builtins
                })
            }

            if (!sidebarEl.querySelector('.sidebar-toc-panel')) {
                const tocPanel = document.createElement('div')
                tocPanel.className = 'sidebar-toc-panel'
                tocPanel.setAttribute('role', 'tabpanel')
                tocPanel.setAttribute('aria-label', 'Table of contents')
                sidebarEl.appendChild(tocPanel)
            }

            buildToc()
            activateTab(localStorage.getItem(STORAGE_KEY_TAB) || 'nav') // eslint-disable-line n/no-unsupported-features/node-builtins
        })
    }
}

export default sidebarEnhancements
