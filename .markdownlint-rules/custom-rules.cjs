const preferWarningCallout = {
    names: ['CUSTOM001', 'prefer-warning-callout'],
    description: 'Use [!WARNING] instead of [!WARN]',
    tags: ['markdown', 'callouts'],
    function: function rule(params, onError) {
        params.lines.forEach((line, index) => {
            const regex = /\[!WARN\](?!ING\b)/g
            let match
            while ((match = regex.exec(line)) !== null) {
                onError({
                    lineNumber: index + 1,
                    detail: "Use '[!WARNING]' instead of '[!WARN]'.",
                    range: [match.index + 1, match[0].length],
                    fixInfo: {
                        editColumn: match.index + '[!WARN]'.length,
                        deleteCount: 0,
                        insertText: 'ING',
                    },
                })
            }
        })
    },
}

const preferNoteCallout = {
    names: ['CUSTOM002', 'callout-hint-not-tip'],
    description: 'Use [!TIP] instead of [!HINT]',
    tags: ['markdown', 'callouts'],
    function: function rule(params, onError) {
        params.lines.forEach((line, index) => {
            const regex = /\[!HINT\]/g
            let match
            while ((match = regex.exec(line)) !== null) {
                onError({
                    lineNumber: index + 1,
                    detail: 'Use \'[!TIP]\' instead of \'[!HINT]\'.',
                    range: [match.index + 1, match[0].length],
                    fixInfo: {
                        editColumn: match.index + 1,
                        deleteCount: '[!HINT]'.length,
                        insertText: '[!TIP]',
                    },
                })
            }
        })
    },
}

const preferAttentionCallout = {
    names: ['CUSTOM003', 'callout-caution-not-attention'],
    description: 'Use [!CAUTION] instead of [!ATTENTION]',
    tags: ['markdown', 'callouts'],
    function: function rule(params, onError) {
        params.lines.forEach((line, index) => {
            const regex = /\[!CAUTION\]/g
            let match
            while ((match = regex.exec(line)) !== null) {
                onError({
                    lineNumber: index + 1,
                    detail: 'Use \'[!CAUTION]\' instead of \'[!ATTENTION]\'.',
                    range: [match.index + 1, match[0].length],
                    fixInfo: {
                        editColumn: match.index + 1,
                        deleteCount: '[!ATTENTION]'.length,
                        insertText: '[!CAUTION]',
                    },
                })
            }
        })
    },
}

module.exports = [preferWarningCallout, preferNoteCallout]
