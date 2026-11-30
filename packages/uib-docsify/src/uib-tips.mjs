/** Tips plugin - displays random or specific tips from tips folder
 * @param {Partial<typeof DEFAULTS>} [options] ?
 * @return {(hook: object, vm: object) => void} ?
 */
export function uibTips(options = {}) {
    return function tipsPlugin(hook, vm) {
        const tipsCache = new Map()
        const tipsList = []
        const rotatingTips = new Set()
        let rotateInterval = null
        const tipsFiles = [
            'Browser and Node-RED are different contexts.md',
            'Compare uibuilder with Dashboard 2.md',
            'Creating a Single Page App.md',
            'Front-end templates.md',
            'Messages to the UI are automatically filtered.md',
            'No-code output is low-code.md',
            'Offline clients.md',
            'Send messages to Node-RED from the browser.md',
            'Send to UI from a function node.md',
            'uibuilder node outputs.md',
            'Where are my files.md'
        ]
        // get current page url
        const currentPage = `${window.location.origin}${window.location.pathname}`
        // get current hash
        const currentHash = window.location.hash.replace('#/', '').split('/')
        currentHash.pop() // remove last element (the page)
        let prefix = '/'
        if (currentHash.length > 0) {
            prefix = '../'.repeat(currentHash.length)
        }
        const tipsFolder = `${prefix}tips/`

        /** Safely get a single tip file
         * @param {string} filename - The tip filename to load
         * @return {string} The markdown content or error message
         */
        const getSingleTipFile = (filename) => {
            try {
                const url = `${currentPage}/${tipsFolder}${encodeURIComponent(filename)}`
                // Use XMLHttpRequest for better browser compatibility
                const xhr = new XMLHttpRequest()
                xhr.open('GET', url, false)
                xhr.send()

                if (xhr.status === 200) {
                    const content = xhr.responseText
                    // console.log('Tips plugin: Loaded tip file', url, content)
                    // Remove front matter and extract tip content
                    return content.replace(/^---[\s\S]*?---\n/, '').trim()
                    // console.log('Tips plugin: frontMatter?', window.$docsify.frontMatter.parseMarkdown(content))
                    // return content
                }
                return `**Tip Not Found**: Could not load tip file: "tips/${filename}"`
            } catch (error) {
                console.warn(`Failed to load tip file: "tips/${filename}"`, error)
                return `**Tip Not Found**: Could not load tip file: "tips/${filename}" (${error.message || 'Unknown error'})`
            }
        }

        // Load all tips from the tips folder
        const loadTips = async () => {
            if (tipsList.length > 0) return tipsList

            try {
                for (const file of tipsFiles) {
                    if (!tipsCache.has(file)) {
                        try {
                            // Use XMLHttpRequest for better browser compatibility
                            const xhr = new XMLHttpRequest()
                            xhr.open('GET', `${tipsFolder}${encodeURIComponent(file)}`, false)
                            xhr.send()

                            if (xhr.status === 200) {
                                const content = xhr.responseText
                                // Remove front matter and extract tip content
                                const tipContent = content.replace(/^---[\s\S]*?---\n/, '').trim()
                                const tipTitle = file.replace('.md', '')
                                tipsCache.set(file, { title: tipTitle, content: tipContent, })
                                tipsList.push({ file, title: tipTitle, content: tipContent, })
                            }
                        } catch (error) {
                            console.warn(`Failed to load tip: ${file}`, error)
                        }
                    }
                }
            } catch (error) {
                console.warn('Failed to load tips:', error)
            }
            return tipsList
        }

        /** Get a random tip from the available tips
         * @return {object|null} Random tip object or null if no tips available
         */
        const getRandomTip = () => {
            if (tipsFiles.length === 0) return null
            return tipsFiles[Math.floor(Math.random() * tipsFiles.length)]
        }

        /** Start the rotation timer for rotating tips */
        const startRotationTimer = () => {
            if (rotateInterval) return // Already running

            rotateInterval = setInterval(() => {
                rotatingTips.forEach((tipId) => {
                    // console.log('Rotating tip:', tipId)
                    const randomTip = getRandomTip()
                    if (randomTip) {
                        const tipMarkdown = getSingleTipFile(randomTip)
                        // Replace the DOM content of the div having an id of the tipId, with HTML from tipMarkdown
                        const tipElement = document.getElementById(tipId)
                        if (tipElement) {
                            // Convert markdown to HTML using Docsify's internal function
                            tipElement.innerHTML = tipHTML(randomTip, tipMarkdown)
                        }
                    }
                })
            }, 15000) // 60 seconds = 1 minute
        }

        // Process tip shortcodes in markdown
        hook.beforeEach(function (content) {
            // Ensure content is a string
            if (typeof content !== 'string') {
                console.warn('Tips plugin: content is not a string, skipping processing')
                return content
            }

            // Look for tip shortcodes: [tip] or [tip:filename] or [tip:random] or [tip:rotate]
            const tipRegex = /\[tip(?::([^\]]+))?\]/g // eslint-disable-line security/detect-unsafe-regex
            let match
            const replacements = []

            while ((match = tipRegex.exec(content)) !== null) {
                const [fullMatch, tipParam] = match
                replacements.push({ match: fullMatch, param: tipParam, })
            }

            if (replacements.length > 0) {
                // loadTips()

                for (const { match, param, } of replacements) {
                    let tipMarkdown = ''
                    let tipType = 'tip'
                    let tipTitle = ''
                    let tipFile = ''
                    const tipId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}` // eslint-disable-line @stylistic/newline-per-chained-call

                    if (!param || param === 'random') {
                        // Show random tip using Docsify include
                        const randomTip = getRandomTip()
                        if (randomTip) {
                            tipType = 'random-tip'
                            tipFile = randomTip
                            tipTitle = randomTip.replace('.md', '')
                            tipMarkdown = getSingleTipFile(randomTip)
                        }
                    } else if (param === 'rotate') {
                        // Show rotating tip with unique ID (will be handled by afterEach for rotation)
                        const randomTip = getRandomTip()
                        if (randomTip) {
                            tipType = 'rotating-tip'
                            tipFile = randomTip
                            tipTitle = randomTip.replace('.md', '')
                            rotatingTips.add(`${tipType}-${tipId}`)
                            tipMarkdown = getSingleTipFile(randomTip)
                        }
                    } else {
                        // Show specific tip by filename
                        if (param.endsWith('.md')) {
                            tipFile = param
                            tipTitle = param.replace('.md', '')
                        } else {
                            tipFile = `${param}.md`
                            tipTitle = param
                        }
                        tipMarkdown = getSingleTipFile(tipFile)
                    }

                    content = content.replace(match, shortcodeTipHTML(tipId, tipType, tipTitle, tipMarkdown))
                }
            }

            return content
        })

        /*
            <div id="rotating-tip-1757693356981-9gqwlggao" class="doctips docrotating-tip" title="Compare uibuilder with Dashboard 2">
                <div class="alert callout tip">
                    <p class="title"><span class="icon icon-tip"></span>Tip</p>
                    <p>
                        <em><span class="uib-name"><span class="uib-red">UI</span>BUILDER</span> node outputs</em>
                    </p>
                    <p></p>
                    <p>
                        Blah blah
                    </p>
                    <p></p>
                </div>
            </div>
        */

        // Start rotation timer after page content is loaded
        hook.doneEach(() => {
            if (rotatingTips.size > 0) {
                startRotationTimer()
            }
        })
    }
}

export default uibTips

function tipHTML(randomTip, tipMarkdown) {
    return /* html */`
<div class="alert callout tip">
    <p class="title"><span class="icon icon-tip"></span>Tip <span style="color:darkgrey;font-size:small;">&nbsp;&nbsp;(Changes every 15sec)</span></p>
    <p>
        <em>${randomTip.replace('.md', '').replace('uibuilder', '<span class="uib-name"><span class="uib-red">UI</span>BUILDER</span>')}</em>
    </p><p>
        ${window.marked(tipMarkdown)}
    </p>
</div>
`}

function shortcodeTipHTML(tipId, tipType, tipTitle, tipMarkdown) {
    return /* html */ `
<div id="${tipType}-${tipId}" class="doctips doc${tipType}" title="${tipTitle}">
<div class="alert callout tip">
    <p class="title"><span class="icon icon-tip"></span>Tip <span style="color:darkgrey;font-size:small;">&nbsp;&nbsp;(Changes every 15sec)</span></p>
    <p>
        <em>${tipTitle}</em>
    </p><p>
        ${tipMarkdown}
    </p>
</div>
</div>
`
}
