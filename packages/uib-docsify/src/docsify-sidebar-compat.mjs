/**
 * Docsify v5 compatibility shim: keeps the v4 `body.close` class in step with the v5 sidebar.
 *
 * v4 toggled `body.close` when you clicked the hamburger, and v4-era CSS (docsify-themeable,
 * the v4 vue/dark/buble themes, your own `body.close ...` rules) is keyed on it.
 * v5 no longer does that: it toggles `.show` on `aside.sidebar` instead. This plugin watches
 * that class and mirrors it onto <body>, so v4-style CSS keeps working unchanged.
 *
 * v4 semantics reproduced here:
 *   desktop: `close` = sidebar HIDDEN   (sidebar is open by default)
 *   mobile : `close` = sidebar SHOWN    (sidebar is hidden by default; the meaning is inverted)
 *
 * Not needed if you use docsify v5's own theme CSS (dist/themes/core.css), which is already
 * keyed on `.sidebar.show`.
 *
 * @param {{mobileQuery?: string, className?: string}} [options]
 *   mobileQuery - media query your v4 CSS uses for its mobile layout (default '(max-width: 768px)')
 *   className   - class to maintain on <body> (default 'close')
 * @return {*} Docsify plugin
 */
export function sidebarCompat(options = {}) {
    const { mobileQuery = '(max-width: 768px)', className = 'close' } = options

    return function sidebarCompatPlugin(hook) {
        hook.mounted(() => {
            const sidebar = document.querySelector('aside.sidebar')
            if (!sidebar) return

            const mobile = window.matchMedia(mobileQuery)

            const sync = () => {
                const shown = sidebar.classList.contains('show')
                document.body.classList.toggle(className, mobile.matches ? shown : !shown)
            }

            new MutationObserver(sync).observe(sidebar, { attributes: true, attributeFilter: ['class'] })
            mobile.addEventListener?.('change', sync)
            sync()
        })
    }
}

export default sidebarCompat
