// This does not work right now.

        /** Plugin to update the hash URI through scrolling
         * Not currently working as written
         */
        // function sectionHistoryPlugin(hook, vm) {
        //     let observer
        //     let lastScrollY = 0
        //     let scrollDirection = 'down'

        //     // Track scroll direction
        //     window.addEventListener('scroll', () => {
        //         const currentY = window.scrollY

        //         if (currentY !== lastScrollY) {
        //             scrollDirection = currentY > lastScrollY ? 'down' : 'up'
        //             lastScrollY = currentY
        //         }
        //     }, { passive: true, })

        //     /** Update the hash uri
        //      * @param {string} id HTML ID
        //      */
        //     function updateHash(id) {
        //         if (!id || location.hash === `#${id}`) return

        //         history.replaceState(
        //             history.state,
        //             '',
        //             `${location.pathname}${location.search}#${id}`
        //         )
        //     }

        //     /** Initialise everything */
        //     function initialise() {
        //         // Remove previous observer
        //         observer?.disconnect()

        //         // Observe summaries in the newly rendered page
        //         observer = new IntersectionObserver((entries) => {
        //             entries.forEach((entry) => {
        //                 const id = entry.target.querySelector('a[id]')?.id

        //                 if (!id) return

        //                 const rect = entry.boundingClientRect

        //                 if (scrollDirection === 'down') {
        //                     // Summary has passed above the viewport
        //                     if (!entry.isIntersecting && rect.top < 0) {
        //                         updateHash(id)
        //                     }
        //                 } else {
        //                     // Summary is returning into view
        //                     if (entry.isIntersecting && rect.top >= 0) {
        //                         updateHash(id)
        //                     }
        //                 }
        //             })
        //         }, {
        //             rootMargin: '0px 0px -99% 0px',
        //             threshold: 0,
        //         })

        //         document.querySelectorAll('.markdown-section details > summary').forEach((summary) => {
        //             observer.observe(summary)
        //         })

        //         lastScrollY = window.scrollY
        //     }

        //     // Docsify lifecycle
        //     hook.doneEach(() => {
        //         initialise()
        //     })

        //     // Clean up when Docsify is destroyed
        //     hook.beforeEach(() => {
        //         observer?.disconnect()
        //     })
        // },
