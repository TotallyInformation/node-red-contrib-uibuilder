/* eslint-disable no-useless-assignment */
/* eslint-disable no-undef */
/* eslint-disable jsdoc/check-param-names */
/* eslint-disable @stylistic/no-multi-spaces */
/* eslint-disable jsdoc/valid-types */
// @ts-nocheck
/** This is the source main file for the uibuilder client library
 * @kind module
 * @module uibuilder
 * @description The client-side Front-End JavaScript for uibuilder in HTML Module form
 *   It provides a number of global objects that can be used in your own javascript.
 *   see the docs folder `./docs/uibuilder.module.md` for details of how to use this fully.
 *
 *   Please use the default index.js file for your own code and leave this as-is.
 *   See Uib._meta for client version string
 * @license Apache-2.0
 * @author Julian Knight (Totally Information)
 * @copyright (c) 2022-2026 Julian Knight (Totally Information)
 * Version: See version var in code
 */

const perf = new Map()
perf.set('loading uibuilder client library', performance.now())

// Fastest way to get the http headers
fetch(location.href, { method: 'HEAD', cache: 'no-store', }) // eslint-disable-line promise/catch-or-return
    .then((r) => {
        const h = {}
        r.headers.forEach((v, k) => h[k] = v)
        // console.log('>> >> HEADERS >> >> ', h, r)
        window.__uibHeaders = h
        perf.set('http headers', performance.now())
        document.dispatchEvent(new CustomEvent('uibuilder:httpHeadersReady', { detail: h, }))
        return
    })

// #region --- Type Defs --- //
/**
 * @typedef {string} html A string containing HTML markup
 * @type {import('./libs/uib-worker.mjs').UibHeaderWorker} Reference to header worker
 */
// #endregion --- Type Defs --- //

// We need the Socket.IO & ui libraries & the uib-var component  --- //
// @ts-ignore - Note: Only works when using esbuild to bundle
import Ui from './ui.mjs'
import io from 'socket.io-client' // eslint-disable-line import-x/no-named-as-default
import UibVar from '../components/uib-var.mjs'
import UibMeta from '../components/uib-meta.mjs'
import ApplyTemplate from '../components/apply-template.mjs'
import UibControl from '../components/uib-control.mjs'
import { reactive as createReactive, Reactive } from './reactive.mjs'
import { formatDate } from './libs/format-date-time.mjs'
// import uibHeaderWorker from './libs/uib-worker.mjs'
// import { dom } from './tinyDom'

// Incorporate the logger module - NB: This sets a global `log` object for use if it can.
// import logger from './logger'

const version = '8.0.0-src'

// #region --- Module-level utility functions --- //

// Detect whether the loaded library is minified or not
const isMinified = !(/param/).test(function (param) { })

// TODO - switch to logger module
// #region --- print/console - debugging output functions --- //

/** Custom logging. e.g. log(2, 'here:there', 'jiminy', {fred:'jim'})()
 * @return {Function} Log function @example log(2, 'here:there', 'jiminy', {fred:'jim'})()
 */
function log() {
    // Get the args
    const args = Array.from(arguments)
    // 1st arg is the log level/type
    let level = args.shift()
    let strLevel
    switch (level) {
        case 'trace':
        case 5: {
            if (log.level < 5) break
            level = 5 // make sure level is numeric
            strLevel = 'trace'
            break
        }

        case 'debug':
        case 4: {
            if (log.level < 4) break
            level = 4
            strLevel = 'debug'
            break
        }

        case 'log':
        case 3: {
            if (log.level < 3) break
            level = 3
            strLevel = 'log'
            break
        }

        case 'info':
        case '':
        case 2: {
            if (log.level < 2) break
            level = 2
            strLevel = 'info'
            break
        }

        case 'warn':
        case 1: {
            if (log.level < 1) break
            level = 1
            strLevel = 'warn'
            break
        }

        case 'error':
        case 'err':
        case 0: {
            if (log.level < 0) break
            level = 0
            strLevel = 'error'
            break
        }

        case 'print': {
            if (log.level < 0) break
            level = 0
            strLevel = 'print'
            break
        }

        default: {
            level = -1
            break
        }
    }

    // If set to something unknown, no log output
    if (strLevel === undefined) return function () { }

    // 2nd arg is a heading that will be colour highlighted
    const head = args.shift()

    // Bind back to console.log (could use console[strLevel] but some levels ignore some formatting, use console.xxx directly or dedicated fn)
    return Function.prototype.bind.call(
        console[log.LOG_STYLES[strLevel].console],
        console,
        `%c${log.LOG_STYLES[strLevel].pre}${strLevel}%c [${head}]`,
        `${log.LOG_STYLES.level} ${log.LOG_STYLES[strLevel].css}`,
        `${log.LOG_STYLES.head} ${log.LOG_STYLES[strLevel].txtCss}`,
        ...args
    )
}

// Nice console styling
log.LOG_STYLES = {
    // 0
    print: {
        css: 'background: grey; color: yellow;',
        txtCss: 'color: grey;',
        pre: '➡️',
        console: 'log',
    },
    error: {
        css: 'background: red; color: black;',
        txtCss: 'color: red; ',
        pre: '⛔ ',
        console: 'error', // or trace
    },
    // 1
    warn: {
        css: 'background: darkorange; color: black;',
        txtCss: 'color: darkorange; ',
        pre: '⚠ ',
        console: 'warn',
    },
    // 2
    info: {
        css: 'background: aqua; color: black;',
        txtCss: 'color: aqua;',
        pre: '❗ ',
        console: 'info',
    },
    // 3
    log: {
        css: 'background: grey; color: yellow;',
        txtCss: 'color: grey;',
        pre: '',
        console: 'log',
    },
    // 4
    debug: {
        css: 'background: chartreuse; color: black;',
        txtCss: 'color: chartreuse;',
        pre: '',
        console: 'debug',
    },
    // 5
    trace: {
        css: 'background: indigo; color: yellow;',
        txtCss: 'color: hotpink;',
        pre: '',
        console: 'log',
    },

    names: ['print', 'error', 'warn', 'info', 'log', 'debug', 'trace'],
    reset: 'color: inherit;',
    head: 'font-weight:bold; font-style:italic;',
    level: 'font-weight:bold; border-radius: 3px; padding: 2px 5px; display:inline-block;',
}

/** Default log level - Warn (@since v7.1.0) */
log.default = 1
let ll

// Check if the script element was found and get the data-log-level attribute (only numeric levels allowed here)
let scriptElement
try {
    scriptElement = document.currentScript
    ll = scriptElement.getAttribute('logLevel')
} catch (e) {}

// Otherwise check if the import url (for ESM only) has a logLevel query param
if (ll === undefined) {
    try {
        const url = new URL(import.meta.url).searchParams
        ll = url.get('logLevel')
    } catch (e) {}
}

// If either found, check numeric and set default level if so
if (ll !== undefined) {
    ll = Number(ll)
    if (isNaN(ll)) {
        console.warn(`[Uib:constructor] Cannot set logLevel to "${scriptElement?.getAttribute('logLevel')}". Defaults to 0 (error).`)
        log.default = 0
    } else log.default = ll
}

// Set current level to default
log.level = log.default

// log.default = isMinified ? 0 : 1  // When using minified lib, assume production and only log errors otherwise also log warn

//#endregion

/** A hack to dynamically load a remote module and wait until it is loaded
 * @param {string} url The URL of the module to load
 * @return {object|null} Either the result object or null (if the load fails)
 */
// function loadModule(url) { // eslint-disable-line no-unused-vars
//     let done

//     import(url)
//         .then(res => {
//             log('debug', '>> then >>', res)()
//             done = res
//         })
//         .catch(err => {
//             console.error(`[uibuilder:loadModule] Could not load module ${url}`, err)
//             done = null
//         })

//     //  eslint-disable-next-line no-empty
//     while (!done) { } // eslint-disable-line no-unmodified-loop-condition

//     return done
// }

/** Convert JSON to Syntax Highlighted HTML - uses JsonViewer module if present
 * If the `json-viewer` custom element is registered, delegates to its static
 * `renderToHTML` method. Otherwise falls back to the built-in regex renderer.
 * @param {object} json A JSON/JavaScript Object
 * @return {html} Object reformatted as highlighted HTML
 */
function syntaxHighlight(json) {
    if (json === undefined) {
        return '<span class="undefined">undefined</span>'
    }

    // Use the json-viewer component's pure renderer if it is loaded
    try {
        if (JsonViewer) return JsonViewer.renderToHTML(json, { includeStyles: false, })
    } catch (e) { /* Fall through to built-in renderer on failure */ }

    // Built-in regex-based fallback renderer
    try {
        json = JSON.stringify(json, undefined, 4)
        // json = json.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;') // eslint-disable-line newline-per-chained-call
        json = json.replace(/("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g, function (match) {
            let cls = 'number'
            if ((/^"/).test(match)) {
                if ((/:$/).test(match)) {
                    cls = 'key'
                } else {
                    cls = 'string'
                }
            } else if ((/true|false/).test(match)) {
                cls = 'boolean'
            } else if ((/null/).test(match)) {
                cls = 'null'
            }
            return `<span class="${cls}">${match}</span>`
        })
    } catch (e) {
        json = `Syntax Highlight ERROR: ${e.message}`
    }
    return json
}

/** msg._ui handling functions */
const _ui = new Ui(window, log, syntaxHighlight)

// #endregion --- Module-level utility functions --- //

/** Define and export the Uib class - note that an instance of the class is also exported in the wrap-up
 * @typicalname uibuilder
 */
export const Uib = class Uib {
    // #region ------- Class variables ------- //

    // #region Static variables
    static _meta = {
        version: version,
        type: 'module',
        displayName: 'uibuilder',
    }
    // #endregion ---- ----

    // #region private class vars
    // How many times has the loaded instance connected to Socket.IO (detect if not a new load?)
    connectedNum = 0
    // event listener callbacks by property name
    // #events = {}
    // Socket.IO channel names
    _ioChannels = { control: 'uiBuilderControl', client: 'uiBuilderClient', server: 'uiBuilder', }
    /** setInterval reference for pings @type {number|undefined} */
    #pingInterval
    // onChange event callbacks
    #propChangeCallbacks = {}
    // onTopic event callbacks
    #msgRecvdByTopicCallbacks = {}
    // Is Vue available?
    isVue = false
    // What version? Set in startup if Vue is loaded. Won't always work
    vueVersion = undefined
    /** setInterval id holder for Socket.IO checkConnect
     * @type {number|null}
     */
    #timerid = null
    /** True when disconnect() was called intentionally - prevents _onDisconnect from triggering auto-reconnect
     * @type {boolean}
     */
    #manualDisconnect = false
    // Holds the reference ID for the internal msg change event handler so that it can be cancelled
    #MsgHandler
    // Placeholder for io.socket - can't make a # var until # fns allowed in all browsers
    _socket
    // Placeholder for an observer that watches the whole DOM for changes - can't make a # var until # fns allowed in all browsers
    _htmlObserver
    // Has showMsg been turned on?
    #isShowMsg = false
    // Has showStatus been turned on?
    #isShowStatus = false
    // If true, URL hash changes send msg back to node-red. Controlled by watchUrlHash()
    #sendUrlHash = false
    // Used to help create unique element ID's if one hasn't been provided, increment on use
    #uniqueElID = 0
    // Reference to our mini web worker
    // #headerWorker = uibHeaderWorker
    // Externally accessible command functions (NB: Case must match) - remember to update _uibCommand for new commands
    #extCommands = [
        'elementExists',
        'get',
        'getManagedVarList',
        'getWatchedVars',
        'htmlSend',
        'include',
        'navigate',
        'scrollTo',
        'set',
        'showMsg',
        'showStatus',
        'showOverlay',
        'uiGet',
        'uiWatch',
        'watchUrlHash',
    ]
    /** @type {Object<string, string>} Managed uibuilder variables */
    #managedVars = {}
    // What status variables to show via showStatus()
    #showStatus = {
        online: { var: 'online', label: 'Online?', description: 'Is the browser online?', },
        ioConnected: { var: 'ioConnected', label: 'Socket.IO connected?', description: 'Is Socket.IO connected?', },
        connectedNum: { var: 'connectedNum', label: '# reconnections', description: 'How many times has Socket.IO had to reconnect since last page load?', },

        clientId: { var: 'clientId', label: 'Client ID', description: 'Static client unique id set in Node-RED. Only changes when browser is restarted.', },
        tabId: { var: 'tabId', label: 'Browser tab ID', description: 'Static unique id for the browser\'s current tab', },
        cookies: { var: 'cookies', label: 'Cookies', description: 'Cookies set in Node-RED', },
        httpNodeRoot: { var: 'httpNodeRoot', label: 'httpNodeRoot', description: 'From Node-RED\' settings.js, affects URL\'s. May be wrong for pages in sub-folders', },
        pageName: { var: 'pageName', label: 'Page name', description: 'Actual name of this page', },

        ioNamespace: { var: 'ioNamespace', label: 'SIO namespace', description: 'Socket.IO namespace - unique to each uibuilder node instance', },
        // ioPath: { 'var': 'ioPath', 'label': 'SIO path', 'description': '', }, // no longer needed in the modern client
        socketError: { var: 'socketError', label: 'Socket error', description: 'If the Socket.IO connection has failed, says why', },

        msgsSent: { var: 'msgsSent', label: '# msgs sent', description: 'How many standard messages have been sent to Node-RED?', },
        msgsReceived: { var: 'msgsReceived', label: '# msgs received', description: 'How many standard messages have been received from Node-RED?', },
        msgsSentCtrl: { var: 'msgsSentCtrl', label: '# control msgs sent', description: 'How many control messages have been sent to Node-RED?', },
        msgsCtrlReceived: { var: 'msgsCtrlReceived', label: '# control msgs received', description: 'How many control messages have been received from Node-RED?', },
        originator: { var: 'originator', label: 'Node Originator', description: 'If the last msg from Node-RED was from a `uib-sender` node, this will be its node id so that messasges can be returned to it', },
        topic: { var: 'topic', label: 'Default topic', description: 'Optional default topic to be included in outgoing standard messages', },

        started: { var: 'started', label: 'Has uibuilder client started?', description: 'Whether `uibuilder.start()` ran successfully. This should self-run and should not need to be run manually', },
        version: { var: 'version', label: 'uibuilder client version', description: 'The version of the loaded uibuilder client library', },
        serverTimeOffset: { var: 'serverTimeOffset', label: 'Server time offset (Hrs)', description: 'The number of hours difference between the Node-red server and the client', },
    }
    // Track ui observers (see uiWatch)
    #uiObservers = {}
    // CSS selector for querySelectorAll to find elements with known uib attributes.
    // NOTE: CSS cannot match attribute name prefixes, so this covers known names.
    //       _uibAttrScanOne handles any uib-prefixed attributes found on matched elements.
    #uibAttrSel = '[uib-topic], [data-uib-topic], [uib-var], [data-uib-var], [uib-if], [data-uib-if]'
    // #endregion --- ---

    // #region public class vars
    // TODO Move to proper getters
    // #region Externally read-only (via .get method)
    // version - moved to _meta
    // Has the initial Socket.IO connection been made? Used to detect if a page reload or just a disconnect/reconnect
    initialConnect = null
    // How many times has the client reconnected to Socket.IO since the page was loaded? Note that this will be 0 on the initial connection, so can be used to detect a page reload vs a disconnect/reconnect
    reconnected = 0
    /** Client ID set by uibuilder on connect */
    clientId = ''
    /** The collection of cookies provided by uibuilder */
    cookies = {}
    /** Copy of last control msg object received from sever */
    ctrlMsg = {}
    /** Is Socket.IO client connected to the server? */
    ioConnected = false
    // Is the library running from a minified version?
    isMinified = isMinified
    // Is the browser tab containing this page visible or not?
    isVisible = false
    // Remember the last page (re)load/navigation type: navigate, reload, back_forward, prerender
    lastNavType = ''
    // Max msg size that can be sent over Socket.IO - updated by "client connect" msg receipt
    maxHttpBufferSize = 1048576
    /** Last std msg received from Node-RED */
    msg = {}
    /** number of messages sent to server since page load */
    msgsSent = 0
    /** number of messages received from server since page load */
    msgsReceived = 0
    /** number of control messages sent to server since page load */
    msgsSentCtrl = 0
    /** number of control messages received from server since page load */
    msgsCtrlReceived = 0
    /** Is the client online or offline? */
    online = navigator.onLine
    /** last control msg object sent via uibuilder.send() @since v2.0.0-dev3 */
    sentCtrlMsg = {}
    /** last std msg object sent via uibuilder.send() */
    sentMsg = {}
    /** placeholder to track time offset from server, see fn socket.on(ioChannels.server ...) */
    serverTimeOffset = null
    /** placeholder for a socket error message */
    socketError = null
    // tab identifier from session storage
    tabId = ''
    // Actual name of current page (set in constructor)
    pageName = null
    // Is the DOMPurify library loaded? Updated in start()
    purify = false
    // Is the Markdown-IT library loaded? Updated in start()
    markdown = false
    // Current URL hash. Initial set is done from start->watchHashChanges via a set to make it watched
    urlHash = location.hash
    // HTTP Headers on initial load - contain useful uibuilder info
    httpHeaders = {}
    // Array of Markdown-IT plugins to use (NB: Has to be set by user, no defaults)
    ui_md_plugins = []
    // #endregion ---- ----
    // TODO Move to proper getters/setters
    // #region Externally Writable (via .set method, read via .get method)
    /** Default originator node id - empty string by default
     * @type {string}
     */
    originator = ''
    /** Default topic - used by send if set and no topic provided
     * @type {(string|undefined)}
     */
    topic = undefined
    /** Either undefined or a reference to a uib router instance
     * Set by uibrouter, do not set manually.
     */
    uibrouterinstance
    /** Set by uibrouter, do not set manually */
    uibrouter_CurrentRoute
    // #endregion ---- ----
    // #region Unlikely to be needed externally
    autoSendReady = true
    httpNodeRoot = '' // Node-RED setting (via cookie)
    ioNamespace = ''
    ioPath = ''
    retryFactor = 1.5       // starting delay factor for subsequent reconnect attempts
    retryMs = 2000          // starting retry ms period for manual socket reconnections workaround
    storePrefix = 'uib_'    // Prefix for all uib-related localStorage
    started = false
    // NOTE: These can only change when a client (re)connects
    socketOptions = {
        path: this.ioPath,
        // https://developer.mozilla.org/en-US/docs/Web/API/WebSockets_API
        // https://developer.mozilla.org/en-US/docs/Web/API/WebTransport_API
        // https://socket.io/get-started/webtransport
        // NOTE: webtransport requires HTTP/3 and TLS. HTTP/2 & 3 not yet available in Node.js
        // transports: ['polling', 'websocket', 'webtransport'],
        transports: ['polling', 'websocket'],
        // Using callback so that they are updated automatically on (re)connect
        // Only put things in here that will be valid for a websocket connected session
        auth: (cb) => {
            cb({
                clientVersion: version,
                clientId: this.clientId,
                pathName: window.location.pathname,
                urlParams: Object.fromEntries(new URLSearchParams(location.search)),
                pageName: this.pageName,
                tabId: this.tabId,
                lastNavType: this.lastNavType,
                connectedNum: ++this.connectedNum,
                // Used to calculate the diff between the server and client connection timestamps - reported if >1 minute
                browserConnectTimestamp: (new Date()).toISOString(),
            })
        },
        transportOptions: {
            // Can only set headers when polling
            polling: {
                extraHeaders: {
                    'x-clientid': `${Uib._meta.displayName}; ${Uib._meta.type}; ${Uib._meta.version}; ${this.clientId}`,
                },
            },
        },
    }
    // #endregion --- ---
    // #endregion --- ---

    // #endregion --- End of class variables ---

    // #region ------- Getters and Setters ------- //

    // Change logging level dynamically (affects both console. and print.)
    set logLevel(level) {
        log.level = level
        console.log(
            '%c❗ info%c [logLevel]',
            `${log.LOG_STYLES.level} ${log.LOG_STYLES.info.css}`,
            `${log.LOG_STYLES.head} ${log.LOG_STYLES.info.txtCss}`,
            `Set to ${level} (${log.LOG_STYLES.names[level - 1]})`
        ) /* changeLogLevel(level)*/
    }
    get logLevel() { return log.level }

    get meta() { return Uib._meta }

    /** Function to set uibuilder properties to a new value - works on any property except _* or #*
     * Also triggers any event listeners.
     * Supports nested property paths (e.g., 'myvar.aprop' or 'myvar["bprop"]').
     * Example: this.set('msg', {topic:'uibuilder', payload:42});
     * Example: this.set('myvar.nested.prop', 42);
     * @param {string} prop Any uibuilder property who's name does not start with a _ or #
     * @param {*} val The set value of the property or a string declaring that a protected property cannot be changed
     * @param {boolean} [store] If true, the variable is also saved to the browser localStorage if possible
     * @param {boolean} [autoload] If true & store is true, on load, uib will try to restore the value from the store automatically
     * @return {*} Input value
     */
    set(prop, val, store = false, autoload = false) {
        // Check for excluded properties - we don't want people to set these
        if (prop.startsWith('_') || prop.startsWith('#')) {
            log('warn', 'Uib:set', `Cannot use set() on protected property "${prop}"`)()
            return `Cannot use set() on protected property "${prop}"`
        }

        // Check if this is a nested property path (contains . or [)
        const { hasSubPath, rootVarName, splitNestedPath, } = this.varNameSubPathChk(prop, 'set')
        // console.log('🪲 is nested?', { prop, isNestedPath, rootProp, nestedPath, })

        // Check for an old value
        const oldVal = hasSubPath
            ? this.getVarNameNestedValue(prop) // returns undefined if not existing
            : this.get(prop) // returns undefined if not existing

        if (hasSubPath && splitNestedPath) {
            // Ensure root property exists and is an object
            if (this[rootVarName] == null || typeof this[rootVarName] !== 'object') {
                this[rootVarName] = {}
            }
            // Set the nested property
            this.setVarNameNestedValue(this[rootVarName], splitNestedPath, val)
            // Keep track of all managed variables (track root property for nested paths)
            this.#managedVars[rootVarName] = rootVarName
        } else {
            // We must add the var to the uibuilder object
            this[prop] = val
            // Keep track of all managed variables (track root property for nested paths)
            this.#managedVars[prop] = prop
        }

        // If requested, save to store (save the entire root object for nested paths)
        if (store === true) this.setStore(rootVarName, hasSubPath ? this[rootVarName] : val, autoload)

        log('trace', 'Uib:set', `prop set - prop: ${prop}, val: `, val, ` store: ${store}, autoload: ${autoload}`)()

        // Trigger this prop's event callbacks (listeners which are set by this.onChange)
        // Fire event for the root property (since that's what actually changed)
        const eventProp = hasSubPath ? rootVarName : prop
        const eventVal = this[eventProp] // get the current value of the root property (which will include the nested changes if it's a nested path)

        // trigger an event on the prop name, pass both the name and value to the event details
        this._dispatchCustomEvent('uibuilder:propertyChanged', { prop: eventProp, value: eventVal, oldValue: oldVal, store: store, autoload: autoload, })
        this._dispatchCustomEvent(`uibuilder:propertyChanged:${eventProp}`, { prop: eventProp, value: eventVal, oldValue: oldVal, store: store, autoload: autoload, })
        // if the prop name is "msg", and the change didn't come from the server, also trigger
        if (prop === 'msg' && val && val?._from !== 'server') {
            if (!val?._from) val._from = 'local'
            this._dispatchCustomEvent('uibuilder:stdMsgReceived', val)
            if (val.topic) this._dispatchCustomEvent(`uibuilder:msg:topic:${val.topic}`, val)
        }

        // And return the (root) value for good measure
        return eventVal
    }

    /** Function to get the value of a uibuilder property
     * Supports nested property paths (e.g., 'myvar.aprop' or 'myvar["bprop"]').
     * Example: uibuilder.get('msg')
     * Example: uibuilder.get('myvar.nested.prop')
     * @param {string} prop The name of the property to get as long as it does not start with a _ or #
     * @return {*|undefined} The current value of the property
     */
    get(prop) {
        // Handle special properties first - these are either protected or virtual properties that don't exist directly on the uibuilder object
        if (prop.startsWith('_') || prop.startsWith('#')) {
            log('warn', 'Uib:get', `Cannot use get() on protected property "${prop}"`)()
            return
        }
        if (prop === 'version') return Uib._meta.version
        if (prop === 'msgsCtrl') return this.msgsCtrlReceived
        if (prop === 'reconnections') return this.connectedNum

        // Extract root property for nested paths
        // const { hasSubPath, rootVarName, } = this._nestedPath(prop)
        const { hasSubPath, rootVarName, } = this.varNameSubPathChk(prop, 'get')

        // Handle nested paths
        if (hasSubPath) {
            const value = this.getVarNameNestedValue(prop)
            if (value === undefined) {
                log('log', 'Uib:get', `get() - property "${prop}" is undefined`)()
            }
            return value
        }

        if (this[prop] === undefined) {
            log('log', 'Uib:get', `get() - property "${prop}" is undefined`)()
        }
        return this[prop]
    }

    /** Write to localStorage if possible. console error output if can't write
     * Also uses this.storePrefix
     * @example
     *   uibuilder.setStore('fred', 42)
     *   console.log(uibuilder.getStore('fred'))
     * @param {string} id localStorage var name to be used (prefixed with 'uib_')
     * @param {*} value value to write to localstore
     * @param {boolean} [autoload] If true, on load, uib will try to restore the value from the store
     * @return {boolean} True if succeeded else false
     */
    setStore(id, value, autoload = false) {
        let autoVars = {}
        if (autoload === true) {
            try {
                autoVars = this.getStore('_uibAutoloadVars') || {}
            } catch (e) {}
        }
        if (typeof value === 'object') {
            try {
                value = JSON.stringify(value)
            } catch (e) {
                log('error', 'Uib:setStore', 'Cannot stringify object, not storing. ', e)()
                return false
            }
        }
        try {
            localStorage.setItem(this.storePrefix + id, value)
            if (autoload) {
                autoVars[id] = id
                try {
                    localStorage.setItem(this.storePrefix + '_uibAutoloadVars', JSON.stringify(autoVars))
                } catch (e) {
                    log('error', 'Uib:setStore', 'Cannot save autoload list. ', e)()
                }
            }
            this._dispatchCustomEvent('uibuilder:propertyStored', { prop: id, value: value, autoload: autoload, })
            return true
        } catch (e) {
            log('error', 'Uib:setStore', 'Cannot write to localStorage. ', e)()
            return false
        }
    }

    /** Attempt to get and re-hydrate a key value from localStorage
     * Note that all uib storage is automatically prefixed using this.storePrefix
     * @param {*} id The key of the value to attempt to retrieve
     * @return {*|null|undefined} The re-hydrated value of the key or null if key not found, undefined on error
     */
    getStore(id) {
        try {
            // @ts-ignore
            return JSON.parse(localStorage.getItem(this.storePrefix + id))
        } catch (e) { }
        try {
            return localStorage.getItem(this.storePrefix + id)
        } catch (e) {
            return undefined
        }
    }

    /** Remove a given id from the uib keys in localStorage
     * @param {*} id The key to remove
     */
    removeStore(id) {
        try {
            localStorage.removeItem(this.storePrefix + id)
        } catch (e) { }
    }

    /** Returns a list of the externally accessible command functions that are available to be called from Node-RED
     * @return {string[]} List of externally accessible command functions
     */
    getCommandList() {
        return this.#extCommands
    }

    /** Returns a list of uibuilder properties (variables) that can be watched with onChange
     * @return {Object<string,string>} List of uibuilder managed variables
     */
    getManagedVarList() {
        return this.#managedVars
    }

    getWatchedVars() {
        return Object.keys(this.#propChangeCallbacks)
    }

    // #endregion ------- --------

    // #region ------- Our own event handling system ---------- //

    /** Standard fn to create a custom event with details & dispatch it
     * @param {string} title The event name
     * @param {*} details Any details to pass to event output
     * @private
     */
    _dispatchCustomEvent(title, details) {
        const event = new CustomEvent(title, { detail: details, })
        document.dispatchEvent(event)
    }

    // See the this.#propChangeCallbacks & msgRecvdByTopicCallbacks private vars

    /** Register on-change event listeners for uibuilder tracked properties
     * Make it possible to register a function that will be run when the property changes.
     * Note that you can create listeners for non-existant properties
     * @example uibuilder.onChange('msg', (msg) => { console.log('uibuilder.msg changed! It is now: ', msg) })
     *
     * @param {string} prop The property of uibuilder that we want to monitor
     * @param {Function} callback The function that will run when the property changes, parameter is the new value of the property after change
     * @return {number} A reference to the callback to cancel, save and pass to uibuilder.cancelChange if you need to remove a listener
     */
    onChange(prop, callback) {
        // Note: Property does not have to exist yet

        // console.debug(`[Uib:onchange] pushing new callback (event listener) for property: ${prop}`)

        // Create a new array or add to the array of callback functions for the property in the events object
        // if (this.#events[prop]) {
        //     this.#events[prop].push(callback)
        // } else {
        //     this.#events[prop] = [callback]
        // }

        // Make sure we have an object to receive the saved callback, update the latest reference number
        if (!this.#propChangeCallbacks[prop]) this.#propChangeCallbacks[prop] = { _nextRef: 1, }
        else this.#propChangeCallbacks[prop]._nextRef++

        const nextCbRef = this.#propChangeCallbacks[prop]._nextRef

        // Register the callback function. It is saved so that we can remove the event listener if we need to
        const propChangeCallback = this.#propChangeCallbacks[prop][nextCbRef] = function propChangeCallback(e) {
            // If the prop name matches the 1st arg in the onChange fn:
            if (prop === e.detail.prop) {
                const value = e.detail.value
                // console.warn('[Uib:onChange:evt] uibuilder:propertyChanged. ', e.detail)
                // Set the callback fn's `this` and its single argument to the msg
                callback.call(value, value)
            }
        }

        document.addEventListener('uibuilder:propertyChanged', propChangeCallback)

        return nextCbRef
    } // ---- End of onChange() ---- //

    cancelChange(prop, cbRef) {
        document.removeEventListener('uibuilder:propertyChanged', this.#propChangeCallbacks[prop][cbRef])
        delete this.#propChangeCallbacks[prop][cbRef]
        // this.#propChangeCallbacks[topic]._nextRef-- // Don't bother, let the ref# increase
    }

    /** Register a change callback for a specific msg.topic (works for std and ctrl msgs)
     * Similar to onChange but more convenient if needing to differentiate by msg.topic.
     * @example let otRef = uibuilder.onTopic('mytopic', function(){ console.log('Received a msg with msg.topic=`mytopic`. msg: ', this) })
     * To cancel a change listener: uibuilder.cancelTopic('mytopic', otRef)
     * Since v7.6, added ctrl msgs so that <uib-var> and uib-topic in HTML can process control as well as standard msgs
     *
     * @param {string} topic The msg.topic we want to listen for
     * @param {Function} callback The function that will run when an appropriate msg is received. `this` inside the callback as well as the cb's single argument is the received msg.
     * @return {number} A reference to the callback to cancel, save and pass to uibuilder.cancelTopic if you need to remove a listener
     */
    onTopic(topic, callback) {
        // Make sure we have an object to receive the saved callback, update the latest reference number
        if (!this.#msgRecvdByTopicCallbacks[topic]) this.#msgRecvdByTopicCallbacks[topic] = { _nextRef: 1, }
        else this.#msgRecvdByTopicCallbacks[topic]._nextRef++

        const nextCbRef = this.#msgRecvdByTopicCallbacks[topic]._nextRef

        // Register the callback function. It is saved so that we can remove the event listener if we need to
        const msgRecvdEvtCallback = this.#msgRecvdByTopicCallbacks[topic][nextCbRef] = function msgRecvdEvtCallback(e) {
            const msg = e.detail
            // console.log('[Uib:onTopic:evt] uibuilder:stdMsgReceived where topic matches. ', e.detail)
            if (msg.topic === topic) {
                // Set the callback fn's `this` and its single argument to the msg
                callback.call(msg, msg)
            }
        }

        document.addEventListener('uibuilder:stdMsgReceived', msgRecvdEvtCallback)
        document.addEventListener('uibuilder:ctrlMsgReceived', msgRecvdEvtCallback)

        return nextCbRef
    }

    cancelTopic(topic, cbRef) {
        document.removeEventListener('uibuilder:stdMsgReceived', this.#msgRecvdByTopicCallbacks[topic][cbRef])
        document.removeEventListener('uibuilder:ctrlMsgReceived', this.#msgRecvdByTopicCallbacks[topic][cbRef])
        // this.#msgRecvdCallbacks[topic]._nextRef-- // Don't bother, let the ref# increase
    }

    /** Trigger event listener for a given property
     * Called when uibuilder.set is used
     *
     * @param {*} prop The property for which to run the callback functions
     * arguments: Additional arguments contain the value to pass to the event callback (e.g. newValue)
     */
    // emit(prop) {
    //     var evt = this.#events[prop]
    //     if (!evt) {
    //         return
    //     }
    //     var args = Array.prototype.slice.call(arguments, 1)
    //     for (var i = 0; i < evt.length; i++) {
    //         evt[i].apply(this, args)
    //     }
    //     log('trace', 'Uib:emit', `${evt.length} listeners run for prop ${prop} `)()
    // }

    /** Forcibly removes all event listeners from the events array
     * Use if you need to re-initialise the environment
     */
    // clearEventListeners() {
    //     this.#events = []
    // } // ---- End of clearEventListeners() ---- //

    /** Clear a single property event listeners
     * @param {string} prop The property of uibuilder for which we want to clear the event listener
     */
    // clearListener(prop) {
    //     if (this.#events[prop]) delete this.#events[prop]
    // }

    // #endregion ---------- End of event handling system ---------- //

    // #region ------- General Utility Functions -------- //

    /** Check supplied msg from server for a timestamp - if received, work out & store difference to browser time
     * @param {object} receivedMsg A message object recieved from Node-RED
     * @return {void} Updates self.serverTimeOffset if different to previous value
     * @private
     */
    _checkTimestamp(receivedMsg) {
        if (Object.prototype.hasOwnProperty.call(receivedMsg, 'serverTimestamp')) {
            const serverTimestamp = new Date(receivedMsg.serverTimestamp)
            // @ts-ignore
            const offset = Math.round(((new Date()) - serverTimestamp) / 3600000) // in ms /3.6m to get hours
            if (offset !== this.serverTimeOffset) {
                log('trace', `Uib:checkTimestamp:${this._ioChannels.server} (server)`, `Offset changed to: ${offset} from: ${this.serverTimeOffset}`)()
                this.set('serverTimeOffset', offset)
            }
        }
    }

    /** Returns a new array containing the intersection of the 2 input arrays
     * @param {Array} a1 Array to check
     * @param {Array} a2 Array to intersect
     * @return {Array} The intersection of the 2 arrays (may be an empty array)
     */
    arrayIntersect(a1, a2) {
        return a1.filter(uName => a2.includes(uName))
    }

    /** Copies a uibuilder variable to the browser clipboard
     * @param {string} varToCopy The name of the uibuilder variable to copy to the clipboard
     */
    copyToClipboard(varToCopy) {
        let data = ''
        try {
            data = JSON.stringify(this.get(varToCopy))
        } catch (e) {
            log('error', 'copyToClipboard', `Could not copy "${varToCopy}" to clipboard.`, e.message)()
        }
        navigator.clipboard.writeText(data)
    } // --- End of copyToClipboard --- //

    /** Creates a sandboxed evaluator function for string expressions that can reference properties on a provided context object
     *  A safer alternative to using eval()
     * - Uses the Function constructor to create a new function with the context passed as an argument,
     *   and uses a with() block to allow direct access to context properties.
     * - Catches and logs any errors during function creation, returning a safe default function that returns false if creation fails.
     * @param {string} expression - The expression to evaluate
     * @return {Function} - Evaluator function
     */
    createSafeEvaluator(expression) {
        // Validate the expression (basic security check)
        if (typeof expression !== 'string' || expression.trim() === '') {
            throw new Error('Expression must be a non-empty string')
        }

        // Create function with explicit parameter to avoid global scope access
        // The context will be passed as an argument, making available variables explicit
        try {
            return new Function('context', `
                // 'use strict';
                with (context) {
                    return (${expression});
                }
            `)
        } catch (error) {
            log('error', 'uibuilder:createSafeEvaluator', 'Failed to create evaluator:', error)()
            return () => false // Return safe default function
        }
    }

    /** Does the chosen CSS Selector currently exist?
     * Automatically sends a msg back to Node-RED unless turned off.
     * @param {string} cssSelector Required. CSS Selector to examine for visibility
     * @param {boolean} [msg] Optional, default=true. If true also sends a message back to Node-RED
     * @return {boolean} True if the element exists
     */
    elementExists(cssSelector, msg = true) {
        const el = document.querySelector(cssSelector)

        let exists = false
        if (el !== null) exists = true

        if (msg === true) {
            this.send({
                payload: exists,
                info: `Element "${cssSelector}" ${exists ? 'exists' : 'does not exist'}`,
            })
        }

        return exists
    }

    /** Creates a safe evaluator function for template (string) expressions. A safer alternative to using eval()
     * - will retry several times if variables are not yet available, and defaults to false if still not successful after retries.
     * @param {string} expression - The expression to evaluate (e.g., "pageData.status || pageData.since")
     * @param {object} context - The context object containing variables (e.g., { pageData })
     * @param {object} [options] - Configuration options {maxRetries, retryDelay, defaultValue, noWarn}
     * @param {number=} options.maxRetries Optional, default=3
     * @param {number=} options.retryDelay Optional, default=300
     * @param {boolean=} options.defaultValue Optional, default=false
     * @param {boolean=} options.noWarn Optional, default=false
     * @return {Promise<boolean>} - Resolves to true/false
     */
    async evaluateWithRetry(expression, context, options = {}) {
        if (!expression) return
        const {
            maxRetries = 3,
            retryDelay = 300,
            defaultValue = false,
            noWarn = false,
        } = options

        // Create a safe evaluation function
        const evaluator = this.createSafeEvaluator(expression)

        for (let attempt = 0; attempt <= maxRetries; attempt++) {
            try {
                const result = evaluator(context)
                // console.log(`🪲[uibuilder:evaluateWithRetry] Attempt ${attempt + 1} for expression "${expression}" with result:`, result)

                // Convert to boolean and check if we got a meaningful result
                // (not undefined/null on first attempts)
                if (result !== undefined && result !== null) {
                    // return Boolean(result)
                    return result
                }

                // If this was the last attempt, return default
                if (attempt === maxRetries) {
                    return defaultValue
                }

                // Wait before retry
                await this.sleep(retryDelay)
            } catch (error) {
                let out = 'warn'
                if (noWarn) out = 'trace'
                log(out, 'uibuilder:evaluateWithRetry', `Evaluation attempt ${attempt + 1} failed:`, error.message)()

                if (attempt === maxRetries) {
                    return defaultValue
                }

                await this.sleep(retryDelay)
            }
        }

        return defaultValue
    }

    /** Format a Date using Intl with optional pattern support.
     * @param {Date|string|number} date Input JS Date, date string, or timestamp
     * @param {string} [pattern] Optional pattern string
     * @param {string} [locale] Locale code. Defaults to browser locale.
     * @return {string} Formatted date string
     */
    formatDate = formatDate

    /** Format a number using the INTL standard library - compatible with uib-var filter function
     * @param {number} value Number to format
     * @param {number} decimalPlaces Number of decimal places to include. Default=no default
     * @param {string} intl standard locale spec, e.g. "ja-JP" or "en-GB". Default=navigator.language
     * @param {object} opts INTL library options object. Optional
     * @return {string} formatted number
     * @see https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number/toLocaleString
     */
    formatNumber(value, decimalPlaces, intl, opts) {
        if (typeof value === 'string') value = Number(value)
        if (isNaN(value)) {
            log('error', 'formatNumber', `Value must be a number. Value type: "${typeof value}"`)()
            return 'NaN'
        }
        if (!opts) opts = {}
        if (!intl) intl = navigator.language ? navigator.language : 'en-GB'
        if (typeof decimalPlaces === 'number') {
            opts.minimumFractionDigits = decimalPlaces
            opts.maximumFractionDigits = decimalPlaces
        }
        let out
        try {
            out = Number(value).toLocaleString(intl, opts)
        } catch (e) {
            log('error', 'formatNumber', `${e.message}. value=${value}, dp=${decimalPlaces}, intl="${intl}", opts=${JSON.stringify(opts)}`)()
            return 'NaN'
        }
        return out
    }

    /** Attempt to get rough size of an object
     * @param {*} obj Any serialisable object
     * @return {number|undefined} Rough size of object in bytes or undefined
     */
    getObjectSize(obj) {
        let size
        try {
            const jsonString = JSON.stringify(obj)
            // Encode the string to a Uint8Array and measure its length
            const encoder = new TextEncoder()
            const uint8Array = encoder.encode(jsonString)
            size = uint8Array.length
        } catch (e) {
            log('error', 'uibuilder:getObjectSize', 'Could not stringify, cannot determine size', obj, e)()
        }
        return size
    }

    /** Returns true if a uibrouter instance is loaded, otherwise returns false
     * @return {boolean} true if uibrouter instance loaded else false
     */
    hasUibRouter() {
        return !!this.uibrouterinstance
    }

    /** Check if something is an object and not null
     * @param {*} value value to check
     * @return {boolean} True if an object & not null
     */
    isObject(value) {
        return typeof value === 'object' && value !== null
    }

    /** Return true if the value is primative (string, number, etc)
     * @param {*} value Input to test
     * @return {boolean} True if a primative value
     */
    isPrimitive(value) {
        return value === null || (typeof value !== 'object' && typeof value !== 'function')
    }

    /** Check if an attribute name is a uibuilder-specific attribute.
     * Matches names starting with 'uib-', 'data-uib-', or ':'.
     * @param {string} name The attribute name to check
     * @return {boolean} True if the attribute name is a uib attribute
     */
    isUibAttribute(name) {
        return name.startsWith('uib-') || name.startsWith('data-uib-') || name.startsWith(':')
    }

    /** Only keep the URL Hash & ignoring query params
     * @param {string} url URL to extract the hash from
     * @return {string} Just the route id
     */
    keepHashFromUrl(url) {
        if (!url) return ''
        return '#' + url.replace(/^.*#(.*)/, '$1').replace(/\?.*$/, '')
    }

    /** Standardised logging function that uses the log level system and can be extended in the future to do more than just log to the console
     * @param {...*} arguments The arguments to log,
     *   first argument can optionally be a log level string or number (e.g., 'info', 'warn', 'error', 'debug', 'trace')
     *   2nd argument can optionally be a source string to identify the source of the log (e.g., 'uibuilder:myFunction')
     *   Remaining arguments are the data to log, can be multiple and of any type.
     */
    log() {
        log(...arguments)()
    }

    /** Output the current call stack to the console */
    logStack() {
        const stack = this.stack()
        stack.shift() // Drop 1st entry as it's always the logStack function itself
        console.log('%cCall stack:', log.LOG_STYLES.info.css, stack)
        // log('info', 'Uib:logStack', 'Call stack:', this.stack())()
    }

    /** Makes a null or non-object into an object. If thing is already an object.
     * If not null, moves "thing" to {payload:thing}
     * @param {*} thing Thing to check
     * @param {string} [property] property that "thing" is moved to if not null and not an object. Default='payload'
     * @return {!object} _
     */
    makeMeAnObject(thing, property) {
        if (!property) property = 'payload'
        if (typeof property !== 'string') {
            log('warn', 'uibuilder:makeMeAnObject', `WARNING: property parameter must be a string and not: ${typeof property}`)()
            property = 'payload'
        }
        let out = {}
        if (thing !== null && thing.constructor.name === 'Object') {
            out = thing
        } else if (thing !== null) {
            out[property] = thing
        }
        return out
    } // --- End of make me an object --- //

    /** Navigate to a new page or a new route (hash)
     * @param {string} url URL to navigate to. Can be absolute or relative (to current page) or just a hash for a route change
     * @return {Location} The new window.location string
     */
    navigate(url) {
        if (url && url.startsWith('#')) window.location.hash = url
        if (url) window.location.assign(url)
        return window.location
    }

    /** Create and return a randomised UUID
     * Uses the browsers crypto library if available (newer browsers)
     * or something based on the timestamp and a random number
     * @return {string} The UUID
     */
    randomUUID() {
        return (typeof crypto !== 'undefined' && crypto.randomUUID)
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36)
                .substring(2, 11)}`
    }

    /** Wrap a provided variable in a proxy object so that it can be used reactively
     * Uses the Reactive module
     * @param {*} srcvar The source variable to wrap
     * @return {Proxy} A proxy object that can be used reactively
     */
    reactive(srcvar) {
        return createReactive(srcvar)
    }

    /** Get the Reactive class for advanced usage
     * @return {Function} The Reactive class constructor
     * @example
     * const ReactiveClass = uib.getReactiveClass()
     * const reactiveInstance = new ReactiveClass(data, customEventDispatcher)
     * const proxy = reactiveInstance.create()
     */
    getReactiveClass() {
        return Reactive
    }

    /** Fast but accurate number rounding (https://stackoverflow.com/a/48764436/1309986 solution 2)
     * Half away from zero method (AKA "commercial" rounding), most common type
     * @param {number} num The number to be rounded
     * @param {number} decimalPlaces Number of DP's to round to
     * @return {number} Rounded number
     */
    round(num, decimalPlaces) {
        const p = Math.pow(10, decimalPlaces || 0)
        const n = (num * p) * (1 + Number.EPSILON)
        return Math.round(n) / p
    }

    /** Set the default originator. Set to '' to ignore. Used with uib-sender.
     * @param {string} [originator] A Node-RED node ID to return the message to
     */
    setOriginator(originator = '') {
        this.set('originator', originator)
    }

    /** HTTP Ping/Keep-alive - makes a call back to uibuilder's ExpressJS server and receives a 204 response
     * Can be used to keep sessions alive.
     * @example
     *   uibuilder.setPing(2000) // repeat every 2 sec. Re-issue with ping(0) to turn off repeat.
     *   uibuilder.onChange('ping', function(data) {
     *      console.log('pinger', data)
     *   })
     * @param {number} ms Repeat interval in ms
     */
    setPing(ms = 0) {
        const oReq = new XMLHttpRequest() // not using common doAdminApiv3
        oReq.addEventListener('load', () => {
            const headers = (oReq.getAllResponseHeaders()).split('\r\n')
            const elapsedTime = Number(new Date()) - Number((oReq.responseURL.split('='))[1])
            this.set('ping', {
                success: !!((oReq.status === 201) || (oReq.status === 204)), // true if one of the listed codes else false
                status: oReq.status,
                headers: headers,
                url: oReq.responseURL,
                elapsedTime: elapsedTime,
            })
        })
        if (this.#pingInterval) {
            clearInterval(this.#pingInterval)
            this.#pingInterval = undefined
        }
        oReq.open('GET', `${this.httpNodeRoot}/uibuilder/ping?t=${Number(new Date())}`)
        oReq.send()
        if (ms > 0) {
            this.#pingInterval = setInterval(() => {
                oReq.open('GET', `${this.httpNodeRoot}/uibuilder/ping?t=${Number(new Date())}`)
                oReq.send()
            }, ms)
        }
    }

    /** Promise-based (async) sleep utility
     * @param {number} ms - Milliseconds to sleep
     * @return {Promise<void>} - Resolves after the specified time
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms))
    }

    /** Get the current call stack as an array of objects containing file, function, line, column, and raw information.
     * Sheesh! Sometimes JavaScript is a PAIN. The stack property of an Error object is not yet an official standard
     * and is implemented differently across browsers. So we have to do a bunch of parsing to try to get a consistent
     * output across browsers. We will attempt to parse the stack trace in Chromium, Firefox, and Safari formats, and
     * return an array of objects with the same properties for each line of the stack trace.
     * @return {Array<{file:string,function:string,line:number,column:number,raw:string}>} Stack array
     */
    stack() {
        /** Map a Chromium stack trace line to an object with function, file, line, and column properties.
         * @param {string} line Input stack trace line from Chromium, e.g. "    at myFunction (http://example.com/script.js:10:15)"
         * param {string} [raw] Optional raw line to include in output if parsing fails. Defaults to the input line.
         * @return {object} An object with function, file, line, column, and raw properties extracted from the stack trace line
         */
        function _stackMapChromium(line) {
            // console.log(arguments, arguments.length === 2 ? arguments[1] : '--no raw--')
            let raw
            if (arguments.length === 2) {
                // console.log('Using provided raw line for output: ', arguments[1])
                raw = arguments[1]
            } else {
                // console.log('No raw line provided, using input line for output: ', line)
                raw = line
            }

            // Check line for "at <" - if so, there is no function name, so we need to adjust the regex to account for that
            if (line.includes('at <')) {
                // No function name case
                line = line.replace('at <', 'at anonymous (<') + ')' // Replace with a placeholder function name so that the regex can still capture the file, line, and column
            }
            const match = line.match(/at\s+(.*)\s+\((.*):(\d+):(\d+)\)/) || line.match(/at\s+(.*):(\d+):(\d+)/)
            if (match) {
                return {
                    function: match[1],
                    file: match[2],
                    line: parseInt(match[3], 10),
                    column: parseInt(match[4], 10),
                    raw,
                }
            }
            return { raw, }
        }
        /** Map a Firefox stack trace line to a Chromium-like format for easier parsing.
         * @param {string} line Input stack trace line from Firefox, e.g. "myFunction@http://example.com/script.js:10:15"
         * @return {object} An object with function, file, line, column, and raw properties extracted from the stack trace line
         */
        function _stackMapFirefox(line) {
            const raw = line
            line = line
                .replace(/^@/, 'anonymous@')
                .replace(/debugger eval code/g, '<anonymous>')
                .replace(/^(.*)@(.*):(\d+):(\d+)$/, '    at $1 ($2:$3:$4)')
            return _stackMapChromium(line, raw)
        }
        /** Map a Safari stack trace line to a Chromium-like format for easier parsing.
         * Note that Safari does not include line or column numbers, so these will be set to 0.
         *      It does not even include the calling script file name :(
         * @param {string} line Input stack trace line from Safari, e.g. "myFunction@http://example.com/script.js"
         * @return {object} An object with function, file (<safari-unknown>), line (0), column (0), and raw properties extracted from the stack trace line
         */
        function _stackMapSafari(line) {
            const raw = line
            line = line
                .replace(/^global code@/, 'anonymous@')
                .replace(/^(.*)@$/, '    at $1 (<safari-unknown>:0:0)')
            return _stackMapChromium(line, raw)
        }

        const stack = (new Error()).stack
        let splitStack, mapStack
        let type = 'unknown'
        // Is this a Safari browser? Safari has a different stack trace format and doesn't include the "at" keyword, so we need to adjust for that
        if (stack.includes('at ')) {
            // Chromium case - we can parse the stack as is, dropping the first 2 lines which are just "Error" and the current function
            type = 'chromium'
            splitStack = stack.split('\n').slice(2)
            mapStack = splitStack.map(_stackMapChromium)
        } else if (stack.endsWith('@')) {
            // Safari case - it is cr@p and does not include line or column numbers, so we will just return the raw stack lines as the file and function with line and column as null. We also need to drop the first line which is just "Error"
            type = 'safari'
            // console.trace() // Does not trace other than this fn on Safari unlike other browsers.
            splitStack = stack.split('\n').slice(1) // Remove the first line
            mapStack = splitStack.map(_stackMapSafari)
        } else if (stack.includes('@')) {
            // else is this Firefox? Firefox also has a different format, It uses "@" instead of "at" and doesn't include the column number, so we need to adjust for that as well
            type = 'firefox'
            // Firefox case - we will replace "@" with "at" and add a placeholder column number to make it compatible with our regex parsing below
            splitStack = stack.split('\n').slice(1, -1) // Remove the first & last lines
            mapStack = splitStack.map(_stackMapFirefox)
        } else {
            // Unknown format, return raw stack as a single entry
            return [{ raw: stack, file: undefined, function: undefined, line: undefined, column: undefined, }]
        }

        return mapStack
    }

    /** Convert JSON to Syntax Highlighted HTML
     * @param {object} json A JSON/JavaScript Object
     * @return {html} Object reformatted as highlighted HTML
     */
    syntaxHighlight(json) {
        return syntaxHighlight(json)
    }

    /** Returns true/false or a default value for truthy/falsy and other values
     * @param {string|number|boolean|*} val The value to test
     * @param {any} deflt Default value to use if the value is not truthy/falsy
     * @return {boolean|any} The truth! Or the default
     */
    truthy(val, deflt) {
        let ret
        if (['on', 'On', 'ON', 'true', 'True', 'TRUE', '1', true, 1].includes(val)) ret = true
        else if (['off', 'Off', 'OFF', 'false', 'False', 'FALSE', '0', false, 0].includes(val)) ret = false
        else ret = deflt
        return ret
    }

    /** Joins all arguments as a URL string
     * see http://stackoverflow.com/a/28592528/3016654
     * since v1.0.10, fixed potential double // issue
     * arguments {string} URL fragments
     * @return {string} _
     */
    urlJoin() {
        const paths = Array.prototype.slice.call(arguments)
        const url = '/' + paths.map(function (e) {
            return e.replace(/^\/|\/$/g, '')
        })
            .filter(function (e) {
                return e
            })
            .join('/')
        return url.replace('//', '/')
    }

    /** Turn on/off/toggle sending URL hash changes back to Node-RED
     * @param {string|number|boolean|undefined} [toggle] Optional on/off/etc
     * @return {boolean} True if we will send a msg to Node-RED on a hash change
     */
    watchUrlHash(toggle) {
        this.#sendUrlHash = this.truthy(toggle, this.#sendUrlHash !== true)
        return this.#sendUrlHash
    }

    /** DEPRECATED FOR NOW - wasn't working properly.
     * Is the chosen CSS Selector currently visible to the user? NB: Only finds the FIRST element of the selection.
     * Requires IntersectionObserver (available to all mainstream browsers from early 2019)
     * Automatically sends a msg back to Node-RED.
     * Requires the element to already exist.
     * @return {false} False if not visible
     */
    elementIsVisible() {
        const info = 'elementIsVisible has been temporarily DEPRECATED as it was not working correctly and a fix is complex'
        log('error', 'uib:elementIsVisible', info)()
        this.send({ payload: 'elementIsVisible has been temporarily DEPRECATED as it was not working correctly and a fix is complex', })
        return false
    }

    // #endregion -------- -------- -------- //

    // #region ------- UI/DOM handlers --------- //

    // #region -- Direct to _ui --
    // ! NOTE: Direct assignments change the target `this` to here. Use with caution
    // However, also note that the window/jsdom and the window.document
    // references are now static in _ui so not impacted by this.

    /** Simplistic jQuery-like document CSS query selector, returns an HTML Element
     * NOTE that this fn returns the element itself. Use $$ to get the properties of 1 or more elements.
     * If the selected element is a <template>, returns the first child element.
     * type {HTMLElement}
     * @param {string} cssSelector A CSS Selector that identifies the element to return
     * @return {HTMLElement|null} Selected HTML element or null
     */
    $ = _ui.$

    /** CSS query selector that returns ALL found selections. Matches the Chromium DevTools feature of the same name.
     * NOTE that this fn returns an array showing the PROPERTIES of the elements whereas $ returns the element itself
     * @param {string} cssSelector A CSS Selector that identifies the elements to return
     * @return {HTMLElement[]} Array of DOM elements/nodes. Array is empty if selector is not found.
     */
    $$ = _ui.$$

    /** Reference to the full ui library */
    $ui = _ui

    /** Add 1 or several class names to an element
     * @param {string|string[]} classNames Single or array of classnames
     * @param {HTMLElement} el HTML Element to add class(es) to
     */
    addClass = _ui.addClass

    /** Apply a source template tag to a target html element
     * NOTES:
     * - styles in ALL templates are accessible to all templates.
     * - scripts in templates are run AT TIME OF APPLICATION (so may run multiple times).
     * - scripts in templates are applied in order of application, so variables may not yet exist if defined in subsequent templates
     * @param {HTMLElement} source The source element
     * @param {HTMLElement} target The target element
     * @param {boolean} onceOnly If true, the source will be adopted (the source is moved)
     */
    applyTemplate = _ui.applyTemplate

    /** Column metadata object definition
     * @typedef columnDefinition
     * @property {number} index The column index number
     * @property {boolean} hasName Whether the column has a defined name or not
     * @property {string} title The title of the column. Shown in the table header row
     * @property {string=} name Optional. A defined column name that will be added as the `data-col-name` to all cells in the column if defined
     * @property {string|number=} key Optional. A key value (currently unused)
     * @property {"string"|"date"|"number"|"html"=} dataType FOR FUTURE USE. Optional. What type of data will this column contain?
     * @property {boolean=} editable FOR FUTURE USE. Optional. Can cells in this column be edited?
     */

    /** Builds an HTML table from an array (or object) of objects
     * 1st row is used for columns.
     * If an object of objects, inner keys are used to populate th/td `data-col-name` attribs.
     * @param {Array<object>|object} data Input data array or object
     * @param {object} opts Table options
     *   @param {Array<columnDefinition>=} opts.cols Column metadata. If not provided will be derived from 1st row of data
     * @return {HTMLTableElement|HTMLParagraphElement} Output HTML Element
     */
    buildHtmlTable(data, opts = {}) {
        return _ui.buildHtmlTable(data, opts)
    }

    /** Directly add a table to a parent element.
     * @param {Array<object>|Array<Array>|object} data  Input data array or object. Object of objects gives named rows. Array of objects named cols. Array of arrays no naming.
     * @param {object} [opts] Build options
     *   @param {Array<columnDefinition>=} opts.cols Column metadata. If not provided will be derived from 1st row of data
     *   @param {HTMLElement|string} opts.parent Default=body. The table will be added as a child instead of returned. May be an actual HTML element or a CSS Selector
     *   @param {boolean=} opts.allowHTML Optional, default=false. If true, allows HTML cell content, otherwise only allows text. Always sanitise HTML inputs
     */
    createTable(data = [], opts = { parent: 'body', }) {
        _ui.createTable(data, opts)
    }

    /** Converts markdown text input to HTML if the Markdown-IT library is loaded
     * Otherwise simply returns the text
     * @param {string} mdText The input markdown string
     * @return {string} HTML (if Markdown-IT library loaded and parse successful) or original text
     */
    convertMarkdown(mdText) {
        return _ui.convertMarkdown(mdText)
    }

    /** ASYNC: Include HTML fragment, img, video, text, json, form data, pdf or anything else from an external file or API
     * Wraps the included object in a div tag.
     * PDF's, text or unknown MIME types are also wrapped in an iFrame.
     * @param {string} url The URL of the source file to include
     * @param {object} uiOptions Object containing properties recognised by the _uiReplace function. Must at least contain an id
     * param {string} uiOptions.id The HTML ID given to the wrapping DIV tag
     * param {string} uiOptions.parentSelector The CSS selector for a parent element to insert the new HTML under (defaults to 'body')
     */
    async include(url, uiOptions) {
        await _ui.include(url, uiOptions)
    }

    /** Attach a new remote script to the end of HEAD synchronously
     * NOTE: It takes too long for most scripts to finish loading
     *       so this is pretty useless to work with the dynamic UI features directly.
     * @param {string} url The url to be used in the script src attribute
     */
    loadScriptSrc(url) {
        _ui.loadScriptSrc(url)
    }

    /** Attach a new remote stylesheet link to the end of HEAD synchronously
     * NOTE: It takes too long for most scripts to finish loading
     *       so this is pretty useless to work with the dynamic UI features directly.
     * @param {string} url The url to be used in the style link href attribute
     */
    loadStyleSrc(url) {
        _ui.loadStyleSrc(url)
    }

    /** Attach a new text script to the end of HEAD synchronously
     * NOTE: It takes too long for most scripts to finish loading
     *       so this is pretty useless to work with the dynamic UI features directly.
     * @param {string} textFn The text to be loaded as a script
     */
    loadScriptTxt(textFn) {
        _ui.loadScriptTxt(textFn)
    }

    /** Attach a new text stylesheet to the end of HEAD synchronously
     * NOTE: It takes too long for most scripts to finish loading
     *       so this is pretty useless to work with the dynamic UI features directly.
     * @param {string} textFn The text to be loaded as a stylesheet
     */
    loadStyleTxt(textFn) {
        _ui.loadStyleTxt(textFn)
    }

    /** Load a dynamic UI from a JSON web reponse
     * @param {string} url URL that will return the ui JSON
     */
    loadui(url) {
        _ui.loadui(url)
    }

    /** Remove All, 1 or more class names from an element
     * @param {undefined|null|""|string|string[]} classNames Single or array of classnames. If undefined, "" or null, remove all classes
     * @param {HTMLElement} el HTML Element to add class(es) to
     */
    removeClass = _ui.removeClass

    /** Replace or add an HTML element's slot from text or an HTML string
     * WARNING: Executes <script> tags! And will process <style> tags.
     * Will use DOMPurify if that library has been loaded to window.
     * param {*} ui Single entry from the msg._ui property
     * @param {Element} el Reference to the element that we want to update
     * @param {*} slot The slot content we are trying to add/replace (defaults to empty string)
     */
    replaceSlot(el, slot) {
        _ui.replaceSlot(el, slot)
    }

    /** Replace or add an HTML element's slot from a Markdown string
     * Only does something if the markdownit library has been loaded to window.
     * Will use DOMPurify if that library has been loaded to window.
     * @param {Element} el Reference to the element that we want to update
     * @param {*} component The component we are trying to add/replace
     */
    replaceSlotMarkdown(el, component) {
        _ui.replaceSlotMarkdown(el, component)
    }

    /** Sanitise HTML to make it safe - if the DOMPurify library is loaded
     * Otherwise just returns that HTML as-is.
     * @param {string} html The input HTML string
     * @return {string} The sanitised HTML or the original if DOMPurify not loaded
     */
    sanitiseHTML(html) {
        return _ui.sanitiseHTML(html)
    }

    /** Creates and displays an overlay window with customizable content and behavior
     * @param {object} options - Configuration options for the overlay
     *   @param {string} [options.content] - Main content (text or HTML) to display
     *   @param {string} [options.title] - Optional title above the main content
     *   @param {string} [options.icon] - Optional icon to display left of title (HTML or text)
     *   @param {string} [options.type] - Overlay type: 'success', 'info', 'warning', or 'error'
     *   @param {boolean} [options.showDismiss] - Whether to show dismiss button (auto-determined if not set)
     *   @param {number|null} [options.autoClose] - Auto-close delay in seconds (null for no auto-close)
     *   @param {boolean} [options.time] - Show timestamp in overlay (default: true)
     * @return {object} Object with close() method to manually close the overlay
     */
    showOverlay(options) {
        return _ui.showOverlay(options)
    }

    /** Add table event listener that returns the text or html content of either the full row or a single cell
     * NOTE: Assumes that the table has a `tbody` element.
     * If cells have a `data-col-name` attribute, it will be used in the output as the column name.
     * @example tblAddListener('#eltest-tbl-table', {}, myVar)
     * @example tblAddListener('#eltest-tbl-table', {eventScope: 'cell'}, myVar2)
     *
     * @param {string} tblSelector The table CSS Selector
     * @param {object} [options] Additional options. Default={}
     *   @param {"row"|"cell"=} options.eventScope Optional, default=row. Return data for either the whole row (as an object) or for the single cell clicked
     *   @param {"text"|"html"=} options.returnType Optional, default=text. Return text or html data
     *   @param {number=} options.pad Optional, default=3. Will be used to front-pad unnamed column references with zeros. e.g. 3 => "C002"/"C012"/"C342"
     *   @param {boolean=} options.send Optional, default=true. If uibuilder is present, will automatically send a message back to Node-RED.
     *   @param {string|number=} options.logLevel Optional, default=3/info. Numeric or string log level matching uibuilder's log levels.
     *   @param {string} [options.eventType] Optional, default=click. What event to listen for.
     * @param {object=} out A variable reference that will be updated with the output data upon a click event
     */
    tblAddListener(tblSelector, options = {}, out = {}) {
        _ui.tblAddListener(tblSelector, options, out)
    }

    /** Adds (or replaces) a single row in an existing table>tbody
     * NOTE: Row numbers use the rowIndex property of the row element.
     * @param {string|HTMLTableElement} tbl Either a CSS Selector for the table or a reference to the HTML Table Element
     * @param {object|Array} rowData A single row of column/cell data
     * @param {object} [options] Additional options
     * @param {number=} options.body Optional, default=0. The tbody section to add the row to.
     * @param {boolean=} options.allowHTML Optional, default=false. If true, allows HTML cell content, otherwise only allows text. Always sanitise HTML inputs
     * @param {string=} options.rowId Optional. HTML element ID for the added row
     * @param {number=} options.afterRow Optional. If provided, the new row will be added after this row number
     * @param {number=} options.beforeRow Optional. If provided, the new row will be added before this row number. Ignored if afterRow is provided
     * @param {number=} options.replaceRow Optional. If provided, the specified row will be REPLACED instead of added. Ignored if afterRow or beforeRow is provided
     * @param {Array<columnDefinition>} [options.cols] Optional. Data about each column. If not provided, will be calculated from the table
     *
     * @return {HTMLTableRowElement} Reference to the newly added row. Use the `rowIndex` prop for the row number
     */
    tblAddRow(tbl, rowData = {}, options = {}) {
        return _ui.tblAddRow(tbl, rowData, options)
    }

    /** Remove a row from an existing table
     * @param {string|HTMLTableElement} tbl Either a CSS Selector for the table or a reference to the HTML Table Element
     * @param {number} rowIndex The row number to remove (1st row is 0, last row is -1)
     * @param {object} [options] Additional options
     *  @param {number=} options.body Optional, default=0. The tbody section to add the row to.
     */
    tblRemoveRow(tbl, rowIndex, options = {}) {
        _ui.tblRemoveRow(tbl, rowIndex, options)
    }

    /** Show a pop-over "toast" dialog or a modal alert
     * Refs: https://www.w3.org/WAI/ARIA/apg/example-index/dialog-modal/alertdialog.html,
     *       https://www.w3.org/WAI/ARIA/apg/example-index/dialog-modal/dialog.html,
     *       https://www.w3.org/WAI/ARIA/apg/patterns/dialogmodal/
     * @param {"notify"|"alert"|null} type Dialog type. If null, invalid or not provided, defaults to "notify".
     * @param {object|null} ui Standardised ui data. If not provided, defaults to {noAutohide:true,modal:true,appendToast:false}
     * @param {object} [msg] msg.payload/msg.topic - only used if payload is a string. Optional.
     * @return {void}
     * @example
     * Ui.showDialog('notify', { title: 'Hello', content: 'This is a notification', noAutohide: true, appendToast: true })
     * @example
     * Ui.showDialog('alert', null, msg)
     */
    showDialog(type, ui, msg) {
        _ui.showDialog(type, ui, msg)
    }

    /** Directly manage UI via JSON
     * @param {object} json Either an object containing {_ui: {}} or simply simple {} containing ui instructions
     */
    ui(json) {
        _ui.ui(json)
    }

    /** Get data from the DOM. Returns selection of useful props unless a specific prop requested.
     * @param {string} cssSelector Identify the DOM element to get data from
     * @param {string} [propName] Optional. Specific name of property to get from the element
     * @return {Array<*>} Array of objects containing either specific requested property or a selection of useful properties
     */
    uiGet(cssSelector, propName = null) {
        return _ui.uiGet(cssSelector, propName)
    }

    /** Enhance an HTML element that is being composed with ui data
     *  such as ID, attribs, event handlers, custom props, etc.
     * @param {*} el HTML Element to enhance
     * @param {*} component Individual uibuilder ui component spec
     */
    uiEnhanceElement(el, component) {
        _ui.uiEnhanceElement(el, component)
    }

    // #endregion -- direct to _ui --

    // TODO: Move these to _ui
    /** Set multiple DOM dataset properties
     * @param {HTMLElement} el The element to update
     * @param {object} newData The dataset object to process
     * @return {boolean} True if element was updated, else false
     * @private
     */
    setDataset(el, newData) {
        // data must be an object
        if (!this.isObject(newData)) {
            log('error', 'uibuilder:setDataset', 'newData parameter must be an object')()
            return false
        }
        try {
            for (const [key, value] of Object.entries(newData)) {
                el.dataset[key] = value
            }
        } catch (e) {
            log('error', 'uibuilder:setDataset', 'Failed to set dataset. Ensure that dataset is an object containing key/value pairs with each key a valid dataset name. Note that dataset values have to be a string.', e)()
            return false
        }
        return true
    }
    /** Set multiple DOM attributes
     * @param {HTMLElement} el The element to update
     * @param {object} attribs The attributes object to process
     * @return {boolean} True if element was updated, else false
     */
    setAttributes(el, attribs) {
        // data must be an object
        if (!this.isObject(attribs)) {
            log('error', 'uibuilder:setAttributes', 'attributes parameter must be an object')()
            return false
        }
        try {
            // Object.keys(comp.attributes).forEach((attrib) => {
            for (const [attrib, value] of Object.entries(attribs)) {
                // For values and checks, set the actual value as well since the attrib only changes the DEFAULT value
                if (attrib === 'value' || attrib === 'checked') this.setValueOrChecked(el, value)
                else if (attrib === 'classes' || attrib === 'class') {
                    if (Array.isArray(value)) {
                        value.forEach( (val) => {
                            el.classList.add(val) // WARN: ADDs classes
                        })
                    } else {
                        el.className = value // WARN: Replaces all classes
                    }
                } else if (attrib === 'style' || attrib === 'styles') {
                    if (Array.isArray(value)) {
                        // Array entries should be stylename/value objects or tuplet array
                        value.forEach( (val) => {
                            if (Array.isArray(val)) { // WARN: ADDs/OVERRIDES styles
                                el.style[val[0]] = val[1]
                            } else if (this.isObject(val)) { // WARN: ADDs/OVERRIDES styles
                                for (const [style, _val] of Object.entries(val)) {
                                    el.style[style] = _val
                                }
                            }
                        })
                    } else if (this.isObject(value)) { // WARN: ADDs/OVERRIDES styles
                        for (const [style, val] of Object.entries(value)) {
                            el.style[style] = val
                        }
                    } else el.style.cssText = value // WARN: Replaces all inline styles
                } else if (attrib.startsWith('xlink:')) el.setAttributeNS('http://www.w3.org/1999/xlink', attrib, value)
                else el.setAttribute(attrib, value)
            }
        } catch (e) {
            log('error', 'uibuilder:setAttributes', 'Failed to set attributes. Ensure that attributes is an object containing key/value pairs with each key a valid attribute name. Note that values values have to be a string.', e.message)()
            return false
        }
        return true
    }
    /** Set a DOM value or checked property
     * @param {HTMLElement} el The element to update
     * @param {string} value The value/checked object to process
     * @return {boolean} True if element was updated, else false
     */
    setValueOrChecked(el, value) {
        // @ts-ignore Stupid TS - type exists on input elements
        if (el?.type && (el.type === 'checkbox' || el.type === 'radio')) {
            // @ts-ignore (stupid TS - checked exists on check/radio inputs) Force value to be boolean or fail false
            el.checked = this.truthy(value, false)
            el.setAttribute('checked', value)
        } else {
            // @ts-ignore Stupid TS - value exists on inputs
            el.value = value
            el.setAttribute('value', value)
        }
        return true
    }

    // #region -- DOM mutation handlers --

    /** DOM Mutation observer callback to watch for new/amended elements with uib-* or data-uib-* attributes
     * WARNING: Mutation observers can receive a LOT of mutations very rapidly. So make sure this runs as fast
     *          as possible.
     * Observer is set up in the start() function
     * @param {MutationRecord[]} mutations Array of Mutation Records
     * @private
     */
    _uibAttribObserver(mutations/* , observer */) {
        const mlen = mutations.length
        for (let i = 0; i < mlen; i++) {
            const m = mutations[i]
            // log('trace', 'uibuilder:_uibAttribObserver', 'Mutations ', m)()
            // Deal with attribute changes
            if (m.attributeName && this.isUibAttribute(m.attributeName)) {
                // log(0, 'attribute mutation', m.attributeName, m.target.getAttribute(m.attributeName), m.oldValue, m )()
                // @ts-ignore
                this._uibAttrScanOne(m.target)
            } else if (m.addedNodes.length > 0) {
                // And deal with newly added elements (e.g. from route change)
                const nlen = m.addedNodes.length
                for (let i = 0; i < nlen; i++) {
                    const n = m.addedNodes[i]
                    // Check if the added node itself has uib attributes
                    try {
                        if (n.attributes && [...n.attributes].some(a => this.isUibAttribute(a.name))) {
                            this._uibAttrScanOne(n)
                        }
                    } catch (e) {} // Nodes might not always have attributes
                    // And get any children of the added element that have uib attribs
                    // WARNING: This only selects KNOWN attribute names, not all prefixes.
                    if (n.querySelectorAll) {
                        const elToCheck = n.querySelectorAll(this.#uibAttrSel)
                        const len = elToCheck.length
                        for (let i = 0; i < len; i++) {
                            this._uibAttrScanOne(elToCheck[i])
                        }
                    }
                }
            }
        }
    }

    isElFormControl = el => el.matches('input, textarea, select')
    isElCheckable = el => el.matches('input[type="checkbox"], input[type="radio"]')

    /** Apply value filter if specified, found and executable. Returns original value on error.
     * Searches for fn name firstly in the global scope then in uibuilder scope
     * @param {string} _uib The el._uib data
     * @param {*} value The value to change
     * @return {*} The amended (or original) value
     */
    applyFilterFn(_uib, value) {
        if (!_uib) return value
        if (_uib?.filter) {
            _uib.filterArgs = []
            // Filter the input - at least limit the length of the attr
            try {
                _uib.filterName = _uib.filter.slice(0, 127)
            } catch (e) {
                // If the filter is too long, just return the value
                log('error', 'uibuilder:applyFilterFn', e, _uib)()
                return value
            }
            // Remove spaces and then separate fn name from potential extra arguments
            const f = _uib?.filterName.replace(/\s/g, '').match(/([a-zA-Z_$][a-zA-Z_$0-9.-]+)(\((.*)\))?/)
            if (!f) {
                console.warn(`⚠️ [uib-var] Filter function "${value}" invalid. Cannot process.`)
                return value
            }
            // Fn name
            _uib.filterName = f[1]
            // Fn arguments
            if (f[3]) { // undefined if no args found
                // TODO Do we really want to try this?
                try {
                    _uib.filterArgs = JSON.parse(f[3])
                } catch (e) {}

                _uib.filterArgs = f[3].split(',').map((x) => {
                    // No objects/arrays allowed - if they have a , they are split
                    x = x.trim()
                    // NB: Do NOT use Number.isNaN here, it is too narrow minded
                    if (isNaN(x)) {
                        // String inside string ends up double quoted so remove those
                        let y = x.replace(/^["'`]/, '').replace(/["'`]$/, '')
                        // Attempt very limited parse in case it is valid object/array
                        try {
                            y = new Function(`return ${y}`)()
                        } catch (e) {}
                        return y
                    }
                    return Number(x)
                })
            }

            // Cater for dotted notation functions (e.g. uibuilder.get)
            const splitFilter = _uib.filterName.split('.')
            // Search for globally defined fn first
            let fnToCall = globalThis[splitFilter[0]]
            if (fnToCall && splitFilter.length > 1) {
                const parts = [splitFilter.pop()]
                parts.forEach( (part) => {
                    fnToCall = fnToCall[part]
                } )
            }
            // If not found, search uibuilder scope next
            if (!fnToCall) fnToCall = this[splitFilter[0]]
            // Make sure we got an actual function
            if (fnToCall && typeof fnToCall !== 'function') fnToCall = undefined
            if (fnToCall) {
                // prefix args with value if present
                const argList = value === undefined ? [..._uib.filterArgs] : [value, ..._uib.filterArgs]
                try {
                    value = Reflect.apply(fnToCall, value ?? fnToCall, argList)
                } catch (err) {
                    log('warn', 'uibuilder:applyFilterFn', `"${_uib.filterName}" could not be executed or it raised an unrecoverable error`)()
                    return value
                }
            } else {
                log('warn', 'uibuilder:applyFilterFn', `"${_uib.filterName}" ${typeof fnToCall === 'object' ? 'is an object not a function' : 'not found'}`)()
                return value
            }
        }

        // ? TODO: Check if filter applied  if neither variable nor topic attribs set
        // if (!this.variable && !this.topic) this.showVar(false)

        return value
    }

    /** Standardised processing of a msg or managed var with extended properties such as payload, attributes, dataset, etc
     * NOTE: el._uib contains additional processing details, set by uibuilder for custom attribute process and by <uib-var>
     * @param {HTMLElement} el The element to update
     * @param {string|*} data The input variable to process
     * @return {boolean} True if element was updated, else false
     * @private
     */
    _processElVarProps(el, data) {
        if (!_ui.isElement(el)) {
            log('error', 'uibuilder:_processVarProps', 'el is not an HTML element, cannot continue')()
            return false
        }
        if (!el?._uib) el._uib = {}

        // Don't show undefined unless wanted
        if (!el._uib?.showUndefined) el._uib.showUndefined = false

        // What is the actual payload?
        let payload
        if (this.isPrimitive(data)) {
            payload = data
        } else {
            if (Array.isArray(data)) payload = data
            else if (this.isObject(data)) {
                if ('checked' in data) payload = data.checked
                else if ('value' in data) payload = data.value
                else if (!('payload' in data)) payload = data
                else payload = data.payload
            } else payload = data.payload
        }
        // If undefined, do we need to show the default?
        if (payload === undefined && el._uib.showUndefined === false && el._uib.default) {
            let deflt = el._uib.default
            if (deflt.startsWith('{')) {
                deflt = deflt.replace('{', '').replace('}', '')
                deflt = this.get(deflt)
            }
            if (deflt !== undefined) payload = deflt
        }
        // Apply filter to payload
        payload = this.applyFilterFn(el._uib, payload)

        // Attributes?
        let attributes = null
        if (data?.attributes) attributes = data.attributes

        // Dataset?
        let dataset = null
        if (data?.dataset) dataset = data.dataset

        // If the el is an input, we need to set atttribute not payload (slot) unless is is a button element
        if (this.isElCheckable(el)) {
            if (attributes === null) attributes = {}
            attributes.checked = payload
            payload = null
        } else if (this.isElFormControl(el) && el.nodeName !== 'BUTTON') {
            if (attributes === null) attributes = {}
            attributes.value = payload
            payload = null
        }

        const before = el?.dataset?.before ?? ''
        const after = el?.dataset?.after ?? ''

        // If the el is an input/textarea/select and a value is being set add before/after
        if (el?.type && data?.attributes?.value && (before || after)) {
            data.attributes.value = `${before}${data.attributes.value}${after}`
        }

        // Process msg.attributes
        if (attributes !== null) this.setAttributes(el, attributes)
        // Process msg.dataset
        if (dataset !== null) this.setDataset(el, dataset)

        // Process content/slot (with additional optional attributes)
        if (payload !== null) {
            // Restore if undefined unless we want to see undefined. Default, if avail, is set above
            if (payload === undefined && el._uib?.showUndefined === false) {
                // Put back the original slot content
                if ('originalSlot' in el._uib) this.replaceSlot(el, el._uib.originalSlot)
                return true
            }
            // If el has a `content` attrib, we must apply as text not html
            if (el.hasAttribute('content')) {
                el.setAttribute('content', `${before}${payload}${after}`)
            } else {
                // Apply the correct output type (defaults to HTML)
                const outputType = el._uib?.outputType ?? 'html'
                let out = ''
                switch (outputType) {
                    case 'markdown': {
                        out = this.convertMarkdown(`${before}${payload}${after}`)
                        break
                    }

                    case 'json':
                    case 'object': {
                        out = `${before}<pre class="syntax-highlight">${this.syntaxHighlight(payload)}</pre>${after}`
                        break
                    }

                    case 'table': {
                        if (!payload) out = '[undefined]'
                        out = `${before}${this.buildHtmlTable(payload).outerHTML}${after}`
                        break
                    }

                    case 'array':
                    case 'list': {
                        if (!Array.isArray(payload)) payload = [payload]
                        out = `${before}<ul>`
                        payload.forEach( (li) => {
                            out += `<li>${li}</li>`
                        })
                        out += `</ul>${after}`
                        break
                    }

                    case 'text':
                    case 'plain': {
                        // get the plain text version of the value by using DOM conversion
                        const div = document.createElement('div')
                        div.innerHTML = `${before}${payload}${after}`
                        out = div.textContent
                        break
                    }

                    case 'html':
                    default: {
                        if (this.isObject(payload) || Array.isArray(payload)) {
                            try {
                                output = JSON.stringify(output)
                            } catch (e) {}
                        }
                        out = `${before}${payload}${after}`
                        break
                    }
                }
                // Apply as slot HTML - NB: Will process <script> & <style>
                this.replaceSlot(el, out)
            }
        }

        return true
    }

    /** Process a uib-topic custom DOM attribute by setting up a topic listener and applying received msgs to the element
     *  as per the msg properties (e.g. msg.payload, msg.attributes, msg.dataset, etc)
     * @param {HTMLElement} el The element to process
     * @param {string} topic The msg topic string to watch for
     * @private
     */
    _processElUibTopic(el, topic) {
        // Add el._uib to hold element specific uibuilder properties/watchers
        if (!el?._uib) el._uib = {}
        // Create a topic listener
        // Cancel any previous watch
        if (el._uib?.topicWatch) {
            this.cancelChange(el._uib.topicWatchName, el._uib.varWatch)
            el._uib.topicWatch = null
            el._uib.topicWatchName = null
        }
        // Set this manually, allows _processElVarProps to work correctly
        el._uib.uibVarDetails = {
            fullVarName: 'msg',
            hasSubPath: false,
            rootVarName: 'msg',
            nestedPath: null,
            splitNestedPath: [],
        }
        // Record topic name
        el._uib.topicWatchName = topic
        // When the root property changes, resolve the full nested path to get the value
        el._uib.topicWatch = this.onTopic(topic, (msg) => {
            msg._uib_processed_by = '_processUibTopic' // record that this has already been processed
            // const result = this._processElVarProps(el, msg)
            this.varChange(el, msg, '_processElUibTopic')
            // NB: varChange does the report back to Node-RED if requested
        })
        // and process it now
        this.varChange(el, { topic, payload: undefined, }, 'topic-initial')
    }

    /** split a variable name into sub-paths. e.g. a.b = [a,b], a['b'] = [a,b]
     * @param {string} varName var name to check
     * @return {Array<string>} array of name parts
     */
    splitVarName(varName) {
        return varName
            .replace(/\[["'`]?/g, '.')
            .replace(/["'`]?\]/g, '')
            .split('.')
            .filter(Boolean)
    }

    // ! TODO: Add 2nd param for re-tryable?
    /** Resolve a dotted/bracketed property path on an object
     * e.g. resolveNestedPath(obj, 'a.b["c"]') => obj.a.b.c
     * @param {string} varName The property path string (e.g. 'myvar.aprop' or 'myvar["bprop"]')
     * @return {*} The resolved value, or undefined if not found
     */
    getVarNameNestedValue(varName) {
        if (!varName) return undefined
        // Split on dots and bracket notation, filter out empty segments
        const keys = this.splitVarName(varName)
        // Get the top-level value
        const root = keys.shift()
        let current = this.get(root)
        if (current === undefined) {
            return undefined
        }
        // Walk through remaining keys getting value down to bottom level
        for (const key of keys) {
            if (current == null) return undefined
            current = current[key]
        }
        return current
    }

    /** Set a value at a dotted/bracketed property path on an object
     * e.g. _setNestedPath(obj, 'a.b["c"]', value) => obj.a.b.c = value
     * Creates intermediate objects if they don't exist
     * @param {object} rootValue The object to set the value on
     * @param {string|Array<string>} nestedPath The remaining nested property path as array or string (e.g. 'aprop' or '["bprop"]')
     * @param {*} value The value to set
     * @return {boolean} True if successful, false otherwise
     */
    setVarNameNestedValue(rootValue, nestedPath, value) {
        if (!rootValue || !nestedPath) return false
        // Split on dots and bracket notation, filter out empty segments
        const keys = typeof nestedPath === 'string' ? this.splitVarName(nestedPath) : nestedPath // NB: Doesn't include root name
        // Navigate to the parent of the final key -1, creating objects as needed
        let current = rootValue
        const finalKey = keys.pop()
        for (const key of keys) {
            if (current[key] == null || typeof current[key] !== 'object') {
                current[key] = {}
            }
            current = current[key]
        }
        // Set the final property
        current[finalKey] = value
        return true
    }

    /** Determine if a var name has a sub-path. e.g. a.b or c.d['e'], etc.
     * @param {string} fullVarName var name to check
     * @param {string} from For debugging
     * @return {{fullVarName:string,hasSubPath:boolean,rootVarName:string,nestedPath:string,splitNestedPath:Array<string>}} Details
     */
    varNameSubPathChk(fullVarName, from = '') {
        // Determine the root property and any nested sub-path
        // e.g. "myvar.aprop" => rootProp="myvar", subPath="aprop"
        // e.g. "myvar['bprop'].x" => rootProp="myvar", subPath="'bprop'].x"
        const dotIdx = fullVarName.indexOf('.')
        const bracketIdx = fullVarName.indexOf('[')
        // Find the earliest separator to see if we have a sub-path as part of the varName
        let sepIdx = -1
        if (dotIdx >= 0 && bracketIdx >= 0) sepIdx = Math.min(dotIdx, bracketIdx)
        else if (dotIdx >= 0) sepIdx = dotIdx
        else if (bracketIdx >= 0) sepIdx = bracketIdx
        const hasSubPath = sepIdx > 0
        const rootVarName = hasSubPath ? fullVarName.substring(0, sepIdx) : fullVarName
        // For bracket notation, keep the '[' so setVarNameNestedValue can properly strip quotes
        const nestedPath = hasSubPath ? fullVarName.substring(fullVarName[sepIdx] === '[' ? sepIdx : sepIdx + 1) : ''
        const splitNestedPath = this.splitVarName(nestedPath)
        const out = { fullVarName, hasSubPath, rootVarName, nestedPath, splitNestedPath, }
        // console.log('>> chk subpath >>', from, { fullVarName, hasSubPath, rootVarName, nestedPath, splitNestedPath, sepIdx, dotIdx, bracketIdx, })
        return out
    }

    /** Process a changed uib-var variable & return its value
     * @typedef {'html'|'text'|'plain'|'markdown'|'json'|'object'|'table'|'array'|'list'} OutputType
     * @param {HTMLElement} el The element to process
     * @param {*} rootValue Value of root variable
     * @param {string} [from] for debugging only
     * @return {*} Value of variable (might be a nested path value)
     */
    varChange(el, rootValue, from = '') {
        // NB: additional details are in the passed element
        if (!el?._uib) el._uib = {}
        // Set the filter fn if `filter` attribute is set
        if (el.hasAttribute('filter')) {
            const val = el.getAttribute('filter')
            // Handle empty filter
            if (!val) el._uib.filter = undefined
            el._uib.filter = val
            // NB: filter actual name and args are set in applyFilterFn
        }
        // Set the output type if `output` attribute is set
        if (el.hasAttribute('output')) {
            const val = el.getAttribute('output')
            el._uib.outputType = val.toLowerCase() // TODO: Perhaps filter to valid types?
        }
        // shows undefined values if `undefined` attribute is set
        if (el.hasAttribute('undefined')) {
            const val = el.getAttribute('undefined')
            el._uib.showUndefined = ['', 'on', 'true', 'report'].includes(val)
        }
        // Sends msg to Node-RED when data changes if `report` attribute is set
        if (el.hasAttribute('report')) {
            const val = el.getAttribute('report')
            el._uib.sendReport = ['', 'on', 'true', 'report'].includes(val)
        }
        // Get a default value from "default" or "data-default" attributes
        if (el.hasAttribute('default')) {
            el._uib.default = el.getAttribute('default')
        } else if (el.hasAttribute('data-default')) {
            el._uib.default = el.dataset.default
        } else el._uib.default = undefined
        // Dig for the actual value
        const value = el._uib?.uibVarDetails?.hasSubPath
            ? this.getVarNameNestedValue(el._uib?.uibVarDetails?.fullVarName) // returns undefined if not existing
            : rootValue
        // Update the element
        const result = this._processElVarProps(el, value)
        // Report back to Node-RED if requested
        if (el._uib.sendReport === true && result === true) this.send({
            topic: el._uib.uibVarDetails.fullVarName,
            payload: value,
            source: el.localName,
            id: el.id,
        })
        // console.log('> varChange >', { from, path, value, rootValue, el, })
        return value
    }

    /** Process a uib-var custom DOM attribute by evaluating the variable reference and applying it to the element
     *  as per the msg properties (e.g. msg.payload, msg.attributes, msg.dataset, etc).
     *  Supports deep property paths such as "myvar.aprop" or "myvar['bprop']".
     * @param {HTMLElement} el The element to process
     * @param {string} varName The variable name (optionally with property path) to watch for
     */
    _processUibVar(el, varName) {
        // Add el._uib to hold element specific uibuilder properties/watchers
        if (!el?._uib) el._uib = {}
        // Determine if varName has a sub-path and the root property
        // e.g. "myvar.aprop" => rootProp="myvar"
        // e.g. "myvar['bprop'].x" => rootProp="myvar"
        const { rootVarName, } = el._uib.uibVarDetails = this.varNameSubPathChk(varName)

        // NB: Watch data is saved to this element because that is unique to this request

        // Cancel any previous watch
        if (el._uib?.varWatch) {
            this.cancelChange(el._uib.varWatchName, el._uib.varWatch)
            delete el._uib.varWatch
            delete el._uib.varWatchName
        }

        // Create a uibuilder managed variable watcher on the root property
        // When the root property changes, resolve the full nested path to get the value
        el._uib.varWatch = this.onChange(rootVarName, (rootValue) => {
            this.varChange(el, rootValue, 'on-change')
        })
        // and save the watch root var name
        el._uib.varWatchName = rootVarName
        // and process it now
        this.varChange(el, this.get(rootVarName), 'initial')
    }

    /** Process a uib-if custom DOM attribute by safely evaluating a JavaScript expression that returns true/false.
     * If true (the default), the element's content is visible. If false, the content is hidden.
     * Uses display style rather than removing content so the element can be shown again later.
     * The expression can reference uibuilder managed variables (e.g. pageData.status) directly
     * as well as global/window variables.
     * @param {HTMLElement} el The element to process
     * @param {string} varName The uibuilder variable to evaluate
     * @private
     */
    async _processUibIf(el, varName) {
        // Add el._uib to hold element specific uibuilder properties/watchers
        if (!el?._uib) el._uib = {}
        // Determine if varName has a sub-path and the root property
        // e.g. "myvar.aprop" => rootProp="myvar"
        // e.g. "myvar['bprop'].x" => rootProp="myvar"
        const { rootVarName, } = el._uib.uibVarDetails = this.varNameSubPathChk(varName)

        // NB: Watch data is saved to this element because that is unique to this request

        // Cancel any previous watch
        if (el._uib?.varWatch) {
            this.cancelChange(el._uib.varWatchName, el._uib.varWatch)
            delete el._uib.varWatch
            delete el._uib.varWatchName
        }

        const changeIf = async (value) => {
            // Evaluate the expression using current managed variables and apply visibility
            let result = await this.evaluateWithRetry(varName, this)
            if (result === undefined) result = false
            else result = this.truthy(result)
            if (result === true) {
                el.style.display = 'initial'
            } else {
                el.style.display = 'none'
            }
        }

        // Create a uibuilder managed variable watcher on the root property
        // When the root property changes, resolve the full nested path to get the value
        el._uib.varWatch = this.onChange(rootVarName, async (rootValue) => {
            await changeIf(rootValue)
            // this.varChange(el, rootValue, 'on-change')
        })
        // and save the watch root var name
        el._uib.varWatchName = rootVarName
        // and process it now
        await changeIf(this.get(rootVarName))
        // this.varChange(el, this.get(rootVarName), 'initial')
    }

    /** Check a single HTML element for uib custom DOM attributes and add auto-processors as needed.
     * Understands uib-prefixed attributes (e.g. uib-topic, uib-var, uib-bind:*, uib-if, etc). Msgs received on the topic can have:
     *   msg.payload - replaces innerHTML (but also runs <script>s and applies <style>s)
     *   msg.attributes - An object containing attribute names as keys with attribute values as values. e.g. {title: 'HTML tooltip', href='#route03'}
     * @param {Element} el HTML Element to check for uib-* or data-uib-* attributes
     * @private
     */
    _uibAttrScanOne(el) {
        // log('trace', 'uibuilder:_uibAttrScanOne', 'Setting up auto-processor for: ', el)()
        // If the element doesn't exist any more or has no attributes - ignore
        if (!el || !el.attributes) {
            // log('warn', 'uibuilder:_uibAttrScanOne', 'No element or no attributes found. Skipping.', el)()
            return
        }
        // Save the original slot content in case we need to restore it
        if (!el._uib) el._uib = {}
        el._uib.originalSlot = el.innerHTML
        // Get all of the element's attributes that are uib-specific
        let uibAttribs = [...el.attributes].filter(attr => this.isUibAttribute(attr.name))
        // If no uib attributes, then skip
        if (uibAttribs.length === 0) {
            // log('trace', 'uibuilder:_uibAttrScanOne', 'No uib attributes found. Skipping.', el)()
            return
        }
        // Remove duplicates
        uibAttribs = [...new Set(uibAttribs)]

        // Process all of the found attributes
        const alen = uibAttribs.length
        for (let i = 0; i < alen; i++) {
            const attr = uibAttribs[i]
            if (attr?.name === 'uib-topic' || attr?.name === 'data-uib-topic') this._processElUibTopic(el, attr.value)
            else if (attr?.name === 'uib-var' || attr?.name === 'data-uib-var') this._processUibVar(el, attr.value)
            else if (attr?.name === 'uib-if' || attr?.name === 'data-uib-if') this._processUibIf(el, attr.value)
            // ! EXPERIMENTAL Check for uib-bind:* attributes - need to exclude : if VueJS loaded
            else if (attr?.name.startsWith('uib-bind:') || attr?.name.startsWith('data-uib-bind:') || attr?.name.startsWith(':')) {
                // Get the bind name
                const bindName = attr.name.replace(/^(uib-bind:|data-uib-bind:|:)/, '')
                this._processUibBind(el, bindName, attr.value)
            }
        }
    }

    /** Check all children of an array of or a single HTML element(s) for uib custom DOM attributes and add auto-processors as needed.
     * WARNING: Can only check for KNOWN attrib names, not all as per the main processing.
     * @param {Element|Element[]} parentEl HTML Element to check for uib-* or data-uib-* attributes
     * @private
     */
    _uibAttrScanAll(parentEl) {
        if (!Array.isArray(parentEl)) parentEl = [parentEl]
        const len = parentEl.length
        for (let i = 0; i < len; i++) {
            const p = parentEl[i]
            // ! WARNING: Only selects KNOWN attribute names, not all
            const uibChildren = p.querySelectorAll(this.#uibAttrSel)
            // log('trace', 'uibuilder:_uibAttrScanAll:forEach:children', 'p, uibChildren: ', p, uibChildren)()
            if (uibChildren.length > 0) {
                // console.log('existing elements uib attrib', uibChildren)
                uibChildren.forEach((el) => {
                    this._uibAttrScanOne(el)
                })
            }
        }
    }

    /** Use the Mutation Observer browser API to watch for changes to a single element on the page.
     * OMG! It is sooo hard to turn the data into something that successfully serialises so it can be sent back to Node-RED!
     * NB: Each cssSelector creates a unique watcher. Sending the same selector overwrites the previous one.
     * @param {string} cssSelector A CSS Selector that selects the element to watch for changes
     * @param {boolean|"toggle"} [startStop] true=start watching the DOM, false=stop. Default='toggle'
     * @param {boolean} [send] true=Send changes to Node-RED, false=Don't send. Default=true
     * @param {boolean} [showLog] true=Output changes to log, false=stop. Default=true. Log level is 2 (Info)
     * @return {boolean} True if the watch is on, false otherwise
     */
    uiWatch(cssSelector, startStop = 'toggle', send = true, showLog = true) {
        // Select the node that will be observed for mutations
        const targetNode = document.querySelector(cssSelector)
        if (!targetNode) {
            log('warn', 'uibuilder.module.js:uiWatch', `CSS Selector '${cssSelector}' not found.`)()
            return false
        }

        if (startStop === 'toggle' || startStop === undefined || startStop === null) {
            if (this.#uiObservers[cssSelector]) startStop = false
            else startStop = true
        }

        // Need a ref to the Uib this
        const that = this

        if (startStop === true) {
            // Create an observer instance
            this.#uiObservers[cssSelector] = new MutationObserver( function(mutationList /* , observer */) {
                const out = []

                mutationList.forEach( (mu) => {
                    // console.log({ mu })
                    const oMu = {
                        type: mu.type,
                        oldValue: mu.oldValue !== null ? mu.oldValue : undefined,
                    }

                    if (mu.addedNodes.length > 0) {
                        oMu.addedNodes = []
                        mu.addedNodes.forEach( (an, i) => {
                            oMu.addedNodes.push(_ui.nodeGet(mu.addedNodes[i], cssSelector))
                        })
                    }

                    if (mu.removedNodes.length > 0) {
                        oMu.removedNodes = []
                        mu.removedNodes.forEach( (an, i) => {
                            oMu.removedNodes.push(_ui.nodeGet(mu.removedNodes[i], cssSelector))
                        })
                    }

                    if (mu.type === 'attributes') {
                        oMu.attributeName = mu.attributeName
                        // @ts-ignore
                        oMu.newValue = mu.target.attributes[mu.attributeName].value
                    }

                    out.push(oMu)
                })

                // Custom event
                that._dispatchCustomEvent('uibuilder:domChange', out)
                // Send a msg back to node-red
                if (send === true) {
                    that.send({
                        _ui: {
                            cssSelector: cssSelector,
                            uiChanges: out,
                        },
                        topic: that.topic || `DOM Changes for '${cssSelector}'`,
                    })
                }
                // Log to info
                if (showLog === true) {
                    log('log', 'uibuilder.module.js:uiWatch', `DOM Changes for '${cssSelector}'`, { uiChanges: out, }, { mutationList, })()
                }
            } )

            // Start observing the target node for configured mutations
            this.#uiObservers[cssSelector].observe(targetNode, { attributes: true, childList: true, subtree: true, characterData: true, })
            log('trace', 'uibuilder.module.js:uiWatch', `Started Watching DOM changes for '${cssSelector}'`)()
        } else {
            this.#uiObservers[cssSelector].disconnect()
            delete this.#uiObservers[cssSelector]
            log('trace', 'uibuilder.module.js:uiWatch', `Stopped Watching DOM changes for '${cssSelector}'`)()
        }

        return startStop
    }

    /** Use the Mutation Observer browser API to watch for and save changes to the HTML
     * Once the observer is created, it will be reused.
     * Sending true or undefined will turn on the observer, false turns it off.
     * saveHtmlCache is called whenever anything changes in the dom. This allows
     * users to call restoreHtmlFromCache() on page load if desired to completely reload
     * to the last saved state.
     * @param {boolean} startStop true=start watching the DOM, false=stop
     */
    watchDom(startStop) {
        // Select the node that will be observed for mutations
        const targetNode = document.documentElement

        // Need a ref to the Uib this
        const that = this

        // Create an observer instance
        if (!this._htmlObserver) {
            this._htmlObserver = new MutationObserver( function(/* mutationList, observer */) {
                // We don't need to know the details - so kill off any outstanding mutation records
                this.takeRecords()
                // Save the updated entire HTML in localStorage
                that.saveHtmlCache()
            } )
        }

        if (startStop === true || startStop === undefined) {
            // Start observing the target node for configured mutations
            this._htmlObserver.observe(targetNode, { attributes: true, childList: true, subtree: true, characterData: true, })
            log('trace', 'uibuilder.module.js:watchDom', 'Started Watching and saving DOM changes')()
        } else {
            this._htmlObserver.disconnect()
            log('trace', 'uibuilder.module.js:watchDom', 'Stopped Watching and saving DOM changes')()
        }
    }

    // ! EXPERIMENTAL - not yet working
    /** Process a uib-bind:* attribute by evaluating the bind value and applying it to the element as the named attribute
     *  as per the msg properties (e.g. msg.payload, msg.attributes, msg.dataset, etc)
     * @param {HTMLElement} el The element to process
     * @param {string} bindName The name of the attribute to bind
     * @param {string} bindValue The value to bind to the attribute
     * @private
     */
    _processUibBind(el, bindName, bindValue) {
        log('print', 'uibuilder:_uibAttrScanOne', 'Processing uib-bind:', bindName, 'for element:', el)()
        // treat the attribute value as a javascript function, run the function safely
        let value = bindValue
        try {
            value = (new Function(`return (${bindValue})`))()
            log('print', 'uibuilder:_uibAttrScanOne', 'SUCCESS 1 uib-bind attribute:', bindName, 'with value:', value)()
        } catch (e) {
            log('print', 'uibuilder:_uibAttrScanOne', '🟥Error 1 uib-bind attribute:', bindName, 'with value:', value)()
            try {
                console.log(globalThis)
                value = globalThis[bindValue] ?? bindValue
                // value = (new Function(`return (window.${attr.value})`))()
                log('print', 'uibuilder:_uibAttrScanOne:_processUibBind', 'SUCCESS 2 uib-bind attribute:', bindName, 'with value:', value)()
            } catch (e) {
                log('print', 'uibuilder:_uibAttrScanOne:_processUibBind', '🟥Error 2 uib-bind attribute:', bindName, 'with value:', value)()
            }
        }

        // set the attribute names by bindName to the value of the attribute
        if (bindName && value) {
            // Set the attribute to the value of the bindName
            el.setAttribute(bindName, value)
            // If the bindName is 'value', then also set the value of the element
            if (bindName === 'value') el.value = value
        } else {
            log('warn', 'uibuilder:_uibAttrScanOne:_processUibBind', 'Invalid uib-bind attribute:', bindName, 'with value:', value, 'for element:', el)()
        }
    }

    // #endregion -- DOM mutation handlers --

    /** Given a FileList array, send each file to Node-RED and return file metadata
     * @param {HTMLInputElement} srcEl Reference to the source input element
     * @param {boolean=} noSend If true, don't send the file to Node-RED. Default is to send.
     * @return {Array<object>} Metadata values from all files
     * @private
     */
    _processFilesInput(srcEl, noSend = false) {
        const value = []
        const files = srcEl.files
        const seqCount = files.length
        let seq = 0
        for (const file of files) {
            const props = {}
            seq++
            // Walk through each file property
            for (const prop in file) {
                props[prop] = file[prop]
            }
            // Create a temp URL allowing access to download the file
            // Automatically destroyed on page reload
            props.tempUrl = window.URL.createObjectURL(file)

            value.push(props)

            const meta = { seq, seqCount, }
            meta.id = srcEl.id
            // meta.srcElIds.name = srcEl.name
            if (srcEl.form) meta.formId = srcEl.form.id
            meta.tempUrl = props.tempUrl
            meta.data = srcEl.dataset

            // Auto-upload to Node-RED over Socket.IO {id: target.id, name: target.name, formId: target.parent.formID,}
            if (noSend !== true) this.uploadFile(file, meta)
        }
        return value
    }

    /** Set up an event listener to watch for DOM hash changes
     * and set the watchable urlHash variable
     * @private
     */
    _watchHashChanges() {
        this.set('urlHash', location.hash)
        window.addEventListener('hashchange', (event) => {
            this.set('urlHash', location.hash)
            if (this.#sendUrlHash === true) {
                this.send({ topic: 'hashChange', payload: location.hash, newHash: this.keepHashFromUrl(event.newURL), oldHash: this.keepHashFromUrl(event.oldURL), })
            }
        })
    }

    // TODO (FUTURE) Easy creation/change of DOM elements, @see ./tinyDom.js
    // dom = dom

    /** Attempt to get target attributs - can fail for certain target types, if so, returns empty object
     * @param {HTMLElement} el Target element
     * @return {object} Array of key/value HTML attribute objects
     */
    getElementAttributes(el) {
        const ignoreAttribs = ['class', 'id', 'name']
        let attribs
        try {
            attribs = Object.assign(
                {},
                ...Array.from(
                    el.attributes,
                    ({ name, value, }) => {
                        if (!ignoreAttribs.includes(name)) {
                            return ({ [name]: value, })
                        }
                        return undefined
                    }
                )
            )
        } catch (e) {}

        return attribs
    }

    /** Check for CSS Classes and return as array if found or undefined if not
     * @param {HTMLElement} el Target element
     * @return {Array|undefined} Array of class names
     */
    getElementClasses(el) {
        let classes
        try {
            classes = Array.from(el.classList)
        } catch (e) {}
        return classes
    }

    /** Get target custom properties - only shows custom props not element default ones
     * Excludes custom props starting with _
     * @param {HTMLElement} el Target element
     * @return {object} Object of propname/value pairs
     */
    getElementCustomProps(el) {
        const props = {}
        Object.keys(el).forEach( (key) => {
            if (key.startsWith('_')) return // Exclude private
            props[key] = el[key]
        })
        return props
    }

    /** Check for el.value and el.checked. el.checked will also set the value return for ease of use.
     * Only 2 input types use el.checked, different from all other input types - this is annoying.
     * @param {HTMLElement} el HTML Element to be checked
     * @return {{value:boolean|null, checked:boolean|null}} Return null if properties not present, else the appropriate value
     */
    getFormElementValue(el) {
        let value = null
        let checked = null

        switch (el.type) {
            case 'checkbox':
            case 'radio': {
                value = checked = el.checked
                // HTML does not normally return any value if not checked but we do for ease of use,
                break
            }

            case 'select-multiple': {
                // value = Array.from(el.selectedOptions).forEach( (sel) => sel.value )
                value = Array.from(el.selectedOptions).map(option => option.value)
                break
            }

            default: {
                if (el.value) value = el.value

                // Probably not really needed
                if (el.checked) {
                    value = checked = el.checked
                    // HTML does not normally return any value if not checked but we do for ease of use,
                }

                // If the value is a valid number, use that instead of the text version - probably only applies to range inputs
                if (el.valueAsNumber && !isNaN(el.valueAsNumber)) {
                    value = el.valueAsNumber
                }

                break
            }
        }

        return { value, checked, }
    }

    // ! TODO - Handle fieldsets
    /** For HTML Form elements (e.g. input, textarea, select), return the details
     * @param {HTMLFormElement} el Source form element
     * @return {object|null} Form element key details
     */
    getFormElementDetails(el) {
        if (!el.type) {
            log(1, 'uibuilder:getFormElementDetails', 'Cannot get form element details as this is not an input type element')()
            return null
        }

        // Get or create a (hopefully) unique ID
        const id = this.returnElementId(el)
        if (!id) {
            log(1, 'uibuilder:getFormElementDetails', 'Cannot get form element details as no id is present and could not be generated')()
            return null
        }

        let { value, checked, } = this.getFormElementValue(el) // eslint-disable-line prefer-const

        // This is now done in eventSend rather than here for consistency with non-form sends.
        // For multi file input, get the file details as the value
        // el.files is a FileList type & each entry is a File type - have to process these manually - stupid HTML!
        // https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications
        // if (el.type === 'file' && el.files.length > 0) {
        //     // Walk through each file in the FileList, get the details and send the file to Node-RED
        //     value = this._processFilesInput(el.files)
        // }

        const formDetails = {
            id: id,
            name: el.name,
            valid: el.checkValidity(),
            type: el.type,
        }
        if (value !== null) formDetails.value = value
        if (checked !== null) formDetails.checked = checked

        // If the form element has invalid content, try to report why
        if (formDetails.valid === false) {
            const v = el.validity
            formDetails.validity = {
                badInput: v.badInput === true ? v.badInput : undefined,
                customError: v.customError === true ? v.customError : undefined,
                patternMismatch: v.patternMismatch === true ? v.patternMismatch : undefined,
                rangeOverflow: v.rangeOverflow === true ? v.rangeOverflow : undefined,
                rangeUnderflow: v.rangeUnderflow === true ? v.rangeUnderflow : undefined,
                stepMismatch: v.stepMismatch === true ? v.stepMismatch : undefined,
                tooLong: v.tooLong === true ? v.tooLong : undefined,
                tooShort: v.tooShort === true ? v.tooShort : undefined,
                typeMismatch: v.typeMismatch === true ? v.typeMismatch : undefined,
                valueMissing: v.valueMissing === true ? v.valueMissing : undefined,
            }
        }

        // If any data-* attribs defined
        if (Object.keys(el.dataset).length > 0) formDetails.data = el.dataset

        return formDetails
    }

    /** Show a browser notification if possible.
     * Config can be a simple string, a Node-RED msg (topic as title, payload as body)
     * or a Notifications API options object + config.title string.
     * @example uibuilder.notify( 'My simple message to the user' )
     * @example uibuilder.notify( {topic: 'My Title', payload: 'My simple message to the user'} )
     * @example uibuilder.notify( {title: 'My Title', body: 'My simple message to the user'} )
     * @example // If config.return = true, a promise is returned.
     * // The resolved promise is only returned if the notification is clicked by the user.
     * // Can be used to send the response back to Node-RED
     * uibuilder.notify(notifyConfig).then( res => uibuilder.eventSend(res) )
     * @see https://developer.mozilla.org/en-US/docs/Web/API/Notification/Notification
     * @param {object|string} config Notification config data or simple message string
     * @return {Promise<Event>|null} A promise that resolves to the click event or null
     */
    notify(config) {
        if (config.return) return _ui.notification(config)

        _ui.notification(config)
            .then( (res) => { // eslint-disable-line promise/always-return
                log('log', 'Uib:notification', 'Notification completed event', res)()
                // if (config.return) return res
            })
            .catch( (err) => {
                log('error', 'Uib:notification', 'Notification error event', err)()
            })
        return null
    }

    /** Get or create a (hopefully) unique ID
     * @param {HTMLFormElement} el Source form element
     * @return {string|null} A hopefully unique element ID
     */
    returnElementId(el) {
        return el.id !== '' ? el.id : (el.name !== '' ? `${el.name}-${++this.#uniqueElID}` : (el.type ? `${el.type}-${++this.#uniqueElID}` : `${el.localName}-${++this.#uniqueElID}`))
    }

    /** Scroll the page
     * https://developer.mozilla.org/en-US/docs/Web/API/Element/scrollIntoView
     * @param {string} [cssSelector] Optional. If not set, scrolls to top of page.
     * @param {{block:(string|undefined),inline:(string|undefined),behavior:(string|undefined)}} [opts] Optional. DOM scrollIntoView options
     * @return {boolean} True if element was found, false otherwise
     */
    scrollTo(cssSelector, opts) {
        // @ts-ignore
        if (!opts) opts = {}
        if (!cssSelector || cssSelector === 'top'  || cssSelector === 'start') cssSelector = 'body'
        else if (cssSelector === 'bottom' || cssSelector === 'end') {
            cssSelector = 'body'
            opts.block = 'end'
        }
        const el = this.$(cssSelector)
        if (el) {
            el.scrollIntoView(opts)
            return true
        }
        return false
    }

    /** Show/hide a display card on the end of the visible HTML that will dynamically display the last incoming msg from Node-RED
     * The card has the id `uib_last_msg`. Updates are done from a listener set up in the start function.
     * @param {boolean|undefined} showHide true=show, false=hide. undefined=toggle.
     * @param {string|undefined} parent Optional. If not undefined, a CSS selector to attach the display to. Defaults to `body`
     * @return {boolean} New state
     */
    showMsg(showHide, parent = 'body') {
        if (showHide === undefined) showHide = !this.#isShowMsg
        this.#isShowMsg = showHide
        let slot = 'Waiting for a message from Node-RED'

        if (this.msg && Object.keys(this.msg).length > 0) {
            slot = this.syntaxHighlight(this.msg)
        }

        if (showHide === false) {
            _ui._uiRemove( {
                components: [
                    '#uib_last_msg_wrap',
                ],
            })
        } else {
            _ui._uiReplace({
                components: [
                    {
                        type: 'div',
                        id: 'uib_last_msg_wrap',
                        parent: parent,
                        attributes: {
                            title: 'Last message from Node-RED',
                        },
                        components: [
                            {
                                type: 'button',
                                attributes: {
                                    onclick: 'uibuilder.copyToClipboard("msg")',
                                    class: 'compact',
                                    style: 'right:3em;',
                                    title: 'Copy message to clipboard',
                                },
                                slot: '📋',
                            },
                            {
                                type: 'button',
                                attributes: {
                                    onclick: 'uibuilder.showMsg()',
                                    class: 'compact',
                                    style: 'right:.5em;',
                                    title: 'Turn off message display',
                                },
                                slot: '⛔',
                            },
                            {
                                type: 'pre',
                                id: 'uib_last_msg',
                                // parent: 'uib_last_msg_wrap',
                                attributes: {
                                    class: 'syntax-highlight',
                                },
                                slot: slot,
                            },
                        ],
                    },
                ],
            })
        }

        return showHide
    }

    /** Show/hide a display card on the end of the visible HTML that will dynamically display the current status of the uibuilder client
     * The card has the id `uib_status`.
     * The display is updated by an event listener created in the class constructor.
     * @param {boolean|undefined} showHide true=show, false=hide. undefined=toggle.
     * @param {string|undefined} parent Optional. If not undefined, a CSS selector to attach the display to. Defaults to `body`
     * @return {boolean} New state
     */
    showStatus(showHide, parent = 'body') {
        if (showHide === undefined) showHide = !this.#isShowStatus
        this.#isShowStatus = showHide

        if (showHide === false) {
            _ui._uiRemove( {
                components: [
                    '#uib_status',
                ],
            })
            return showHide
        }

        const root = {
            components: [
                {
                    type: 'div',
                    id: 'uib_status',
                    parent: parent,
                    attributes: {
                        title: 'Current status of the uibuilder client',
                        class: 'text-smaller',
                    },
                    components: [
                        {
                            type: 'table',
                            components: [
                                {
                                    type: 'tbody',
                                    components: [],
                                }
                            ],
                        }
                    ],
                }
            ],
        }
        const details = root.components[0].components[0].components[0].components

        Object.values(this.#showStatus).forEach( (entry) => {
            details.push({
                type: 'tr',
                attributes: {
                    title: entry.description,
                },
                components: [
                    {
                        type: 'th',
                        slot: entry.label,
                    },
                    {
                        type: 'td',
                        attributes: {
                            'data-varType': entry.var,
                        },
                        slot: entry.var === 'version' ? Uib._meta.version : JSON.stringify(this[entry.var]),
                    }
                ],
            })
        })

        _ui._uiReplace(root)

        return showHide
    }

    // #endregion -------- UI/DOM handlers -------- //

    // #region ------- HTML cache --------- //

    /** Clear the saved DOM from localStorage */
    clearHtmlCache() {
        this.removeStore('htmlCache')
        log('trace', 'uibuilder.module.js:clearHtmlCache', 'HTML cache cleared')()
    }

    /** Restore the complete DOM (the whole web page) from browser localStorage if available */
    restoreHtmlFromCache() {
        // Is the html cached? If so, restore it
        const htmlCache = this.getStore('htmlCache')
        if (htmlCache) {
            const targetNode = document.getElementsByTagName('html')[0]
            // Restore the entire HTML
            targetNode.innerHTML = htmlCache
            log('trace', 'uibuilder.module.js:restoreHtmlFromCache', 'Restored HTML from cache')()
        } else {
            log('trace', 'uibuilder.module.js:restoreHtmlFromCache', 'No cache to restore')()
        }
    }

    /** Save the current DOM state to browser localStorage.
     * localStorage is persistent and so can be recovered even after a browser restart.
     */
    saveHtmlCache() {
        // Save the updated entire HTML in localStorage
        this.setStore('htmlCache', document.documentElement.innerHTML)
    }

    // #endregion -------- -------- -------- //

    // #region ------- Message Handling (To/From Node-RED) -------- //

    /** Handles original control msgs (not to be confused with "new" msg._uib controls)
     * @param {*} receivedCtrlMsg The msg received on the socket.io control channel
     * @private
     */
    _ctrlMsgFromServer(receivedCtrlMsg) {
        this._dispatchCustomEvent('uibuilder:ctrlMsgReceived', receivedCtrlMsg)
        this.set('serverShutdown', false) // obviously, since we got a msg from the server, it can't be shutdown. This is reset to true if we get a shutdown msg.

        // track received high-res timestamp
        const ts = performance.now()

        // Make sure that msg is an object & not null
        if (receivedCtrlMsg === null) {
            receivedCtrlMsg = {}
        } else if (typeof receivedCtrlMsg !== 'object') {
            const msg = {}
            msg['uibuilderCtrl:' + this._ioChannels.control] = receivedCtrlMsg
            receivedCtrlMsg = msg
        }

        // Add high-res timestamp to msg
        receivedCtrlMsg._receivedHRtime = ts

        // @since 2018-10-07 v1.0.9: Work out local time offset from server
        this._checkTimestamp(receivedCtrlMsg)

        this.set('ctrlMsg', receivedCtrlMsg)
        this.set('msgsCtrlReceived', ++this.msgsCtrlReceived)

        log('trace', 'Uib:ioSetup:_ctrlMsgFromServer', `Channel '${this._ioChannels.control}'. Received control msg #${this.msgsCtrlReceived}`, receivedCtrlMsg)()

        /** Process control msg types */
        switch (receivedCtrlMsg.uibuilderCtrl) {
            // Node-RED is shutting down
            case 'shutdown': {
                this.set('serverShutdown', true)
                // Turn off socket.io auto-reconnect for 30 seconds to allow Node-RED to restart without the client trying to reconnect to the old server
                this.disconnect('❌ Received "shutdown" from server')
                setTimeout( () => {
                    this.connect('Re-enabled socket.io auto-reconnect after shutdown')
                }, 30000)
                break
            }

            /** We are connected to the server - 1st msg from server */
            case 'client connect': {
                log('trace', `Uib:ioSetup:${this._ioChannels.control}`, 'Received "client connect" from server', receivedCtrlMsg)()
                log('log', `Uib:ioSetup:${this._ioChannels.control}`, `✅ Server connected. Version: ${receivedCtrlMsg.version}\nServer time: ${receivedCtrlMsg.serverTimestamp}, Sever time offset: ${this.serverTimeOffset} hours. Max msg size: ${receivedCtrlMsg.maxHttpBufferSize}`)()

                if (!Uib._meta.version.startsWith(receivedCtrlMsg.version.split('-')[0])) {
                    log('warn', `Uib:ioSetup:${this._ioChannels.control}`, `Server version (${receivedCtrlMsg.version}) not the same as the client version (${Uib._meta.version})`)()
                }

                if (this.autoSendReady === true) {
                    log('trace', `Uib:ioSetup:${this._ioChannels.control}/client connect`, 'Auto-sending ready-for-content/replay msg to server')
                    // @since 0.4.8c Add cacheControl property for use with node-red-contrib-infocache
                    // @since 6.1.0 Don't bother, we use the "client connect" msg
                    // this._send({
                    //     'uibuilderCtrl': 'ready for content',
                    //     'cacheControl': 'REPLAY',
                    // }, this._ioChannels.control)
                }

                // Save the current server max msg size - defaults to 1mb, change in settings.js
                this.maxHttpBufferSize = receivedCtrlMsg.maxHttpBufferSize

                break
            }

            // We requested this page's metadata from the server using getPageMeta() - this handles the response
            case 'get page meta': {
                this.set('pageMeta', receivedCtrlMsg.payload)
                break
            }

            default: {
                log('trace', `uibuilder:ioSetup:${this._ioChannels.control}`, `Received ${receivedCtrlMsg.uibuilderCtrl} from server`)
                // Anything else to do for other control msgs?
            }
        }
    }

    /** Do we want to process something? Check pageName, clientId, tabId. Defaults to yes.
     * @param {*} obj Either a msg._ui or msg._uib object to check
     * @return {boolean} True if we should process the inbound _ui/_uib msg, false if not.
     * @private
     */
    _forThis(obj) {
        let r = true

        // Is this msg for this pageName?
        if (obj.pageName && obj.pageName !== this.pageName) {
            log('trace', 'Uib:_msgRcvdEvents:_forThis', 'Not for this page')()
            r = false
        }

        // Is this msg for this clientId?
        if (obj.clientId && obj.clientId !== this.clientId) {
            log('trace', 'Uib:_msgRcvdEvents:_forThis', 'Not for this clientId')()
            r = false
        }

        // Is this msg for this tabId?
        if (obj.tabId && obj.tabId !== this.tabId) {
            log('trace', 'Uib:_msgRcvdEvents:_forThis', 'Not for this tabId')()
            r = false
        }

        return r
    }

    /** Handle received messages - Process some msgs internally, emit specific events on document that make it easy for coders to use
     * @param {object} msg The message received from Node-RED
     * @private
     */
    _msgRcvdEvents(msg) {
        // Message received
        this._dispatchCustomEvent('uibuilder:stdMsgReceived', msg)

        // Topic
        if (msg.topic) this._dispatchCustomEvent(`uibuilder:msg:topic:${msg.topic}`, msg)

        // Check whether the msg has already been processed - if so, we don't need to process again
        if (msg._uib_processed_by) return
        msg._uib_processed_by = '_msgRcvdEvents'

        // Handle msg._uib special requests
        if (msg._uib) {
            // Don't process if the inbound msg is not for us
            if (!this._forThis(msg._uib)) return

            /** Process a client reload request from Node-RED - as the page is reloaded, everything else is ignored
             * Note that msg._ui.reload is also actioned via the _ui processing below
             */
            if (msg._uib.reload === true) {
                log('trace', 'Uib:_msgRcvdEvents:_uib:reload', 'reloading')()
                msg._uib_processed_by = '_msgRcvdEvents - reload'
                location.reload()
                return
            }

            // Process msg._uib.command messages - allows Node-RED to run uibuilder FE functions
            if (msg._uib.command) {
                msg._uib_processed_by = '_msgRcvdEvents - remote command'
                this._uibCommand(msg)
                return
            }

            // Better to request via msg._ui - these are for backwards compatibility
            if (msg._uib.componentRef === 'globalNotification') {
                msg._uib_processed_by = '_msgRcvdEvents - globalNotification'
                _ui.showDialog('notify', msg._uib.options, msg)
            }
            if (msg._uib.componentRef === 'globalAlert') {
                msg._uib_processed_by = '_msgRcvdEvents - globalAlert'
                _ui.showDialog('alert', msg._uib.options, msg)
            }
        }

        // Handle msg._ui requests
        if (msg._ui) {
            // Don't process if the inbound msg is not for us
            if (!this._forThis(msg._ui)) return

            log('trace', 'Uib:_msgRcvdEvents:_ui', 'Calling _uiManager')()
            msg._uib_processed_by = '_msgRcvdEvents - _ui'
            this._dispatchCustomEvent('uibuilder:msg:_ui', msg)
            _ui._uiManager(msg)
        }
    }

    /** Internal send fn. Send a standard or control msg back to Node-RED via Socket.IO
     * NR will generally expect the msg to contain a payload topic
     * @param {object} msgToSend The msg object to send.
     * @param {string} [channel] The Socket.IO channel to use, must be in self.ioChannels or it will be ignored. Default=uiBuilderClient
     * @param {string} [originator] A Node-RED node ID to return the message to. Default=''
     * @private
     */
    _send(msgToSend, channel, originator = '') {
        if (channel === null || channel === undefined) channel = this._ioChannels.client

        // Make sure msgToSend is an object & add props to control msgs
        if (channel === this._ioChannels.client) {
            msgToSend = this.makeMeAnObject(msgToSend, 'payload')
            if (this.hasUibRouter()) {
                if (!msgToSend._uib) msgToSend._uib = {}
                msgToSend._uib.routeId = this.uibrouter_CurrentRoute
            }
        } else if (channel === this._ioChannels.control) {
            msgToSend = this.makeMeAnObject(msgToSend, 'uibuilderCtrl')
            if (!Object.prototype.hasOwnProperty.call(msgToSend, 'uibuilderCtrl')) {
                msgToSend.uibuilderCtrl = 'manual send'
            }
            // help remember where this came from as ctrl msgs can come from server or client
            msgToSend.from = 'client'
            // Add current route id if needed
            if (this.hasUibRouter()) msgToSend.routeId = this.uibrouter_CurrentRoute
        }

        /** since 2020-01-02 Added _socketId which should be the same as the _socketId on the server */
        msgToSend._socketId = this._socket.id

        // WARNING: You cannot change any of the this._socket.auth settings at this point

        // Add the originator metadata if required
        if (originator === '' && this.originator !== '') originator = this.originator
        if (originator !== '') Object.assign(msgToSend, { _uib: { originator: originator, }, })

        // If the msg does not have a topic - see if we want to add one
        if (!Object.prototype.hasOwnProperty.call(msgToSend, 'topic')) {
            // From the default (`uibuilder.set('topic', 'some topic')`)
            if (this.topic !== undefined && this.topic !== '') msgToSend.topic = this.topic
            else {
                // Did the last inbound msg have a topic?
                if (Object.prototype.hasOwnProperty.call(this, 'msg') && this.msg !== null && Object.prototype.hasOwnProperty.call(this.msg, 'topic')) {
                    msgToSend.topic = this.msg.topic
                }
            }
        }

        // If a standard send & _ui property exists, make sure to add _ui.from = 'client' & routerId if needed
        if (msgToSend._ui) {
            msgToSend._ui.from = 'client'
            if (this.hasUibRouter()) msgToSend._ui.routeId = this.uibrouter_CurrentRoute
        }

        // Check size and warn if may be too large - doesn't work if obj contains a buffer
        // const approxMsgSize = this.getObjectSize(msgToSend)
        // console.log(approxMsgSize, this.maxHttpBufferSize, approxMsgSize >= this.maxHttpBufferSize, msgToSend, this.getObjectSize(msgToSend))
        // if (approxMsgSize >= this.maxHttpBufferSize) {
        //     log('error', 'Uib:_send', `Message may be too large to send. Approx msg size: ${approxMsgSize}. Max msg size: ${this.maxHttpBufferSize}`)()
        // }

        // Track how many messages have been sent & last msg sent
        let numMsgs
        if (channel === this._ioChannels.client) {
            this.set('sentMsg', msgToSend)
            numMsgs = this.set('msgsSent', ++this.msgsSent)
        } else if (channel === this._ioChannels.control) {
            this.set('sentCtrlMsg', msgToSend)
            numMsgs = this.set('msgsSentCtrl', ++this.msgsSentCtrl)
        }
        log('trace', 'Uib:_send', ` Channel '${channel}'. Sending msg #${numMsgs}`, msgToSend)()

        this._socket.emit(channel, msgToSend)
    }

    /** Callback handler for messages from Node-RED
     * NOTE: `this` is the class here rather the `socket` as would be normal since we bind the correct `this` in the call.
     *       Use this._socket if needing reference to the socket.
     * @callback ioSetupFromServer Called from ioSetup/this._socket.on(this.#ioChannels.server, this.stdMsgFromServer.bind(this))
     * @param {object} receivedMsg The msg object from Node-RED
     * @this Uib
     * @private
     */
    _stdMsgFromServer(receivedMsg) {
        // track received high-res timestamp
        const ts = performance.now()

        // Make sure that msg is an object & not null
        receivedMsg = this.makeMeAnObject(receivedMsg, 'payload')

        // Add high-res timestamp to msg
        receivedMsg._receivedHRtime = ts

        // Don't process if the inbound msg is not for us
        if (receivedMsg._uib && !this._forThis(receivedMsg._uib)) return
        if (receivedMsg._ui && !this._forThis(receivedMsg._ui)) return

        // Make sure we know it is from the server
        receivedMsg._from = 'server'

        // @since 2018-10-07 v1.0.9: Work out local time offset from server
        this._checkTimestamp(receivedMsg)

        // Track how many messages have been received
        this.set('msgsReceived', ++this.msgsReceived)

        // Emit specific document events on msg receipt that make it easy for coders to use
        this._msgRcvdEvents(receivedMsg)

        // Save the msg for further processing
        if (!('_ui' in receivedMsg && !('payload' in receivedMsg))) {
            this.set('msg', receivedMsg)
        }

        log('log', 'Uib:ioSetup:stdMsgFromServer', `Channel '${this._ioChannels.server}'. Received msg #${this.msgsReceived}.`, receivedMsg)()

        // ! NOTE: Don't try to handle specialist messages here. See _msgRcvdEvents.
    }

    /** Process msg._uib.command - Remember to update #extCommands with new allowed commands
     * @param {object} msg Msg from Node-RED containing a msg._uib object
     * @private
     */
    _uibCommand(msg) {
        if (!msg._uib || !msg._uib.command) {
            log('error', 'uibuilder:_uibCommand', 'Invalid command message received', { msg, })()
            msg.payload = msg.error = 'Invalid command message received'
            this.send(msg)
            return
        }
        const cmd = msg._uib.command
        // Disallowed command request outputs error and ignores the msg (NB: Case must match)
        if (!this.#extCommands.includes(cmd.trim())) {
            log('error', 'Uib:_uibCommand', `Command '${cmd} is not allowed to be called externally`)()
            return
        }
        // @since v7.5.0 allow msg._uib.options instead of prop/value to allow more flexible commands
        const prop = msg._uib?.prop
        const value = msg._uib?.value
        const quiet = msg._uib?.quiet ?? msg._uib?.options?.quiet ?? false
        const options = msg._uib?.options ?? { type: prop, title: value, quiet: quiet, }
        let response, info

        // Don't forget to update `#extCommands`, `docs/client-docs/control-from-node-red.md` & `functions.md`
        switch (cmd) {
            // case 'elementIsVisible': { // temporarily deprecated
            //     response = this.elementIsVisible(prop)
            //     // info = `Element "${prop}" ${response ? 'is visible' : 'is not visible'}`
            //     break
            // }

            case 'elementExists': {
                response = this.elementExists(prop, false)
                info = `Element "${prop}" ${response ? 'exists' : 'does not exist'}`
                break
            }

            case 'get': {
                response = this.get(prop)
                break
            }

            case 'getManagedVarList': {
                if (prop === 'full') response = this.getManagedVarList()
                else response = Object.values(this.getManagedVarList())
                break
            }

            case 'getWatchedVars': {
                if (prop === 'full') response = this.getWatchedVars()
                else response = Object.values(this.getWatchedVars())
                break
            }

            case 'sendHtml':
            case 'htmlSend': {
                response = this.htmlSend('', false)
                break
            }

            case 'include': {
                // include is async
                response = _ui.include(prop, value)
                break
            }

            case 'navigate': {
                let newUrl
                if (prop) newUrl = prop
                else if (value) newUrl = value
                response = this.navigate(newUrl)
                break
            }

            case 'scrollTo': {
                response = this.scrollTo(prop, value)
                break
            }

            case 'set': {
                let store = false
                let autoload = false
                if (msg._uib.options && msg._uib.options.store) {
                    if (msg._uib.options.store === true) store = true
                    if (msg._uib.options.autoload === true) autoload = true
                }
                response = this.set(prop, value, store, autoload)
                break
            }

            case 'showMsg': {
                response = this.showMsg(value, prop)
                break
            }

            case 'showStatus': {
                response = this.showStatus(value, prop)
                break
            }

            case 'showOverlay': {
                if (msg.payload && !options?.content) options.content = msg.payload
                response = this.showOverlay(options)
                break
            }

            case 'uiGet': {
                response = _ui.uiGet(prop, value)
                break
            }

            case 'uiWatch': {
                response = this.uiWatch(prop)
                break
            }

            case 'watchUrlHash': {
                response = this.watchUrlHash(prop)
                break
            }

            default: { // anything else is rejected
                log('warning', 'Uib:_uibCommand', `Command '${cmd}' not yet implemented`)()
                break
            }
        }

        if (quiet !== true) {
            if (response === undefined) {
                response = `'${prop}' is undefined`
            }
            if (Object(response).constructor === Promise) {
                // response = `'${cmd} ${prop}' submitted. Cmd is async, no response available`
                response
                    .then( (/** @type {any} */ data) => {
                        msg.payload = msg._uib.response = data
                        msg.info = msg._uib.info = info
                        if (!msg.topic) msg.topic = this.topic || `uib ${cmd} for '${prop}'`
                        this.send(msg)
                        return true
                    })
                    .catch( (err) => {
                        log(0, 'Uib:_uibCommand', 'Error: ', err)()
                    })
            } else {
                msg.payload = msg._uib.response = response
                msg.info = msg._uib.info = info
                if (!msg.topic) msg.topic = this.topic || `uib ${cmd} for '${prop}'`
                this.send(msg)
            }
        }
    }

    /** Send a message to Node-RED and return a promise that resolves when a matching response is received.
     * The response must have the same msg.topic and msg._uib.correlationId to match.
     * @param {object} msg The message to send to Node-RED
     * @param {object} [options] Options for the async send
     * @param {number} [options.timeout] Timeout in milliseconds (default: 60000 = 60 seconds)
     * @param {Function} [options.onSuccess] Optional callback function to call on success. Receives the response msg.
     * @param {string} [options.originator] Optional Node-RED node ID to return the message to
     * @return {Promise<object>} Promise that resolves with the response message or rejects on timeout
     * @example
     * // Basic usage
     * const response = await uibuilder.asyncSend({ topic: 'myTopic', payload: 'Hello' })
     *
     * // With options
     * const response = await uibuilder.asyncSend(
     *     { topic: 'getData', payload: { id: 123 } },
     *     { timeout: 30000, onSuccess: (msg) => console.log('Got response:', msg) }
     * )
     *
     * // Using .then()
     * uibuilder.asyncSend({ topic: 'query', payload: 'test' })
     *     .then(response => console.log('Response:', response))
     *     .catch(err => console.error('Failed:', err))
     */
    asyncSend(msg, options = {}) {
        const timeout = options.timeout ?? 60000
        const onSuccess = options.onSuccess
        const originator = options.originator ?? ''

        // Ensure msg is an object
        msg = this.makeMeAnObject(msg, 'payload')

        // Generate a unique correlation ID
        const correlationId = this.randomUUID()

        // Ensure msg has a topic
        if (!msg.topic) {
            msg.topic = this.topic || 'uibuilder/asyncSend'
        }

        // Add correlation ID to the message
        if (!msg._uib) msg._uib = {}
        msg._uib.correlationId = correlationId

        const topic = msg.topic

        return new Promise((resolve, reject) => {
            // Cleanup function to remove listener and clear timeout
            const cleanup = (tid, lref) => {
                if (tid) clearTimeout(tid)
                if (lref !== undefined) {
                    this.cancelTopic(topic, lref)
                }
            }

            // Set up timeout
            const timeoutId = setTimeout(() => {
                cleanup(timeoutId, listenerRef)
                reject(new Error(`asyncSend timeout after ${timeout}ms for topic "${topic}" with correlationId "${correlationId}"`))
            }, timeout)

            // Set up listener for response
            const listenerRef = this.onTopic(topic, (responseMsg) => {
                // Check if the correlationId matches
                if (responseMsg._uib?.correlationId === correlationId) {
                    cleanup(timeoutId, listenerRef)

                    // Call onSuccess callback if provided
                    if (typeof onSuccess === 'function') {
                        try {
                            onSuccess(responseMsg)
                        } catch (err) {
                            log('warn', 'Uib:asyncSend', 'onSuccess callback threw an error', err)()
                        }
                    }

                    resolve(responseMsg)
                }
                // If correlationId doesn't match, ignore this message (keep waiting)
            })

            // Send the message
            log('trace', 'Uib:asyncSend', `Sending async message with topic "${topic}" and correlationId "${correlationId}"`, msg)()
            this._send(msg, this._ioChannels.client, originator)
        })
    }

    /** Send log text to uibuilder's beacon endpoint (works even if socket.io not connected)
     * @param {string} txtToSend Text string to send
     * @param {string|undefined} logLevel Log level to use. If not supplied, will default to debug
     */
    beaconLog(txtToSend, logLevel) {
        if (!logLevel) logLevel = 'debug'
        navigator.sendBeacon('./_clientLog', `${logLevel}::${txtToSend}`)
    }

    /** Request the current page's metadata from the server - response is handled automatically in _ctrlMsgFromServer */
    getPageMeta() {
        this.sendCtrl({
            uibuilderCtrl: 'get page meta',
        })
    }

    /** Easily send the entire DOM/HTML msg back to Node-RED
     * @param {string} [originator] A Node-RED node ID to return the message to
     * @param {boolean} [send] If true (default) directly send response to Node-RED. Is false when calling from Node-RED as a command.
     * @return {string} The HTML as a string
     */
    htmlSend(originator = '', send = true) {
        const out = `<!doctype html>\n${document.documentElement.outerHTML}`

        // Set up the msg to send - NB: Topic may be added by this._send
        const msg = {
            payload: out,
            length: out.length,
            topic: this.topic,
        }

        log('trace', 'Uib:htmlSend', 'Sending full HTML to Node-RED', msg)()

        if (send === true) this._send(msg, this._ioChannels.client, originator)
        return out
    }

    /** Send log info back to Node-RED over uibuilder's websocket control output (Port #2)
     * @param {...*} arguments All arguments passed to the function are added to the msg.payload
     */
    logToServer() {
        this.sendCtrl({
            uibuilderCtrl: 'client log message',
            payload: arguments,
            // "version":"6.1.0-iife.min",
            _socketId: this._socket.id,
            // "ip":"::1",
            clientId: this.clientId,
            tabId: this.tabId,
            // "url":"esp-test",
            pageName: this.pageName,
            connections: this.connectedNum,
            lastNavType: this.lastNavType,
        })
    }

    /** Easily send a msg back to Node-RED on a DOM event
     * @example In plain HTML/JavaScript
     *    `<button id="button1" name="button 1" data-fred="jim"></button>`
     *    $('#button1').onclick = (evt) => {
     *      uibuilder.eventSend(evt)
     *    }
     * @example
     * In VueJS: `<b-button id="myButton1" @click="doEvent" data-something="hello"></b-button>`
     * In VueJS methods: `doEvent: uibuilder.eventSend,`
     *
     * All `data-` attributes will be passed back to Node-RED,
     *    use them instead of arguments in the click function.
     *    All target._ui custom properties are also passed back to Node-RED.
     *
     * @param {MouseEvent|any} domevent DOM Event object
     * @param {string} [originator] A Node-RED node ID to return the message to
     */
    eventSend(domevent, originator = '') {
        // @ts-ignore Handle case where vue messes up `this`
        if (this.$attrs) {
            log('error', 'Uib:eventSend', '`this` has been usurped by VueJS. Make sure that you wrap the call in a function: `doEvent: function (event) { uibuilder.eventSend(event) },`')()
            return
        }
        if (!domevent && !event) {
            log('warn', 'Uib:eventSend', 'Neither the domevent nor the hidden event properties are set. You probably called this function directly rather than applying to an on click event.')()
            return
        }
        // Handle no argument, e.g. <button onClick="uibuilder.eventSend()"> - event is a hidden variable when fn used in addEventListener
        if (!domevent || !domevent.constructor) domevent = event

        // The argument must be a DOM event
        if ((!domevent.constructor.name.endsWith('Event')) || (!domevent.currentTarget)) {
            log('warn', 'Uib:eventSend', `ARGUMENT NOT A DOM EVENT - use data attributes not function arguments to pass data. Arg Type: ${domevent.constructor.name}`, domevent)()
            return
        }

        // Prevent default event action
        domevent.preventDefault()

        // The target element
        const target = domevent.currentTarget

        // Get target custom properties - only shows custom props not element default ones
        const props = this.getElementCustomProps(target)

        // Attempt to get target attributs - can fail for certain target types
        const attribs = this.getElementAttributes(target)

        /** Msg.payload @type {*} */
        let payload = {}

        // If target is embedded in a form, include ALL the form data in the output
        let formDetails
        if (target.form) {
            formDetails = {
                id: this.returnElementId(target.form),
                valid: target.form.checkValidity(),
            }

            Object.values(target.form).forEach( (frmEl, i) => {
                // Ignore <fieldset>, <object> - they don't have values
                if (['fieldset', 'object'].includes(frmEl.type)) return

                // NB: If type=files, this also sends the file to Node-RED
                const details = this.getFormElementDetails(frmEl)
                if (details) {
                    // For type=file, get the file details as the value (array as might be multiple files).
                    // el.files is a FileList type & each entry is a File type - have to process these manually - stupid HTML!
                    // https://developer.mozilla.org/en-US/docs/Web/API/File_API/Using_files_from_web_applications
                    if (frmEl.type === 'file' && frmEl.files.length > 0) {
                        // Walk through each file in the FileList, get the details and send the file to Node-RED
                        // details.value = this._processFilesInput(frmEl.files, frmEl)
                        details.value = this._processFilesInput(frmEl)
                    }

                    formDetails[details.id] = details
                    // simplified for addition to msg.payload
                    payload[details.id] = details.value
                }
            })
        } else {
            if (target.type === 'file') {
                // Walk through each file in the FileList, get the details and send the file to Node-RED
                // payload = this._processFilesInput(target.files, {id: target?.id, name: target?.name,})
                payload = this._processFilesInput(target)
            }
        }

        // Check for CSS Classes
        const classes = this.getElementClasses(target)

        // Each `data-xxxx` attribute is added as a property
        if (Object.keys(target.dataset).length > 0) payload = { ...payload, ...target.dataset, }

        // Check for element value/check props
        const { value, checked, } = this.getFormElementValue(target)
        if (value !== null) payload.value = value
        if (checked !== null) payload.checked = checked

        // Handle Notification events
        let nprops
        if (Object.prototype.toString.call(target) === '[object Notification]') {
            // Fixed payload for convenience
            payload = `notification-${target.userAction}`
            // Capture the notification properties
            nprops = {
                // userAction: target.userAction, // uib custom prop: click, close or error
                actions: target.actions,
                badge: target.badge,
                body: target.body,
                data: target.data,
                dir: target.dir,
                icon: target.icon,
                image: target.image,
                lang: target.lang,
                renotify: target.renotify,
                requireInteraction: target.requireInteraction,
                silent: target.silent,
                tag: target.tag,
                timestamp: target.timestamp,
                title: target.title,
                vibrate: target.vibrate,
            }
        }

        // Set up the msg to send - NB: Topic may be added by this._send
        const msg = {
            // - this may be an empty Object if no data attributes defined
            payload: payload,

            _ui: {
                type: 'eventSend',
                id: target.id !== '' ? target.id : undefined,
                name: target.name !== '' ? target.name : undefined,
                slotText: target.textContent ? target.textContent.substring(0, 255) : undefined,
                dataset: { ...target.dataset, },

                form: formDetails,
                props: props,
                attribs: attribs,
                classes: classes,

                notification: nprops,

                event: domevent.type,
                altKey: domevent.altKey,
                ctrlKey: domevent.ctrlKey,
                shiftKey: domevent.shiftKey,
                metaKey: domevent.metaKey,

                pointerType: domevent.pointerType,
                nodeName: target.nodeName,

                clientId: this.clientId,
                pageName: this.pageName,
                tabId: this.tabId,
            },
        }

        log('trace', 'Uib:eventSend', 'Sending msg to Node-RED', msg)()

        this._send(msg, this._ioChannels.client, originator)
    }

    /** Send a standard message to NR
     * @example uibuilder.send({payload:'Hello'})
     * @param {object} msg Message to send
     * @param {string} [originator] A Node-RED node ID to return the message to
     */
    send(msg, originator = '') {
        this._send(msg, this._ioChannels.client, originator)
    }

    // ! TODO: Rooms do not auto-reconnect. Add tracking and update _onConnect
    // ! TODO: Add receipt handler on joining a room.

    // NOTE: Rooms only understood by server not client so we have to use custom emits
    //       They do not auto-reconnect

    /** Send a msg to a pre-defined Socket.IO room
     * @see https://socket.io/docs/v4/rooms/
     * @param {string} room Name of a Socket.IO pre-defined room.
     * @param {*} msg Message to send
     */
    sendRoom(room, msg) {
        this._socket.emit('uib-room-send', room, msg)
    }

    joinRoom(room) {
        this._socket.emit('uib-room-join', room)
    }

    leaveRoom(room) {
        this._socket.emit('uib-room-leave', room)
    }

    /** Send a control msg to NR
     * @param {object} msg Message to send
     */
    sendCtrl(msg) {
        this._send(msg, this._ioChannels.control)
    }

    /**
     * Send a message to Node-RED on a custom channel - use for UIBUILDER 3rd-party custom nodes
     * @param {string} channel The custom channel name to use
     * @param {object} msg The message to send
     */
    sendCustom(channel, msg) {
        this._socket.emit(channel, msg)
    }

    /** Upload a file to Node-RED over Socket.IO
     * https://developer.mozilla.org/en-US/docs/Web/API/FileReader
     * @param {File} file Reference to File API object to upload
     * @param {object} [meta] Optiona. Additional metadata to send with the file
     */
    uploadFile(file, meta) { // srcElIds, seq, seqCount
        // Create a new FileReader instance
        const reader = new FileReader()

        // Define the onload event for the FileReader
        reader.onload = (e) => {
            // Get the binary content of the file
            const arrayBuffer = e.target.result

            // Send the binary content to the server along with helpful metadata
            const msg = {
                topic: this.topic || 'file-upload',
                payload: arrayBuffer,

                fileName: file.name,
                type: file.type,
                // @ts-ignore
                lastModified: file.lastModifiedDate,
                size: file.size,

                clientId: this.clientId,
                pageName: this.pageName,
                tabId: this.tabId,

                ...meta,
            }

            // Only send if content not too large
            const maxSize = this.maxHttpBufferSize - 500
            // @ts-ignore
            if (arrayBuffer.byteLength >= maxSize) {
                msg.payload = undefined
                msg.error = `File is too large to send. File size: ${arrayBuffer.byteLength}. Max msg size: ${maxSize}`
                log('error', 'Uib:uploadFile', msg.error)()
            }

            this.send(msg)
        }

        // Read the file as an ArrayBuffer
        reader.readAsArrayBuffer(file)
    }
    // #endregion -------- Message Handling -------- //

    // #region ------- Web Worker -------- //
    /** Get HTTP headers that were sent with the page request
     * Uses a web worker to fetch headers from the server.
     * @param {string} [headerName] Optional specific header name to retrieve (case-insensitive)
     * @return {Promise<object|string|null>} Promise resolving to all headers object, a specific header value, or null
     * @example
     * // Get all headers
     * const allHeaders = await uibuilder.headers()
     * console.log(allHeaders)
     *
     * // Get a specific header
     * const contentType = await uibuilder.headers('content-type')
     * console.log(contentType)
     *
     * // Using .then()
     * uibuilder.headers('x-uibuilder-namespace').then(ns => console.log(ns))
     */
    // async headers(headerName) {
    //     return this.#headerWorker.getHeadersAsync(headerName)
    // }

    /** Get HTTP headers synchronously (may be empty if not yet fetched)
     * @param {string} [headerName] Optional specific header name to retrieve (case-insensitive)
     * @return {object|string|null} All headers object, a specific header value, or null
     * @example
     * // Get all headers (may be empty if called too early)
     * const allHeaders = uibuilder.headersSync()
     *
     * // Check if headers are ready first
     * if (uibuilder.headersReady) {
     *     const contentType = uibuilder.headersSync('content-type')
     * }
     */
    // headersSync(headerName) {
    //     return this.#headerWorker.getHeaders(headerName)
    // }

    /** Check if HTTP headers have been fetched and are available
     * @return {boolean} True if headers are ready to be read
     */
    // get headersReady() {
    //     return this.#headerWorker.isReady
    // }

    /** Re-fetch HTTP headers from the server
     * Useful if you need to refresh headers after some server-side change
     * @param {string} [url] Optional URL to fetch headers from (defaults to current page)
     */
    // refreshHeaders(url) {
    //     this.#headerWorker.fetchHeaders(url)
    // }
    // #endregion ------- ------- -------- //

    // #region ------- Socket.IO -------- //

    /** Return the Socket.IO namespace
     * The cookie method is the most reliable but this falls back to trying to work it
     * out from the URL if cookies not available. That won't work if page is in a sub-folder.
     * since 2017-10-21 Improve method to cope with more complex paths - thanks to Steve Rickus @shrickus
     * since 2017-11-10 v1.0.1 Check cookie first then url. cookie works even if the path is more complex (e.g. sub-folder)
     * since 2020-01-25 Removed httpRoot from namespace to prevent proxy induced errors
     * @return {string} Socket.IO namespace
     * @private
     */
    _getIOnamespace() {
        let ioNamespace

        /** Try getting the namespace cookie. */
        ioNamespace = this.httpHeaders['uibuilder-namespace'] || this.cookies['uibuilder-namespace']
        if (ioNamespace.startsWith('/')) ioNamespace = ioNamespace.slice(1)

        // if it wasn't available, try using the current url path
        if (ioNamespace === undefined || ioNamespace === '') {
            // split url path & eliminate any blank elements, and trailing or double slashes
            const u = window.location.pathname.split('/')
                .filter(function (t) { return t.trim() !== '' })

            /** since v2.0.5 Extra check for 0 length, Issue #73. since 2017-11-06 If the last element of the path is an .html file name, remove it */
            if (u.length > 0 && (u[u.length - 1].endsWith('.html'))) u.pop()

            // Get the last part of the url path, this MUST match the namespace in uibuilder
            ioNamespace = u.pop()

            log('trace', 'uibuilder.module.js:getIOnamespace', `Socket.IO namespace found via url path: ${ioNamespace}`)()
        } else {
            log('trace', 'uibuilder.module.js:getIOnamespace', `Socket.IO namespace found via cookie: ${ioNamespace}`)()
        }

        this.url = ioNamespace
        // Namespace HAS to start with a /
        ioNamespace = '/' + ioNamespace

        log('trace', 'uibuilder.module.js:getIOnamespace', `Final Socket.IO namespace: ${ioNamespace}`)()

        return ioNamespace
    } // --- End of set IO namespace --- //

    /** Function used to check whether Socket.IO is connected to the server, reconnect if not (recursive)
     * @param {number} [delay] Initial delay before checking (ms). Default=2000ms
     * @param {number} [factor] Multiplication factor for subsequent checks (delay*factor). Default=1.5
     * @param {number} [depth] Recursion depth
     * @return {boolean|undefined} Whether or not Socket.IO is connected to uibuilder in Node-RED
     * @private
     */
    _checkConnect(delay, factor, depth = 1) {
        if (navigator.onLine === false) return // Don't bother if we know we are offline

        if (!delay) delay = this.retryMs
        if (!factor) factor = this.retryFactor

        log('trace', 'Uib:checkConnect', `Checking connection.\nConnected: ${this._socket.connected}.\nTimer: ${this.#timerid}. Depth: ${depth}. Delay: ${delay}. Factor: ${factor}.\nTransport: ${this.currentTransport}`, this._socket)()

        // If we are connected ...
        if (this._socket.connected === true) {
            // Clear the setTimeout
            if (this.#timerid) {
                window.clearTimeout(this.#timerid)
                this.#timerid = null
            }
            this.set('ioConnected', true)
            this.set('socketError', null)
            return true
        }

        // ... we aren't connected so:
        this.set('ioConnected', false)

        // we only want one running at a time
        if (this.#timerid) window.clearTimeout(this.#timerid)

        // Create the new timer
        this.#timerid = window.setTimeout(() => {
            log('warn', 'Uib:checkConnect:setTimeout', `Socket.IO reconnection attempt. Current delay: ${delay}. Depth: ${depth}. Initial Connect: ${this.initialConnect}. Reconnected: ${this.reconnected}`)()

            // this is necessary sometimes when the socket fails to connect on startup
            this._socket.disconnect()

            // Try to reconnect
            this._socket.connect()

            // don't need to check whether we have connected as the timer will have been cleared if we have
            this.#timerid = null

            // @ts-ignore Create new timer for next time round with extended delay
            this._checkConnect(delay * factor, factor, depth++)
        }, delay)

        return false
    } // --- End of checkConnect Fn--- //

    // See message handling section for msg receipt handlers

    /** Called by _ioSetup when Socket.IO connects to Node-RED
     * @private
     */
    _onConnect() {
        this.currentTransport = this._socket.io.engine.transport.name
        if (this.initialConnect === null) this.initialConnect = true
        else this.reconnected++

        // WARNING: You cannot change any of the this._socket.auth settings at this point
        log(
            'log',
            'Uib:ioSetup',
            `✅ SOCKET CONNECTED.\nConnection count: ${this.connectedNum} (Reconnected: ${this.reconnected}, Initial Connect: ${this.initialConnect}), Is a Recovery?: ${this._socket.recovered}.\nNamespace: ${this.ioNamespace}\nTransport: ${this.currentTransport}`
        )()

        this._dispatchCustomEvent('uibuilder:socket:connected', { Reconnections: this.reconnected, initialConnect: this.initialConnect, numConnections: this.connectedNum, isRecovery: this._socket.recovered, })

        this._socket.io.engine.on('upgrade', () => {
            this.currentTransport = this._socket.io.engine.transport.name
            log(
                'trace',
                'Uib:_onConnect:onUpgrade',
                `SOCKET CONNECTION UPGRADED.\nConnection count: ${this.connectedNum} (Reconnected: ${this.reconnected}, Initial Connect: ${this.initialConnect}), Is a Recovery?: ${this._socket.recovered}.\nNamespace: ${this.ioNamespace}\nTransport: ${this.currentTransport}`
            )()
        })

        // If, 2 seconds after connection, we don't have an upgrade to websockets, warn the user.
        setTimeout(() => {
            if (this.currentTransport !== 'websocket') {
                log(
                    'error',
                    'Uib:Connection',
                    `Connected to Node-RED but NO SOCKET UPGRADE!\n➡️ CHECK NETWORK and any PROXIES for issues. ⬅️\nConnection count: ${this.connectedNum} (Reconnected: ${this.reconnected}, Initial Connect: ${this.initialConnect}), Is a Recovery?: ${this._socket.recovered}.\nNamespace: ${this.ioNamespace}\nTransport: ${this.currentTransport}`
                )()
            }
        }, 2000)

        this._checkConnect() // resets any reconnection timers & sets connected flag
    }

    /** Called by _ioSetup when Socket.IO disconnects from Node-RED
     * @param {string} reason Disconnection title
     * @param {object} details Any details about the disconnection
     * @private
     */
    _onDisconnect(reason, details) {
        // reason === 'io server disconnect' - redeploy of Node instance
        // reason === 'transport close' - Node-RED terminating
        // reason === 'ping timeout' - didn't receive a pong response?
        log('log', 'Uib:ioSetup:socket-disconnect', `⛔ Socket Disconnected. Reason: ${reason}`, details)()

        this._dispatchCustomEvent('uibuilder:socket:disconnected', { reason, details, })

        // Only attempt auto-reconnect if this was NOT a manual disconnect
        if (this.#manualDisconnect) {
            this.#manualDisconnect = false
            return
        }

        /** A workaround for SIO's failure to reconnect after a disconnection */
        this._checkConnect()
    }

    /** Setup Socket.io
     * since v2.0.0-beta2 Moved to a function and called by the user (uibuilder.start()) so that namespace & path can be passed manually if needed
     * @return {boolean} Attaches socket.io manager to self._socket and updates self.ioNamespace & self.ioPath as needed
     * @private
     */
    _ioSetup() {
        // Just a notification, actual load is done outside the class (see start of file)
        if (io === undefined) {
            log('error', 'Uib:ioSetup', 'Socket.IO client not loaded, Node-RED comms will not work')()
            return false
        }

        // If socket is already set up, close it and remove all of the listeners
        if (this._socket) {
            log('trace', 'Uib:ioSetup', 'Removing listeners in preparation for redoing Socket.IO connections')()
            if (this.#timerid) {
                window.clearTimeout(this.#timerid)
                this.#timerid = null
            }
            this._socket.close()
            this._socket.offAny()
            this._socket = undefined
            this.set('ioConnected', false)
        }

        // Update the URL path to make sure we have the right one
        this.socketOptions.path = this.ioPath
        // console.log('>> ioPath: ', this.ioPath, ' >> ioNamespace: ', this.ioNamespace, this.socketOptions)

        // Create the socket - make sure client uses Socket.IO version from the uibuilder module (using path)
        log('trace', 'Uib:ioSetup', `About to create IO object. Transports: [${this.socketOptions.transports.join(', ')}]`)()
        this._socket = io(this.ioNamespace, this.socketOptions)
        // console.log(this._socket, '>> ioPath: ', this.ioPath, ' >> ioNamespace: ', this.ioNamespace, this.socketOptions)

        this._connectGlobal()

        /** When the socket is connected - set ioConnected flag and reset connect timer  */
        this._socket.on('connect', this._onConnect.bind(this))

        // RECEIVE a STANDARD, non-control msg from Node-RED server
        this._socket.on(this._ioChannels.server, this._stdMsgFromServer.bind(this))

        // RECEIVE a CONTROL msg from Node-RED server - see also sendCtrl()
        this._socket.on(this._ioChannels.control, this._ctrlMsgFromServer.bind(this))

        // When the socket is disconnected ..............
        this._socket.on('disconnect', this._onDisconnect.bind(this))

        // Socket.io connection error - probably the wrong ioPath - or client is offline
        this._socket.on('connect_error', (err) => {
            if (navigator.onLine === false) return // Don't bother with an error if we know we are offline
            if (!err.message.startsWith('xhr poll error')) {
                log('error', 'Uib:ioSetup:connect_error', `❌ Socket.IO Connect Error. Reason: ${err.message}`, err)()
            }
            this.set('ioConnected', false)
            this.set('socketError', err)
            this._dispatchCustomEvent('uibuilder:socket:disconnected', err)
        })

        // Socket.io error - from the server (socket.use middleware triggered an error response)
        this._socket.on('error', (err) => {
            log('error', 'Uib:ioSetup:error', `❌ Socket.IO Error. Reason: ${err.message}`, err)()
            this.set('ioConnected', false)
            this.set('socketError', err)
            this._dispatchCustomEvent('uibuilder:socket:disconnected', err)
        })

        this._socket.io.engine.on('connection_error', (err) => {
            log(
                'error',
                'Uib:ioSetup:io:engine:connection_error',
                err.code, // 3
                err.message, // "Bad request"
                err.context // { name: 'TRANSPORT_MISMATCH', transport: 'websocket', previousTransport: 'polling' }
            )()
        })

        // Ensure we are connected, retry if not
        this._checkConnect()

        return true

        /* We really don't need these, just for interest
            self._socket.io.on('packet', function onPacket(data){
                // we get one of these for each REAL msg (not ping/pong)
                console.debug('PACKET', data)
            })
            self._socket.on('pong', function(latency) {
                console.debug('SOCKET PONG - Latency: ', latency)
                //console.dir(self._socket)
            }) // --- End of socket pong processing ---
            self._socket.io.on('packet', function(data){
                // We get one of these for actual messages, not ping/pong
                console.debug('PACKET', data)
            })
            self._socket.on('connect_timeout', function(timeout) {
                console.debug('SOCKET CONNECT TIMEOUT - Namespace: ' + ioNamespace + ', Timeout: ' + timeout)
            }) // --- End of socket connect timeout processing ---
            self._socket.on('reconnect', function(attemptNum) {
                console.debug('SOCKET RECONNECTED - Namespace: ' + ioNamespace + ', Attempt #: ' + attemptNum)
            }) // --- End of socket reconnect processing ---
            self._socket.on('reconnect_attempt', function(attemptNum) {
                console.debug('SOCKET RECONNECT ATTEMPT - Namespace: ' + ioNamespace + ', Attempt #: ' + attemptNum)
            }) // --- End of socket reconnect_attempt processing ---
            self._socket.on('reconnecting', function(attemptNum) {
                console.debug('SOCKET RECONNECTING - Namespace: ' + ioNamespace + ', Attempt #: ' + attemptNum)
            }) // --- End of socket reconnecting processing ---
            self._socket.on('reconnect_error', function(err) {
                console.debug('SOCKET RECONNECT ERROR - Namespace: ' + ioNamespace + ', Reason: ' + err.message)
                //console.dir(err)
            }) // --- End of socket reconnect_error processing ---
            self._socket.on('reconnect_failed', function() {
                console.debug('SOCKET RECONNECT FAILED - Namespace: ' + ioNamespace)
            }) // --- End of socket reconnect_failed processing ---
            self._socket.on('ping', function() {
                console.debug('SOCKET PING')
            }) // --- End of socket ping processing ---
            self._socket.on('pong', function(latency) {
                console.debug('SOCKET PONG - Latency: ', latency)
            }) // --- End of socket pong processing ---
            */
    } // ---- End of ioSetup ---- //

    /** Connect to global namespace & create global listener that updates the `globalMsg` var
     * @private
     */
    _connectGlobal() {
        this._socketGlobal = io('/', this.socketOptions)
        this._socketGlobal.onAny( (...args) => {
            this.set('globalMsg', args.slice(0, -1))
        })
    }

    /** Manually (re)connect socket.io
     * @param {string} [reason] Optional reason text for manual connection, used for logging
     */
    connect(reason = 'Manual connect') {
        this.#manualDisconnect = false
        log('log', `Uib:connect`, reason)()
        // Re-enable the Manager's built-in reconnection before connecting
        this._socket.io.reconnection(true)
        if (this._socketGlobal) this._socketGlobal.connect()
        this._socket.connect()
    }

    /** Manually disconnect socket.io and stop any auto-reconnect timer
     * @param {string} [reason] Optional reason text for manual disconnection, used for logging
     */
    disconnect(reason = 'Manual disconnect') {
        log('log', `Uib:disconnect`, reason)()
        // Flag set before disconnecting so that _onDisconnect skips the auto-reconnect workaround
        this.#manualDisconnect = true
        // Disable the Manager's built-in reconnection so it doesn't keep polling after disconnect
        this._socket.io.reconnection(false)
        // Disconnect both namespaces - _socketGlobal shares the same Manager and will keep it
        // alive (and polling) if not disconnected alongside _socket
        if (this._socketGlobal) this._socketGlobal.disconnect()
        this._socket.disconnect()
        // As this is a manual disconnect, stop any reconnect timers
        if (this.#timerid) {
            window.clearTimeout(this.#timerid)
            this.#timerid = null
        }
    }

    // #endregion -------- ------------ -------- //

    // #region ------- EXPERIMENTAL ------- //
    /** Attempt to load a service worker
     * https://yonatankra.com/how-service-workers-sped-up-our-website-by-97-5/
     * @param {string} fileName Name of service worker js file (without .js extension)
     */
    // async registerServiceWorker(fileName) {
    //     if (!navigator.serviceWorker) return

    //     await navigator.serviceWorker.register(
    //         `./${fileName}.js`,
    //         {
    //             scope: './',
    //         }
    //     )
    // }

    /** Wrap an object in a JS proxy
     * WARNING: Sadly, `let x = uib.createProxy( [1,2] ); x.push(3);` Does not trigger a send because that is classed as a
     * GET, not a SET.
     * param {*} target The target object to proxy
     * returns {Proxy} A proxied version of the target object
     */
    // createProxy(target) {
    //     return new Proxy(target, {
    //         _doSend(prop, val, oldVal) {
    //             uibuilder.send({
    //                 topic: 'uibuilder/proxy/change',
    //                 _uib: {
    //                     varChange: {
    //                         name: self.$name,
    //                         property: prop,
    //                         oldValue: oldVal,
    //                         newValue: val,
    //                     }
    //                 },
    //                 payload: target,
    //             })
    //         },
    //         get(target, prop, receiver) {
    //             console.log('uib proxy - GET: ', prop, target)
    //             let val = Reflect.get(...arguments)
    //             if (typeof val === 'function') val = val.bind(target)
    //             if (self.$sendChanges) this._doSend(prop, Reflect.get(target))
    //             return val
    //         },
    //         set(target, prop, val, receiver) {
    //             if (prop === '$sendChanges') {
    //                 self.$sendChanges = typeof val === 'boolean' ? val : false
    //                 return true
    //             }
    //             if (prop === '$name') {
    //                 self.$name = typeof val === 'string' ? val : undefined
    //                 return true
    //             }
    //             console.log('uib proxy - SET: ', val, prop, target)
    //             const oldVal = Reflect.get(...arguments)
    //             const worked = Reflect.set(target, prop, val, receiver)
    //             if (self.$sendChanges && worked) {
    //                 self._doSend(prop, val, oldVal)
    //             }
    //             return worked
    //         },
    //     })
    // }

    // #endregion ! EXPERIMENTAL

    // #region ------- Class construction & startup method -------- //

    constructor() {
        log('trace', 'Uib:constructor', 'Starting')()
        perf.set('constructor starting', performance.now())

        // Track whether the client is online or offline
        window.addEventListener('offline', (e) => {
            this.set('online', false)
            this.set('ioConnected', false)
            log('warn', 'Browser', 'DISCONNECTED from network')()
        })
        window.addEventListener('online', (e) => {
            this.set('online', true)
            log('warn', 'Browser', 'Reconnected to network')()
            this._checkConnect()
        })

        /** Tab ID - lasts while the tab is open (even if reloaded)
         * WARNING: Duplicating a tab retains the same tabId
         */
        this.set('tabId', window.sessionStorage.getItem('tabId'))
        if (!this.tabId) {
            this.set('tabId', `t${Math.floor(Math.random() * 1000000)}`)
            window.sessionStorage.setItem('tabId', this.tabId)
        }

        // document.addEventListener('pagehide', (event) => {
        //     // console.log(`pagehide. From Cache?: ${event.persisted}`)
        //     navigator.sendBeacon('./_clientLog', `pagehide. From Cache?: ${event.persisted}`)
        // })
        // document.addEventListener('pageshow', (event) => {
        //     // console.log(`pageshow. From Cache?: ${event.persisted}`)
        //     navigator.sendBeacon('./_clientLog', `pageshow. From Cache?: ${event.persisted}`)
        // })
        document.addEventListener('load', () => {
            this.set('isVisible', true)
        })
        document.addEventListener('visibilitychange', () => {
            // hidden=unload, minimise. visible=un-minimise (not fired on load)
            this.set('isVisible', document.visibilityState === 'visible')
            this.sendCtrl({ uibuilderCtrl: 'visibility', isVisible: this.isVisible, })
            // navigator.userActivation is experimental Chromium only
            // console.log('visibilitychange', ':', `Document Event: visibilitychange. Visibility State: ${document.visibilityState}. User Activity- Has:${navigator.userActivation.hasBeenActive}, Is:${navigator.userActivation.isActive}`)
            // navigator.sendBeacon('./_clientLog', `${(new Date()).toISOString()} Document Event: visibilitychange. Visibility State: ${document.visibilityState}. User Activity- Has:${navigator.userActivation.hasBeenActive}, Is:${navigator.userActivation.isActive}`)
        })

        // Set a listener to update showStatus table if it is active
        document.addEventListener('uibuilder:propertyChanged', (event) => {
            if (!this.#isShowStatus) return

            // @ts-ignore
            if (event.detail.prop in this.#showStatus) {
                // @ts-ignore
                document.querySelector(`td[data-vartype="${event.detail.prop}"]`).innerText = JSON.stringify(event.detail.value)
            }
        })

        // Attempt to restore autoload variables
        try {
            const autoloadVars = this.getStore('_uibAutoloadVars')
            if (Object.keys(autoloadVars).length > 0) {
                Object.keys(autoloadVars).forEach( (id) => {
                    this.set(id, this.getStore(id))
                })
            }
        } catch (e) {}

        // Watch for URL hash changes in case using a front-end router. Updates watched var `urlHash` and socket.io `auth.urlHash`
        this._watchHashChanges()

        // Set dummy msg for consistency
        this.set('msg', null)
        // Set up msg listener for the optional showMsg
        this.onChange('msg', (msg) => {
            if (this.#isShowMsg === true) {
                const eMsg = document.getElementById('uib_last_msg')
                if (eMsg) eMsg.innerHTML = this.syntaxHighlight(msg)
            }
        })

        this._dispatchCustomEvent('uibuilder:constructorComplete')

        log('trace', 'Uib:constructor', 'Ending')()
        perf.set('constructor finished', performance.now())
    }

    /** Start up Socket.IO comms and listeners
     * This has to be done separately because if running from a web page in a sub-folder of src/dist, uibuilder cannot
     * necessarily work out the correct ioPath to use.
     * Also, if cookies aren't permitted in the browser, both ioPath and ioNamespace may need to be specified.
     * @param {object} [options] The start options object.
     * @return {void}
     */
    start(options) {
        if (!window.__uibHeaders) {
            log('error', 'uibuilder:start', 'Cannot run start before headers are ready')
            return
        }
        log('trace', 'Uib:start', 'Starting')()
        perf.set('start starting', performance.now())

        // Cancel the msg event handler if already present
        if (this.#MsgHandler) this.cancelChange('msg', this.#MsgHandler)

        if (this.started === true) {
            log('log', 'Uib:start', 'Start function already called. Resetting Socket.IO and msg handler.')()
        }

        // if (!document.cookie) log('error', 'uibuilder:start', 'No cookies! There should be some, is this stupid Firefox?')()
        document.cookie.split(';').forEach((c) => {
            const splitC = c.split('=')
            this.cookies[splitC[0].trim()] = splitC[1]
        })

        /** Client ID set by uibuilder - lasts until browser profile is closed, applies to all tabs */
        this.set('clientId', this.httpHeaders['uibuilder-client-id'] || this.cookies['uibuilder-client-id'] || undefined)
        log('trace', 'Uib:constructor', 'Client ID: ', this.clientId)()

        this.set('ioNamespace', this._getIOnamespace())

        // console.log('window.location', window.location, this.ioNamespace)
        // console.log('cookies: ', this.cookies, document.cookie)

        /** httpNodeRoot (to set path) */
        let httpNodeRoot = ''
        if (this.httpHeaders) { // get from headers if possible
            httpNodeRoot = this.httpHeaders['uibuilder-webroot']
        } else if ('uibuilder-webRoot' in this.cookies) { // or cookie if possible
            httpNodeRoot = this.cookies['uibuilder-webRoot']
            log('trace', 'Uib:constructor', `httpNodeRoot set by cookie to "${httpNodeRoot}"`)()
        } else { // last resort, try to derive from current URL
            // split current url path, eliminate any blank elements and trailing or double slashes
            const fullPath = window.location.pathname.split('/').filter(function (t) { return t.trim() !== '' }) // eslint-disable-line @stylistic/max-statements-per-line
            /** handle url includes file name - @since v2.0.5 Extra check for 0 length, Issue #73. */
            if (fullPath.length > 0 && fullPath[fullPath.length - 1].endsWith('.html')) fullPath.pop()
            fullPath.pop() // gives the last path section of the url
            httpNodeRoot = `/${fullPath.join('/')}`
            log('trace', '[Uib:constructor]', `httpNodeRoot set by URL parsing to "${httpNodeRoot}". NOTE: This may fail for pages in sub-folders.`)()
        }
        this.set('httpNodeRoot', httpNodeRoot)
        this.set('ioPath', this.urlJoin(httpNodeRoot, Uib._meta.displayName, 'vendor', 'socket.io'))
        log('trace', 'Uib:constructor', `ioPath: "${this.ioPath}"`)()

        // Work out pageName
        this.set('pageName', window.location.pathname.replace(`${this.ioNamespace}/`, ''))
        if (this.pageName.endsWith('/')) this.set('pageName', `${this.pageName}index.html`)
        if (this.pageName === '') this.set('pageName', 'index.html')

        // Delay DOM monitoring by 5ms which is enough for a following script to set some values
        // but not enough to be visible
        setTimeout(() => {
            // Initial scan for uib-* attributes & add suitable change processors
            this._uibAttrScanAll(document)
            // Observer to watch for new/changed elements & add suitable change processors
            const observer = new MutationObserver(this._uibAttribObserver.bind(this))
            observer.observe(document, {
                subtree: true,
                attributes: true,
                attributeOldValue: true,
                // No attributeFilter - the callback uses isUibAttribute() to filter by prefix,
                // which is more flexible than an explicit list of attribute names.
                childList: true,
            })
            perf.set('observing', performance.now())
        }, 5)

        log('log', 'Uib:start', 'Cookies: ', this.cookies, `\nClient ID: ${this.clientId}`)()
        log('trace', 'Uib:start', 'ioNamespace: ', this.ioNamespace, `\nioPath: ${this.ioPath}`)()

        // Handle options
        if (options) {
            if (options.ioNamespace) this.set('ioNamespace', options.ioNamespace)
            if (options.ioPath) this.set('ioPath', options.ioPath)
            if (options.nopolling && this.socketOptions.transports[0] === 'polling') this.socketOptions.transports.shift()
        }

        /** Handle specialist messages like reload and _ui -> Moved to _msgRcvdEvents */

        // Track last browser navigation type: navigate, reload, back_forward, prerender
        // TODO Needs more work - updates on navigation needed?
        const [entry] = performance.getEntriesByType('navigation')
        // @ts-ignore
        this.set('lastNavType', entry.type)

        // Start up (or restart) Socket.IO connections and listeners. Returns false if io not found
        this.set('started', this._ioSetup())

        if (this.started === true) {
            log('trace', 'Uib:start', 'Socket.IO client library loaded.')()
        } else {
            log('error', 'Uib:start', 'ERROR: Socket.IO client library NOT LOADED.')()
        }

        // Check if Vue is present (used for dynamic UI processing)
        if (window['Vue']) {
            this.set('isVue', true)
            try {
                this.set('vueVersion', window['Vue'].version)
            } catch (e) { }
            log('trace', 'Uib:start', `VueJS is loaded. Version: ${this.vueVersion}`)()
        } else {
            log('trace', 'Uib:start', 'VueJS is not loaded.')()
        }

        // Check if DOMPurify library is loaded
        if (window['DOMPurify']) {
            this.set('purify', true)
            log('trace', 'Uib:start', 'DOMPurify is loaded.')()
        } else {
            log('trace', 'Uib:start', 'DOMPurify is not loaded.')()
        }
        // Check if Markdown-IT library is loaded
        if (window['markdownit']) {
            this.set('markdown', true)
            log('trace', 'Uib:start', 'Markdown-IT is loaded.')()
        } else {
            log('trace', 'Uib:start', 'Markdown-IT is not loaded.')()
        }

        this._dispatchCustomEvent('uibuilder:startComplete')
        perf.set('start finished', performance.now())
    }

    // #endregion -------- ------------ -------- //
}

// #region Wrap up - get things started, define globals & web components

// Create an instance (we will only ever want one)
const uibuilder = new Uib()

// Assign reference to the instance to the global `window` object
// Only useful if loading via <script> tag - prefer loading via `import uibuilder from ...`
if (!window['uibuilder']) {
    window['uibuilder'] = uibuilder
} else {
    log('error', 'uibuilder.module.js', '`uibuilder` already assigned to window. Have you tried to load it more than once?')
}
if (!window['uib']) {
    window['uib'] = uibuilder
} else {
    log('warn', 'uibuilder.module.js', '`uib` shortcut already assigned to window.')
}

// Assign `$` to global window object unless it is already in use.
// Note that this is also available as `uibuilder.$`.
if (!window['$']) {
    /** @type {HTMLElement} */
    window['$'] = window['uibuilder'].$ // document.querySelector.bind(document)
} else {
    log('warn', 'uibuilder.module.js', 'Cannot allocate the global `$`, it is already in use. Use `uibuilder.$` or `uib.$` instead.')
}
// Assign `$$` to global window object unless it is already in use.
// Note that this is also available as `uibuilder.$$`.
if (!window['$$']) {
    /** @type {HTMLElement} */
    window['$$'] = window['uibuilder'].$$ // document.querySelectorAll.bind(document)
} else {
    log('warn', 'uibuilder.module.js', 'Cannot allocate the global `$$`, it is already in use. Use `uibuilder.$$` or `uib.$$` instead.')
}

// Assign `dom` to global window object unless it is already in use.
// if (!window['dom']) {
//     window['dom'] = dom
// } else {
//     log('warn', 'uibuilder.module.js', 'Cannot allocate the global `dom`, it is already in use. Use `uibuilder.dom` or `uib.dom` instead.')
// }

// THIS IS DONE IN THE logger.js Module (Assign `log` to global window object unless it is already in use.)

// Assign `$ui` to global window object unless it is already in use.
if (!window['$ui']) {
    /** @type {HTMLElement} */
    window['$ui'] = window['uibuilder'].$ui
} else {
    log('warn', 'uibuilder.module.js', 'Cannot allocate the global `$ui`, it is already in use. Use `uibuilder.$ui` or `uib.$ui` instead.')
}

// Try to add `on` to the standard window and document prototypes for convenience
// This is an alias for `addEventListener`.
if (!('on' in document)) {
    document.on = function (event, callback) {
        this.addEventListener(event, callback)
    }
}
if (!('on' in window)) {
    window.on = function (event, callback) {
        this.addEventListener(event, callback)
    }
}

// Try to add `query`, `queryAll`, and `on` to the standard Element prototype for convenience
// These are aliases for `querySelector`, `querySelectorAll`, and `addEventListener` respectively.
try {
    if (!('query' in Element)) {
        Element.prototype.query = function(selector) {
            return this.querySelector(selector)
        }
    }
    if (!('queryAll' in Element)) {
        Element.prototype.queryAll = function(selector) {
            return this.querySelectorAll(selector)
        }
    }
    if (!('on' in Element)) {
        Element.prototype.on = function (event, callback) {
            this.addEventListener(event, callback)
        }
    }
} finally { } // eslint-disable-line no-empty

// Can import as `import uibuilder from ...` OR `import {uibuilder} from ...`
export { uibuilder }
export default uibuilder

// Attempt to run start fn only after HTTP headers are ready
document.addEventListener('uibuilder:httpHeadersReady', (evt) => {
    uibuilder.set('httpHeaders', evt.detail)
    try {
        const data = JSON.parse(decodeURIComponent(evt.detail?.['uibuilder-pagedata']))
        // if (uibuilder.pageData) data = { ...uibuilder.pageData, ...data, }
        uibuilder.set('pageData', data)
    } catch (e) {}
    try {
        uibuilder.start()
    } catch (err) {
        console.error(err)
    }

    perf.set('all done', performance.now())
    log('info', 'uibuider', 'Client performance: ', perf)()
})

// Add built-in web component classes as a new Custom Element to the window object
document.addEventListener('uibuilder:startComplete', (evt) => {
    customElements.define('uib-var', UibVar)
    customElements.define('uib-meta', UibMeta)
    customElements.define('apply-template', ApplyTemplate)
    customElements.define('uib-control', UibControl)
})

// #endregion --- Wrap up ---
