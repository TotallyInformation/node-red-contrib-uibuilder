/** Build script for uib-degit
 * Bundles marked and front-matter into both CJS and ESM formats
 */

import { context } from 'esbuild'
import { bundleAsync } from 'lightningcss'
import { fileURLToPath } from 'node:url'
import { dirname, join, isAbsolute, resolve } from 'node:path'
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises'
import { watch as fsWatch } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const watch = process.argv.includes('--watch')
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// #region ──── CSS (Lightning CSS) ─────────────────────────────────────────────

// src/entry.css is the entry; it pulls everything in with @import, e.g.
//   @import 'docsify/dist/themes/core.css';   <- package (resolved via node_modules)
//   @import './custom.css';                   <- relative file

// Lightning CSS lowers newer CSS (nesting, color-mix, ...) for these minimum
// browser versions. Encoding is (major << 16) | (minor << 8) | patch.
const v = (major, minor = 0, patch = 0) => (major << 16) | (minor << 8) | patch;
const CSS_TARGETS = { chrome: v(100), firefox: v(100), safari: v(15) };

const CSS_ENTRY = 'src/entry.css'
const CSS_OUT = 'dist/bundle.css'
const CSS_DEST = `${join(__dirname, '..', '..', 'docs', '.config')}/bundle.css`

async function copyCssTo(from, to) {
    // await mkdir(dirname(to), { recursive: true })
    await copyFile(from, to)
    console.log(`CSS copied ${from} -> ${to}`)
}

// Every file the last successful CSS build read; used by --watch.
let cssDeps = new Set([resolve(CSS_ENTRY)]);

async function buildCss() {
    const deps = new Set()
    const result = await bundleAsync({
        filename: resolve(CSS_ENTRY),
        minify: true,
        sourceMap: true,
        targets: CSS_TARGETS,
        resolver: {
            read(file) {
                deps.add(file);
                return readFile(file, 'utf8')
            },
            resolve(specifier, from) {
                // Remote stylesheets stay as @import in the output.
                if (/^(https?:)?\/\//.test(specifier)) return { external: specifier }
                // Relative / absolute paths.
                if (specifier.startsWith('.') || isAbsolute(specifier)) {
                    return resolve(dirname(from), specifier)
                }
                // Anything else is a package path, e.g. 'docsify/dist/themes/core.css'.
                return require.resolve(specifier, { paths: [dirname(from)] })
            }
        }
    })
    if (result.warnings.length > 0) {
        console.log(' ')
        console.group('CSS Warnings:')
        for (const w of result.warnings ?? []) {
            console.warn(w.message)
            console.warn(`${w.loc.filename} [${w.loc.line},${w.loc.column}]`)
        }
        console.groupEnd()
        console.log(' ')
    }
    // await mkdir(dirname(CSS_OUT), { recursive: true })
    await writeFile(CSS_OUT, result.code)
    console.log(`built ${CSS_OUT} (${(result.code.length / 1024).toFixed(1)} KB, ${deps.size} files)`)
    await copyCssTo(CSS_OUT, CSS_DEST)
    cssDeps = deps; // only replaced on success, so a typo mid-edit keeps the old watch list
}

let cssWatchers = []
let cssTimer

/** Watches the directories of every CSS file used (survives editors' atomic saves). */
function watchCss() {
    cssWatchers.forEach((w) => w.close())
    const dirs = new Set([...cssDeps].map((f) => dirname(f)))
    cssWatchers = [...dirs].map((dir) =>
        fsWatch(dir, (_event, name) => {
            if (!name || !cssDeps.has(join(dir, name))) return
            clearTimeout(cssTimer)
            cssTimer = setTimeout(async () => {
                console.log(`[css] change: ${name}`)
                try {
                    await buildCss()
                } catch (err) {
                    console.error('[css] build failed:', err.message)
                }
                watchCss()
            }, 50)
        })
    );
}
// #endregion ─────────────────────────────────────────────────

// #region ──── ESBUILD ─────────────────────────────────────────────
const OUTFILE = join(__dirname, 'dist', 'bundle')
// Where the finished bundle is copied. Override with APP_DEST=/some/path/app.js
const DEST = `${join(__dirname, '..', '..', 'docs', '.config')}/bundle`

/** esbuild plugin: after every successful build, copy dist/app.js to DEST. */
const copyToDest = {
    name: 'copy-to-dest',
    setup(build) {
        const options = build.initialOptions
        let type = 'mjs'
        if (options.format === 'iife') type = 'cjs'
        build.onEnd(async (result) => {
            if (result.errors.length) return
            // await mkdir(dirname(DEST), { recursive: true, }) // eslint-disable-line security/detect-non-literal-fs-filename
            await copyFile(`${OUTFILE}.${type}`, `${DEST}.${type}`)
            console.log(`copied ${OUTFILE}.${type} -> ${DEST}.${type}`)
        })
    },
}
const commonOptions = {
    entryPoints: [join(__dirname, 'src/entry.mjs')],
    bundle: true,
    minify: true,
    platform: 'browser',
    target: 'es2020',
    sourcemap: true,
    logLevel: 'info',
    loader: {
        '.mjs': 'js',
    },
}
// Build IIFE version
// const ctxCJS = await context({
//     ...commonOptions,
//     format: 'iife',
//     banner: {
//         js: '/** @file Bundled DOCSIFY for uibuilder (CJS) */',
//     },
//     outfile: `${OUTFILE}.cjs`,
//     plugins: [copyToDest],
// })
const ctxESM = await context({
    ...commonOptions,
    format: 'esm',
    banner: {
        js: '/** @file Bundled DOCSIFY for uibuilder (ESM) */',
    },
    outfile: `${OUTFILE}.mjs`,
    plugins: [copyToDest],
})
// #endregion ─────────────────────────────────────────────────

if (watch) {
    // await ctxCJS.watch()
    await ctxESM.watch()
    try {
        await buildCss()
    } catch (err) {
        console.error('[css] build failed:', err.message)
    }
    watchCss()
    console.log('watching for changes...')
} else {
    // await ctxCJS.rebuild()
    // await ctxCJS.dispose()
    await ctxESM.rebuild()
    await ctxESM.dispose()
    await buildCss()
    console.log('✓ uib-docsify bundled successfully (CSS, ESM) & copied to docs/.config')
}
