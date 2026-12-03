/**
 * markdown-it plugin: definition lists
 *
 *   Term 1
 *   :   Definition 1
 *
 *   Term 2
 *   :   Definition 2a
 *   :   Definition 2b
 *
 * becomes
 *
 *   <dl>
 *     <dt>Term 1</dt><dd>Definition 1</dd>
 *     <dt>Term 2</dt><dd>Definition 2a</dd><dd>Definition 2b</dd>
 *   </dl>
 *
 * Features
 *  - Both ":" and "~" are accepted as the definition marker
 *  - Definitions can contain multiple blocks (indent continuation lines)
 *  - A blank line between term and definition makes the list "loose"
 *    (definitions are wrapped in <p>), otherwise it is "tight"
 *  - Terms and definitions are parsed as inline Markdown
 */

const COLON = 0x3a
const TILDE = 0x7e

/** If the line starts with a definition marker (":" or "~") followed by
 * whitespace and some content, return the offset just after the marker.
 * Otherwise return -1.
 * @param {*} state ?
 * @param {string} line A Markdown line
 * @return {number} Offset
 */
function markerEnd(state, line) {
    const start = state.bMarks[line] + state.tShift[line]
    const max = state.eMarks[line]
    if (start >= max) return -1

    const ch = state.src.charCodeAt(start)
    if (ch !== COLON && ch !== TILDE) return -1

    const afterMarker = start + 1
    const afterSpaces = state.skipSpaces(afterMarker)

    if (afterSpaces === afterMarker) return -1 // need at least one space
    if (afterSpaces >= max) return -1 // empty definition

    return afterMarker
}

/** Hide <p> wrappers directly inside <dd> for tight lists.
 * @param {*} state ?
 * @param {number} fromIdx ?
 */
function hideTightParagraphs(state, fromIdx) {
    const level = state.level + 2
    for (let i = fromIdx + 2; i < state.tokens.length - 2; i++) {
        const tok = state.tokens[i]
        if (tok.level === level && tok.type === 'paragraph_open') {
            tok.hidden = true
            state.tokens[i + 2].hidden = true // paragraph_close
            i += 2
        }
    }
}

/** ?
 * @param {*} md ?
 */
export default function deflistPlugin(md) {
    const { isSpace, } = md.utils

    /** ?
     * @param {*} state ?
     * @param {*} startLine ?
     * @param {*} endLine ?
     * @param {*} silent ?
     * @return {*} ?
     */
    function deflistRule(state, startLine, endLine, silent) {
        // Used as a paragraph terminator: only inside a <dd>, so that a new
        // ":" line ends the current definition paragraph and starts the next <dd>.
        if (silent) {
            if (!(state.ddIndent >= 0)) return false
            return markerEnd(state, startLine) >= 0
        }

        // A deflist needs at least a term line plus a definition line
        let nextLine = startLine + 1
        if (nextLine >= endLine) return false

        if (state.isEmpty(nextLine)) {
            nextLine++
            if (nextLine >= endLine) return false
        }
        // The marker line must belong to the current block. Inside a <dd> this
        // stops "Definition 2a" + ": Definition 2b" being read as a nested list.
        if (state.sCount[nextLine] < state.blkIndent) return false

        let contentStart = markerEnd(state, nextLine)
        if (contentStart < 0) return false

        // --- Open the list -----------------------------------------------------
        const listStartIdx = state.tokens.length
        // A blank line between a term and its definition makes the list loose
        let tight = nextLine === startLine + 1

        const dlOpen = state.push('dl_open', 'dl', 1)
        const listLines = (dlOpen.map = [startLine, 0])

        let dtLine = startLine
        let ddLine = nextLine

        // Outer loop: one iteration per term (dt).
        // Inner loop: one iteration per definition (dd) of that term.
        termLoop: for (; ;) {
            let prevEmptyEnd = false

            // <dt>
            const dtOpen = state.push('dt_open', 'dt', 1)
            dtOpen.map = [dtLine, dtLine]

            const inline = state.push('inline', '', 0)
            inline.map = [dtLine, dtLine]
            inline.content = state.getLines(dtLine, dtLine + 1, state.blkIndent, false).trim()
            inline.children = []

            state.push('dt_close', 'dt', -1)

            for (; ;) {
                // <dd>
                const ddOpen = state.push('dd_open', 'dd', 1)
                const itemLines = (ddOpen.map = [nextLine, 0])

                // Work out the column where the definition content begins
                let pos = contentStart
                const max = state.eMarks[ddLine]
                let offset =
                    state.sCount[ddLine] + contentStart - (state.bMarks[ddLine] + state.tShift[ddLine])

                while (pos < max) {
                    const ch = state.src.charCodeAt(pos)
                    if (!isSpace(ch)) break
                    offset += ch === 0x09 ? 4 - (offset % 4) : 1
                    pos++
                }
                contentStart = pos

                // Save parser state, then parse the dd body as nested blocks
                const saved = {
                    tight: state.tight,
                    ddIndent: state.ddIndent,
                    blkIndent: state.blkIndent,
                    tShift: state.tShift[ddLine],
                    sCount: state.sCount[ddLine],
                    parentType: state.parentType,
                }

                state.blkIndent = state.ddIndent = state.sCount[ddLine] + 2
                state.tShift[ddLine] = contentStart - state.bMarks[ddLine]
                state.sCount[ddLine] = offset
                state.tight = true
                state.parentType = 'deflist'

                state.md.block.tokenize(state, ddLine, endLine)

                // Any loose dd makes the whole list loose
                if (!state.tight || prevEmptyEnd) tight = false

                // A dd ending in a blank line is loose (ignoring end of list)
                prevEmptyEnd = state.line - ddLine > 1 && state.isEmpty(state.line - 1)

                state.tShift[ddLine] = saved.tShift
                state.sCount[ddLine] = saved.sCount
                state.tight = saved.tight
                state.parentType = saved.parentType
                state.blkIndent = saved.blkIndent
                state.ddIndent = saved.ddIndent

                state.push('dd_close', 'dd', -1)

                itemLines[1] = nextLine = state.line

                if (nextLine >= endLine) break termLoop
                if (state.sCount[nextLine] < state.blkIndent) break termLoop

                // Another definition for the same term?
                contentStart = markerEnd(state, nextLine)
                if (contentStart < 0) break
                ddLine = nextLine
            }

            // Is there another "term + definition" pair?
            if (nextLine >= endLine) break
            dtLine = nextLine

            if (state.isEmpty(dtLine)) break
            if (state.sCount[dtLine] < state.blkIndent) break

            ddLine = dtLine + 1
            if (ddLine >= endLine) break
            if (state.isEmpty(ddLine)) ddLine++
            if (ddLine >= endLine) break
            if (state.sCount[ddLine] < state.blkIndent) break

            contentStart = markerEnd(state, ddLine)
            if (contentStart < 0) break

            if (ddLine > dtLine + 1) tight = false
        }

        // --- Close the list ----------------------------------------------------
        state.push('dl_close', 'dl', -1)

        listLines[1] = nextLine
        state.line = nextLine

        if (tight) hideTightParagraphs(state, listStartIdx)

        return true
    }

    md.block.ruler.before('paragraph', 'deflist', deflistRule, {
        alt: ['paragraph'],
    })
}
