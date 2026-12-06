/* eslint-disable jsdoc/valid-types */
/** Manage uibuilder server files
 *
 * Copyright (c) 2023-2026 Julian Knight (Totally Information)
 * https://it.knightnet.org.uk, https://github.com/TotallyInformation/node-red-contrib-uibuilder
 *
 * Licensed under the Apache License, Version 2.0 (the 'License');
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 * http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an 'AS IS' BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
'use strict'

// REFERENCES
//  https://nodejs.org/docs/latest-v14.x/api/fs.html

/** --- Type Defs ---
 * @typedef {import('../../typedefs.js').runtimeRED} runtimeRED
 * @typedef {import('../../typedefs.js').uibNode} uibNode
 * @typedef {import('../../typedefs.js').uibConfig} uibConfig
 * @typedef {import('../../typedefs.js').uibPackageJson} uibPackageJson
 * @typedef {import('../../typedefs.js').singleTemplateConf} singleTemplateConf
 * @typedef {import('../../typedefs.js').uibCustomLogger} uibCustomLogger
 */

// Will auto-enable if TI_ENV environment variable is set to "debug"
const { /** @type {uibCustomLogger} */ log: clog, } = require('./logger.mjs')
clog.debug('Loading')

const { join, relative, normalize, dirname, } = require('node:path')
// const { randomUUID, } = require('node:crypto')
// Async
const fs = require('node:fs/promises')
// cb
const { cp, watch, writeFile, } = require('node:fs')
// Sync
const {
    accessSync,
    closeSync,
    cpSync,
    constants: fsConstants,
    existsSync,
    mkdirSync,
    openSync,
    readdirSync,
    readFileSync,
    renameSync,
    rmSync,
} = require('node:fs')

/** @type {uibConfig} The uibuilder global configuration object, used throughout all nodes and libraries. */
const uib = require('./uibGlobalConfig.cjs')

/** fast-glob from packages/uib-fs-utils */
const { fg, } = require('../../packages/uib-fs-utils')

// ! WARNING: Take care not to end up with circular requires. e.g. libs/socket.js or uiblib.js cannot be required here

// Holder for degit which is only loaded when needed
let degit = null
// Keep a reference to `this` (in constructor) for use in async methods
let me

class UibFs {
    // #region --- Class vars ---
    /** PRIVATE Flag to indicate whether setup() has been run (ignore the false eslint error)
     * @type {boolean}
     */
    #isConfigured = false // eslint-disable-line no-unused-private-class-members

    /** @type {Array<string>} Updated by updateMergedPackageList which is called first in setup and then in various updates */
    mergedPkgMasterList = []

    /** @type {string} The name of the package.json file 'package.json' */
    packageJson = 'package.json'

    /** @type {uibPackageJson|null} The uibRoot package.json contents */
    uibPackageJson

    /** @type {string} Get npm's global install location */
    globalPrefix // set in constructor

    /** Node's fs libs constants */
    constants = fs.constants

    // #endregion --- ----- ---

    constructor() {
        // ONLY WORKS BECAUSE THIS IS A SINGLETON!
        me = this
    }

    // #region ---- Utility methods ----

    /** returns true if the filename contains / or \ else false
     * @param {string} fname filename to test
     * @return {boolean} True if fname contains / or \
     */
    hasFolder(fname) {
        return /[/|\\]/.test(fname)
    }

    /** Throw an error if a path string contains folder traversal `..`
     * @param {string} fname Path to test
     * @param {string} note Optional text to add to error to indicate source
     */
    throwOnFolderEscape(fname, note) {
        if (fname.includes('..')) {
            throw new Error(`Path includes '..'. Folder traversal not permitted. '${fname}'. ${note} [UibFs:throwOnFolderEscape]`)
        }
    }

    /** Walks through a folder and sub-folders returning list of files
     * @param {string} dir Folder name to start the walk
     * @param {string} ftype File extension to filter on, e.g. '.html'
     * @param {number} [level] Current recursion level - used internally
     * @return {Promise<string[]>} On each call, returns the next found file name
     */
    async walk(dir, ftype, level = 0) {
        let files
        try {
            files = await fs.readdir(dir) // eslint-disable-line security/detect-non-literal-fs-filename
        } catch (err) {
            console.error(`🌐🛑[UibFs:walk] Error reading directory '${dir}': ${err.message}`)
            return []
        }
        console.log(`walk dir: ${dir}, ftype: ${ftype}, level: ${level}, files: ${files.length}`, me, this)
        // @ts-ignore
        try {
            files = await Promise.all(files.map(async (file) => {
                const filePath = join(dir, file)
                let stats
                try {
                    stats = await fs.stat(filePath) // eslint-disable-line security/detect-non-literal-fs-filename
                } catch (err) {
                    console.error(`🌐🛑[UibFs:walk] Error stating file '${filePath}': ${err.message}`)
                }
                if (stats && stats?.isDirectory()) {
                    return me.walk(filePath, ftype, level++)
                } else if (stats.isFile() && file.endsWith(ftype)) {
                    return filePath
                }
            }))
        } catch (err) {
            console.error(`🌐🛑[UibFs:walk] Error processing files in directory '${dir}': ${err.message}`)
            return []
        }

        // Filter out undefined entries before concatenating
        return files.filter(Boolean).reduce((all, folderContents) => all.concat(folderContents), [])
    } // -- End of walk -- //

    get uibRootFolder() {
        return uib.rootFolder
    }
    // #endregion ---- ---- ----

    // #region ---- Async Methods ----

    /** Tests a user's permissions for the file or directory specified by path. The mode argument is an optional integer that specifies the accessibility checks to be performed
     * @param {string|Buffer|URL} path Path to test
     * @param {number} mode Access mode to test.
     */
    access = fs.access

    /** ASYNC Folder or File copy - Will THROW on error
     * @param {Array<string>|string} src Source. Single string or array of strings that will be `join`d
     * @param {Array<string>|string} dest Destination. Single string or array of strings that will be `join`d
     * @param {import('node:fs').CopyOptions} [opts] Optional.
     */
    async copy(src, dest, opts) {
        if (opts === undefined) {
            opts = {
                preserveTimestamps: true,
            }
        }
        // @ts-expect-error 2339 - opts.overwrite is an fs-extra setting, included for backwards compatibility
        if (Object.prototype.hasOwnProperty.call(opts, 'overwrite')) opts.force = opts.overwrite
        // When copying, we always want everything
        opts.recursive = true

        // @ts-ignore
        if (Array.isArray(src)) src = join(src)
        // @ts-ignore
        if (Array.isArray(dest)) dest = join(dest)

        try {
            await fs.cp(src, dest, opts)
        } catch (e) {
            throw new Error(`Could not copy '${src}' to '${dest}'. ${e.message} [UibFs:copy]`, { cause: e, })
        }
    }

    /** Returns the create/amend timestamps (as JS Date objects) & file size
     * @param {string} fname File name to examine
     * @return {Promise< {created:Date,modified:Date,size:number,[pageName:string]} | {error:string,[originalError:string]} >} File stats
     */
    async getFileMeta(fname) {
        if (!fname) return { error: 'No file provided', }

        let stat
        try {
            const fstat = await fs.stat(fname) // eslint-disable-line security/detect-non-literal-fs-filename
            stat = {
                created: fstat.birthtime,
                modified: fstat.mtime,
                size: fstat.size,
            }
        } catch (e) {
            stat = {
                error: 'Could not get file metadata',
                originalError: e.message, // take care not to leak this to end users
            }
        }
        return stat
    }

    /** Return all of the *.html files from the served folder for a specific instance
     * NOTE: Only call this after all nodes are loaded into the Node-RED runtime
     * @param {string} url uibuilder instance url (name)
     * @return {Promise<string[]>} List of discovered html files with their folder if needed
     */
    async getInstanceLiveHtmlFiles(url) {
        if (!uib) throw new Error('Called without required uib parameter or uib is undefined [UibFs:writeInstanceFile]')
        if (uib.RED === null) throw new Error('uib.RED is null. Check setup order [UibFs:writeInstanceFile]')

        const RED = uib.RED

        // Get the node id of the instance
        const node = this.getInstanceNode(url)

        // Make sure we got a node
        if (!node) {
            RED.log.error(`🌐🛑[UibFs:getInstanceLiveHtmlFiles] No node found for url="${url}" - called before all nodes loaded in Node-RED?`)
            return []
        }
        // Make sure we got a uibuilder node
        if (!node.instanceFolder) {
            RED.log.error(`🌐🛑[UibFs:getInstanceLiveHtmlFiles] Node url="${url}" - Is not a uibuilder node? (no instanceFolder property)`)
            return []
        }

        // Get the served folder from the instance node
        let folder = '' // eslint-disable-line no-useless-assignment
        const allFiles = []

        folder = join(node.instanceFolder, node.sourceFolder)

        // Get all *.html files recursively
        for await (const p of await this.walk(folder, '.html')) {
            allFiles.push(p.replace(folder, ''))
        }

        return allFiles
    } // -- End of getInstanceLiveHtmlFiles -- //

    /** Get the instance node for a uibuilder instance
     * @param {string} url The URL of the uibuilder instance
     * @return {uibNode|null} The instance node or null if not found
     */
    getInstanceNode(url) {
        const RED = uib.RED

        // Get the node id of the instance
        let node
        for (const [key, value] of Object.entries(uib.instances)) {
            if (value === url) node = RED.nodes.getNode(key)
        }

        // // Make sure we got a node
        // if (!node) {
        //     RED.log.error(`🌐🛑[UibFs:getInstanceLiveHtmlFiles] No node found for url="${url}" - called before all nodes loaded in Node-RED?`)
        // }

        return node || null
    }

    /** Get a text file from uibuilder's master template folders
     * @param {*} template The name of the master template, e.g. "blank" or "esm-blank-client"
     * @param {*} fName The name of the file to get (optionally with leading folder using forward-slash separators)
     * @return {Promise<string>} The text contents of the file.
     */
    async getTemplateFile(template, fName) {
        return await fs.readFile(join(__dirname, '..', '..', 'templates', template, fName), 'utf8') // eslint-disable-line security/detect-non-literal-fs-filename
    }

    async getUibInstanceRootFolders() {
        // const chkInstances = Object.values(uib.instances).includes(params.url)
        // const chkFolders = existsSync(join(uib.rootFolder, params.url))
    }

    readdir = fs.readdir

    /** Read a file, return as a buffer unless options.encoding is provided
     * @param {import('node:fs').PathLike} path The file path/name to read
     * @param {object|string=} options
     * @return {string|Buffer} File contents as a string
     */
    readFile = fs.readFile

    /** Removes a file or directory. The directory can have contents.
     * If the path does not exist, rm does nothing.
     * https://nodejs.org/docs/latest-v22.x/api/fs.html#fspromisesrmpath-options
     * @param {string} path Folder/File to remove
     * @return {Promise<boolean>} True if removed,
     */
    async remove(path) {
        await fs.rm(path, { force: true, recursive: true, })
        // Check if path still exists, report
        if (existsSync(path)) { // eslint-disable-line security/detect-non-literal-fs-filename
            return false
        } else {
            return true
        }
    }

    /** Template processing options
     * @typedef {object} templateProcessingOpts
     * @property {string} url The uib instance URL
     * @property {string} template Name of one of the built-in templates including 'blank' and 'external'
     * @property {string|undefined} extTemplate Optional external template name to be passed to degit. See degit options for details.
     * @property {string} cmd 'replaceTemplate' if called from admin-router:POST, otherwise can be anything descriptive & unique by caller
     * @property {{ [key: string]: singleTemplateConf}} templateConf All defined template configurations
     * @property {object} uib uibuilder's master variables
     * @property {object} log uibuilder's Log functions (normally points to RED.log)

     */
    /** Process an external template request using DEGIT library
     * Don't need the emitter on uib
     * @param {singleTemplateConf} templateDef Template definition object
     * @param {string} fullname Destination folder name
     * @param {templateProcessingOpts} opts Options object
     * @return {Promise<string|Error>} statusMessage or error object
     */
    async doDegit(templateDef, fullname, opts) {
        const { url, template, cmd, templateConf, uib, log, } = opts
        let { extTemplate, } = opts
        const { folder, location, dependencies, } = templateDef

        // If both location and extTemplate are not set or blank, throw error
        if ((location === undefined || location.length === 0) && (extTemplate === undefined || extTemplate.length === 0)) {
            const e = new Error(`External template selected but no template location provided. Cannot procede. url=${url}, cmd=${cmd} [UibFs:doDegit]`)
            e.name = 'NONAME'
            throw e
        }

        // If extTemplate is set, use that over location
        if (extTemplate === undefined || extTemplate.length === 0) {
            extTemplate = location
        }
        extTemplate = extTemplate.trim()

        // We only need to get degit once (not needed at all unless we come here)
        if (degit === null) {
            try {
                degit = require('../../packages/uib-degit')
            } catch (err) {
                log.error(`[uibuilder:fs:doDegit] Failed to load degit: ${err.message}`)
            }
        }

        const degitEmitter = degit(extTemplate, {
            cache: false, // Fix for Issue #155 part 3 - degit error
            force: true,
            verbose: false,
        })

        degitEmitter.on('info', (info) => {
            log.trace(`🌐[uibuilder:fs:doDegit] Degit: '${extTemplate}' to '${fullname}': ${info.message}`)
        })

        try {
            await degitEmitter.clone(fullname)
        } catch (err) {
            const e = new Error(`${err.message}. Failed to clone from "${extTemplate}" to "${fullname}" [UibFs:doDegit]`)
            e.name = 'DEGITFAIL'
            e.cause = err // NB: err.ref contains remote ref degit tried to get
            throw e
        }

        const statusMsg = `Degit successfully copied template '${extTemplate}' to '${fullname}'.`
        log.info(`🌐📘[uibuilder:fs:replaceTemplate] ${statusMsg} cmd=${cmd}`)
        return statusMsg
    }

    /** Replace template in front-end instance folder (has to be async because degit is async)
     * @param {templateProcessingOpts} opts Options object
     * @return {Promise<string|Error>} statusMessage or error object
     */
    async replaceTemplate(opts) {
        const { url, template, cmd, templateConf, uib, log, } = opts

        // Check for external template name if template is 'external'
        // if ( template === 'external' && ( (!extTemplate) || extTemplate.length === 0) ) {
        //     const e = new Error(`External template selected but no template name provided. template=external, url=${url}, cmd=${cmd} [UibFs:replaceTemplate]`)
        //     e.name = 'NONAME'
        //     throw e
        //     // const statusMsg = `External template selected but no template name provided. template=external, url=${url}, cmd=${cmd}`
        //     // log.error(`🌐🛑[UibFs:replaceTemplate]. ${statusMsg}`)
        //     // res.statusMessage = statusMsg
        //     // res.status = 500
        //     // return res
        // }

        // Get selected template definition from templateConf
        const templateDef = templateConf[template]
        // Error if no definition found
        if (!templateDef) {
            const e = new Error(`Template '${template}' does not exist in template definitions. url=${url}, cmd=${cmd} [UibFs:replaceTemplate]`)
            e.name = 'TEMPLATENOTEXIST'
            throw e
        }
        const { folder, location, } = templateDef

        /** Destination folder name */
        const fullname = join(uib.rootFolder, url)

        /** If external - use degit to load - we have to use `location`, not just `folder` to allow for external std templates @since v7.3.0 */
        if (folder === 'external' || location) {
            return await this.doDegit(templateDef, fullname, opts)
        }

        // If here, must be an internal template & we know the config exists

        // Use internal template - copy whole template folder
        const fsOpts = { force: true, preserveTimestamps: true, recursive: true, }
        /** Source template folder name */
        const srcTemplate = join(uib.masterTemplateFolder, template)
        try {
            await fs.cp(srcTemplate, fullname, fsOpts)
            const statusMsg = `Successfully copied template ${template} to ${url}.`
            log.info(`🌐📘[uibuilder:fs:replaceTemplate] ${statusMsg} cmd=replaceTemplate`)
            return statusMsg
        } catch (err) {
            const e = new Error(`${err.message}. Failed to copy template from "${srcTemplate}" to "${fullname}". url="${url}" [UibFs:replaceTemplate]`)
            e.name = 'TEMPLATECOPYFAIL'
            e.cause = err
            throw e
        }
    } // ----- End of replaceTemplate() ----- //

    // TODO Check if this works with markweb too
    /** Return list of found files as folder/files and/or urls
     * @param {string} uibId The uibuilder node instance id to search
     * @param {boolean} live If true, the search root will be limited to the currently live served folder
     * @param {Array<string>|string} filter A fast-glob search filter array (or string)
     * @param {[string]} exclude A fast-glob exclude filter array (or string)
     * @param {boolean} urlOut Output will include a url list (relative to the current uib instance root)
     * @param {boolean} fullPrefix Output will be prefixed with the full path for both file and url outputs
     * @return {Promise<any>} List of found files
     */
    async searchInstance(uibId, live, filter, exclude, urlOut, fullPrefix) {
        if (!uib) throw new Error('Called without required uib parameter or uib is undefined [UibFs:searchInstance]')
        if (uib.RED === null) throw new Error('uib.RED is null, check setup order [UibFs:searchInstance] ')
        const RED = uib.RED

        // Get node instance paths
        const uibnode = RED.nodes.getNode(uibId)

        // Make sure we got a node
        if (!uibnode) {
            RED.log.error(`🌐🛑[UibFs:getInstanceLiveHtmlFiles] No node found for id="${uibId}" - called before all nodes loaded in Node-RED?`)
            return []
        }
        // Make sure we got a uibuilder node
        if (!uibnode.instanceFolder) {
            RED.log.error(`🌐🛑[UibFs:getInstanceLiveHtmlFiles] Node id="${uibId}" - Is not a uibuilder node? (no instanceFolder property)`)
            return []
        }

        const searchFolder = join(uibnode.instanceFolder, live === true ? uibnode.sourceFolder : '')

        // Defaults to finding everything in the search folder
        if (!filter) filter = ['**/*.html']
        if (!Array.isArray(filter)) filter = [filter]
        if (filter.length === 0) filter = ['**/*.html']

        // Remove dangerous ../ segments from filters
        filter.forEach( (f, i) => {
            filter[i] = f.replace(/\.\.\//g, '')
        })

        const opts = {
            cwd: searchFolder,
            suppressErrors: true,
            unique: true,
            deep: 10, // restrict to max 10 deep sub-folders (prevent recursion)
            // caseSensitiveMatch: true, // default
            // dot: false, // default
        }
        if (exclude) opts.ignore = exclude

        const srch = await fg.async(filter, opts)

        const isCustom = uib.customServer.isCustom

        let prefix = ''
        if (urlOut) {
            if (fullPrefix) {
                if (isCustom || (!isCustom && !uib.httpRoot)) prefix = `./${uibnode.url}/`
                else prefix = `./${uib.httpRoot}/${uibnode.url}/`
            } else {
                prefix = './'
            }
        }
        srch.forEach( (f, i) => {
            // If output as urls required, replace `index.html`
            if (urlOut) {
                f = f.replace('index.html', '')
            } else {
                if (fullPrefix) {
                    f = join(searchFolder, f)
                } else {
                    f = relative(searchFolder, join(searchFolder, f))
                }
            }
            srch[i] = `${prefix}${f}`
        })

        const out = {
            results: srch,
            config: {
                filter: {
                    searchRoot: searchFolder,
                    filter: filter,
                    exclude: exclude,
                    urlOutput: urlOut,
                    fullPrefixOutput: fullPrefix,
                },
                uibuilder: {
                    rootFolder: normalize(this.uibRootFolder),
                },
                node: {
                    id: uibId,
                    name: uibnode.url,
                    instanceFolder: uibnode.instanceFolder,
                    liveFolder: uibnode.sourceFolder,
                },
            },
        }
        if (!isCustom) {
            out.config.uibuilder.httpRoot = uib.httpRoot
        } else {
            out.config.uibuilder.customServer = uib.customServer
        }

        return out
    }

    /** Get a file's stats (async/promise) */
    stat = fs.stat

    /** Write to a file (async/promise) */
    writeFile = fs.writeFile

    // TODO chk params
    /** Output a file to an instance folder (async/promise)
     * NB: Errors have the fn indicator at the end because this is expected to be a utility fn called from elsewhere
     *     This is also the reason we throw errors here rather than output error msgs
     * @param {string} url The uibuilder instance URL (name)
     * @param {string} folder The folder to save to (no '..' allowed)
     * @param {string} fname The file name to save (no path allowed)
     * @param {*} data The data to save, string or buffer
     * @param {boolean} createFolder If true and folder does not exist, will be created. Else returns error
     * @param {boolean} reload If true, issue a reload command to all clients connected to the instance
     * @return {Promise} Success if write is successful
     */
    async writeInstanceFile(url, folder, fname, data, createFolder = false, reload = false) {
        if (!uib) throw new Error('Called without required uib parameter or uib is undefined [UibFs:writeInstanceFile]')
        if (uib.RED === null) throw new Error('uib.RED is null, check setup order [UibFs:writeInstanceFile] ')

        const log = uib.RED.log

        // Make sure that the inputs don't include folder traversal
        this.throwOnFolderEscape(folder, 'writeInstanceFile, folder')
        this.throwOnFolderEscape(folder, 'writeInstanceFile, file')

        // Check to see if any folder's on the filename - if so, move to the fullFolder
        if (this.hasFolder(fname)) {
            const splitFname = fname.split(/[/|\\]/)
            fname = splitFname.pop()
            folder = join(folder, ...splitFname)
        }

        // const uib = this.uib

        // TODO check parameters
        // TODO check if uib.rootFolder/url folder exists

        const fullFolder = join(uib.rootFolder, url, folder)

        // Test if folder exists and can be written to. If not, error unless createFolder flag is true
        try {
            await fs.access(fullFolder, fs.constants.W_OK)
        } catch {
            // If createFolder flag set, attempt to create the folder
            if (createFolder === true) {
                try {
                    await fs.mkdir(fullFolder, { recursive: true, }) // eslint-disable-line security/detect-non-literal-fs-filename, security/detect-non-literal-fs-filename
                } catch (err) {
                    throw new Error(`Cannot create folder. ${err.message} [UibFs:writeInstanceFile]`, err)
                }
            } else {
                throw new Error(`Folder does not exist. "${fullFolder}" [UibFs:writeInstanceFile]`)
            }
        }

        const fullname = join(fullFolder, fname)

        try {
            // https://nodejs.org/docs/latest-v14.x/api/fs.html#fs_fspromises_writefile_file_data_options
            await fs.writeFile(fullname, data) // eslint-disable-line security/detect-non-literal-fs-filename
            // await fs.outputFile(fullname, data)
        } catch (err) {
            throw new Error(`File write FAIL. ${err.message} [UibFs:writeInstanceFile]`, err)
        }

        log.trace(`🌐[uibuilder:UibFs:writeInstanceFile] File write SUCCESS. url=${url}, file=${folder}/${fname}`)
    }

    // #endregion ---- ---- ----

    // #region ---- Callback methods ----

    /** Asynchronously copies the entire directory structure from src to dest, including subdirectories and files. Throws on fail.
     * @param {string|Array<string>|URL} src Source path to copy, if an array of strings, they will be path joined
     * @param {string|Array<string>|URL} dest Source path to copy, if an array of strings, they will be path joined
     * @param {import('node:fs').CopyOptions} opts Node.js copy options
     * @param {Function} cb Callback function
     */
    copyCb(src, dest, opts, cb) {
        if (opts === undefined) {
            opts = {
                preserveTimestamps: true,
            }
        }
        // @ts-expect-error 2339 - opts.overwrite is an fs-extra setting, included for backwards compatibility
        if (Object.prototype.hasOwnProperty.call(opts, 'overwrite')) opts.force = opts.overwrite
        // When copying, we always want everything
        opts.recursive = true
        // @ts-ignore - we allow an array of path segments
        if (Array.isArray(src)) src = join(src)
        // @ts-ignore
        if (Array.isArray(dest)) dest = join(dest)

        try {
            // @ts-ignore
            cp(src, dest, opts, cb)
        } catch (e) {
            throw new Error(`Could not copy '${src}' to '${dest}'. ${e.message} [UibFs:copyCb]`, { cause: e, })
        }
    }

    watch = watch

    /** Write to a file (make sure it exists first)
     * @param {string|Buffer|URL|number} file File path to write to
     * @param {string|Buffer|DataView|object} data Data to write to file
     * @param {object=} options
     * @param {Function} callback Has err as only argument
     */
    writeFileCb = writeFile

    // #endregion ---- ---- ----

    // #region ---- Synchronous methods ----

    /** Synchronously try access and error if fail.
     * @throws {Error} Error if required access not available
     * @param {string} path Path to try to access
     * @param {'r'|'w'|'rw'|number} mode Modes required to work: r, w or rw
     */
    accessSync(path, mode) {
        switch (mode) {
            case 'r': {
                mode = fsConstants.R_OK
                break
            }

            case 'w': {
                mode = fsConstants.W_OK
                break
            }

            case 'rw': {
                mode = fsConstants.R_OK || fsConstants.W_OK
                break
            }

            default: {
                mode = fsConstants.R_OK || fsConstants.W_OK
                break
            }
        }
        accessSync(path, mode)
    }

    /** Synchronous Folder or File copy - Will THROW on error
     * @param {Array<string>|string} src Source. Single string or array of strings that will be `join`d
     * @param {Array<string>|string} dest Destination. Single string or array of strings that will be `join`d
     * @param {import('node:fs').CopySyncOptions} [opts] Optional. node:fs copy options
     */
    copySync(src, dest, opts) {
        if (opts === undefined) {
            opts = {
                preserveTimestamps: true,
            }
        }
        // @ts-expect-error 2339 - opts.overwrite is an fs-extra setting, included for backwards compatibility
        if (Object.prototype.hasOwnProperty.call(opts, 'overwrite')) opts.force = opts.overwrite
        // When copying, we always want everything
        opts.recursive = true

        try {
            // @ts-ignore
            if (Array.isArray(src)) src = join(...src)
            // ts-ignore
            if (Array.isArray(dest)) dest = join(...dest)
            cpSync(src, dest, opts)
        } catch (e) {
            throw new Error(`Could not copy '${src}' to '${dest}'. ${e.message} [UibFs:copySync]`, { cause: e, })
        }
    }

    /** Ensures that the directory exists. If the directory structure does not exist, it is created. If provided, options may specify the desired mode for the directory.
     * @param {string} dir Folder path to ensure
     * @param {object|number=} opts Mode if number, else { mode: <Integer> }
     * @return {string|undefined} Returns the path to the created directory or undefined if it can't be created
     */
    ensureDirSync(dir, opts) {
        // Handle if opts is a number (mode)
        const options = typeof opts === 'number' ? { mode: opts, } : opts

        if (!this.existsSync(dir)) {
            try {
                this.mkdirSync(dir, { recursive: true, ...(options || {}), })
            } catch (e) {
                throw new Error('Could not create directory [UibFs:ensureDirSync]', e)
            }
        }

        return dir
    }

    /** Does the path exist? Pass 1 or more args which are joined & then checked
     * param {...string} path FS Path to check, multiple strings are path.join'd
     * @return {boolean} True if path exists
     */
    existsSync() {
        const p = join(...arguments)
        return existsSync(p) // eslint-disable-line security/detect-non-literal-fs-filename
    }

    /** Return a list of files matching the glob specification
     * @param {string} glob The pattern to match - see fast-glob for details
     * @param {object} [options] Options to pass to fast-glob (e.g. { ignore: [...] })
     * @return {string[]} A list of files
     */
    fgSync(glob, options) {
        if (!glob) return []
        // convert path to pattern before execution; otherwise nothing may be found (on Windows)
        fg.convertPathToPattern(glob)
        return fg.sync(glob, options)
    }

    /** Synchronously create a folder
     * @param {string} path The folder to create - creates intermediates only if recursive option is set
     * @param {{recursive:boolean}|{recursive:boolean,mode:string|number}|number} [options] Options
     * @return {string|undefined} Returns undefined unless recursive is set in which case the 1st created path is returned
     */
    mkdirSync(path, options) {
        return mkdirSync(path, options) // eslint-disable-line security/detect-non-literal-fs-filename
    }

    readdirSync = readdirSync

    /** Read a JSON file and return as a JavaScript object
     * @throws {Error} If reading or parsing fails
     * @param {string} file JSON file path/name to read
     * @return {object} The parsed JSON file as an object
     */
    readJSONSync(file) {
        try {
            return JSON.parse(readFileSync(file, 'utf8')) // eslint-disable-line security/detect-non-literal-fs-filename
        } catch (e) {
            e.message = `${file}: ${e.message} [UibFs:readJSONSync]`
            throw e
        }
    }

    /** Read a file, return as a buffer unless options.encoding is provided
     * @param {string|Buffer|URL|number} file The file path/name to read
     * @param {object|string=} options
     * @return {string|Buffer} File contents as a string
     */
    readFileSync = readFileSync

    // #endregion ---- ---- ----

    /** fast-glob's stream method */
    fgStream = fg.stream

    // #region ---- fs-extra replacement methods (native Node.js) ----

    /** Ensures that the file exists. If the file that is requested to be created is in directories that do not exist, these directories are created. If the file already exists, it is NOT MODIFIED.
     * @param {string} file File path to ensure
     */
    ensureFileSync(file) {
        mkdirSync(dirname(file), { recursive: true, }) // eslint-disable-line security/detect-non-literal-fs-filename
        // Open in append mode: creates the file without modifying it if it already exists
        const fd = openSync(file, 'a') // eslint-disable-line security/detect-non-literal-fs-filename
        closeSync(fd)
    }

    /** Moves a file or directory, even across devices.
     * Falls back to copy+delete when a cross-device rename (EXDEV) is detected.
     * @param {string} src Source folder/file
     * @param {string} dest Destination folder/file
     * @param {object=} opts { overwrite: true } - overwrite is false by default
     */
    moveSync(src, dest, opts = {}) {
        const { overwrite = false, } = /** @type {{overwrite?: boolean}} */ (opts)
        const destExists = existsSync(dest) // eslint-disable-line security/detect-non-literal-fs-filename
        if (!overwrite && destExists) {
            throw new Error(`Move failed: destination already exists at "${dest}" [UibFs:moveSync]`)
        }
        if (overwrite && destExists) {
            // Node.js v14.14+ - remove dest first so rename/copy has a clean target
            rmSync(dest, { recursive: true, force: true, })
        }
        try {
            renameSync(src, dest) // eslint-disable-line security/detect-non-literal-fs-filename
        } catch (err) {
            if (err.code === 'EXDEV') {
                // Cross-device link: copy recursively then remove source (Node.js v16.7+)
                cpSync(src, dest, { recursive: true, })
                rmSync(src, { recursive: true, force: true, })
            } else {
                throw err
            }
        }
    }

    /** Removes a file or directory. The directory can have contents. If path does not exist, silently does nothing.
     * Uses Node.js v14.14+ rmSync with recursive and force flags.
     * @param {string} path Folder/file path to remove
     * @return {boolean} True if the path no longer exists, false if the remove failed
     */
    removeSync(path) {
        rmSync(path, { recursive: true, force: true, })
        // Check if path still exists, report
        if (existsSync(path)) { // eslint-disable-line security/detect-non-literal-fs-filename
            return false
        } else {
            return true
        }
    }

    /** Writes an object to a JSON file.
     * @param {string} file File path to write to
     * @param {object} object Object to serialise as JSON
     * @param {any=} options Serialisation options: spaces (default 2), EOL (default '\n')
     * @return {Promise<void>}
     */
    async writeJson(file, object, options = {}) {
        const spaces = options.spaces ?? 2
        const EOL = options.EOL ?? '\n'
        const json = JSON.stringify(object, null, spaces).replace(/\n/g, EOL) + EOL
        await fs.writeFile(file, json, 'utf8') // eslint-disable-line security/detect-non-literal-fs-filename
    }

    // #endregion ---- ---- ----
}

/** Singleton model. Only 1 instance of UibWeb should ever exist.
 * Use as: `const packageMgt = require('./package-mgt.js')`
 */
// @ts-ignore
const uibFs = new UibFs()
module.exports = uibFs
clog.debug('Loaded')
