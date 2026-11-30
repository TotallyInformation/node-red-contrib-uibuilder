import mermaid from 'mermaid'

/** Docsify plugin that renders mermaid fenced code blocks.
 *
 * Docsify renders an unknown-language fence as
 *   <pre data-lang="mermaid"><code>...highlighted text...</code></pre>
 * so after each page render we swap those blocks for <pre class="mermaid">
 * (using the original text) and let mermaid draw them.
 *
 * Any Mermaid config key can be passed through, e.g.
 *   mermaidPlugin({ theme: 'dark', flowchart: { curve: 'basis' } })
 * @param {*} options Options
 * @return {function} A docsify plugin fn
 */
export function mermaidPlugin(options = {}) {
    return function mermaidPluginInstall(hook) {
        hook.mounted(() => {
            mermaid.initialize({
                startOnLoad: false, // docsify renders pages after load, so we run it ourselves
                securityLevel: 'strict',
                theme: 'default',
                ...options,
            })
        })

        hook.doneEach(async () => {
            const blocks = document.querySelectorAll('.markdown-section pre[data-lang="mermaid"]')
            if (!blocks.length) return

            const nodes = Array.from(blocks, (pre) => {
                const target = document.createElement('pre')
                target.className = 'mermaid'
                target.textContent = pre.textContent
                pre.replaceWith(target)
                return target
            })

            try {
                await mermaid.run({ nodes, suppressErrors: true, })
            } catch (err) {
                console.error('[docsify-mermaid] render failed', err)
            }
        })
    }
}

export default mermaidPlugin
