/* eslint-disable import-x/no-named-as-default */
// Defines window.$docsify. Keep this the FIRST import in entry.js so the config
// exists before docsify (or any self-registering docsify plugin) starts up.

// import mermaid from 'mermaid'
import mermaidPlugin from './docsify-mermaid.mjs'
import collapsibleHeadings from './collapsible-headings.mjs'
import sidebarEnhancements from './sidebar-enhancements.mjs'
import uibEnhancements from './uib-enhancements.mjs'
import uibTips from './uib-tips.mjs'
import sidebarCompat from './docsify-sidebar-compat.mjs'

// NB: mermaid must be loaded BEFORE docsify, so it's in a separate bundle. See mermaid-input.mjs

const version = '2026-11-28'
console.log(`uibuilder docsify app.js - version: ${version}`)

// mermaid.initialize({ startOnLoad: false, theme: 'dark', })

// Whatever is already on the page when this bundle runs (an inline
// `window.$docsify = {...}`, or classic plugin scripts that did
// `$docsify.plugins = [...]`) is kept: its options win over the defaults below
// and its plugins are installed before ours.
const existing = window.$docsify || {}

window.$docsify = {
    ...existing,
    loadSidebar: '.config/sidebar.md',
    name: 'UIBUILDER Documentation v8',
    repo: 'TotallyInformation/node-red-contrib-uibuilder',
    // coverpage: true,
    coverpage: '.config/coverpage.md',
    onlyCover: false,
    // homepage: 'README.md',
    executeScript: true,
    // loadNavbar: true,
    // mergeNavbar: true,
    autoHeader: false,
    logo: '/images/node-blue.svg',
    auto2top: true,
    alias: {
        // Moved pages
        '/dev/socket-js.*': '/dev/server-libs/socket.md',
        '/dev/tilib-js.*': '/dev/server-libs/tilib.md',
        '/dev/uiblib-js.*': '/dev/server-libs/uiblib.md',
        '/dev/web-js.*': '/dev/server-libs/web.md',
        '/roadmap/': '/roadmap/readme.md',

        '.*?/.config/(.*)': '/.config/$1',
        '.*?/images/(.*)': '/images/$1',
        '.*?/changelog': 'https://raw.githubusercontent.com/TotallyInformation/node-red-contrib-uibuilder/main/CHANGELOG.md',
        '.*?/uibhome': 'https://raw.githubusercontent.com/TotallyInformation/node-red-contrib-uibuilder/main/README.md',
        '/docs/(.*)': '/$1',
    },
    subMaxLevel: 1,
    search: {
        depth: 3,
        noData: 'No results!',
        placeholder: 'Search...',
    },
    pagination: {
        crossChapter: true,
        crossChapterText: true,
    },
    // notFoundPage: true,
    notFoundPage: '.config/404.md',
    mermaidConfig: {
        querySelector: '.mermaid',
    },
    flexibleAlerts: {
        // To match GFM, caution already and alias of attention
        attention: {
            label: 'Caution',
        },
    },

    plugins: [
        ...(existing.plugins || []),
        // Show Mermaid code blocks as diagrams
        mermaidPlugin({ theme: 'dark', }),
        // Wraps headings in details elements
        collapsibleHeadings({ open: true, }),
        // Tips plugin - displays random or specific tips from tips folder
        uibTips(),
        // UIBUILDER custom plugin
        uibEnhancements(),
        // Sidebar enhancements: resizable divider + Navigation/TOC tab switching
        sidebarEnhancements(),
        // v4-v5 compatibility plugin to enable the old style burger menu to work
        sidebarCompat(),
    ],
}
