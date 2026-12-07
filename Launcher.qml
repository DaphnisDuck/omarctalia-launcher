pragma ComponentBehavior: Bound
import QtQuick
import QtQuick.Controls
import QtQuick.Layouts

import Quickshell
import "MenuDescriptions.js" as MenuDescriptions
import "Calculator.js" as Calculator
import "UrlSearch.js" as UrlSearch
import "MenuModel.js" as MenuModel
import "Listing.js" as Listing
import qs.Commons
// Qt 6.12 adds its own QtQuick Color type, so theme colours use the qualified name.
import qs.Commons as Commons
import Quickshell.Wayland

Item {
    id: root

    // The version of this code, shown in the header. Kept in the code rather than
    // read from manifest.json, so a shell still running an older cached copy
    // shows that copy's version. tests/model.test.cjs checks it matches manifest.json.
    readonly property string version: "1.14.1"

    property string omarchyPath: Quickshell.env("OMARCHY_PATH")
    property var shell: null
    property var manifest: null
    property var pluginRegistry: null

    // USER SETTING: set false for immediate typing and ordinary keyboard navigation.
    property bool viModeEnabled: true

    readonly property bool searchEditable: !viModeEnabled || insertMode
    readonly property color secondaryText: Util.alpha(Commons.Color.menu.text, 0.65)
    readonly property color inputBackground: Util.alpha(Commons.Color.menu.text, 0.05)
    // Moving the pointer moves the highlight, as in Omarchy's menu, so only one row is
    // ever highlighted. A pointer resting over a list that just opened or changed only
    // primes this, so it does not take the highlight. Measured in list coordinates, so
    // rows scrolling under a still pointer are not movement.
    property point lastPointer: Qt.point(-1, -1)
    function pointerMoved(item, mouse) {
        var point = item.mapToItem(appList, mouse.x, mouse.y), last = lastPointer
        var moved = last.x >= 0 && (Math.abs(point.x - last.x) > 1 || Math.abs(point.y - last.y) > 1)
        // Keep the last accepted position through jitter, so slow steps still add up.
        if (last.x < 0 || moved) lastPointer = point
        return moved
    }
    onViModeEnabledChanged: {
        insertMode = false
        if (opened) searchField.forceActiveFocus()
    }

    property bool opened: false
    property bool insertMode: false

    function setInsertMode(enabled) {
        insertMode = enabled
        searchField.deselect()
        searchField.forceActiveFocus()
        if (enabled) searchField.cursorPosition = searchField.text.length
    }

    function handleKey(event) {
        if (!opened) return
        pendingMenu = ""
        if (event.key === Qt.Key_Escape) {
            if (!event.isAutoRepeat) {
                // Inside a menu: clear a typed search first, then go back a level,
                // except at the menu a summon opened, where Escape closes.
                if (viModeEnabled && insertMode) setInsertMode(false)
                else if (activeMenu !== "root" && searchField.text) searchField.text = ""
                else if (activeMenu !== "root" && history.length !== summonDepth) goBack()
                else close()
            }
        } else if (event.key === Qt.Key_Up) {
            moveSelection(-1)
        } else if (event.key === Qt.Key_Down) {
            moveSelection(1)
        } else if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
            if (!event.isAutoRepeat) launch(appList.currentIndex)
        } else if (event.key === Qt.Key_Left && (event.modifiers & Qt.AltModifier)) {
            goBack()
        } else if (searchEditable) {
            // Text editing, including h/j/k/l/q and Backspace, belongs to TextField.
            return
        } else {
            var plain = !(event.modifiers & (Qt.ControlModifier | Qt.AltModifier | Qt.MetaModifier))
            if (plain && (event.text === "i" || event.text === "/")) {
                if (!event.isAutoRepeat) setInsertMode(true)
            } else if (plain && event.text === "j") {
                moveSelection(1)
            } else if (plain && event.text === "k") {
                moveSelection(-1)
            } else if (plain && (event.text === "h" || event.key === Qt.Key_Left || event.key === Qt.Key_Backspace)) {
                goBack()
            } else if (plain && (event.text === "l" || event.key === Qt.Key_Right)) {
                if (!event.isAutoRepeat) launch(appList.currentIndex)
            } else if (plain && event.text === "q") {
                close()
            }
            // Consume other keys in normal mode: typing and pasting require insert mode.
        }
        event.accepted = true
    }

    property var results: []
    readonly property var appLibrary: shell ? shell.appLibrary : null

    property string activeMenu: "root"
    property var history: []
    // The history depth of the menu a summon opened, where Escape closes the
    // launcher; -1 for none. Counting depth keeps the same menu entered again
    // below it a level of its own. Back above it, Home or closing clears it.
    property int summonDepth: -1
    MenuCatalog {
        id: catalog
        appLibrary: root.appLibrary
        opened: root.opened
        activeMenu: root.activeMenu
        filterText: searchField.text
        onChanged: { root.rebuild(false); root.resolveSummon() }
        onAnswersRevisionChanged: root.resolveSummon()
    }

    VirtualMachines { id: virtualMachines; onChanged: root.rebuild(false) }

    // The helpers Listing.js needs, passed in so it also runs in Node tests.
    readonly property var listingHelpers: ({model: MenuModel, describe: MenuDescriptions.describe,
                                            calculate: Calculator.calculate, normalizeUrl: UrlSearch.normalize})

    function rebuild(resetSelection) {
        if (catalog.rowsLoaded && activeMenu !== "root" && !catalog.item(activeMenu)) {
            activeMenu = "root"
            history = []
            summonDepth = -1
        }
        var previous = results[appList.currentIndex]
        var selectedId = previous ? previous.id : ""
        var next = Listing.build({items: catalog.items, itemOrder: catalog.itemOrder, activeMenu: activeMenu,
                                  query: searchField.text, machines: virtualMachines.rows,
                                  answers: catalog.answers},
                                 root.listingHelpers)
        results = next
        lastPointer = Qt.point(-1, -1)
        var index = resetSelection ? -1 : next.findIndex(function(result) { return result.id === selectedId })
        appList.currentIndex = next.length ? Math.max(0, index) : -1
        if (appList.currentIndex >= 0) appList.positionViewAtIndex(appList.currentIndex, ListView.Contain)
    }

    // Opens a menu. Links are already resolved: an `enter` Request names the menu itself.
    function enterMenu(id) {
        pendingMenu = ""
        var menuRow = catalog.item(id)
        if (!menuRow || menuRow.kind !== "menu") return
        history = history.concat([{menu: activeMenu, query: searchField.text, selected: results[appList.currentIndex] ? results[appList.currentIndex].id : ""}])
        insertMode = false
        activeMenu = id
        searchField.text = ""
        catalog.invalidateVolatileProvider(id)
        catalog.loadProviderForMenu(id)
        rebuild(true)
        searchField.forceActiveFocus()
    }

    function goBack() {
        pendingMenu = ""
        if (activeMenu === "root") return
        var previous = history.length ? history[history.length - 1] : {menu: "root", query: "", selected: ""}
        history = history.slice(0, -1)
        if (history.length < summonDepth) summonDepth = -1
        insertMode = false
        activeMenu = previous.menu
        searchField.text = previous.query
        rebuild(true)
        var index = results.findIndex(function(e) { return e.id === previous.selected })
        if (index >= 0) { appList.currentIndex = index; appList.positionViewAtIndex(index, ListView.Contain) }
        searchField.forceActiveFocus()
    }

    function moveSelection(delta) {
        if (!results.length) return
        // After a key press the pointer must move again before it takes the highlight back.
        lastPointer = Qt.point(-1, -1)
        appList.currentIndex = Math.max(0, Math.min(results.length - 1, appList.currentIndex + delta))
        appList.positionViewAtIndex(appList.currentIndex, ListView.Contain)
    }

    // Carry out the selected Result's Request (see Listing.js). The broker
    // chooses the reviewed command it runs, validates the value and refuses a
    // Disabled row's action, but does not check `when` again (docs/adr/0002).
    function launch(index) {
        if (!opened || index < 0 || index >= results.length) return
        var request = results[index].request
        if (!request) return
        if (request.type === "copy") {
            calculatorClipboard.text = request.value
            calculatorClipboard.selectAll()
            calculatorClipboard.copy()
            close()
            return
        }
        if (request.type === "enter") {
            enterMenu(request.menu)
            return
        }
        var broker = catalog.broker
        close()
        if (request.type === "vm-open") {
            virtualMachines.lastRefresh = 0
            Quickshell.execDetached(["/usr/bin/timeout", "--kill-after=1s", "20s", "/usr/bin/python3", "-I", broker, "vm-open", request.uri, request.uuid])
        } else Quickshell.execDetached(["/usr/bin/python3", "-I", broker, request.mode, request.value])
    }

    TextEdit { id: calculatorClipboard; visible: false; textFormat: TextEdit.PlainText }

    IconResolver { id: iconResolver }

    function iconSource(entry) {
        return entry.kind === "app" ? iconResolver.resolve(entry.icon) : ""
    }

    // The menus a summon may open directly: `{"menu": "<id>"}`. Other fields are ignored.
    readonly property var summonMenus: ({"root": "Home", "system": "System", "setup.default.dictation": "Dictation",
                                         "trigger.capture.screenrecord": "Screen Recording"})
    // The menu a summon is still waiting to open, until the catalog can tell
    // whether it is shown. A later summon, closing or manual navigation cancels it.
    property string pendingMenu: ""

    // The menu ID a summon's payload asks for: "" for none (the legacy Home),
    // or {error} for a payload or ID this launcher does not accept.
    function summonTarget(payloadJson) {
        if (payloadJson === undefined || payloadJson === null || String(payloadJson).trim() === "") return ""
        var payload
        try { payload = JSON.parse(String(payloadJson)) } catch (error) { return {error: "Could not read the summon request; showing Home."} }
        if (payload === null) return ""
        if (typeof payload !== "object" || Array.isArray(payload)) return {error: "The summon request is not a JSON object; showing Home."}
        if (!Object.prototype.hasOwnProperty.call(payload, "menu")) return ""
        if (typeof payload.menu !== "string" || !Object.prototype.hasOwnProperty.call(summonMenus, payload.menu))
            return {error: "Unknown menu requested; showing Home."}
        return payload.menu === "root" ? "" : payload.menu
    }

    // The menus from Home down to `id`, if it is a menu that is shown and
    // selectable along with every menu above it; otherwise null.
    function summonPath(id) {
        var path = []
        var row = catalog.item(id)
        if (!row || row.kind !== "menu") return null
        for (var depth = 0; row && row.id !== "root"; depth++) {
            if (depth >= 32 || !catalog.isVisible(row) || catalog.isDisabled(row)) return null
            path.unshift(row.id)
            row = catalog.item(row.parent)
        }
        return row ? path : null
    }

    // Opens the waiting summon's menu once the catalog has loaded, as if each
    // menu on the way had been entered from its parent, so Back selects it.
    // A menu not shown yet waits for the current checks to answer; then it is
    // unavailable and the launcher stays Home. Nothing is ever launched.
    function resolveSummon() {
        if (!pendingMenu || !catalog.rowsLoaded) return
        var path = summonPath(pendingMenu)
        if (!path && catalog.answersRevision !== catalog.menuRevision) return
        var id = pendingMenu
        pendingMenu = ""
        if (!path) {
            catalog.setIssue("summon", summonMenus[id] + " menu is not available; showing Home.")
            return
        }
        var steps = []
        var parent = "root"
        for (var i = 0; i < path.length; i++) {
            steps.push({menu: parent, query: "", selected: path[i]})
            parent = path[i]
        }
        history = steps
        summonDepth = steps.length
        insertMode = false
        activeMenu = id
        searchField.text = ""
        catalog.invalidateVolatileProvider(id)
        catalog.loadProviderForMenu(id)
        rebuild(true)
        if (opened) searchField.forceActiveFocus()
    }

    function open(payloadJson) {
        var target = summonTarget(payloadJson)
        pendingMenu = ""
        insertMode = false
        history = []
        summonDepth = -1
        activeMenu = "root"
        searchField.text = ""
        virtualMachines.refresh()
        iconResolver.refresh()
        catalog.prepare()
        catalog.setIssue("summon", target.error || "")
        rebuild(true)
        if (typeof target === "string") pendingMenu = target
        resolveSummon()

        opened = true
        Qt.callLater(function() { if (root.opened) searchField.forceActiveFocus() })
    }

    function close() {
        pendingMenu = ""
        summonDepth = -1
        opened = false
    }

    Connections {
        target: DesktopEntries.applications
        function onValuesChanged() { iconResolver.invalidate(); root.rebuild(false) }
    }
    Connections {
        target: root.appLibrary
        function onAppsChanged() { root.rebuild(false) }
    }

    PanelWindow {
        id: window

        visible: root.opened

        anchors {
            top: true
            bottom: true
            left: true
            right: true
        }

        color: "transparent"

        WlrLayershell.namespace: "omarctalia-launcher"
        WlrLayershell.layer: WlrLayer.Overlay
        WlrLayershell.keyboardFocus: WlrKeyboardFocus.Exclusive

        exclusionMode: ExclusionMode.Ignore

        Rectangle {
            anchors.fill: parent
            color: Commons.Color.menu.scrim

            MouseArea {
                anchors.fill: parent
                onClicked: root.close()
            }
        }

        Rectangle {
            id: card

            width: Math.min(680, parent.width - 32)
            height: Math.min(560, parent.height - 32)

            anchors.centerIn: parent

            radius: 20
            color: Commons.Color.menu.background
            border.color: Commons.Color.menu.border
            border.width: 1

            MouseArea {
                anchors.fill: parent
                onClicked: {
                    // Eat clicks so clicking the launcher itself
                    // doesn't close the window.
                }
            }

            ColumnLayout {
                anchors.fill: parent
                anchors.margins: 18
                spacing: 14

                Text {
                    id: headerText
                    textFormat: Text.PlainText
                    text: "Omarctalia Launcher " + root.version + (root.viModeEnabled ? "  ·  " + (root.insertMode ? "INSERT" : "NORMAL") : "")
                    color: root.secondaryText
                    font.pixelSize: 12
                    font.bold: true
                }

                RowLayout {
                    Layout.fillWidth: true
                    Button {
                        id: backButton
                        visible: root.activeMenu !== "root"
                        text: "‹ Back"
                        focusPolicy: Qt.NoFocus
                        onClicked: root.goBack()
                        contentItem: Text {
                            text: backButton.text
                            color: backButton.down || backButton.hovered ? Commons.Color.menu.selectedText : Commons.Color.menu.text
                            horizontalAlignment: Text.AlignHCenter
                            verticalAlignment: Text.AlignVCenter
                        }
                        background: Rectangle {
                            implicitWidth: 70
                            implicitHeight: 32
                            radius: 8
                            color: backButton.down || backButton.hovered ? Commons.Color.menu.selectedBackground : root.inputBackground
                            border.color: Commons.Color.menu.border
                        }
                    }
                    Text {
                        textFormat: Text.PlainText
                        Layout.fillWidth: true
                        text: root.activeMenu === "root" ? "Home" : "Home › " + catalog.pathFor(root.activeMenu)
                        color: Commons.Color.menu.text
                        font.pixelSize: 14
                        elide: Text.ElideMiddle
                    }
                }

                Text {
                    textFormat: Text.PlainText
                    Layout.fillWidth: true
                    visible: text.length > 0
                    text: [catalog.statusMessage, iconResolver.statusMessage].filter(function(v) { return v }).join(" · ")
                    color: Commons.Color.menu.text
                    font.pixelSize: 12
                    wrapMode: Text.WordWrap
                    maximumLineCount: 2
                    elide: Text.ElideRight
                }

                TextField {
                    id: searchField

                    Layout.fillWidth: true
                    Layout.preferredHeight: 52

                    readOnly: !root.searchEditable
                    cursorVisible: root.searchEditable && activeFocus
                    selectByMouse: root.searchEditable
                    placeholderText: !root.searchEditable ? "Press i to search" : root.activeMenu === "root" ? "Search apps and actions..." : "Search " + catalog.pathFor(root.activeMenu) + "..."

                    font.pixelSize: 18
                    color: Commons.Color.menu.text
                    placeholderTextColor: root.secondaryText
                    selectionColor: Commons.Color.menu.selectedBackground
                    selectedTextColor: Commons.Color.menu.selectedText

                    background: Rectangle {
                        radius: 14
                        color: root.inputBackground
                        border.width: 1
                        border.color: root.searchEditable ? Commons.Color.menu.selectedText : "transparent"
                    }

                    onTextChanged: {
                        root.rebuild(true)
                        if (text.trim()) catalog.loadProvidersForSearch()
                    }
                    Keys.priority: Keys.BeforeItem
                    Keys.onPressed: function(event) { root.handleKey(event) }
                }

                Rectangle {
                    Layout.fillWidth: true
                    Layout.fillHeight: true

                    radius: 14
                    color: "transparent"

                    ListView {
                        id: appList
                        anchors.fill: parent
                        anchors.margins: 6
                        clip: true
                        model: root.results
                        currentIndex: -1
                        spacing: 4
                        boundsBehavior: Flickable.StopAtBounds
                        ScrollBar.vertical: ScrollBar {
                            id: scrollBar
                            policy: ScrollBar.AsNeeded
                            contentItem: Rectangle {
                                implicitWidth: 6
                                implicitHeight: 40
                                radius: 3
                                color: Commons.Color.menu.selectedText
                                opacity: scrollBar.active || scrollBar.hovered ? 0.8 : 0.35
                            }
                            background: Rectangle { color: "transparent" }
                        }

                        delegate: Rectangle {
                            id: row
                            required property var modelData
                            required property int index
                            width: appList.width
                            height: 64
                            radius: 10
                            color: appList.currentIndex === index ? Commons.Color.menu.selectedBackground : "transparent"
                            border.color: appList.currentIndex === index ? Commons.Color.menu.selectedBorder : "transparent"
                            // Disabled rows stay findable but read as unavailable.
                            opacity: row.modelData.disabled ? 0.45 : 1

                            RowLayout {
                                anchors.fill: parent
                                anchors.margins: 10
                                spacing: 12
                                Item {
                                    Layout.preferredWidth: 36
                                    Layout.preferredHeight: 36
                                    Image {
                                        id: appIcon
                                        anchors.fill: parent
                                        source: root.iconSource(row.modelData)
                                        sourceSize.width: 36
                                        sourceSize.height: 36
                                        fillMode: Image.PreserveAspectFit
                                        asynchronous: true
                                    }
                                    Text {
                                        textFormat: Text.PlainText
                                        anchors.centerIn: parent
                                        visible: appIcon.status !== Image.Ready
                                        text: row.modelData.glyph || String(row.modelData.name || "?").charAt(0).toUpperCase()
                                        font.family: row.modelData.iconFont || "monospace"
                                        color: Commons.Color.menu.selectedText
                                        font.pixelSize: 24
                                    }
                                }
                                ColumnLayout {
                                    Layout.fillWidth: true
                                    spacing: 3
                                    Text {
                                        textFormat: Text.PlainText
                                        Layout.fillWidth: true
                                        text: row.modelData.name || row.modelData.id
                                        color: appList.currentIndex === row.index ? Commons.Color.menu.selectedText : Commons.Color.menu.text
                                        font.pixelSize: 16
                                        elide: Text.ElideRight
                                    }
                                    Text {
                                        Layout.fillWidth: true
                                        text: row.modelData.comment || "Run " + row.modelData.name
                                        textFormat: Text.PlainText
                                        color: appList.currentIndex === row.index ? Util.alpha(Commons.Color.menu.selectedText, 0.75) : root.secondaryText
                                        font.pixelSize: 12
                                        elide: Text.ElideRight
                                    }
                                }
                                Text {
                                    visible: row.modelData.kind === "menu" || row.modelData.kind === "link"
                                    text: "›"
                                    color: Commons.Color.menu.selectedText
                                    font.pixelSize: 26
                                }
                            }
                            MouseArea {
                                id: rowMouse
                                anchors.fill: parent
                                hoverEnabled: true
                                // As in Omarchy's menu, the pointer never highlights a Disabled row.
                                onPositionChanged: function(mouse) { if (root.pointerMoved(row, mouse) && !row.modelData.disabled) appList.currentIndex = row.index }
                                onClicked: { if (!row.modelData.disabled) appList.currentIndex = row.index; root.launch(row.index) }
                            }
                        }
                    }
                    Text {
                        anchors.centerIn: parent
                        visible: root.results.length === 0
                        text: searchField.text.trim() ? "No matching apps or actions" : "No items available"
                        color: root.secondaryText
                        font.pixelSize: 16
                    }
                }
                Text {
                    Layout.fillWidth: true
                    text: !root.viModeEnabled ? "Type to search  ·  ↑↓ Select  ·  Enter Open  ·  Alt+← Back  ·  Esc Close" :
                          root.insertMode ? "INSERT  ·  Type to search  ·  ↑↓ Select  ·  Enter Open  ·  Esc Normal" :
                          "NORMAL  ·  j/k Select  ·  h Back  ·  l Open  ·  i Search  ·  q Close"
                    color: root.secondaryText
                    font.pixelSize: 12
                    elide: Text.ElideRight
                }
            }
        }
    }
}
