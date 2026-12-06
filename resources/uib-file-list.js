// NOTE: window.uibuilder is added - see `resources` folder
;(function () { // eslint-disable-line @stylistic/no-extra-semi
    'use strict'

    // #region --------- module variables for the panel --------- //

    // NOTE: window.uibuilder is added by editor-common.js - see `resources` folder
    const uibuilder = window['uibuilder']
    // const log = uibuilder.log

    /** Module name must match this nodes html file @constant {string} moduleName */
    const moduleName = 'uib-file-list'

    // RED._debug({topic: 'RED.settings', payload:RED.settings, moduleName: moduleName})

    /** Copy of deployed uibuilder node instances populated by getUrls() */
    let uibInstances = uibuilder.editorUibInstances

    // #endregion ------------------------------------------------- //

    /** Get all of the currently deployed uibuilder URL's
     * NOTE that the uibuilder.urlsByNodeId cannot be used as that includes disabled nodes/flows
     */
    function getUrls() {
        // Refresh the list
        uibInstances = uibuilder.editorUibInstances
        // Rebuild the drop-down
        Object.keys(uibuilder.sortInstances(uibInstances)).forEach( (key, i, arr) => {
            $('#node-input-url').append($('<option>', {
                'value': uibInstances[key],
                'text': uibInstances[key],
                'data-id': key,
            }))
        })
    } // ---- end of getUrls ---- //

    /** Update the search root display based on the selected uibuilder instance and live folder option.
     * @param {*} node A node instance as seen from the Node-RED Editor
     */
    function srchRoot(node) {
        if (node.uibId) {
            const uibNode = RED.nodes.node(node.uibId)
            if (uibNode) {
                const path = node.fullPath = `${RED.settings.uibFileListRootFolder}/${uibNode.url}/${node.uselive ? uibNode.sourceFolder : ''}`
                $('#srch-root').text(path)
            }
        } else {
            $('#srch-root').text('⟪ Select UIBUILDER instance above ⟫')
        }
    }

    /** Prep for edit
     * @param {*} node A node instance as seen from the Node-RED Editor
     */
    function onEditPrepare(node) {
        // initial checkbox states
        if (node.uselive === undefined) node.uselive = true
        $('#node-input-uselive').prop('checked', node.uselive)

        // Deal with the url
        getUrls()

        $('#node-input-uselive')
            .on('change', function(evt) {
                if (this.checked !== node.uselive) {
                    // Still don't know why I need to do these next 2 lines!
                    node.dirty = true
                    node.changed = true
                    node.uselive = this.checked
                    srchRoot(node)
                }
            })

        $('#node-input-url')
            .on('change', function() {
                node.uibId = Object.keys(uibInstances)[Object.values(uibInstances).indexOf(this.value)]
                // After a paste or import, reset the paste/import flag now we've set a value (to stop chkUrl re-blanking it)
                if (node.addType === 'paste/import') node.addType = 'load'
                // Update the source folder
                srchRoot(node)
            })

        if (node.url && node.url.length > 0) {
            $(`#node-input-url option[value="${node.url}"]`).prop('selected', true)
            $('#node-input-url').val(node.url)
        }

        uibuilder.doTooltips('#ti-edit-panel') // Do this at the end
    }

    /** Validation function for the URL field - Also updates uibId or url if needed - incl blank on import
     * @param {*} v Value
     * @param {undefined} opt Enables none-bool returns
     * @return {boolean|string} TRUE if the URL is valid
     */
    function chkUrl(v, opt) {
        this.valid = true
        // @ts-ignore
        if (!('changed' in this)) this.changed = false
        // Get the on-screen value as it may be newer (but it is undefined on first load)
        const url = $('#node-input-url').val() || this.url
        // @ts-ignore If a new import or paste, blank the url and uibId
        if (this.addType && this.addType === 'paste/import') {
            // console.log( 'uibuilder node pasted or imported - will blank the url/uibId', this.url, this.uibId)
            this.url = ''
            this.uibId = ''
            this.valid = false
            this.changed = true
        } else if (this.uibId && this.uibId in uibInstances) {
            // console.log( 'uibuilder node ID is known', url, this.url, this.uibId)
            // We know the ID, always look up the latest name
            const chkUrl = uibInstances[this.uibId]
            if (chkUrl !== url) { // The url for this node changed so force a re-deploy
                // console.log( 'url for this linked node id changed', chkUrl, url, this.uibId)
                this.url = chkUrl
                this.changed = true
            }
            this.url = uibInstances[this.uibId]
        } else if (Object.values(uibInstances).includes(url)) {
            // console.log( 'We didnt know the id but we found the url', url, this.uibId, Object.keys(uibInstances)[Object.values(uibInstances).indexOf(url)])
            // We didn't know the ID but we know the last url so set the ID - always force a redeploy in this case
            this.uibId = uibInstances[Object.keys(uibInstances)[Object.values(uibInstances).indexOf(url)]]
            this.changed = true
        } else {
            // console.log( 'Neither id nor url found', url, this.uibId)
            this.valid = false
            this.changed = true
        }
        if (this.changed === true) RED.nodes.dirty(true)
        return this.valid !== false
    }

    // Register the node type, defaults and set up the edit fns
    RED.nodes.registerType(moduleName, {
        defaults: {
            name: { value: '', },
            topic: { value: '', },

            url: { value: '', required: true, validate: chkUrl, },
            uibId: { value: '', }, // ID of selected uibuilder instance

            folder: { value: 'src', },
            fullPath: { value: '', },
            filter: { value: '', },
            exclude: { value: '', },

            urlOut: { value: true, },
            uselive: { value: true, },
            fullPrefix: { value: true, },
        },
        align: 'left',
        inputs: 1,
        inputLabels: 'Trigger search',
        outputs: 1,
        outputLabels: ['Search output'],
        icon: 'uib-search.svg',
        label: function () {
            return this.name || this.url ? `Srch '${this.url}'` : 'choose uibuilder node'
        },
        paletteLabel: 'uib file list',
        category: uibuilder.paletteCategory + '-extras',
        color: 'var(--uib-node-colour)', // '#E6E0F8'

        /** Prepares the Editor panel */
        oneditprepare: function () { onEditPrepare(this) },
    })
}())
